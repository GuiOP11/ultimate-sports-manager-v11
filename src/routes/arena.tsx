import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Mercado } from "@/game/Mercado";
import { Torneio } from "@/game/Torneio";
import { Carta } from "@/game/Carta";
import { Partida } from "@/game/Partida";
import "@/game/Leilao.css";
import { Foto, Escudo } from "@/game/Carta";
import { Rodadas } from "@/game/Rodadas";
import { LIGAS, FUTSAL } from "@/game/times";
import { auctionPlayers } from "@/game/auction-catalog";

export const Route = createFileRoute("/arena")({ component: Arena });

type Jogador = { nome: string; pos: string; nota: number; foto?: string; clube?: string };
type Time = { nome: string; grana: number; vagas: (Jogador | null)[]; cor: string; forma: Forma };
type Forma = "4-4-2" | "4-3-3" | "3-5-2" | "4-2-3-1";

// [posição, x (lado a lado), y (100 = nosso gol)]
type Vaga = [string, number, number];
const DEFESA: Vaga[] = [["GOL", 50, 92], ["LE", 12, 72], ["ZAG", 37, 76], ["ZAG", 63, 76], ["LD", 88, 72]];
const FORMACOES = {
  "4-4-2": [...DEFESA, ["PE", 12, 45], ["MC", 37, 50], ["MC", 63, 50], ["PD", 88, 45], ["ATA", 35, 18], ["ATA", 65, 18]],
  "4-3-3": [...DEFESA, ["VOL", 50, 57], ["MC", 25, 45], ["MC", 75, 45], ["PE", 15, 20], ["ATA", 50, 14], ["PD", 85, 20]],
} as Record<Forma, Vaga[]>;
FORMACOES["3-5-2"] = [["GOL", 50, 92], ["ZAG", 22, 76], ["ZAG", 50, 78], ["ZAG", 78, 76], ["LE", 10, 48], ["MC", 32, 45], ["VOL", 50, 59], ["MC", 68, 45], ["LD", 90, 48], ["ATA", 35, 18], ["ATA", 65, 18]];
FORMACOES["4-2-3-1"] = [...DEFESA, ["VOL", 35, 57], ["VOL", 65, 57], ["PE", 15, 33], ["MC", 50, 35], ["PD", 85, 33], ["ATA", 50, 13]];
const CORES = ["#2563eb", "#dc2626", "#16a34a", "#7c3aed", "#ea580c", "#0f172a"];

function sortearJogadores(): Jogador[] {
  return auctionPlayers
    .map((p) => ({ nome: p.name, pos: p.position, nota: p.overall, foto: p.photo, clube: p.club }))
    .sort(() => Math.random() - 0.5);
}

const serve = (pos: string, vaga: string) => pos === vaga || (pos === "VOL" && vaga === "MC");
const notaNaVaga = (t: Time, j: Jogador, i: number) => (serve(j.pos, FORMACOES[t.forma][i]![0]) ? j.nota : j.nota - 10);
const forca = (t: Time) => t.vagas.reduce((s, j, i) => s + (j ? notaNaVaga(t, j, i) : 60), 0) / 11;
const vazias = (t: Time) => t.vagas.filter((j) => !j).length;
const lanceMax = (t: Time) => (vazias(t) ? t.grana - (vazias(t) - 1) : 0);

function contratar(t: Time, j: Jogador, i: number, preco: number): Time {
  return { ...t, grana: t.grana - preco, vagas: t.vagas.map((v, k) => (k === i ? j : v)) };
}

type Fase = "leilao" | "mercado" | "rodadas" | "fim";

function novoJogo(nomeMeu: string, cor: string, forma: Forma) {
  const outras = CORES.filter((c) => c !== cor);
  return {
    times: [nomeMeu || "Você", "Bot Abel", "Bot Tite", "Bot Pep"].map(
      (nome, i): Time => ({
        nome, grana: 100, vagas: Array(11).fill(null),
        cor: i ? outras[i - 1]! : cor,
        forma: i ? (i % 2 ? "4-3-3" : "4-4-2") : forma,
      }),
    ),
    fila: sortearJogadores(),
    n: 0, lance: 0, lider: -1, relogio: 20, escolhendo: false,
    fase: "leilao" as Fase, extras: 3,
  };
}
type Estado = ReturnType<typeof novoJogo>;

const proximo = (e: Estado): Estado => {
  const extras = e.fase === "rodadas" ? e.extras - 1 : e.extras;
  return { ...e, n: e.n + 1, lance: 0, lider: -1, relogio: 20, escolhendo: false, extras, fase: extras ? e.fase : "fim" };
};
const maximo = (e: Estado, i: number) => (e.fase === "rodadas" ? e.times[i]!.grana : lanceMax(e.times[i]!));
// vaga que o bot trocaria: a mais fraca que melhora com este jogador (-1 se nenhuma)
function vagaFraca(t: Time, j: Jogador) {
  let melhor = -1, ganho = 0;
  t.vagas.forEach((v, i) => {
    const g = notaNaVaga(t, j, i) - (v ? notaNaVaga(t, v, i) : 60);
    if (g > ganho) { ganho = g; melhor = i; }
  });
  return melhor;
}
const lancar = (e: Estado, quem: number, valor: number): Estado =>
  valor > e.lance && valor <= maximo(e, quem) ? { ...e, lance: valor, lider: quem, relogio: 10 } : e;

function tique(e: Estado): Estado {
  const j = e.fila[e.n];
  if (!j || e.escolhendo || e.fase !== "leilao" || (e.fase === "leilao" && e.times.every((t) => !vazias(t)))) return e;
  // um bot pensa em dar lance
  const b = 1 + Math.floor(Math.random() * 3);
  const quer = e.fase === "leilao" || vagaFraca(e.times[b]!, j) >= 0;
  const teto = quer ? Math.min(maximo(e, b), Math.round((j.nota - 68) * (0.5 + Math.random() * 0.6))) : 0;
  if (e.lider !== b && e.lance < teto && Math.random() < 0.6)
    return lancar(e, b, Math.min(teto, e.lance + 1 + Math.floor(Math.random() * 3)));
  if (e.relogio > 1) return { ...e, relogio: e.relogio - 1 };
  if (e.lider === -1) return proximo(e);
  if (e.lider === 0) return { ...e, escolhendo: true, relogio: 0 };
  const t = e.times[e.lider]!;
  let i = t.vagas.findIndex((v, k) => !v && serve(j.pos, FORMACOES[t.forma][k]![0]));
  if (i < 0) i = t.vagas.findIndex((v) => !v);
  if (e.fase === "rodadas") i = vagaFraca(t, j);
  return proximo({ ...e, times: e.times.map((x, k) => (k === e.lider ? contratar(t, j, i, e.lance) : x)) });
}

function Campo({ time, aoEscolher, trocar }: { time: Time; aoEscolher?: ((i: number) => void) | undefined; trocar?: boolean }) {
  return (
    <div className="lz-campo">
      {FORMACOES[time.forma].map(([pos, x, y], i) => {
        const j = time.vagas[i];
        const pode = !!aoEscolher && (!j || !!trocar);
        return (
          <button key={i} disabled={!pode} onClick={() => aoEscolher?.(i)}
            style={{ left: `${x}%`, top: `${y * 0.92 + 3}%` }} className={`lz-vaga ${pode ? "livre" : ""}`}>
            <span>{j ? <Foto nome={j.nome} /> : "+"}</span>
            <small>{j ? `${notaNaVaga(time, j, i)} ${j.nome}` : pos}</small>
          </button>
        );
      })}
    </div>
  );
}

function Arena() {
  const [e, setE] = useState<Estado | null>(null);
  const [clube, setClube] = useState("Real Madrid");
  const [liga, setLiga] = useState("Europa");
  const [modo, setModo] = useState<"sim" | "jogar" | null>(null);

  const [nome, setNome] = useState("");
  const [cor, setCor] = useState<string>(CORES[0]!);
  const [forma, setForma] = useState<Forma>("4-4-2");
  useEffect(() => {
    const id = setInterval(() => setE((s) => s && tique(s)), 1000);
    return () => clearInterval(id);
  }, []);

  const acabou = !!e && e.fase === "fim";

  useEffect(() => {
    setE((s) => {
      if (!s) return s;
      if (s.fase === "leilao" && (s.n >= s.fila.length || s.times.every((t) => !vazias(t)))) return { ...s, fase: "mercado" };
      if (s.fase === "rodadas" && s.n >= s.fila.length) return { ...s, fase: "fim" };
      return s;
    });
  }, [e]);

  const equipes = useMemo(() => {
    if (!acabou || !e) return null;
    return e.times.map((t) => ({
      nome: t.nome,
      forca: forca(t),
      elenco: FORMACOES[t.forma].map(([pos, x, y], i) => {
        const j = t.vagas[i];
        return { nome: j?.nome ?? `Base ${pos}`, nota: j ? notaNaVaga(t, j, i) : 60, x, y };
      }),
    }));
  }, [acabou]); // eslint-disable-line react-hooks/exhaustive-deps

  const elencos = useMemo(() => {
    if (!acabou || !e) return null;
    const [casa, fora] = [e.times[0]!, e.times[1]!].map((t) =>
      FORMACOES[t.forma].map(([pos, x, y], i) => {
        const j = t.vagas[i];
        return { nome: j?.nome ?? `Base ${pos}`, nota: j ? notaNaVaga(t, j, i) : 60, x, y };
      }),
    );
    return { casa, fora };
  }, [acabou]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!e)
    return (
      <div className="fixed inset-0 z-50 overflow-auto bg-slate-50 text-xl text-slate-900">
        <div className="mx-auto max-w-2xl space-y-5 p-5">
          <Link to="/" className="inline-block rounded-xl bg-white px-5 py-3 font-bold shadow">Voltar</Link>
          <h1 className="text-4xl font-bold">Sala do leilão</h1>
          <label className="block rounded-3xl bg-white p-5 shadow">
            Seu nome
            <input value={nome} maxLength={16} onChange={(ev) => setNome(ev.target.value)}
              className="mt-2 w-full rounded-xl border-2 border-slate-300 p-4" />
          </label>
          <div className="rounded-3xl bg-white p-5 shadow">
            <p>Seu time: <b>{clube}</b></p>
            <div className="my-3 flex flex-wrap gap-2">
              {Object.keys({ ...LIGAS, Futsal: FUTSAL }).map((l) => (
                <button key={l} onClick={() => setLiga(l)} className={`rounded-xl px-4 py-2 ${liga === l ? "bg-blue-600 !text-white" : "bg-slate-100"}`}>{l}</button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 text-sm md:grid-cols-5">
              {({ ...LIGAS, Futsal: FUTSAL } as Record<string, { nome: string }[]>)[liga]!.map((c) => (
                <button key={c.nome} onClick={() => setClube(c.nome)} className={`flex flex-col items-center rounded-xl p-2 ${clube === c.nome ? "ring-4 ring-blue-600" : "bg-slate-50"}`}>
                  <Escudo clube={c.nome} />{c.nome}
                </button>
              ))}
            </div>
            <p className="mt-3">Cor do time</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {CORES.map((c, i) => (
                <button key={c} aria-label={`Cor ${i + 1}`} onClick={() => setCor(c)} style={{ background: c }}
                  className={`h-16 w-14 rounded-b-full rounded-t-lg ${cor === c ? "ring-4 ring-yellow-400" : ""}`} />
              ))}
            </div>
          </div>
          <div className="rounded-3xl bg-white p-5 shadow">
            <p>Formação</p>
            <div className="mt-3 flex flex-wrap gap-3">
              {(["4-4-2", "4-3-3", "3-5-2", "4-2-3-1"] as Forma[]).map((f) => (
                <button key={f} onClick={() => setForma(f)}
                  className={`flex-1 rounded-xl p-4 font-bold ${forma === f ? "bg-blue-600 !text-white" : "bg-slate-100"}`}>
                  {f}
                </button>
              ))}
            </div>
          </div>
          <p>Você, Bot Abel, Bot Tite e Bot Pep. Cada um tem R$ 100 para 11 jogadores.</p>
          <button className="w-full rounded-2xl bg-green-600 p-6 text-3xl font-bold !text-white"
            onClick={() => setE(novoJogo(nome.trim(), cor, forma))}>
            Começar leilão
          </button>
        </div>
      </div>
    );
  const eu = e.times[0]!;
  const j = e.fila[e.n];
  const max = maximo(e, 0);
  const aoVivo = e.fase === "leilao";
  const passar = () =>
    setE((s) => {
      if (!s) return s;
      let x = s;
      while (x.n === s.n) {
        const y = tique(x);
        if (y === x) break;
        x = y;
      }
      return x;
    });
  const botao = "rounded-2xl p-5 text-2xl font-bold disabled:opacity-40";

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-white text-lg text-slate-900">
      <div className="mx-auto max-w-[1500px] space-y-3 p-3">
        <div className="flex justify-between gap-3">
          <Link to="/" className="rounded-xl bg-slate-100 px-5 py-3 font-bold">Voltar</Link>
          <button className="rounded-xl bg-slate-100 px-5 py-3 font-bold"
            onClick={() => { setE(null); setModo(null); }}>Começar de novo</button>
        </div>

        {e.fase === "mercado" && (
          <Mercado times={e.times}
            mudar={(times) => setE((s) => s && { ...s, times })}
            seguir={() => setE((s) => s && { ...s, fase: "rodadas", lance: 0, lider: -1, relogio: 20 })} />
        )}

        {e.fase === "rodadas" && (
          <Rodadas times={e.times} fila={e.fila.slice(e.n)} troca={(t, x) => vagaFraca(t, x)}
            mudar={(times) => setE((s) => s && { ...s, times })}
            fim={() => setE((s) => s && { ...s, fase: "fim" })} />
        )}

        {aoVivo && j && (
          <>
          <p className="text-center font-bold">{e.fase === "rodadas" ? `Rodada extra ${4 - e.extras} de 3` : `Jogador ${e.n + 1} de ${e.fila.length}`}</p>
          <div className="lz">
            <div>
              <div className="lz-topo"><span className="flex items-center gap-2" style={{ color: eu.cor }}><Escudo key={clube} clube={clube} />{eu.nome}</span><span>R$ {eu.grana}</span></div>
              <div className="lz-barra"><i style={{ width: `${eu.grana}%` }} /></div>
              <p className="text-sm">R$ {eu.grana} para {vazias(eu)} vagas</p>
              <Campo time={eu} trocar={e.fase === "rodadas"}
                aoEscolher={e.escolhendo ? (i) => setE(proximo({
                  ...e, times: e.times.map((t, k) => (k === 0 ? contratar(t, j, i, e.lance) : t)),
                })) : undefined} />
              <p className="text-right font-black">{forca(eu).toFixed(1)} nota</p>
            </div>
            <div className="lz-carta">
              <div className="lz-tempo" style={{ "--p": `${e.relogio * 5}%` } as React.CSSProperties}>
                <b>{String(e.relogio).padStart(2, "0")}</b><small>segundos</small>
              </div>
              <div className="lz-foto"><Foto nome={j.nome} /><em>{j.nota}</em></div>
              <h2 className="text-3xl font-black">{j.nome}</h2>
              <p>{j.pos}, {j.clube}</p>
              <p className="mt-3 text-base">{e.lider < 0 ? "Lance inicial" : e.lider === 0 ? "Você está ganhando" : `${e.times[e.lider]!.nome} está ganhando`}</p>
              <p className="lz-preco">R$ {e.lider < 0 ? 1 : e.lance}</p>
              {e.escolhendo ? (
                <p className="rounded-xl bg-yellow-200 p-3 font-bold">Você comprou! Toque em uma vaga amarela no seu campo.</p>
              ) : (
                <>
                  <div className="lz-lances">
                    {[1, 5, 10, 0].map((v) => {
                      const valor = v ? e.lance + v : max;
                      return (
                        <button key={v} disabled={e.lider === 0 || valor > max || valor <= e.lance}
                          onClick={() => setE((s) => s && lancar(s, 0, valor))}>
                          {v ? `+${v}` : `Tudo R$ ${max}`}
                        </button>
                      );
                    })}
                  </div>
                  <button className="mt-3 font-bold underline disabled:opacity-40" disabled={e.lider === 0} onClick={passar}>Não quero este</button>
                </>
              )}
            </div>
            <div className="lz-bots">
              {e.times.slice(1).map((t) => (
                <div key={t.nome}>
                  <div className="lz-topo text-sm"><span style={{ color: t.cor }}>● {t.nome}</span><span>R$ {t.grana}</span></div>
                  <Campo time={t} />
                  <p className="flex justify-between text-sm"><span>{t.forma}</span><b>{forca(t).toFixed(1)} nota</b></p>
                </div>
              ))}
            </div>
          </div>
          </>
        )}

      {acabou && !modo && (
        <div className="space-y-3">
          <h2 className="text-2xl font-bold">Times fechados</h2>
          <button className="w-full rounded-2xl bg-blue-600 p-5 text-2xl font-bold !text-white" onClick={() => setModo("sim")}>
            Ver o torneio
          </button>
          <button className="w-full rounded-2xl bg-green-600 p-5 text-2xl font-bold !text-white" onClick={() => setModo("jogar")}>
            Jogar com meu time
          </button>
          <Campo time={eu} />
        </div>
      )}

      {modo === "sim" && equipes && <Torneio equipes={equipes} />}
      {modo === "jogar" && elencos && <Partida casa={elencos.casa!} fora={elencos.fora!} />}
      </div>
    </div>
  );
}
