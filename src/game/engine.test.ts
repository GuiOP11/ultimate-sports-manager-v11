import { describe, expect, it } from "vitest";
import { createMatch, kick, step, switchPlayer } from "./engine";
describe("Futebol jogável", () => {
  it("forma duas equipes com 11 atletas", () => {
    const m = createMatch();
    expect(m.players.filter((p) => p.team === 0)).toHaveLength(11);
    expect(m.players.filter((p) => p.team === 1)).toHaveLength(11);
  });
  it("WASD movimenta diretamente o atleta selecionado", () => {
    const m = createMatch();
    const x = m.players[9]!.x;
    for (let i = 0; i < 30; i++) step(m, 1 / 60, new Set(["d"]));
    expect(m.players[9]!.x).toBeGreaterThan(x + 30);
  });
  it("Shift aumenta a velocidade", () => {
    const a = createMatch(),
      b = createMatch();
    for (let i = 0; i < 30; i++) {
      step(a, 1 / 60, new Set(["d"]));
      step(b, 1 / 60, new Set(["d", "shift"]));
    }
    expect(b.players[9]!.x).toBeGreaterThan(a.players[9]!.x);
  });
  it("passe solta a bola e seleciona o destinatário", () => {
    const m = createMatch();
    expect(kick(m, "pass")).toBe(true);
    expect(m.owner).toBeNull();
    expect(m.selected).not.toBe(9);
    expect(Math.hypot(m.ball.vx, m.ball.vy)).toBeCloseTo(370);
  });
  it("chute gera velocidade e conta finalização", () => {
    const m = createMatch();
    kick(m, "shot");
    expect(m.shots[0]).toBe(1);
    expect(Math.hypot(m.ball.vx, m.ball.vy)).toBeCloseTo(620);
  });
  it("não permite chutar sem posse", () => {
    const m = createMatch();
    m.owner = 20;
    expect(kick(m, "shot")).toBe(false);
    expect(m.shots[0]).toBe(0);
  });
  it("troca o jogador", () => {
    const m = createMatch();
    switchPlayer(m);
    expect(m.selected).not.toBe(9);
    expect(m.players[m.selected]?.team).toBe(0);
  });
  it("bola perde velocidade por atrito", () => {
    const m = createMatch();
    m.owner = null;
    m.cooldown = 2;
    m.ball = { x: 500, y: 50, vx: 200, vy: 0 };
    step(m, 0.04, new Set());
    expect(m.ball.vx).toBeLessThan(200);
  });
  it("gol altera placar e reinicia saída adversária", () => {
    const m = createMatch();
    m.owner = null;
    m.cooldown = 2;
    m.ball = { x: 991, y: 300, vx: 300, vy: 0 };
    step(m, 0.02, new Set());
    expect(m.score).toEqual([1, 0]);
    expect(m.owner).toBe(20);
  });
  it("bola fora da abertura não é gol", () => {
    const m = createMatch();
    m.owner = null;
    m.cooldown = 2;
    m.ball = { x: 991, y: 100, vx: 300, vy: 0 };
    step(m, 0.02, new Set());
    expect(m.score).toEqual([0, 0]);
    expect(m.ball.vx).toBeLessThan(0);
  });
  it("encerra partida ao atingir a duração", () => {
    const m = createMatch(60);
    m.elapsed = 59.99;
    step(m, 0.02, new Set());
    expect(m.finished).toBe(true);
    expect(m.elapsed).toBe(60);
  });
});
