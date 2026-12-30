import catalog from "./real-players.json";
export type Recent = {
  source: string;
  period: string;
  matches: { date: string; rating: number; minutes: number }[];
};
export type RealPlayer = {
  id: string;
  name: string;
  photo: string;
  photoPage: string;
  credit: string;
  license: string;
  licenseUrl: string;
  restrictions: string;
  club: string;
  position: string;
  overall: number;
  ratingEdition: string;
  ratingSource: string;
  ratingSnapshot: string;
  clubSource: string;
  verifiedAt: string;
  recent: Recent | null;
};
export const realPlayers: RealPlayer[] = catalog;
export const slots = ["GOL", "LD", "ZAG", "ZAG", "LE", "VOL", "MC", "MC", "PD", "ATA", "PE"];
export const historicalLinks = [
  {
    ids: ["kylian-mbappe", "gianluigi-donnarumma"],
    club: "Paris Saint-Germain",
    period: "2021–2024",
    sources: [
      "https://www.psg.fr/en/players/gianluigi-donnarumma",
      "https://www.realmadrid.com/en-US/football/first-team/players/kylian-mbappe/",
    ],
  },
  {
    ids: ["jude-bellingham", "erling-haaland"],
    club: "Borussia Dortmund",
    period: "2021/22",
    sources: [
      "https://tv.bvb.de/en/videos/2021-2022/esport/tots-handover-bellingham-haaland/?referrerlane=166815",
    ],
  },
];
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
export function chemistryLink(a: RealPlayer, b: RealPlayer) {
  if (a.id === b.id) return { value: 0, label: "Mesmo atleta", source: "" };
  if (a.club === b.club)
    return { value: 1, label: `Mesmo elenco atual: ${a.club}`, source: a.clubSource };
  const history = historicalLinks.find((h) => h.ids.includes(a.id) && h.ids.includes(b.id));
  return history
    ? {
        value: 0.7,
        label: `Já jogaram juntos: ${history.club} (${history.period})`,
        source: history.sources[0] ?? "",
      }
    : { value: 0, label: "Sem convivência confirmada no catálogo", source: "" };
}
export function recentForm(p: RealPlayer, asOf = "2026-12-30") {
  const date = Date.parse(asOf + "T12:00:00Z");
  const samples =
    p.recent?.matches.filter((m) => {
      const age = (date - Date.parse(m.date + "T12:00:00Z")) / 86400000;
      return age >= 0 && age <= 30 && m.minutes > 0;
    }) ?? [];
  const minutes = samples.reduce((s, m) => s + m.minutes, 0);
  if (!minutes) return { value: 50, known: false, rating: null };
  const rating = samples.reduce((s, m) => s + m.rating * m.minutes, 0) / minutes;
  // Ratings are weighted by minutes; 7.0 is neutral, not a claim about real ability.
  return { value: clamp(50 + (rating - 7) * 20, 0, 100), known: true, rating };
}
export function validLineup(team: RealPlayer[]) {
  return (
    team.length === 11 &&
    new Set(team.map((p) => p.id)).size === 11 &&
    team.every((p, i) => fitsSlot(p, slots[i] ?? ""))
  );
}
export function fitsSlot(p: RealPlayer, slot: string) {
  return (
    p.position === slot ||
    (["MC", "VOL"].includes(slot) && ["MC", "VOL"].includes(p.position)) ||
    (["PE", "PD"].includes(slot) && ["PE", "PD"].includes(p.position))
  );
}
export function teamMetrics(team: RealPlayer[], asOf = "2026-12-30") {
  let total = 0,
    pairs = 0;
  const links: { a: string; b: string; label: string; source: string }[] = [];
  team.forEach((a, i) =>
    team.slice(i + 1).forEach((b) => {
      const link = chemistryLink(a, b);
      total += link.value;
      pairs++;
      if (link.value > 0)
        links.push({ a: a.name, b: b.name, label: link.label, source: link.source });
    }),
  );
  const overall = team.length ? team.reduce((s, p) => s + p.overall, 0) / team.length : 0;
  const chemistry = pairs ? (total / pairs) * 100 : 0;
  const forms = team.map((p) => recentForm(p, asOf));
  const form = team.length ? forms.reduce((s, f) => s + f.value, 0) / team.length : 50;
  // All three factors influence quality; the random match does not pick the higher quality automatically.
  const quality = overall * 0.5 + chemistry * 0.3 + form * 0.2;
  return {
    overall,
    chemistry,
    form,
    quality,
    knownForm: forms.filter((f) => f.known).length,
    links,
  };
}
export function seededRandom(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function poisson(lambda: number, random: () => number) {
  const threshold = Math.exp(-lambda);
  let product = 1,
    k = 0;
  do {
    k++;
    product *= clamp(random(), 0.000001, 0.999999);
  } while (product > threshold && k < 50);
  return k - 1;
}
export function simulateMatch(
  home: RealPlayer[],
  away: RealPlayer[],
  seed: number,
  asOf = "2026-12-30",
) {
  if (!validLineup(home) || !validLineup(away))
    throw new Error("Monte 11 atletas únicos nas posições indicadas.");
  const h = teamMetrics(home, asOf),
    a = teamMetrics(away, asOf),
    random = seededRandom(seed),
    difference = h.quality - a.quality;
  const homeXg = clamp(1.4 * Math.exp(difference / 45), 0.35, 3.8),
    awayXg = clamp(1.4 * Math.exp(-difference / 45), 0.35, 3.8);
  const score: [number, number] = [poisson(homeXg, random), poisson(awayXg, random)];
  const events: { minute: number; team: number; scorer: string }[] = [];
  [home, away].forEach((team, t) => {
    const attackers = team.filter((p) => ["ATA", "PD", "PE", "MC"].includes(p.position));
    for (let i = 0; i < (score[t] ?? 0); i++) {
      const total = attackers.reduce((s, p) => s + p.overall, 0);
      let pick = random() * total;
      let scorer = attackers[0];
      for (const p of attackers) {
        pick -= p.overall;
        if (pick <= 0) {
          scorer = p;
          break;
        }
      }
      events.push({
        minute: Math.floor(random() * 89) + 1,
        team: t,
        scorer: scorer?.name ?? "Atleta",
      });
    }
  });
  events.sort((a, b) => a.minute - b.minute);
  return { score, home: h, away: a, homeXg, awayXg, events, seed };
}
export function clubLineup(club: string) {
  const used = new Set<string>();
  return slots
    .map((slot) => {
      const p = realPlayers.find((p) => p.club === club && fitsSlot(p, slot) && !used.has(p.id));
      if (p) used.add(p.id);
      return p;
    })
    .filter((p): p is RealPlayer => !!p);
}
