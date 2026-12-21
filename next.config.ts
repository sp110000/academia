import type { NextConfig } from "next";

const cabeceras = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  outputFileTracingIncludes: { "/*": ["./src/constancias/recursos/dorada-v1.jpg", "./node_modules/@fontsource/playfair-display/files/playfair-display-latin-700-italic.woff"] },
  async headers() {
    const privado = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }, { key: "Cache-Control", value: "no-store, max-age=0" }];
    return [
      { source: "/(.*)", headers: cabeceras },
      { source: "/consultar-certificados", headers: privado },
      { source: "/verificar/:codigo*", headers: privado },
      { source: "/campus/:ruta*", headers: privado },
    ];
  },
};
export default nextConfig;
