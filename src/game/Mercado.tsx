import { useState } from "react";

type J = { nome: string; nota: number; pos: string };
type T = { nome: string; grana: number; vagas: (J | null)[] };

export function Mercado<X extends T>({ times, mudar, seguir }: { times: X[]; mudar: (t: X[]) => void; seguir: () => void }) {
  const [meu, setMeu] = useState(-1);
  const [alvo, setAlvo] = useState<[number, number] | null>(null);
  const [extra, setExtra] = useState(0);
  const [aviso, setAviso] = useState("");
  const eu = times[0]!;

  const propor = () => {
    const meuJ = eu.vagas[meu];
    const outro = alvo && times[alvo[0]];
    const dele = outro && outro.vagas[alvo[1]];
    if (!meuJ || !outro || !dele) return setAviso("Escolha um jogador seu e um de outro técnico.");
    // o bot aceita se a oferta valer pelo menos 1 ponto a mais (R$ 2 = 1 ponto)
    if (meuJ.nota + extra / 2 < dele.nota + 1) return setAviso(`${outro.nome} recusou. Ofereça mais dinheiro ou outro jogador.`);
    mudar(times.map((t, k) =>
      k === 0 ? { ...t, grana: t.grana - extra, vagas: t.vagas.map((v, i) => (i === meu ? dele : v)) }
      : k === alvo[0] ? { ...t, grana: t.grana + extra, vagas: t.vagas.map((v, i) => (i === alvo[1] ? meuJ : v)) }
      : t));
    setAviso(`Troca feita: ${dele.nome} agora é seu!`);
    setMeu(-1); setAlvo(null); setExtra(0);
  };

  const item = (j: J | null, marcado: boolean, escolher: () => void, i: number) =>
    j && (
      <button key={i} onClick={escolher}
        className={`rounded-xl p-3 text-left ${marcado ? "bg-yellow-300 font-bold" : "bg-white shadow"}`}>
        {j.nota} {j.pos} {j.nome}
      </button>
    );

  return (
    <div className="space-y-3">
      <h2 className="text-3xl font-bold">Negociação</h2>
      <p>1. Toque no seu jogador. 2. Toque no jogador que você quer. 3. Faça a proposta.</p>
      <b className="block">Seu time (R$ {eu.grana})</b>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {eu.vagas.map((j, i) => item(j, meu === i, () => setMeu(i), i))}
      </div>
      {times.slice(1).map((t, k) => (
        <div key={t.nome}>
          <b className="block">{t.nome} (R$ {t.grana})</b>
          <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
            {t.vagas.map((j, i) => item(j, alvo?.[0] === k + 1 && alvo[1] === i, () => setAlvo([k + 1, i]), i))}
          </div>
        </div>
      ))}
      <div className="sticky bottom-0 space-y-2 rounded-2xl bg-indigo-50 p-3">
        <label className="block">
          Dinheiro junto na proposta: R$ {Math.min(extra, eu.grana)}
          <input type="range" min={0} max={eu.grana} value={extra} onChange={(e) => setExtra(+e.target.value)} className="w-full" />
        </label>
        {aviso && <p className="font-bold">{aviso}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button onClick={propor} className="rounded-2xl bg-indigo-700 p-4 font-bold !text-white">Propor troca</button>
          <button onClick={seguir} className="rounded-2xl bg-green-700 p-4 font-bold !text-white">Ir para as 3 rodadas</button>
        </div>
      </div>
    </div>
  );
}
