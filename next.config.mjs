import { existsSync } from "node:fs";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  env: {
    // Shows the Resume link only when the file is there to download.
    HAS_RESUME: existsSync("./public/Resume.pdf") ? "1" : "",
    // Shows the search box only when live search can work. The key itself stays on the server.
    HAS_YOUTUBE: process.env.YOUTUBE_API_KEY ? "1" : "",
  },
};

export default nextConfig;
