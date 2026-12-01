"use client";

import { Camera, GripVertical, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import {
  enviarFoto,
  excluirFoto,
  salvarOrdemFotos,
  type FotoPainel,
} from "@/app/gestao-ngpxkycb/(painel)/produtos/[id]/fotos-acoes";
import { AvisoErro } from "@/componentes/ui/campo";
import { FOTOS_POR_PRODUTO, LADO_MAXIMO, urlFoto, validarFoto } from "@/dominio/foto";

type Pendente = { id: string; nome: string; estado: "na fila" | "preparando" | "enviando" | "erro"; erro?: string };

const ERRO_LEITURA = "Não consegui ler esta foto. Tente tirar um print ou exportar como JPG.";

/** Reduz no navegador para no máximo 1600px em WebP (ou JPEG, onde o navegador não gera WebP). */
async function reduzir(arquivo: File): Promise<Blob> {
  const bitmap = await createImageBitmap(arquivo, { imageOrientation: "from-image" });
  const escala = Math.min(1, LADO_MAXIMO / Math.max(bitmap.width, bitmap.height));
  const [w, h] = [Math.round(bitmap.width * escala), Math.round(bitmap.height * escala)];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("sem canvas");
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  const gerar = (tipo: string) =>
    new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, 0.85));
  const webp = await gerar("image/webp");
  if (webp?.type === "image/webp") return webp;
  const jpeg = await gerar("image/jpeg");
  if (!jpeg) throw new Error("sem blob");
  return jpeg;
}

function mover<T>(lista: T[], de: number, para: number) {
  const nova = [...lista];
  const [item] = nova.splice(de, 1);
  nova.splice(para, 0, item);
  return nova;
}

export function EnviarFotos({
  produtoId,
  nomeProduto,
  fotosIniciais,
}: {
  produtoId: string;
  nomeProduto: string;
  fotosIniciais: FotoPainel[];
}) {
  const [fotos, setFotos] = useState(fotosIniciais);
  const [pendentes, setPendentes] = useState<Pendente[]>([]);
  const [alt, setAlt] = useState(nomeProduto);
  const [aviso, setAviso] = useState("");
  const [erro, setErro] = useState("");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const alcas = useRef(new Map<string, HTMLButtonElement>());
  const ordemAntes = useRef<string[]>([]);

  const atualizar = (id: string, dados: Partial<Pendente>) =>
    setPendentes((p) => p.map((x) => (x.id === id ? { ...x, ...dados } : x)));

  async function receber(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErro("");
    const vagas = FOTOS_POR_PRODUTO - fotos.length - pendentes.filter((p) => p.estado !== "erro").length;
    const lista = [...arquivos].slice(0, Math.max(0, vagas));
    if (lista.length < arquivos.length) setErro(`Cada peça pode ter até ${FOTOS_POR_PRODUTO} fotos.`);
    const novos = lista.map((a) => ({ arquivo: a, id: crypto.randomUUID() }));
    setPendentes((p) => [...p, ...novos.map(({ id, arquivo }) => ({ id, nome: arquivo.name, estado: "na fila" as const }))]);

    for (const { id, arquivo } of novos) {
      atualizar(id, { estado: "preparando" });
      let blob: Blob;
      try {
        blob = await reduzir(arquivo);
      } catch {
        atualizar(id, { estado: "erro", erro: ERRO_LEITURA });
        continue;
      }
      const validacao = validarFoto(blob);
      if (!validacao.ok) {
        atualizar(id, { estado: "erro", erro: validacao.erro });
        continue;
      }
      atualizar(id, { estado: "enviando" });
      const form = new FormData();
      form.set("produtoId", produtoId);
      form.set("alt", alt);
      form.set("foto", new File([blob], arquivo.name.replace(/\.\w+$/, "") || "foto", { type: blob.type }));
      try {
        const r = await enviarFoto(form);
        if (!r.ok) {
          atualizar(id, { estado: "erro", erro: r.erro });
          continue;
        }
        setFotos((f) => [...f, r.foto]);
        setPendentes((p) => p.filter((x) => x.id !== id));
        setAviso(`Foto ${arquivo.name} enviada.`);
      } catch {
        atualizar(id, { estado: "erro", erro: "A conexão falhou. Tente de novo." });
      }
    }
  }

  async function salvarOrdem(nova: FotoPainel[]) {
    const r = await salvarOrdemFotos(produtoId, nova.map((f) => f.id)).catch(() => ({ ok: false }));
    if (!r.ok) setErro("Não consegui salvar a ordem. Recarregue a página e tente de novo.");
  }

  function teclado(e: KeyboardEvent, i: number) {
    const passo = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
    const destino = passo === undefined ? -1 : i + passo;
    if (destino < 0 || destino >= fotos.length) return;
    e.preventDefault();
    const nova = mover(fotos, i, destino);
    const id = fotos[i].id;
    setFotos(nova);
    setAviso(`Foto movida para a posição ${destino + 1} de ${nova.length}.`);
    void salvarOrdem(nova);
    requestAnimationFrame(() => alcas.current.get(id)?.focus());
  }

  function iniciarArrasto(e: PointerEvent<HTMLButtonElement>, id: string) {
    e.currentTarget.setPointerCapture(e.pointerId);
    ordemAntes.current = fotos.map((f) => f.id);
    setArrastando(id);
  }

  function arrastar(e: PointerEvent) {
    if (!arrastando) return;
    const alvo = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>("[data-foto]")?.dataset.foto;
    if (!alvo || alvo === arrastando) return;
    setFotos((f) => mover(f, f.findIndex((x) => x.id === arrastando), f.findIndex((x) => x.id === alvo)));
  }

  function soltar() {
    if (!arrastando) return;
    setArrastando(null);
    if (fotos.map((f) => f.id).join() !== ordemAntes.current.join()) {
      setAviso("Ordem das fotos salva.");
      void salvarOrdem(fotos);
    }
  }

  async function remover(foto: FotoPainel, i: number) {
    if (!confirm(`Remover a foto ${i + 1}? Não dá para desfazer.`)) return;
    const r = await excluirFoto(foto.id).catch(() => ({ ok: false }));
    if (!r.ok) return setErro("Não consegui remover a foto. Tente de novo.");
    setFotos((f) => f.filter((x) => x.id !== foto.id));
    setAviso("Foto removida.");
  }

  const cheio = fotos.length >= FOTOS_POR_PRODUTO;

  return (
    <div className="grid gap-4">
      {fotos.length > 0 ? (
        <ul aria-label="Fotos da peça" className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {fotos.map((foto, i) => (
            <li
              key={foto.id}
              data-foto={foto.id}
              className={`relative border bg-branco ${arrastando === foto.id ? "border-cafe opacity-60" : "border-linha"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- miniatura do painel, já reduzida pela rota /img */}
              <img
                src={urlFoto(foto.chave, 320)}
                alt={foto.alt}
                width={foto.largura}
                height={foto.altura}
                draggable={false}
                className="aspect-square w-full bg-creme object-cover"
              />
              {i === 0 && (
                <span className="absolute top-1 left-1 bg-cafe px-1.5 py-0.5 text-[11px] font-medium tracking-[.08em] text-branco uppercase">
                  Capa
                </span>
              )}
              <div className="flex justify-between">
                <button
                  ref={(el) => {
                    if (el) alcas.current.set(foto.id, el);
                    else alcas.current.delete(foto.id);
                  }}
                  type="button"
                  aria-label={`Foto ${i + 1} de ${fotos.length}. Arraste ou use as setas para mudar a ordem.`}
                  onKeyDown={(e) => teclado(e, i)}
                  onPointerDown={(e) => iniciarArrasto(e, foto.id)}
                  onPointerMove={arrastar}
                  onPointerUp={soltar}
                  onPointerCancel={soltar}
                  className="grid size-11 cursor-grab touch-none place-items-center text-marrom hover:text-cafe focus-visible:ring-2 focus-visible:ring-cafe/25 focus-visible:outline-none active:cursor-grabbing"
                >
                  <GripVertical aria-hidden size={18} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  aria-label={`Remover foto ${i + 1}`}
                  onClick={() => remover(foto, i)}
                  className="grid size-11 cursor-pointer place-items-center text-marrom hover:text-erro focus-visible:ring-2 focus-visible:ring-cafe/25 focus-visible:outline-none"
                >
                  <Trash2 aria-hidden size={18} strokeWidth={1.5} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-marrom">Nenhuma foto ainda. A primeira foto vira a capa da peça na loja.</p>
      )}

      {pendentes.length > 0 && (
        <ul aria-label="Fotos sendo enviadas" className="grid gap-2">
          {pendentes.map((p) => (
            <li key={p.id} className="flex items-start gap-2 text-sm">
              {p.estado === "erro" ? (
                <AvisoErro mensagem={`${p.nome}: ${p.erro}`} />
              ) : (
                <>
                  <LoaderCircle aria-hidden size={16} strokeWidth={1.5} className="mt-0.5 shrink-0 motion-safe:animate-spin" />
                  <span className="text-cafe">
                    {p.nome}: {p.estado}
                    {p.estado !== "na fila" && "…"}
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className="grid max-w-sm gap-1.5">
        <label htmlFor="fotos-alt" className="text-sm font-medium text-cafe">
          Descrição das fotos
        </label>
        <input
          id="fotos-alt"
          value={alt}
          maxLength={200}
          onChange={(e) => setAlt(e.target.value)}
          aria-describedby="fotos-alt-dica"
          className="h-12 rounded-peca border border-linha bg-branco px-4 text-base text-cafe outline-none focus:border-cafe focus-visible:ring-2 focus-visible:ring-cafe/25"
        />
        <p id="fotos-alt-dica" className="text-sm text-marrom">
          Lida por leitores de tela e pelo Google. Ex.: &quot;Brinco argola dourada na orelha&quot;.
        </p>
      </div>

      <div className="flex flex-wrap gap-3">
        <label
          className={`inline-flex min-h-12 items-center gap-2 rounded-peca bg-cafe px-6 text-[13px] font-medium tracking-[.12em] text-branco uppercase focus-within:ring-2 focus-within:ring-cafe/40 ${cheio ? "pointer-events-none opacity-40" : "cursor-pointer hover:bg-cafe-2"}`}
        >
          <ImagePlus aria-hidden size={18} strokeWidth={1.5} />
          Escolher fotos
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
            multiple
            disabled={cheio}
            className="sr-only"
            onChange={(e) => {
              void receber(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
        {/* Só em telas de toque: abre direto a câmera traseira. */}
        <label
          className={`hidden min-h-12 items-center gap-2 rounded-peca border border-cafe px-6 text-[13px] font-medium tracking-[.12em] text-cafe uppercase pointer-coarse:inline-flex focus-within:ring-2 focus-within:ring-cafe/40 ${cheio ? "pointer-events-none opacity-40" : "cursor-pointer hover:bg-creme-2"}`}
        >
          <Camera aria-hidden size={18} strokeWidth={1.5} />
          Tirar foto
          <input
            type="file"
            accept="image/*"
            capture="environment"
            disabled={cheio}
            className="sr-only"
            onChange={(e) => {
              void receber(e.target.files);
              e.target.value = "";
            }}
          />
        </label>
      </div>

      <AvisoErro mensagem={erro} />
      <p aria-live="polite" className="sr-only">
        {aviso}
      </p>
    </div>
  );
}
