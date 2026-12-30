import { describe, it, expect } from "vitest";
import { newRoom, applyRoomAction, publicRoom, type Room } from "./online-room";
const initial = () => {
  const r = newRoom(
    { id: "host", name: "Casa", hash: "private-host", approved: true },
    15,
    2,
    "cup",
  );
  r.members.push({ id: "friend", name: "Amigo", hash: "private-friend", approved: false });
  return r;
};
const started = () =>
  applyRoomAction(
    applyRoomAction(initial(), "host", { kind: "approve", member: "friend" }, 1),
    "host",
    { kind: "start" },
    1,
  );
describe("Salas online", () => {
  it("código e nome não concedem acesso sem aprovação", () => {
    const r = initial();
    expect(publicRoom(r, "friend")).toEqual({ pending: true, name: "Amigo" });
    expect(() => applyRoomAction(r, "friend", { kind: "start" }, 1)).toThrow();
    expect(() => publicRoom(r, "stranger")).toThrow();
  });
  it("segredos individuais nunca aparecem na sala compartilhada", () => {
    expect(JSON.stringify(publicRoom(initial(), "host"))).not.toContain("private-host");
    expect(JSON.stringify(publicRoom(initial(), "host"))).not.toContain("private-friend");
  });
  it("apenas o criador aprova amigos e inicia", () => {
    const r = applyRoomAction(initial(), "host", { kind: "approve", member: "friend" }, 1);
    expect(() => applyRoomAction(r, "friend", { kind: "start" }, 1)).toThrow();
    expect(started().auction?.coaches.map((c) => c.name)).toEqual(["Casa", "Amigo"]);
  });
  it("não aprova acima do limite e remove acesso", () => {
    const r = initial();
    r.capacity = 1;
    expect(() => applyRoomAction(r, "host", { kind: "approve", member: "friend" }, 1)).toThrow();
    const removed = applyRoomAction(initial(), "host", { kind: "remove", member: "friend" }, 1);
    expect(() => publicRoom(removed, "friend")).toThrow();
  });
  it("amigos dão lances, sem saldo negativo ou controle do outro técnico", () => {
    let r = started();
    r = applyRoomAction(r, "friend", { kind: "bid", amount: 10 }, 1);
    expect(r.auction?.leader).toBe(1);
    expect(() => applyRoomAction(r, "host", { kind: "bid", amount: 101 }, 1)).toThrow();
    expect(() => applyRoomAction(r, "friend", { kind: "close" }, 1)).toThrow();
    r = applyRoomAction(r, "host", { kind: "close" }, 1);
    expect(r.auction?.coaches[1]?.budget).toBe(90);
    expect(r.auction?.coaches[0]?.budget).toBe(100);
  });
  it("somente host avança torneio e todos veem o mesmo campeão", () => {
    let r: Room = started();
    r = applyRoomAction(r, "host", { kind: "close" }, 1);
    r = applyRoomAction(r, "host", { kind: "close" }, 1);
    expect(r.stage).toBe("lineup");
    r = applyRoomAction(r, "host", { kind: "launch" }, 1);
    expect(() => applyRoomAction(r, "friend", { kind: "round" }, 1)).toThrow();
    r = applyRoomAction(r, "host", { kind: "round" }, 42);
    expect(r.champion).not.toBeNull();
    const h = publicRoom(r, "host"),
      f = publicRoom(r, "friend");
    if (h.pending || f.pending) throw new Error();
    expect(h.latest).toEqual(f.latest);
    expect(h.champion).toEqual(f.champion);
  });
});
