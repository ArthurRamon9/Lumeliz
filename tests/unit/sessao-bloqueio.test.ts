import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { adminUsuarios, sessoes } from "@/db/schema";
import { limitePorIp, registrarFalha, zerarFalhas } from "@/seguranca/bloqueio";
import { criarSessao, encerrarSessao, encerrarTodas, lerSessao, marcarSegundoFator } from "@/seguranca/sessao";
import { bancoDeTeste } from "./banco-teste";

let db: Awaited<ReturnType<typeof bancoDeTeste>>["db"];
let fechar: () => Promise<void>;

beforeAll(async () => {
  ({ db, fechar } = await bancoDeTeste());
  await db.insert(adminUsuarios).values({ id: "u1", email: "dono@exemplo.com", nome: "Dono", senhaHash: "x" });
});
afterAll(() => fechar?.());
afterEach(() => vi.useRealTimers());

const t0 = new Date("2026-12-01T12:00:00Z");
const depois = (minutos: number) => new Date(t0.getTime() + minutos * 60_000);
const relogio = (quando: Date) => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(quando);
};

test("cria e lê a sessão sem guardar o token", async () => {
  const { token } = await criarSessao(db, "u1", { ip: "1.2.3.4" });
  const lida = await lerSessao(db, token);
  expect(lida).toMatchObject({ segundoFatorOk: false, usuario: { id: "u1" } });
  expect(JSON.stringify(await db.select().from(sessoes))).not.toContain(token);
  await marcarSegundoFator(db, lida!.sessaoId);
  expect((await lerSessao(db, token))!.segundoFatorOk).toBe(true);
  await encerrarSessao(db, token);
  expect(await lerSessao(db, token)).toBeNull();
});

test("o uso renova o prazo e 12h01 parada expira", async () => {
  relogio(t0);
  const { token } = await criarSessao(db, "u1", {});
  relogio(depois(11 * 60));
  expect(await lerSessao(db, token)).not.toBeNull();
  relogio(depois(22 * 60));
  expect(await lerSessao(db, token)).not.toBeNull();
  relogio(depois(34 * 60 + 1));
  expect(await lerSessao(db, token)).toBeNull();
});

test("mesmo em uso, a sessão acaba em 30 dias", async () => {
  relogio(t0);
  const { token, expiraEm } = await criarSessao(db, "u1", {});
  expect(expiraEm).toEqual(depois(30 * 24 * 60));
  await db.update(sessoes).set({ ultimoUsoEm: depois(30 * 24 * 60).toISOString() });
  relogio(depois(30 * 24 * 60 + 1));
  expect(await lerSessao(db, token)).toBeNull();
});

test("encerrar todas derruba os aparelhos", async () => {
  const a = await criarSessao(db, "u1", {});
  const b = await criarSessao(db, "u1", {});
  await encerrarTodas(db, "u1");
  expect(await lerSessao(db, a.token)).toBeNull();
  expect(await lerSessao(db, b.token)).toBeNull();
});

test("bloqueia a partir da 5ª falha, dobrando até 24h", async () => {
  const resultados: (Date | null)[] = [];
  for (let n = 1; n <= 15; n++) resultados.push((await registrarFalha(db, "u1", t0)).bloqueadoAte);
  expect(resultados.slice(0, 4)).toEqual([null, null, null, null]);
  expect(resultados[4]).toEqual(depois(15));
  expect(resultados[5]).toEqual(depois(30));
  expect(resultados[14]).toEqual(depois(24 * 60));
  await zerarFalhas(db, "u1");
  expect((await registrarFalha(db, "u1", t0)).bloqueadoAte).toBeNull();
});

test("limite por IP libera de novo na janela seguinte", async () => {
  const tentar = (quando: Date) => limitePorIp(db, "login:1.2.3.4", 2, 900, quando);
  expect(await tentar(t0)).toBe(true);
  expect(await tentar(depois(1))).toBe(true);
  expect(await tentar(depois(2))).toBe(false);
  expect(await tentar(depois(15))).toBe(true);
});
