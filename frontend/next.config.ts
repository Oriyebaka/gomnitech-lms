import type { NextConfig } from "next";

// Uploaded cover images are served by the backend (a different origin), so
// next/image needs that host allow-listed or it refuses to optimise them.
// Derived from the same env var the API client uses, so there is one place to
// change when the backend moves.
const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

function apiImagePattern() {
  try {
    const { protocol, hostname, port } = new URL(apiUrl);
    return [
      {
        protocol: protocol.replace(":", "") as "http" | "https",
        hostname,
        port: port || undefined,
        pathname: "/api/media/**",
      },
    ];
  } catch {
    return [];
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: apiImagePattern(),
  },
};

export default nextConfig;
