/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack: (config) => {
    // Fix for pdf-parse
    config.resolve.alias.canvas = false;
    return config;
  },
};

module.exports = nextConfig;
