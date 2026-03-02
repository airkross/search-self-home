/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  // Proxy реализован через API Route /api/proxy/[...path]/route.ts
  // который читает API_URL в runtime — не нужен rewrite здесь
};

export default nextConfig;
