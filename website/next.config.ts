import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    // House photos uploaded in the dashboard (Settings › Website homes) live in
    // the public "website-media" bucket of Pearl's Supabase project.
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/website-media/**' }],
  },
};

export default nextConfig;
