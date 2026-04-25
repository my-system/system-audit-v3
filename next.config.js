/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Skip prisma validation during build if DB unavailable
  experimental: {},
  env: {
    DATABASE_URL: process.env.DATABASE_URL || 'postgresql://placeholder:placeholder@localhost:5432/sentinel',
  },
};

module.exports = nextConfig;
