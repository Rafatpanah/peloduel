/** @type {import('next').NextConfig} */
module.exports = {
  reactStrictMode: true,
  compiler: { emotion: true },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "s3.amazonaws.com" },
      { protocol: "https", hostname: "res.cloudinary.com" },
    ],
  },
};
