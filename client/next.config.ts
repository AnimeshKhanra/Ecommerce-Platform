import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",

  turbopack: {
    root: process.cwd(),
  },
  
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "d2mt97zo9rcvsr.cloudfront.net",
        port: "",
        pathname: "/products/**",
      },
    ],
  },
};

export default nextConfig;
