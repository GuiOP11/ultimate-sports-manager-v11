import { useState } from "react";
import type { EmCampo } from "@/game/Partida";
import { Transmissao } from "@/game/Transmissao";

type Equipe = { nome: string; forca: number; elenco: EmCampo[] };
type Placar = [number, number];
const JOGOS: [number, number][] = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2]];

function gols(a: number, b: number) {
  const lim = Math.exp(-Math.max(0.2, 1.4 + (a - b) / 6));
  let n = 0, p = Math.random();
  while (p > lim) { p *= Math.random(); n++; }
  return n;
}

export function Torneio({ equipes }: { equipes: Equipe[] }) {
  const [placares, setPlacares] = useState<(Placar | null)[]>(JOGOS.map(() => null));
  const [vendo, setVendo] = useState<number | null>(null);
  const salvar = (i: number, p: Placar) => setPlacares((l) => l.map((v, k) => (k === i ? p : v)));

  if (vendo !== null) {
    const [a, b] = JOGOS[vendo]!;
    const casa = equipes[a]!, fora = equipes[b]!;
    return (
      <div className="space-y-3">
        <Transmissao key={vendo} casa={casa.elenco} fora={fora.elenco} nomes={[casa.nome, fora.nome]} onFim={(p) => salvar(vendo, p)} />
        <button onClick={() => setVendo(null)} className="w-full rounded-2xl bg-indigo-700 p-4 font-bold !text-white">
          Voltar ao torneio
        </button>
      </div>
    );
  }

  const tabela = equipes.map((t, i) => {
    let pontos = 0;
    JOGOS.forEach((j, k) => {
      const p = placares[k];
      const lado = j.indexOf(i);
      if (!p || lado < 0) return;
      const meus = p[lado]!, deles = p[1 - lado]!;
      pontos += meus > deles ? 3 : meus === deles ? 1 : 0;
    });
    return { nome: t.nome, pontos };
  }).sort((x, y) => y.pontos - x.pontos);

  return (
    <div className="space-y-3">
      <h2 className="text-3xl font-bold">Torneio</h2>
      {JOGOS.map(([a, b], i) => (
        <div key={i} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-white p-3 shadow">
          <b>{equipes[a]!.nome} {placares[i]?.[0] ?? ""} x {placares[i]?.[1] ?? ""} {equipes[b]!.nome}</b>
          {!placares[i] && (
            <span className="flex gap-2">
              <button onClick={() => setVendo(i)} className="rounded-xl bg-green-700 px-4 py-3 font-bold !text-white">Assistir ao vivo</button>
              <button onClick={() => salvar(i, [gols(equipes[a]!.forca, equipes[b]!.forca), gols(equipes[b]!.forca, equipes[a]!.forca)])}
                className="rounded-xl bg-slate-100 px-4 py-3 font-bold">Pular</button>
            </span>
          )}
        </div>
      ))}
      <h2 className="pt-2 text-2xl font-bold">Classificação</h2>
      {tabela.map((t, i) => <p key={t.nome}>{i + 1}º {t.nome}: {t.pontos} pontos</p>)}
    </div>
  );
}
