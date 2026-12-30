import { describe, it, expect } from "vitest";
import {
  realPlayers,
  chemistryLink,
  recentForm,
  teamMetrics,
  simulateMatch,
  clubLineup,
  validLineup,
} from "./manager";
const player = (id: string) => realPlayers.find((p) => p.id === id)!;
describe("Modo manager com dados reais", () => {
  it("usa overall FC 26 verificável sem inventar notas", () => {
    expect(player("kylian-mbappe").overall).toBe(91);
    expect(player("erling-haaland").overall).toBe(90);
  });
  it("convivência atual aumenta entrosamento", () => {
    expect(chemistryLink(player("kylian-mbappe"), player("vinicius-junior")).value).toBe(1);
  });
  it("convivência passada também aumenta entrosamento", () => {
    expect(chemistryLink(player("kylian-mbappe"), player("gianluigi-donnarumma")).value).toBe(0.7);
    expect(chemistryLink(player("jude-bellingham"), player("erling-haaland")).value).toBe(0.7);
  });
  it("não inventa entrosamento para duplas não confirmadas", () =>
    expect(chemistryLink(player("rodrygo"), player("rayan-cherki")).value).toBe(0));
  it("boa fase recente verificada melhora chances mantendo overall", () => {
    const p = player("kylian-mbappe");
    expect(recentForm(p).value).toBeGreaterThan(50);
    expect(teamMetrics([p]).quality).toBeGreaterThan(teamMetrics([{ ...p, recent: null }]).quality);
  });
  it("dados ausentes, futuros ou vencidos não fingem fase atual", () => {
    expect(recentForm(player("erling-haaland")).known).toBe(false);
    expect(recentForm(player("kylian-mbappe"), "2027-03-01").known).toBe(false);
    expect(recentForm(player("kylian-mbappe"), "2026-01-01").known).toBe(false);
  });
  it("equipe entrosada pode superar uma média de overall maior", () => {
    const team = clubLineup("Real Madrid");
    const cohesive = teamMetrics(team);
    const stronger = team.map((p, i) => ({
      ...p,
      id: "test" + i,
      club: "club" + i,
      overall: 99,
      recent: null,
    }));
    expect(cohesive.overall).toBeLessThan(teamMetrics(stronger).overall);
    expect(cohesive.quality).toBeGreaterThan(teamMetrics(stronger).quality);
  });
  it("escala 11 únicos por equipe e rejeita duplicação", () => {
    const team = clubLineup("Manchester City");
    expect(validLineup(team)).toBe(true);
    expect(validLineup(Array(11).fill(team[0]))).toBe(false);
  });
  it("o maior overall não garante vitória", () => {
    const h = clubLineup("Real Madrid"),
      a = clubLineup("Manchester City");
    expect(teamMetrics(h).overall).toBeGreaterThan(teamMetrics(a).overall);
    let defeats = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const result = simulateMatch(h, a, seed);
      if (result.score[0] < result.score[1]) defeats++;
    }
    expect(defeats).toBeGreaterThan(0);
  });
  it("mesmo seed reproduz resultado e todos os gols têm evento", () => {
    const h = clubLineup("Real Madrid"),
      a = clubLineup("Manchester City");
    const result = simulateMatch(h, a, 42);
    expect(result).toEqual(simulateMatch(h, a, 42));
    expect(result.events).toHaveLength(result.score[0] + result.score[1]);
  });
});
