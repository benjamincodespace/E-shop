import type { NextConfig } from 'next';
import path from 'node:path';

// Browser code calls its own origin (`/api/...`) and Next forwards those
// requests to the Go API. Serving the API under the storefront's origin keeps
// auth cookies first-party and removes CORS from the critical path, whatever
// domain the app runs on (Vercel production, preview deployments, custom
// domains). Server-side code keeps talking to the API directly.
const apiOrigin = (
  process.env.API_INTERNAL_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:8080'
).replace(/\/+$/, '');

const nextConfig: NextConfig = {
  outputFileTracingRoot: path.join(__dirname),
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${apiOrigin}/api/:path*` }];
  },
  images: {
    loader: 'custom',
    loaderFile: './src/lib/cloudinaryLoader.ts',
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
      },
    ],
  },
};

export default nextConfig;
