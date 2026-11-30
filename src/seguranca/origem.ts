/** Exige `Origin` do próprio site (https; http só no computador local). */
export function origemValida(req: Request, hostEsperado: string) {
  const origem = URL.parse(req.headers.get("origin") ?? "");
  if (!origem || origem.host !== hostEsperado) return false;
  return origem.protocol === "https:" || origem.hostname === "localhost";
}
