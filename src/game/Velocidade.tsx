export const TEMPOS = { 1: 180, 2: 120, 4: 60 } as const;
export type Vel = keyof typeof TEMPOS;

export const relogio = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export function Velocidade({ escolher }: { escolher: (v: Vel) => void }) {
  return (
    <div className="space-y-3 text-center">
      <p className="text-2xl font-bold">Escolha a velocidade da partida</p>
      {([1, 2, 4] as Vel[]).map((v) => (
        <button key={v} onClick={() => escolher(v)} className="w-full rounded-2xl bg-indigo-700 p-5 text-2xl font-bold !text-white">
          {v}x ({TEMPOS[v] / 60} {v === 4 ? "minuto" : "minutos"})
        </button>
      ))}
    </div>
  );
}
