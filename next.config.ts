import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import type { NextConfig } from "next";
import { cabecalhosSeguranca } from "./src/seguranca/cabecalhos";

const ORDENS = "(?<ordem>vendidos|menor|maior)";

const nextConfig: NextConfig = {
  // Fotos chegam reduzidas pelo navegador; o limite cobre a de 8 MB que não deu para reduzir.
  experimental: { serverActions: { bodySizeLimit: "9mb" } },
  async headers() {
    // Loja e APIs. O painel recebe os seus (CSP com nonce) pelo proxy; /img manda os próprios.
    const cabecalhos = cabecalhosSeguranca(null, process.env.NODE_ENV === "development");
    return [
      {
        source: "/:caminho((?!gestao-ngpxkycb|_next/static|_next/image|img/).*)",
        headers: Object.entries(cabecalhos).map(([key, value]) => ({ key, value })),
      },
    ];
  },
  async redirects() {
    // Links antigos e o formulário sem JavaScript mandam ?ordem=; a ordem agora vai no caminho.
    const comOrdem = (origem: string) => ({
      source: origem,
      has: [{ type: "query" as const, key: "ordem", value: ORDENS }],
      destination: `${origem}/:ordem`,
      permanent: false,
    });
    return [comOrdem("/c/:slug"), comOrdem("/pecas")];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
