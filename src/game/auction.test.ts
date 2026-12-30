import { describe, it, expect } from "vitest";
import {
  createAuction,
  placeBid,
  botResponse,
  closeLot,
  schedule,
  playFixtures,
  standings,
  winner,
} from "./auction";
import { validLineup } from "./manager";
import { keyboardAction, joystickKeys } from "./controls";
describe("Controles pedidos", () => {
  it("E passa e Espaço chuta", () => {
    expect(keyboardAction("e")).toBe("pass");
    expect(keyboardAction(" ")).toBe("shot");
    expect(keyboardAction("q")).toBe("switch");
  });
  it("analógico move e libera no centro", () => {
    expect(joystickKeys(30, -30)).toEqual(["d", "w"]);
    expect(joystickKeys(0, 0)).toEqual([]);
  });
});
describe("100 por técnico", () => {
  it("inicia 15 técnicos com 100 cada e lotes definidos pelo administrador", () => {
    const a = createAuction("Meu time", 15, 20, 1);
    expect(a.coaches).toHaveLength(15);
    expect(a.coaches.every((c) => c.budget === 100)).toBe(true);
    expect(a.lots).toHaveLength(20);
    expect(new Set(a.lots.map((p) => p.id)).size).toBe(20);
  });
  it("não permite exceder 15 técnicos ou o catálogo", () => {
    expect(() => createAuction("a", 16, 26, 1)).toThrow();
    expect(() => createAuction("a", 2, 27, 1)).toThrow();
  });
  it("não permite ultrapassar saldo ou repetir lance", () => {
    const a = placeBid(createAuction("a", 2, 26, 1), 0, 100);
    expect(() => placeBid(a, 1, 101)).toThrow();
    expect(() => placeBid(a, 1, 100)).toThrow();
    expect(() => placeBid(a, 0, 100)).toThrow();
  });
  it("desconta apenas do vencedor e mantém atleta exclusivo", () => {
    const a = createAuction("a", 3, 26, 1);
    const next = closeLot(placeBid(a, 0, 7));
    expect(next.coaches[0]?.budget).toBe(93);
    expect(next.coaches[1]?.budget).toBe(100);
    expect(next.coaches[0]?.roster[0]?.id).toBe(a.lots[0]?.id);
    expect(next.coaches.flatMap((c) => c.roster)).toHaveLength(1);
    expect(next.coaches.every((c) => validLineup(c.lineup))).toBe(true);
  });
  it("bots compram sem orçamento negativo e encerramento não repete atleta", () => {
    let a = createAuction("a", 15, 26, 42);
    for (let i = 0; i < 26; i++) {
      for (let j = 0; j < 50; j++) a = botResponse(a);
      a = closeLot(a);
    }
    expect(a.index).toBe(26);
    expect(a.coaches.every((c) => c.budget >= 0 && validLineup(c.lineup))).toBe(true);
    const roster = a.coaches.flatMap((c) => c.roster);
    expect(roster.length).toBeGreaterThan(0);
    expect(new Set(roster.map((p) => p.id)).size).toBe(roster.length);
  });
  it("15 técnicos enfrentam todos os outros uma vez com folgas", () => {
    const rounds = schedule(15);
    const pairs = rounds.flat();
    expect(rounds).toHaveLength(15);
    expect(pairs).toHaveLength(105);
    expect(new Set(pairs.map((p) => [...p].sort((a, b) => a - b).join("-"))).size).toBe(105);
    expect(rounds.every((r) => new Set(r.flat()).size === r.length * 2)).toBe(true);
  });
  it("pontos corridos dá 3 por vitória e 1 por empate", () => {
    const rows = standings(3, [
      { home: 0, away: 1, score: [2, 0] },
      { home: 0, away: 2, score: [1, 1] },
    ]);
    expect(rows.find((r) => r.id === 0)?.points).toBe(4);
    expect(rows.find((r) => r.id === 2)?.points).toBe(1);
  });
  it("mata-mata sempre tem vencedor inclusive empate", () => {
    const a = createAuction("a", 2, 1, 1);
    for (let seed = 1; seed < 30; seed++) {
      const f = playFixtures(a.coaches, [[0, 1]], seed, true)[0]!;
      if (f.score[0] === f.score[1]) expect(f.penalties?.[0]).not.toBe(f.penalties?.[1]);
      expect([0, 1]).toContain(winner(f));
    }
  });
});
