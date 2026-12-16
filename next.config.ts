import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  trailingSlash: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ytimg.com",
      },
      {
        protocol: "https",
        hostname: "alldaymovers.ca",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source: "/assets/uploads/:path*",
          destination: "/api/uploads/:path*/",
        },
      ],
      afterFiles: [
        {
          source: "/api/submit-inquiry.php",
          destination: "/api/submit-inquiry/",
        },
      ],
      fallback: [],
    };
  },
};

export default nextConfig;
