/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["res.cloudinary.com"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          {
            key: "Content-Security-Policy",
            // Players allowed inside film6.ai pages: YouTube, Bunny Stream
            // (Watch + any Bunny link pasted in the admin) and Vimeo.
            value:
              "frame-src 'self' https://www.youtube.com https://youtube.com https://www.youtube-nocookie.com https://iframe.mediadelivery.net https://player.mediadelivery.net https://player.vimeo.com;",
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: '/festival',
        destination: '/WAIMF/festival',
        permanent: true,
      },
      // The first FILM6 TV page; Watch replaced it (public 10 Dec).
      {
        source: '/film6tv',
        destination: '/watch',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
