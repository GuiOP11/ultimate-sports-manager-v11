import { useEffect, useState } from "react";
import { Foto } from "@/game/Carta";

type J = { nome: string; nota: number; pos: string; clube?: string };
type T = { nome: string; grana: number; vagas: (J | null)[] };
type Lote = { j: J; lance: number; lider: number; t: number; fechado: boolean };

export function Rodadas<X extends T>({ times, fila, troca, mudar, fim }: {
  times: X[]; fila: J[]; troca: (t: X, j: J) => number; mudar: (t: X[]) => void; fim: () => void;
}) {
  const lotes = (r: number): Lote[] => fila.slice((r - 1) * 3, r * 3).map((j) => ({ j, lance: 0, lider: -1, t: 60, fechado: false }));
  const [r, setR] = useState(1);
  const [ls, setLs] = useState(() => lotes(1));
  const [sel, setSel] = useState(0);

  // dinheiro já comprometido nos outros leilões que a pessoa lidera
  const livre = (l: Lote[], quem: number, k: number) =>
    times[quem]!.grana - l.reduce((s, x, i) => s + (i !== k && x.lider === quem ? x.lance : 0), 0);
  const lancar = (l: Lote[], k: number, quem: number, soma: number) => {
    const x = l[k]!, valor = x.lance + soma;
    if (x.fechado || x.t <= 0 || x.lider === quem || valor > livre(l, quem, k)) return l;
    return l.map((y, i) => (i === k ? { ...y, lance: valor, lider: quem, t: y.t <= 3 ? 3 : y.t } : y));
  };
  const dar = (k: number, soma: number) => setLs((l) => lancar(l, k, 0, soma));
  const passar = (k: number) => setLs((l) => l.map((x, i) => (i === k && x.lider !== 0 ? { ...x, t: Math.min(x.t, 3) } : x)));

  useEffect(() => {
    const id = setInterval(() => setLs((atual) => {
      let l = atual.map((x) => ({ ...x, t: Math.max(0, x.t - 1) }));
      l.forEach((x, k) => {
        const b = 1 + Math.floor(Math.random() * (times.length - 1));
        const teto = troca(times[b]!, x.j) >= 0 ? (x.j.nota - 68) * 0.8 : 0;
        if (atual[k]!.t > 1 && x.lance < teto && Math.random() < 0.15) l = lancar(l, k, b, 1 + Math.floor(Math.random() * 3));
      });
      return l;
    }), 1000);
    return () => clearInterval(id);
  }, [times]); // eslint-disable-line react-hooks/exhaustive-deps

  // fecha os leilões encerrados; os meus esperam eu escolher quem sai
  const sair = (k: number, i: number) => {
    const x = ls[k]!;
    if (x.lider >= 0 && i >= 0)
      mudar(times.map((t, n) => (n === x.lider ? { ...t, grana: t.grana - x.lance, vagas: t.vagas.map((v, m) => (m === i ? x.j : v)) } : t)));
    setLs((l) => l.map((y, n) => (n === k ? { ...y, fechado: true, lider: -1 } : y)));
  };
  useEffect(() => {
    const k = ls.findIndex((x) => !x.fechado && x.t <= 0 && x.lider !== 0);
    if (k >= 0) sair(k, ls[k]!.lider > 0 ? troca(times[ls[k]!.lider]!, ls[k]!.j) : -1);
    else if (ls.every((x) => x.fechado)) {
      if (r >= 3 || !lotes(r + 1).length) fim();
      else { setR(r + 1); setLs(lotes(r + 1)); }
    }
  }, [ls]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const tecla = (ev: KeyboardEvent) => {
      const soma = { "1": 1, "2": 5, "3": 10 }[ev.key];
      if (soma) dar(sel, soma);
      else if (ev.key.toLowerCase() === "p") passar(sel);
      else if (ev.key === "ArrowRight") setSel((s) => (s + 1) % 3);
      else if (ev.key === "ArrowLeft") setSel((s) => (s + 2) % 3);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });

  return (
    <div className="space-y-3 text-center">
      <h2 className="text-3xl font-black">Rodada {r} de 3</h2>
      <p className="text-base">Lance nos 3 segundos finais volta o relógio para 3. Teclas: 1, 2, 3 dão +1, +5, +10; P passa; ← → trocam de leilão.</p>
      <p className="font-bold">Seu dinheiro: R$ {times[0]!.grana}</p>
      <div className="grid gap-4 md:grid-cols-3">
        {ls.map((x, k) => (
          <div key={`${r}-${k}`} onClick={() => setSel(k)} className={`lz-carta ${sel === k ? "lz-sel" : ""}`}>
            <div className="lz-tempo" style={{ "--p": `${(x.t / 60) * 100}%` } as React.CSSProperties}><b>{x.t}</b><small>segundos</small></div>
            <div className="lz-foto"><Foto nome={x.j.nome} /><em>{x.j.nota}</em></div>
            <h3 className="text-2xl font-black">{x.j.nome}</h3>
            <p>{x.j.pos}, {x.j.clube}</p>
            <p className="lz-preco">R$ {x.lance || 1}</p>
            <p>{x.fechado ? "Encerrado" : x.lider < 0 ? "Sem lances" : `${times[x.lider]!.nome} lidera`}</p>
            {x.t <= 0 && x.lider === 0 && !x.fechado ? (
              <div className="grid grid-cols-2 gap-1 text-sm">
                <b className="col-span-2">Quem sai do seu time?</b>
                {times[0]!.vagas.map((v, i) => (
                  <button key={i} onClick={() => sair(k, i)} className="rounded bg-yellow-200 p-2">{v ? `${v.nota} ${v.nome}` : `Vaga ${i + 1}`}</button>
                ))}
              </div>
            ) : (
              <div className="lz-lances">
                {[1, 5, 10].map((n) => <button key={n} disabled={x.fechado || x.t <= 0} onClick={() => dar(k, n)}>+{n}</button>)}
                <button disabled={x.fechado || x.lider === 0} onClick={() => passar(k)}>Passar</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
