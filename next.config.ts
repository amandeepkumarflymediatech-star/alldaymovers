import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/submit-inquiry.php",
        destination: "/api/submit-inquiry/",
      },
    ];
  },
};

export default nextConfig;
