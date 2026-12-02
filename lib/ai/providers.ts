import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import { PHASE_PRODUCTION_BUILD } from "next/constants";

/**
 * Text-generation providers behind one interface, chosen by environment variables:
 *
 *   AI_PROVIDER   gemini | anthropic | openai-compatible
 *                 (unset: the first provider whose settings are complete)
 *   AI_MODEL      model override; required for openai-compatible, which has no default
 *   GEMINI_API_KEY / ANTHROPIC_API_KEY
 *   AI_BASE_URL + AI_API_KEY   for openai-compatible: any gateway that speaks the OpenAI
 *                              chat-completions format (e.g. https://ai.helipod.io/v1)
 *
 * Adding a provider is one entry in PROVIDERS. Keys are read only on the server; nothing here
 * may be imported from a client component (`server-only` enforces that at build time).
 */

export interface GenerateRequest {
  system: string;
  prompt: string;
  model: string;
  signal: AbortSignal;
}

interface Provider {
  label: string;
  /** Overrides `label` when it depends on configuration, e.g. a gateway's hostname. */
  labelFromEnv?: () => string | null;
  keyEnv: string;
  /** Further variables that must be set for the provider to be usable. */
  requiredEnv?: string[];
  /** Empty means the provider has no sensible default and AI_MODEL is required. */
  defaultModel: string;
  /**
   * Tried in order when the chosen model fails. Free-tier Gemini models return 503 "high demand"
   * for stretches at a time, while the lighter models stay up.
   */
  fallbackModels: string[];
  generate: (apiKey: string, req: GenerateRequest) => Promise<string>;
}

const PROVIDERS = {
  gemini: {
    label: "Gemini",
    keyEnv: "GEMINI_API_KEY",
    defaultModel: "gemini-3.8-flash",
    fallbackModels: ["gemini-3.5-flash-lite"],
    async generate(apiKey, { system, prompt, model, signal }) {
      // One attempt per model: the SDK's own backoff would spend the whole timeout on an
      // overloaded model before the fallback chain got a turn.
      const ai = new GoogleGenAI({ apiKey, httpOptions: { retryOptions: { attempts: 1 } } });
      const res = await ai.models.generateContent({
        model,
        contents: prompt,
        config: { systemInstruction: system, maxOutputTokens: 8192, abortSignal: signal },
      });
      return res.text ?? "";
    },
  },
  anthropic: {
    label: "Claude",
    keyEnv: "ANTHROPIC_API_KEY",
    defaultModel: "claude-opus-5-5",
    // Refusals are handled server-side by `fallbacks`; nothing extra to try on other errors.
    fallbackModels: [],
    async generate(apiKey, { system, prompt, model, signal }) {
      const client = new Anthropic({ apiKey, maxRetries: 1 });
      const res = await client.beta.messages.create(
        {
          model,
          max_tokens: 16000,
          // Security news can trip a safety classifier on an otherwise benign summary; let the
          // API re-run a declined request on a fallback model instead of returning nothing.
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
          output_config: { effort: "medium" },
          system,
          messages: [{ role: "user", content: prompt }],
        },
        { signal },
      );
      if (res.stop_reason === "refusal") throw new Error("request declined by the model");
      return res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    },
  },
  "openai-compatible": {
    label: "OpenAI-compatible",
    labelFromEnv: () => {
      try {
        return new URL(process.env.AI_BASE_URL ?? "").hostname;
      } catch {
        return null;
      }
    },
    keyEnv: "AI_API_KEY",
    requiredEnv: ["AI_BASE_URL"],
    defaultModel: "",
    fallbackModels: [],
    // Plain fetch rather than a vendor SDK: the only contract is the de facto chat-completions
    // shape, which every such gateway documents with a bare curl call.
    async generate(apiKey, { system, prompt, model, signal }) {
      const base = (process.env.AI_BASE_URL ?? "").trim().replace(/\/+$/, "");
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: 8192,
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
        }),
        cache: "no-store",
        signal,
      });
      if (!res.ok) {
        const body = (await res.text().catch(() => "")).slice(0, 200);
        throw new Error(`HTTP ${res.status} ${body}`);
      }
      const json = (await res.json()) as {
        choices?: { message?: { content?: string | null } }[];
      };
      const text = json.choices?.[0]?.message?.content ?? "";
      // Reasoning models served this way may inline their chain of thought before the answer.
      return text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    },
  },
} satisfies Record<string, Provider>;

/** Per-model cap inside a fallback chain; see `generate` in activeProvider. */
const ATTEMPT_TIMEOUT_MS = 20_000;

export type ProviderId = keyof typeof PROVIDERS;

export interface ActiveProvider {
  id: ProviderId;
  label: string;
  /** The configured model; a fallback may end up answering instead. */
  model: string;
  /** Resolves with the text and the model that actually produced it. */
  generate: (req: Omit<GenerateRequest, "model">) => Promise<{ text: string; model: string }>;
}

function isProviderId(v: string): v is ProviderId {
  return Object.hasOwn(PROVIDERS, v);
}

/**
 * The configured provider, or null when AI is off — no key, or an unknown AI_PROVIDER. Null is a
 * normal state: callers fall back to the template summary.
 */
export function activeProvider(): ActiveProvider | null {
  // Never call a model while `next build` prerenders: a slow provider would push the page past the
  // 60s prerender cap and can fail the deploy. The build ships the template; the first ISR
  // revalidation after deploy adds the AI section.
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return null;

  const wanted = process.env.AI_PROVIDER?.trim().toLowerCase();
  let id: ProviderId | undefined;
  if (wanted) {
    if (!isProviderId(wanted)) {
      console.warn(`AI_PROVIDER="${wanted}" is not one of: ${Object.keys(PROVIDERS).join(", ")}`);
      return null;
    }
    id = wanted;
  } else {
    id = (Object.keys(PROVIDERS) as ProviderId[]).find((p) => {
      const cfg: Provider = PROVIDERS[p];
      return [cfg.keyEnv, ...(cfg.requiredEnv ?? [])].every((v) => process.env[v]?.trim());
    });
  }
  if (!id) return null;

  const p: Provider = PROVIDERS[id];
  const missing = [p.keyEnv, ...(p.requiredEnv ?? [])].filter((v) => !process.env[v]?.trim());
  if (missing.length) {
    console.warn(`AI_PROVIDER=${id} but ${missing.join(", ")} is not set`);
    return null;
  }
  const apiKey = process.env[p.keyEnv]!.trim();
  const model = process.env.AI_MODEL?.trim() || p.defaultModel;
  if (!model) {
    console.warn(`AI_PROVIDER=${id} needs AI_MODEL`);
    return null;
  }
  const label = p.labelFromEnv?.() ?? p.label;
  const chain = [model, ...p.fallbackModels.filter((m) => m !== model)];

  const generate: ActiveProvider["generate"] = async (req) => {
    let lastError: unknown;
    for (const [i, m] of chain.entries()) {
      // `req.signal` bounds the whole chain; once it fires there is no time left to fall back.
      if (req.signal.aborted) break;
      // Every model but the last also gets its own cap, so one that hangs instead of failing
      // fast cannot eat the time the fallback needs.
      const signal =
        i < chain.length - 1
          ? AbortSignal.any([req.signal, AbortSignal.timeout(ATTEMPT_TIMEOUT_MS)])
          : req.signal;
      try {
        return { text: await p.generate(apiKey, { ...req, model: m, signal }), model: m };
      } catch (err) {
        lastError = err;
        console.warn(`${label} ${m} failed: ${err instanceof Error ? err.message : err}`);
      }
    }
    throw lastError ?? new Error("timed out");
  };

  return { id, label, model, generate };
}

/**
 * Identifies the endpoint for cache keys. The provider id alone is not enough: two
 * openai-compatible gateways serving the same model name are different endpoints, and the label
 * carries the gateway host.
 */
export const endpointOf = (p: { id: string; label: string }) => `${p.id}@${p.label}`;
