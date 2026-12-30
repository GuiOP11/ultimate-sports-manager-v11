import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Escudo } from "@/game/Carta";
import { Partida } from "@/game/Partida";
import { Basquete } from "@/game/Basquete";
import { LIGAS, FUTSAL, FORMACOES_JOGO, posicoes } from "@/game/times";

const TODAS = { ...LIGAS, Futsal: FUTSAL };
type Liga = keyof typeof TODAS;

export const Route = createFileRoute("/times")({ component: Times });

type Clube = { nome: string; forca: number };
const elenco = (c: Clube, vagas: number[][]) =>
  vagas.map(([x, y], i) => ({ nome: `Camisa ${i + 1}`, nota: c.forca, x: x!, y: y! }));

function Times() {
  const [liga, setLiga] = useState<Liga>("Europa");
  const [meu, setMeu] = useState<Clube | null>(null);
  const [rival, setRival] = useState<Clube | null>(null);
  const tipo = liga === "NBA" ? "basquete" : liga === "Futsal" ? "futsal" : liga === "Kings League" ? "kings" : "campo";
  const [escolhida, setForma] = useState("");
  const opcoes = FORMACOES_JOGO[tipo];
  const forma = opcoes.includes(escolhida) ? escolhida : opcoes[0]!;
  const jogo = useMemo(() => {
    if (!meu || !rival) return null;
    return { casa: elenco(meu, posicoes(forma)), fora: elenco(rival, posicoes(opcoes[0]!)) };
  }, [forma, opcoes, meu, rival]);
  const trocar = () => { setMeu(null); setRival(null); };

  return (
    <div className="fixed inset-0 z-50 overflow-auto bg-slate-50 text-lg text-slate-900">
      <div className="mx-auto max-w-4xl space-y-4 p-4">
        <div className="flex justify-between">
          <Link to="/" className="rounded-xl bg-white px-5 py-3 font-bold shadow">Voltar</Link>
          {meu && <button onClick={trocar} className="rounded-xl bg-white px-5 py-3 font-bold shadow">Trocar times</button>}
        </div>
        {meu && rival && jogo ? (
          <>
            <p className="text-center text-2xl font-bold">{meu.nome} x {rival.nome}</p>
            {liga === "NBA" ? (
              <Basquete casa={meu.forca} fora={rival.forca} forma={forma} />
            ) : (
              <Partida casa={jogo.casa} fora={jogo.fora} quadra={tipo === "futsal"} />
            )}
          </>
        ) : (
          <>
            {!meu && (
              <div className="flex flex-wrap gap-3">
                {(Object.keys(TODAS) as Liga[]).map((l) => (
                  <button key={l} onClick={() => setLiga(l)}
                    className={`rounded-xl px-5 py-4 font-bold ${liga === l ? "bg-blue-600 !text-white" : "bg-white shadow"}`}>
                    {l}
                  </button>
                ))}
              </div>
            )}
            {(
              <div className="rounded-2xl bg-white p-4 shadow">
                <b>Sua formação</b>
                <div className="mt-2 flex flex-wrap gap-2">
                  {opcoes.map((f) => (
                    <button key={f} onClick={() => setForma(f)}
                      className={`rounded-xl px-5 py-4 font-bold ${forma === f ? "bg-green-600 !text-white" : "bg-slate-100"}`}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <h1 className="text-3xl font-bold">{meu ? "Escolha o adversário" : "Escolha o seu time"}</h1>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {TODAS[liga].filter((c) => c.nome !== meu?.nome).map((c) => (
                <button key={c.nome} onClick={() => (meu ? setRival(c) : setMeu(c))}
                  className="flex flex-col items-center gap-2 rounded-2xl bg-white p-4 shadow">
                  <Escudo clube={c.nome} />
                  <b>{c.nome}</b>
                  <span>Overall {c.forca}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
