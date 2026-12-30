import {
  createAuction,
  placeBid,
  closeLot,
  schedule,
  playFixtures,
  standings,
  winner,
  type Auction,
  type Fixture,
  startClock, toggleClock, settleClock,
} from "./auction";
import { validLineup } from "./manager";
export type Member = { id: string; name: string; hash: string; approved: boolean; club?: string | undefined };
export type Room = {
  host: string;
  members: Member[];
  capacity: number;
  lots: number;
  format: string;
  stage: string;
  auction: Auction | null;
  games: Fixture[];
  latest: Fixture[];
  round: number;
  bracket: number[] | null;
  champion: number | null;
};
export type RoomAction = {
  kind: "approve" | "remove" | "start" | "bid" | "close" | "lineup" | "ready" | "launch" | "round" | "pause" | "club";
  club?: string | undefined;
  member?: string | undefined;
  amount?: number | undefined;
  lineup?: string[] | undefined;
};
export function newRoom(member: Member, capacity: number, lots: number, format: string): Room {
  return {
    host: member.id,
    members: [{ ...member, approved: true }],
    capacity,
    lots,
    format,
    stage: "lobby",
    auction: null,
    games: [],
    latest: [],
    round: 0,
    bracket: null,
    champion: null,
  };
}
export function applyRoomAction(room: Room, actor: string, action: RoomAction, seed: number, now = Date.now()): Room {
  const r = structuredClone(room),
    member = r.members.find((m) => m.id === actor);
  if (!member?.approved) throw new Error("Você precisa ser aprovado pelo administrador.");
  const admin = ["approve", "remove", "start", "close", "launch", "round", "pause"].includes(action.kind);
  if (admin && r.host !== actor) throw new Error("Somente o administrador pode fazer isso.");
  if(action.kind === "club") {
    if(r.stage !== "lobby")throw new Error("Escolha seu clube antes do leilão.");
    if(!action.club || r.members.some(m=>m.id!==actor && m.club===action.club))throw new Error("Esse clube já foi escolhido.");
    member.club=action.club; return r;
  }
  if (action.kind === "approve" || action.kind === "remove") {
    if (r.stage !== "lobby") throw new Error("A sala já começou.");
    if (action.member === r.host) throw new Error("O administrador não pode se remover.");
    const target = r.members.find((m) => m.id === action.member);
    if (!target) throw new Error("Participante não encontrado.");
    if (action.kind === "remove") r.members = r.members.filter((m) => m.id !== target.id);
    else {
      if (r.members.filter((m) => m.approved).length >= r.capacity) throw new Error("Sala cheia.");
      target.approved = true;
    }
    return r;
  }
  if (action.kind === "start") {
    if (r.stage !== "lobby") throw new Error("Leilão já iniciado.");
    r.members = r.members.filter((m) => m.approved);
    if (r.members.length < 2) throw new Error("Aprove ao menos um amigo para começar.");
    const a = createAuction(r.members[0]!.name, r.members.length, r.lots, seed);
    a.coaches = a.coaches.map((c, i) => ({ ...c, name: r.members[i]!.name }));
    r.auction = startClock(a,now);
    r.stage = "auction";
    return r;
  }
  const a = r.auction;
  if (!a) throw new Error("O leilão ainda não começou.");
  const index = r.members.findIndex((m) => m.id === actor);
  if (action.kind === "bid") {
    if (r.stage !== "auction") throw new Error("Não é hora de dar lances.");
    r.auction = placeBid(a, index, action.amount ?? 0, now);
    return r;
  }
  if(action.kind === "pause") { if(r.stage!=="auction")throw new Error("Leilão indisponível.");r.auction=toggleClock(a,now);return r; }
  if (action.kind === "close") {
    if (r.stage !== "auction" || !a.lots[a.index]) throw new Error("Lote indisponível.");
    r.auction = closeLot(a);
    if (!r.auction.lots[r.auction.index]) r.stage = "lineup";
    return r;
  }
  if (action.kind === "lineup") {
    if (r.stage !== "lineup") throw new Error("A escalação está fechada.");
    const c = a.coaches[index]!;
    const available = [...c.roster, ...c.lineup];
    const team = (action.lineup ?? [])
      .map((id) => available.find((p) => p.id === id))
      .filter((p) => !!p);
    if (!validLineup(team))
      throw new Error("Escalação inválida. Use seus atletas e as posições indicadas.");
    c.lineup = team;
    return r;
  }
  if (action.kind === "launch") {
    if (r.stage !== "lineup") throw new Error("Termine o leilão primeiro.");
    r.stage = "tournament";
    if (r.format === "cup") r.bracket = a.coaches.map((c) => c.id);
    return r;
  }
  if (action.kind === "round") {
    if (r.stage !== "tournament" || r.champion !== null)
      throw new Error("Torneio não está em andamento.");
    if (r.bracket) {
      const pairs: [number, number][] = [];
      const next: number[] = [];
      for (let i = 0; i < r.bracket.length; i += 2) {
        const h = r.bracket[i]!,
          b = r.bracket[i + 1];
        if (b === undefined) next.push(h);
        else pairs.push([h, b]);
      }
      r.latest = playFixtures(a.coaches, pairs, seed, true);
      next.push(...r.latest.map(winner));
      r.bracket = next;
      if (next.length === 1) r.champion = next[0] ?? null;
    } else {
      const rounds = schedule(a.coaches.length);
      r.latest = playFixtures(a.coaches, rounds[r.round] ?? [], seed);
      r.games.push(...r.latest);
      r.round++;
      if (r.round === rounds.length) {
        const table = standings(a.coaches.length, r.games);
        if (r.format === "league") r.champion = table[0]?.id ?? null;
        else {
          const ids = table.slice(0, 4).map((s) => s.id);
          r.bracket = ids.length === 4 ? [ids[0]!, ids[3]!, ids[1]!, ids[2]!] : ids;
        }
      }
    }
    return r;
  }
  throw new Error("Ação indisponível.");
}
export type ApprovedRoom = Omit<Room, "members"> & {
  pending: false;
  members: Omit<Member, "hash">[];
  myId: string;
};
export type RoomView =
  | (ApprovedRoom & { id: string; code: string; expiresAt: string; serverNow: number })
  | { pending: true; name: string; id: string; expiresAt: string };
export function publicRoom(r: Room, actor: string): ApprovedRoom | { pending: true; name: string } {
  const me = r.members.find((m) => m.id === actor);
  if (!me) throw new Error("Sua participação foi encerrada.");
  if (!me.approved) return { pending: true as const, name: me.name };
  return {
    pending: false as const,
    ...r,
    members: r.members.map(({ hash, ...m }) => m),
    myId: actor,
  };
}

export function settleRoomClock(room: Room, now: number): Room {
 if(room.stage!=="auction" || !room.auction)return room;
 const next=settleClock(room.auction,now);if(next===room.auction)return room;
 return {...room,auction:next,stage:next.lots[next.index]?"auction":"lineup"};
}
