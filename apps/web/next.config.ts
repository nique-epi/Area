import type { NextConfig } from 'next';

// Static export: the web client holds no server code, every call goes to the API.
const nextConfig: NextConfig = {
  output: 'export',
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

export default nextConfig;
