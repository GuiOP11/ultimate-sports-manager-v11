import { auctionPlayers } from "./auction-catalog";
import {
  slots,
  fitsSlot,
  seededRandom,
  simulateMatch,
  type RealPlayer,
} from "./manager";
export type Coach = {
  id: number;
  name: string;
  budget: number;
  roster: RealPlayer[];
  lineup: RealPlayer[];
};
export type Auction = {
  coaches: Coach[];
  lots: RealPlayer[];
  index: number;
  bid: number;
  leader: number | null;
  log: string[];
  seed: number;
  deadline?: number | undefined;
  pausedRemaining?: number | undefined;
};
export type Fixture = {
  home: number;
  away: number;
  score: [number, number];
  penalties?: [number, number];
};
export type Standing = {
  id: number;
  points: number;
  played: number;
  goals: number;
  conceded: number;
};
export function academy(id: number): RealPlayer[] {
  return slots.map((position, i) => ({
    id: `base-${id}-${i}`,
    name: `Base ${i + 1}`,
    position,
    club: `Academia ${id + 1}`,
    overall: 55,
    photo: "",
    photoPage: "",
    credit: "Atleta original fictício",
    license: "",
    licenseUrl: "",
    restrictions: "",
    ratingEdition: "Nota da base fictícia",
    ratingSource: "",
    ratingSnapshot: "",
    clubSource: "",
    verifiedAt: "",
    recent: null,
  }));
}
export function bestLineup(coach: Coach) {
  const used = new Set<string>();
  return slots.map((slot, i) => {
    const p =
      [...coach.roster]
        .sort((a, b) => b.overall - a.overall)
        .find((p) => fitsSlot(p, slot) && !used.has(p.id)) ?? academy(coach.id)[i]!;
    used.add(p.id);
    return p;
  });
}
export function createAuction(name: string, count: number, lots: number, seed: number): Auction {
  if (!Number.isInteger(count) || count < 2 || count > 15)
    throw new Error("Escolha de 2 a 15 técnicos.");
  if (!Number.isInteger(lots) || lots < 70 || lots > 100)
    throw new Error("Escolha de 70 a 100 atletas no leilão.");
  const random = seededRandom(seed);
  const pool = [...auctionPlayers];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [pool[i], pool[j]] = [pool[j]!, pool[i]!];
  }
  return {
    coaches: Array.from({ length: count }, (_, id) => ({
      id,
      name: id === 0 ? name.trim() || "Você" : `Bot ${id}`,
      budget: 100,
      roster: [],
      lineup: academy(id),
    })),
    lots: pool.slice(0, lots),
    index: 0,
    bid: 0,
    leader: null,
    log: [],
    seed,
  };
}
export function placeBid(a: Auction, id: number, amount: number, now = Date.now()): Auction {
  const coach = a.coaches[id];
  if (
    !a.lots[a.index] ||
    a.pausedRemaining !== undefined ||
    (a.deadline !== undefined && now >= a.deadline) ||
    !coach ||
    a.leader === id ||
    !Number.isInteger(amount) ||
    amount <= a.bid ||
    amount > coach.budget
  )
    throw new Error("Lance inválido: supere o atual sem ultrapassar seu saldo.");
  return { ...a, bid: amount, leader: id, ...(a.deadline !== undefined ? { deadline: now + 5000 } : {}) };
}
export function botResponse(a: Auction, now = Date.now()): Auction {
  const p = a.lots[a.index];
  if (!p || a.pausedRemaining !== undefined || (a.deadline !== undefined && now >= a.deadline)) return a;
  const random = seededRandom(a.seed + a.index * 7919 + a.bid * 31);
  const candidates = a.coaches.filter(
    (c) =>
      c.id !== 0 &&
      c.id !== a.leader &&
      c.budget > a.bid &&
      c.roster.filter((r) => fitsSlot(r, p.position)).length <
        (p.position === "ZAG" || p.position === "MC" ? 2 : 1),
  );
  const bidder = candidates[Math.floor(random() * candidates.length)];
  if (!bidder) return a;
  const ceiling = Math.min(
    bidder.budget,
    6 + Math.floor((p.overall - 70) * 0.8) + Math.floor(random() * 12),
  );
  return a.bid < ceiling ? placeBid(a, bidder.id, a.bid + 1, now) : a;
}
export function closeLot(a: Auction, now = Date.now()): Auction {
  const p = a.lots[a.index];
  if (!p) return a;
  const winner = a.leader === null ? null : a.coaches[a.leader];
  const coaches = a.coaches.map((c) => {
    if (c.id !== winner?.id) return c;
    const updated = { ...c, budget: c.budget - a.bid, roster: [...c.roster, p] };
    return { ...updated, lineup: bestLineup(updated) };
  });
  return {
    ...a,
    coaches,
    index: a.index + 1,
    ...(a.deadline !== undefined ? { deadline: now + 5000 } : {}),
    bid: 0,
    leader: null,
    log: [
      `${p.name}: ${winner ? `${winner.name} por ${a.bid} créditos` : "sem comprador"}`,
      ...a.log,
    ],
  };
}
export function schedule(count: number): [number, number][][] {
  const ids = Array.from({ length: count }, (_, i) => i);
  if (count % 2) ids.push(-1);
  const rounds: [number, number][][] = [];
  for (let r = 0; r < ids.length - 1; r++) {
    const pairs: [number, number][] = [];
    for (let i = 0; i < ids.length / 2; i++) {
      const a = ids[i]!,
        b = ids[ids.length - 1 - i]!;
      if (a >= 0 && b >= 0) pairs.push(r % 2 ? [b, a] : [a, b]);
    }
    rounds.push(pairs);
    ids.splice(1, 0, ids.pop()!);
  }
  return rounds;
}
export function playFixtures(
  coaches: Coach[],
  pairs: [number, number][],
  seed: number,
  knockout = false,
): Fixture[] {
  return pairs.map(([home, away], i) => {
    const r = simulateMatch(coaches[home]!.lineup, coaches[away]!.lineup, seed + i * 977);
    const fixture: Fixture = { home, away, score: r.score };
    if (knockout && r.score[0] === r.score[1]) {
      const won = seededRandom(seed + i * 97)() > 0.5;
      fixture.penalties = won ? [5, 4] : [4, 5];
    }
    return fixture;
  });
}
export function winner(f: Fixture) {
  const s = f.penalties ?? f.score;
  return s[0] > s[1] ? f.home : f.away;
}
export function standings(count: number, games: Fixture[]): Standing[] {
  const rows = Array.from({ length: count }, (_, id) => ({
    id,
    points: 0,
    played: 0,
    goals: 0,
    conceded: 0,
  }));
  games.forEach((g) => {
    const h = rows[g.home]!,
      a = rows[g.away]!;
    h.played++;
    a.played++;
    h.goals += g.score[0];
    h.conceded += g.score[1];
    a.goals += g.score[1];
    a.conceded += g.score[0];
    h.points += g.score[0] > g.score[1] ? 3 : g.score[0] === g.score[1] ? 1 : 0;
    a.points += g.score[1] > g.score[0] ? 3 : g.score[0] === g.score[1] ? 1 : 0;
  });
  return rows.sort(
    (a, b) =>
      b.points - a.points ||
      b.goals - b.conceded - (a.goals - a.conceded) ||
      b.goals - a.goals ||
      a.id - b.id,
  );
}

export function startClock(a: Auction, now: number): Auction { return {...a,deadline:now+5000,pausedRemaining:undefined}; }
export function toggleClock(a: Auction, now: number): Auction {
 if(a.pausedRemaining!==undefined)return {...a,deadline:now+a.pausedRemaining,pausedRemaining:undefined};
 return {...a,pausedRemaining:Math.max(0,(a.deadline ?? now+5000)-now),deadline:undefined};
}
export function settleClock(a: Auction, now: number): Auction { return a.deadline!==undefined && now>=a.deadline && a.lots[a.index] ? closeLot(a,now) : a; }
