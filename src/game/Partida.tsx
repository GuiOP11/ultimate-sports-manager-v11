import { useEffect, useRef, useState } from "react";
import { Velocidade, TEMPOS, relogio, type Vel } from "@/game/Velocidade";

export type EmCampo = { nome: string; nota: number; x: number; y: number };

export function Partida({ casa, fora, quadra = false, auto = false, nomes = ["Você", "Bot"], onFim }: {
  casa: EmCampo[]; fora: EmCampo[]; quadra?: boolean; auto?: boolean;
  nomes?: [string, string]; onFim?: (gols: [number, number]) => void;
}) {
  const fim = useRef(onFim);
  fim.current = onFim;
  const ref = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const toque = useRef<{ x: number; y: number } | null>(null);
  const [placar, setPlacar] = useState<[number, number]>([0, 0]);
  const [tempo, setTempo] = useState(0);
  const [veloc, setVeloc] = useState<Vel | null>(null);

  useEffect(() => {
    if (!veloc) return;
    const c = ref.current!.getContext("2d")!;
    const passos = auto ? veloc : 1; // só acelera o movimento quando é IA contra IA
    const criar = (t: EmCampo[], lado: number) =>
      t.map((j) => {
        const bx = lado === 0 ? 30 + (100 - j.y) * 4.6 : 770 - (100 - j.y) * 4.6;
        const by = j.x * 5;
        return { ...j, lado, bx, by, x: bx, y: by, espera: 0, gol: j.y > 85 };
      });
    const todos = [...criar(casa, 0), ...criar(fora, 1)];
    const bola = { x: 400, y: 250, vx: 0, vy: 0 };
    let gols: [number, number] = [0, 0], resta: number = TEMPOS[veloc], antes = performance.now(), id = 0;

    const reiniciar = () => {
      Object.assign(bola, { x: 400, y: 250, vx: 0, vy: 0 });
      todos.forEach((p) => { p.x = p.bx; p.y = p.by; });
    };
    const chutar = (p: (typeof todos)[number], dx: number, dy: number, forca: number) => {
      const d = Math.hypot(dx, dy) || 1;
      bola.vx = (dx / d) * forca;
      bola.vy = (dy / d) * forca;
      p.espera = 0.4;
    };

    const loop = (agora: number) => {
      const dt = Math.min((agora - antes) / 1000, 0.05);
      antes = agora;
      if (resta > 0) {
        resta -= dt;
        if (resta <= 0) fim.current?.(gols);
        let perto: typeof todos = [];
        for (let passo = 0; passo < passos; passo++) {
        perto = [0, 1].map((l) =>
          todos.filter((p) => p.lado === l && !p.gol).reduce((a, b) =>
            Math.hypot(a.x - bola.x, a.y - bola.y) < Math.hypot(b.x - bola.x, b.y - bola.y) ? a : b));
        const k = keys.current;
        let ix = +(k.has("arrowright") || k.has("d")) - +(k.has("arrowleft") || k.has("a"));
        let iy = +(k.has("arrowdown") || k.has("s")) - +(k.has("arrowup") || k.has("w"));
        if (toque.current) {
          ix = toque.current.x - perto[0]!.x;
          iy = toque.current.y - perto[0]!.y;
        }
        for (const p of todos) {
          p.espera -= dt;
          const vel = 40 + p.nota * 0.5;
          let dx = 0, dy = 0;
          if (!auto && p === perto[0]) { dx = ix; dy = iy; }
          else {
            let ax = p.bx + (bola.x - 400) * 0.45, ay = p.by + (bola.y - 250) * 0.25;
            if (p.gol) { ax = p.bx; ay = Math.max(200, Math.min(300, bola.y)); }
            if (p === perto[1] || (auto && p === perto[0])) { ax = bola.x; ay = bola.y; }
            dx = ax - p.x; dy = ay - p.y;
          }
          const d = Math.hypot(dx, dy);
          if (d > 2) {
            const v = !auto && p === perto[0] ? vel * 1.15 : vel * 0.85;
            p.x += (dx / d) * v * dt;
            p.y += (dy / d) * v * dt;
          }
          if (p.espera <= 0 && Math.hypot(p.x - bola.x, p.y - bola.y) < 15) {
            const alvo = p.lado === 0 ? 800 : 0;
            if (!auto && p === perto[0]) {
              const passe = k.has(" ");
              if (passe) chutar(p, alvo - p.x, 250 - p.y, 430);
              else chutar(p, ix || alvo - p.x, ix || iy ? iy : 250 - p.y, 180);
              if (!passe) p.espera = 0.15;
            } else {
              const chute = p.gol || Math.abs(alvo - p.x) < 260;
              chutar(p, alvo - p.x, 250 - p.y + (Math.random() - 0.5) * (260 - p.nota),
                chute ? 400 : 220);
            }
          }
        }
        bola.x += bola.vx * dt;
        bola.y += bola.vy * dt;
        bola.vx *= 1 - 0.9 * dt;
        bola.vy *= 1 - 0.9 * dt;
        if (bola.y < 8 || bola.y > 492) { bola.vy *= -1; bola.y = Math.max(8, Math.min(492, bola.y)); }
        if (bola.x < 12 || bola.x > 788) {
          if (bola.y > 190 && bola.y < 310) {
            gols = bola.x < 400 ? [gols[0], gols[1] + 1] : [gols[0] + 1, gols[1]];
            setPlacar(gols);
            reiniciar();
          } else { bola.vx *= -1; bola.x = Math.max(12, Math.min(788, bola.x)); }
        }
        }
        setTempo(Math.max(0, Math.ceil(resta)));

        c.fillStyle = quadra ? "#fed7aa" : "#bbf7d0"; c.fillRect(0, 0, 800, 500);
        c.strokeStyle = "#15803d"; c.lineWidth = 2;
        c.strokeRect(10, 6, 780, 488); c.strokeRect(0, 190, 10, 120); c.strokeRect(790, 190, 10, 120);
        c.beginPath(); c.moveTo(400, 6); c.lineTo(400, 494); c.stroke();
        c.beginPath(); c.arc(400, 250, 60, 0, 7); c.stroke();
        for (const p of todos) {
          c.fillStyle = p.lado === 0 ? "#2563eb" : "#dc2626";
          c.beginPath(); c.arc(p.x, p.y, 10, 0, 7); c.fill();
          if (p === perto[0]) {
            c.strokeStyle = "#0f172a"; c.beginPath(); c.arc(p.x, p.y, 15, 0, 7); c.stroke();
            c.fillStyle = "#0f172a"; c.font = "bold 18px sans-serif"; c.textAlign = "center"; c.fillText(p.nome, p.x, p.y - 20);
          }
        }
        c.fillStyle = "#0f172a"; c.beginPath(); c.arc(bola.x, bola.y, 6, 0, 7); c.fill();
      }
      id = requestAnimationFrame(loop);
    };

    const tecla = (e: KeyboardEvent) => {
      const t = e.key.toLowerCase();
      if (t.startsWith("arrow") || t === " ") e.preventDefault();
      if (e.type === "keydown") keys.current.add(t);
      else keys.current.delete(t);
    };
    window.addEventListener("keydown", tecla);
    window.addEventListener("keyup", tecla);
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("keyup", tecla);
    };
  }, [casa, fora, quadra, auto, veloc]);

  const apontar = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    toque.current = {
      x: ((e.clientX - r.left) / r.width) * 800,
      y: ((e.clientY - r.top) / r.height) * 500,
    };
  };

  if (!veloc) return <Velocidade escolher={setVeloc} />;

  return (
    <div className="space-y-3">
      <p className="text-center text-2xl font-bold">
        {nomes[0]} {placar[0]} x {placar[1]} {nomes[1]} <span className="text-base">({relogio(tempo || TEMPOS[veloc])})</span>
      </p>
      <canvas
        ref={ref} width={800} height={500} className="w-full touch-none rounded-lg"
        onPointerDown={apontar}
        onPointerMove={(e) => toque.current && apontar(e)}
        onPointerUp={() => (toque.current = null)}
        onPointerLeave={() => (toque.current = null)}
      />
      {!auto && <>
      <button
        className="w-full rounded-2xl bg-blue-600 p-6 text-3xl font-bold !text-white"
        onPointerDown={() => keys.current.add(" ")}
        onPointerUp={() => keys.current.delete(" ")}
      >
        CHUTAR
      </button>
      <p className="text-sm">Mover: setas ou WASD. No celular, arraste o dedo no campo.</p>
      </>}
    </div>
  );
}
