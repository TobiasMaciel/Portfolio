import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  images: {
    // Static export: no image server. The loader points at WebP variants that
    // scripts/optimizar-imagenes.py generates in public/_img.
    loader: "custom",
    loaderFile: "./src/lib/imageLoader.ts",
    // Keep in step with WIDTHS in the script and STEPS in the loader.
    deviceSizes: [640, 1080, 1920, 2560],
    imageSizes: [256],
  },
  basePath: process.env.GITHUB_ACTIONS ? "/Portfolio" : "",
  assetPrefix: process.env.GITHUB_ACTIONS ? "/Portfolio/" : "",
  env: {
    NEXT_PUBLIC_BASE_PATH: process.env.GITHUB_ACTIONS ? "/Portfolio" : "",
  },
  allowedDevOrigins: ['192.168.1.5', '192.168.1.15', 'localhost']
};

export default nextConfig;
