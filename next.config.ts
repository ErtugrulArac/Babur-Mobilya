import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  images: {
    remotePatterns: [
      { hostname: "hblimg.mmtcdn.com" },
    ],
  },
  // public/ altındaki görsel, video ve fontlar varsayılan olarak max-age=0 ile
  // sunulur; bu da tekrar ziyarette yüzlerce karenin yeniden doğrulanması demek.
  // 7 gün tarayıcı önbelleği + arka planda yenileme.
  async headers() {
    return [
      {
        source: "/:all*(webp|png|jpg|jpeg|svg|ico|mp4|otf|woff|woff2)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
