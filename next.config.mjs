/** @type {import('next').NextConfig} */
const nextConfig = {
  // Allow mongoose to work properly in Next.js API routes
  serverExternalPackages: ['mongoose', 'bcryptjs'],
};

export default nextConfig;
