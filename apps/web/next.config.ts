import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// Static export: the web client holds no server code, every call goes to the API.
const nextConfig: NextConfig = {
  output: 'export',
  experimental: {
    globalNotFound: true,
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
