/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  images: { unoptimized: true },
  eslint: { ignoreDuringBuilds: true },
  // Никаких внешних доменов: шрифты системные, ассеты локальные.
  poweredByHeader: false,
};

export default nextConfig;
