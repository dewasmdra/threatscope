import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The infographic route reads its fonts by a computed path, which file tracing cannot follow;
  // without this the fonts are missing from the deployed function.
  outputFileTracingIncludes: {
    "/infographic/image/*": ["./assets/fonts/**/*"],
  },
};

export default nextConfig;
