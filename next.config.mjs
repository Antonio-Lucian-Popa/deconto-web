import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
const basePath = process.env.NEXT_PUBLIC_BASE_PATH?.replace(/\/+$/, '') || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  basePath,
  assetPrefix: basePath || undefined,
  typescript: {
    // The Docker build on the server sets SKIP_TYPECHECK=1: CI already runs
    // `npm run typecheck` before deploying, and repeating it on the server is
    // slow enough to hit the deploy timeout. Local and CI builds still check.
    ignoreBuildErrors: process.env.SKIP_TYPECHECK === '1',
  },
};

export default withNextIntl(nextConfig);
