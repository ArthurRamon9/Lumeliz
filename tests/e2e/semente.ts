import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pngSolido } from "../e2e-worker/ajudantes";
import { sqlNoBanco } from "../e2e-worker/d1";

const id = (n: number) => `00000000-0000-4000-8000-00000000a${String(n).padStart(3, "0")}`;

export const VITRINE = {
  promo: { id: id(1), slug: "vitrine-argola", nome: "Argola Vitrine" },
  esgotado: { id: id(2), slug: "vitrine-brinco-gota", nome: "Brinco Gota Vitrine" },
  inativa: { id: id(3), slug: "vitrine-inativa", nome: "Peça Inativa Vitrine" },
};
const ids = Object.values(VITRINE)
  .map((p) => `'${p.id}'`)
  .join(",");
const chaveFoto = (produtoId: string, n: number) => `produtos/${produtoId}/${id(100 + n)}.png`;

export function limpar() {
  sqlNoBanco(`
    DELETE FROM variacoes WHERE produto_id IN (${ids});
    DELETE FROM fotos WHERE produto_id IN (${ids});
    DELETE FROM produtos WHERE id IN (${ids});
  `);
}

/** Três peças no D1 local: uma em promoção (com 2 fotos), uma esgotada e uma inativa. */
export function semear() {
  limpar();
  const pasta = mkdtempSync(join(tmpdir(), "lumeliz-"));
  const cores: [number, number, number][] = [
    [214, 190, 150],
    [180, 150, 110],
  ];
  cores.forEach((cor, n) => {
    const arquivo = join(pasta, `${n}.png`);
    writeFileSync(arquivo, pngSolido(900, 900, cor));
    const r = spawnSync(
      process.execPath,
      ["node_modules/wrangler/bin/wrangler.js", "r2", "object", "put", `lumeliz-fotos/${chaveFoto(VITRINE.promo.id, n)}`, "--local", "--file", arquivo, "--content-type", "image/png"],
      { encoding: "utf8" },
    );
    if (r.status !== 0) throw new Error(r.stderr || r.stdout);
  });

  const peca = (p: (typeof VITRINE)["promo"], preco: number, promo: number | null, ativo: number, criado: string) =>
    `('${p.id}', '${p.slug}', '${p.nome}', 'cat-brincos', 'Peça de teste.', '2 cm', 1000, ${preco}, ${promo ?? "NULL"}, 1, ${ativo}, '${criado}', '${criado}')`;
  sqlNoBanco(`
    INSERT INTO produtos (id, slug, nome, categoria_id, descricao, medidas, custo_centavos, preco_centavos, promo_centavos, destaque, ativo, criado_em, atualizado_em) VALUES
      ${peca(VITRINE.promo, 8000, 5990, 1, "2026-11-02T00:00:00Z")},
      ${peca(VITRINE.esgotado, 9000, null, 1, "2026-11-01T00:00:00Z")},
      ${peca(VITRINE.inativa, 5000, null, 0, "2026-11-03T00:00:00Z")};
    INSERT INTO variacoes (id, produto_id, nome, sku, estoque, ordem) VALUES
      ('${id(11)}', '${VITRINE.promo.id}', 'Dourado', 'VIT-1', 2, 0),
      ('${id(12)}', '${VITRINE.promo.id}', 'Ródio', 'VIT-2', 0, 1),
      ('${id(13)}', '${VITRINE.esgotado.id}', 'Única', 'VIT-3', 0, 0),
      ('${id(14)}', '${VITRINE.inativa.id}', 'Única', 'VIT-4', 5, 0);
    INSERT INTO fotos (id, produto_id, chave, largura, altura, alt, ordem) VALUES
      ('${id(21)}', '${VITRINE.promo.id}', '${chaveFoto(VITRINE.promo.id, 0)}', 900, 900, 'Argola de teste', 0),
      ('${id(22)}', '${VITRINE.promo.id}', '${chaveFoto(VITRINE.promo.id, 1)}', 900, 900, 'Argola de teste no corpo', 1);
  `);
}
