/** JSON-LD para os buscadores. O "<" é escapado: um texto do painel não consegue fechar a tag. */
export function DadosEstruturados({ dados }: { dados: object }) {
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(dados).replace(/</g, "\\u003c") }} />
  );
}
