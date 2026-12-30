export const WIDTH = 1000;
export const HEIGHT = 600;
export type Vec = { x: number; y: number };
export type Athlete = Vec & {
  id: number;
  team: number;
  number: number;
  name: string;
  home: Vec;
  vx: number;
  vy: number;
};
export type Match = {
  players: Athlete[];
  ball: Vec & { vx: number; vy: number };
  owner: number | null;
  selected: number;
  score: [number, number];
  elapsed: number;
  duration: number;
  cooldown: number;
  event: string;
  eventTime: number;
  shots: [number, number];
  possession: [number, number];
  finished: boolean;
  spectator: boolean;
  aim: Vec | null;
};
export type Club = {
  id: string;
  name: string;
  short: string;
  city: string;
  color: string;
  rating: number;
  initials: string;
};
export const clubs: Club[] = [
  {
    id: "aurora",
    name: "Aurora FC",
    short: "AUR",
    city: "São Paulo · Brasil",
    color: "#b8ed43",
    rating: 82,
    initials: "A",
  },
  {
    id: "royal",
    name: "Royal London",
    short: "ROY",
    city: "Londres · Inglaterra",
    color: "#75aaff",
    rating: 84,
    initials: "R",
  },
  {
    id: "atletico",
    name: "Atlético Solaris",
    short: "SOL",
    city: "Madrid · Espanha",
    color: "#ff846b",
    rating: 83,
    initials: "S",
  },
  {
    id: "milano",
    name: "Milano Nero",
    short: "MIL",
    city: "Milão · Itália",
    color: "#cc93ff",
    rating: 81,
    initials: "M",
  },
];
export const names = [
  "L. Moreira",
  "R. Costa",
  "D. Alves",
  "M. Santos",
  "G. Lima",
  "F. Rocha",
  "B. Oliveira",
  "A. Silva",
  "V. Martins",
  "L. Ferreira",
  "P. Ribeiro",
  "T. Melo",
  "I. Duarte",
  "C. Souza",
  "N. Ramos",
];
export const positions = ["GOL", "LD", "ZAG", "ZAG", "LE", "VOL", "MC", "MC", "PD", "ATA", "PE"];
export function formationPositions(formation: string): Vec[] {
  const rows = formation === "4-4-2" ? [4, 4, 2] : formation === "3-5-2" ? [3, 5, 2] : [4, 3, 3];
  const result: Vec[] = [{ x: 55, y: 300 }];
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++)
      result.push({ x: 190 + row * 130, y: 70 + (460 * (i + 0.5)) / count });
  });
  return result;
}
export function createMatch(
  duration = 180,
  formation = "4-3-3",
  spectator = false,
  lineup = names.slice(0, 11),
): Match {
  const homes = formationPositions(formation);
  const players: Athlete[] = [];
  for (let team = 0; team < 2; team++)
    homes.forEach((home, i) =>
      players.push({
        id: team * 11 + i,
        team,
        number: i + 1,
        name: team === 0 ? (lineup[i] ?? "Atleta") : (names[(i + 3) % names.length] ?? "Atleta"),
        home: { x: team === 0 ? home.x : WIDTH - home.x, y: home.y },
        x: team === 0 ? home.x : WIDTH - home.x,
        y: home.y,
        vx: 0,
        vy: 0,
      }),
    );
  const p = players[9];
  if (p) {
    p.x = 475;
    p.y = 300;
  }
  return {
    players,
    ball: { x: 490, y: 300, vx: 0, vy: 0 },
    owner: 9,
    selected: 9,
    score: [0, 0],
    elapsed: 0,
    duration,
    cooldown: 0.4,
    event: "A bola está rolando!",
    eventTime: 2,
    shots: [0, 0],
    possession: [0, 0],
    finished: false,
    spectator,
    aim: null,
  };
}
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const distance = (a: Vec, b: Vec) => Math.hypot(a.x - b.x, a.y - b.y);
export function switchPlayer(m: Match) {
  const available = m.players
    .filter((p) => p.team === 0 && p.id !== m.selected)
    .sort((a, b) => distance(a, m.ball) - distance(b, m.ball));
  m.selected = available[0]?.id ?? 0;
}
export function kick(m: Match, kind: "pass" | "shot", actorId = m.selected) {
  if (m.finished || m.owner !== actorId) return false;
  const p = m.players[actorId];
  if (!p) return false;
  let target: Vec = { x: p.team === 0 ? 1030 : -30, y: 300 };
  if (kind === "pass") {
    const friends = m.players.filter((q) => q.team === p.team && q.id !== p.id && q.number !== 1);
    const aim = m.aim;
    friends.sort((a, b) =>
      aim
        ? distance(a, aim) - distance(b, aim)
        : distance(a, p) +
          ((a.x - p.x) * (p.team === 0 ? 1 : -1) < 0 ? 220 : 0) -
          (distance(b, p) + ((b.x - p.x) * (p.team === 0 ? 1 : -1) < 0 ? 220 : 0)),
    );
    const recipient = friends[0];
    if (!recipient) return false;
    target = recipient;
    if (p.team === 0 && !m.spectator) m.selected = recipient.id;
  } else {
    if (p.team === 0 && m.aim) target = m.aim;
    m.shots[p.team === 0 ? 0 : 1]++;
  }
  const d = Math.max(1, distance(p, target));
  const speed = kind === "pass" ? 370 : 620;
  m.ball.x = p.x + ((target.x - p.x) / d) * 19;
  m.ball.y = p.y + ((target.y - p.y) / d) * 19;
  m.ball.vx = ((target.x - p.x) / d) * speed;
  m.ball.vy = ((target.y - p.y) / d) * speed;
  m.owner = null;
  m.cooldown = 0.22;
  return true;
}
function resetKickoff(m: Match, team: number) {
  m.players.forEach((p) => {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
  });
  const id = team * 11 + 9;
  const p = m.players[id];
  if (p) {
    p.x = team === 0 ? 475 : 525;
    p.y = 300;
  }
  m.ball = { x: 500, y: 300, vx: 0, vy: 0 };
  m.owner = id;
  m.selected = 9;
  m.cooldown = 1;
}
export function step(m: Match, dt: number, keys: Set<string>) {
  if (m.finished) return;
  dt = clamp(dt, 0, 0.04);
  m.elapsed = Math.min(m.duration, m.elapsed + dt);
  if (m.elapsed >= m.duration) {
    m.finished = true;
    m.event = "Fim de jogo";
    return;
  }
  m.cooldown = Math.max(0, m.cooldown - dt);
  m.eventTime = Math.max(0, m.eventTime - dt);
  const owner = m.owner === null ? null : m.players[m.owner];
  if (owner) m.possession[owner.team === 0 ? 0 : 1] += dt;
  const chasers = [0, 1].map((team) =>
    m.players
      .filter((p) => p.team === team && p.number !== 1)
      .sort((a, b) => distance(a, m.ball) - distance(b, m.ball))
      .slice(0, 2)
      .map((p) => p.id),
  );
  m.players.forEach((p) => {
    let dx = 0,
      dy = 0;
    let speed = 105;
    if (p.id === m.selected && !m.spectator) {
      dx =
        Number(keys.has("d") || keys.has("arrowright")) -
        Number(keys.has("a") || keys.has("arrowleft"));
      dy =
        Number(keys.has("s") || keys.has("arrowdown")) -
        Number(keys.has("w") || keys.has("arrowup"));
      speed = keys.has("shift") ? 190 : 135;
    } else {
      let target: Vec;
      if (p.id === m.owner) {
        target = { x: p.team === 0 ? 920 : 80, y: 300 };
        speed = 108;
        if (m.cooldown <= 0 && (p.team === 0 ? p.x > 760 : p.x < 240)) kick(m, "shot", p.id);
      } else if (p.number === 1) target = { x: p.home.x, y: clamp(m.ball.y, 230, 370) };
      else if (chasers[p.team]?.includes(p.id) && (!owner || owner.team !== p.team))
        target = m.ball;
      else
        target = {
          x: clamp(
            p.home.x +
              (m.ball.x - 500) * 0.26 +
              (owner?.team === p.team ? (p.team === 0 ? 65 : -65) : 0),
            35,
            965,
          ),
          y: clamp(p.home.y + (m.ball.y - 300) * 0.14, 30, 570),
        };
      const d = distance(p, target);
      if (d > 8) {
        dx = (target.x - p.x) / d;
        dy = (target.y - p.y) / d;
      }
    }
    const mag = Math.hypot(dx, dy);
    if (mag > 1) {
      dx /= mag;
      dy /= mag;
    }
    const a = Math.min(1, dt * 12);
    p.vx += (dx * speed - p.vx) * a;
    p.vy += (dy * speed - p.vy) * a;
    p.x = clamp(p.x + p.vx * dt, 20, 980);
    p.y = clamp(p.y + p.vy * dt, 20, 580);
  });
  for (let i = 0; i < m.players.length; i++)
    for (let j = i + 1; j < m.players.length; j++) {
      const a = m.players[i],
        b = m.players[j];
      if (!a || !b) continue;
      const d = distance(a, b);
      if (d > 0 && d < 21) {
        const push = (21 - d) / 2;
        const dx = (a.x - b.x) / d,
          dy = (a.y - b.y) / d;
        a.x += dx * push;
        a.y += dy * push;
        b.x -= dx * push;
        b.y -= dy * push;
      }
    }
  const carrier = m.owner === null ? null : m.players[m.owner];
  if (carrier) {
    const dir = carrier.team === 0 ? 1 : -1;
    m.ball.x = carrier.x + dir * 15;
    m.ball.y = carrier.y + Math.sin(m.elapsed * 12) * 2;
    if (m.cooldown <= 0) {
      const rival = m.players.find((p) => p.team !== carrier.team && distance(p, carrier) < 25);
      if (rival) {
        m.owner = rival.id;
        m.cooldown = 0.6;
      }
    }
  } else {
    m.ball.x += m.ball.vx * dt;
    m.ball.y += m.ball.vy * dt;
    const friction = Math.exp(-0.7 * dt);
    m.ball.vx *= friction;
    m.ball.vy *= friction;
    if (m.ball.y < 12 || m.ball.y > 588) {
      m.ball.vy *= -0.75;
      m.ball.y = clamp(m.ball.y, 12, 588);
    }
    if (m.ball.x < 8 || m.ball.x > 992) {
      if (m.ball.y > 245 && m.ball.y < 355) {
        const team = m.ball.x > 500 ? 0 : 1;
        m.score[team]++;
        m.event = team === 0 ? "GOOOL! É do seu time!" : "Gol do adversário";
        m.eventTime = 3;
        resetKickoff(m, 1 - team);
      } else {
        m.ball.vx *= -0.72;
        m.ball.x = clamp(m.ball.x, 8, 992);
      }
    }
    if (m.cooldown <= 0) {
      const near = m.players
        .filter((p) => distance(p, m.ball) < 21)
        .sort((a, b) => distance(a, m.ball) - distance(b, m.ball))[0];
      if (near) {
        m.owner = near.id;
        m.cooldown = 0.3;
      }
    }
  }
}
