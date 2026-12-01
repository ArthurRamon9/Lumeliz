import { LinkIntencao } from "@/componentes/loja/link-intencao";

export default function NaoEncontrada() {
  return (
    <div className="grid justify-items-center gap-4 py-24 text-center">
      <h1>Não encontramos esta página</h1>
      <p className="text-marrom">A peça pode ter saído da loja ou o endereço mudou.</p>
      <LinkIntencao href="/pecas" className="inline-flex min-h-12 items-center underline underline-offset-4">
        Ver a coleção
      </LinkIntencao>
    </div>
  );
}
