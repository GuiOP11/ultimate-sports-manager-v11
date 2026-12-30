import { useEffect, useRef, useState } from "react";
import { Velocidade, TEMPOS, relogio, type Vel } from "@/game/Velocidade";

// [profundidade (maior = mais perto da cesta no ataque), altura]
const POSICOES: Record<string, number[][]> = {
  "1-2-2": [[250, 215], [330, 90], [330, 340], [420, 140], [420, 290]],
  "2-1-2": [[260, 140], [260, 290], [340, 215], [420, 80], [420, 350]],
  "1-3-1": [[250, 215], [330, 70], [340, 215], [330, 360], [435, 215]],
  "3-2": [[270, 70], [250, 215], [270, 360], [420, 150], [420, 280]],
};

export function Basquete({ casa, fora, forma }: { casa: number; fora: number; forma: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const keys = useRef(new Set<string>());
  const [placar, setPlacar] = useState<[number, number]>([0, 0]);
  const [tempo, setTempo] = useState(0);
  const [veloc, setVeloc] = useState<Vel | null>(null);

  useEffect(() => {
    if (!veloc) return;
    const c = ref.current!.getContext("2d")!;
    const bases = [POSICOES[forma] ?? POSICOES["1-2-2"]!, POSICOES["1-2-2"]!];
    const todos = [0, 1].flatMap((lado) =>
      bases[lado]!.map(([x, y]) => ({ lado, x: lado ? 800 - x! : x!, y: y!, nota: lado ? fora : casa })));
    let dono = 0, resta: number = TEMPOS[veloc], espera = 0, antes = performance.now(), id = 0;
    let pontos: [number, number] = [0, 0];
    let voo: { t: number; x: number; y: number; cesta: boolean; vale: number; lado: number } | null = null;
    const aro = (lado: number) => ({ x: lado ? 40 : 760, y: 215 });
    const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);
    const arremessar = () => {
      const p = todos[dono]!, d = dist(p, aro(p.lado));
      const chance = Math.max(0.05, (p.nota - 30) / 70 - d / 700);
      voo = { t: 0, x: p.x, y: p.y, lado: p.lado, cesta: Math.random() < chance, vale: d > 190 ? 3 : 2 };
    };
    const maisPerto = (lado: number, alvo: { x: number; y: number }) =>
      todos.map((p, i) => ({ p, i })).filter((o) => o.p.lado === lado)
        .sort((a, b) => dist(a.p, alvo) - dist(b.p, alvo))[0]!.i;

    const loop = (agora: number) => {
      const dt = Math.min((agora - antes) / 1000, 0.05);
      antes = agora;
      if (resta > 0) {
        resta -= dt;
        espera -= dt;
        const k = keys.current;
        const eu = todos[dono]!.lado === 0 ? dono : maisPerto(0, todos[dono]!);
        todos.forEach((p, i) => {
          let dx = 0, dy = 0, v = 50 + p.nota * 0.7;
          if (i === eu) {
            dx = +(k.has("arrowright") || k.has("d")) - +(k.has("arrowleft") || k.has("a"));
            dy = +(k.has("arrowdown") || k.has("s")) - +(k.has("arrowup") || k.has("w"));
            v *= 1.2;
          } else {
            const ataque = todos[dono]!.lado === p.lado;
            const b = bases[p.lado]![i % 5]!;
            let ax = ataque ? (p.lado ? 500 - b[0]! : 300 + b[0]!) : (p.lado ? 1050 - b[0]! : b[0]! - 250);
            let ay = b[1]!;
            if (i === dono) { ax = aro(p.lado).x; ay = 215; }
            else if (!ataque && i === maisPerto(p.lado, todos[dono]!)) { ax = todos[dono]!.x; ay = todos[dono]!.y; v *= 0.8; }
            if (Math.hypot(ax - p.x, ay - p.y) > 4) { dx = ax - p.x; dy = ay - p.y; }
          }
          const n = Math.hypot(dx, dy) || 1;
          p.x = Math.max(12, Math.min(788, p.x + (dx / n) * v * dt));
          p.y = Math.max(12, Math.min(418, p.y + (dy / n) * v * dt));
        });
        if (voo) {
          voo.t += dt;
          if (voo.t >= 0.8) {
            if (voo.cesta) {
              pontos = voo.lado ? [pontos[0], pontos[1] + voo.vale] : [pontos[0] + voo.vale, pontos[1]];
              setPlacar(pontos);
            }
            dono = maisPerto(1 - voo.lado, aro(voo.lado));
            voo = null;
            espera = 0.8;
          }
        } else if (espera <= 0) {
          const p = todos[dono]!;
          if (p.lado === 0) {
            if (k.has(" ")) { arremessar(); k.delete(" "); }
            else if (k.has("e")) {
              dono = maisPerto(0, { x: 760, y: p.y < 215 ? 330 : 100 });
              k.delete("e"); espera = 0.3;
            }
            const marcador = todos[maisPerto(1, p)]!;
            if (dist(marcador, p) < 22 && Math.random() < dt * 0.6) { dono = maisPerto(1, p); espera = 1; }
          } else {
            if (dist(p, aro(1)) < 170 && Math.random() < dt * 2) arremessar();
            if (k.has(" ") && dist(todos[eu]!, p) < 30) {
              k.delete(" ");
              if (Math.random() < 0.4) { dono = eu; espera = 0.5; }
            }
          }
        }
        setTempo(Math.max(0, Math.ceil(resta)));
      }
      c.fillStyle = "#fde68a"; c.fillRect(0, 0, 800, 430);
      c.strokeStyle = "#92400e"; c.lineWidth = 3; c.strokeRect(6, 6, 788, 418);
      c.beginPath(); c.moveTo(400, 6); c.lineTo(400, 424); c.stroke();
      for (const l of [0, 1]) {
        const a = aro(l);
        c.beginPath(); c.arc(a.x, a.y, 190, -1.57, 1.57, a.x > 400); c.stroke();
        c.beginPath(); c.arc(a.x, a.y, 14, 0, 7); c.stroke();
      }
      todos.forEach((p) => {
        c.fillStyle = p.lado ? "#dc2626" : "#2563eb";
        c.beginPath(); c.arc(p.x, p.y, 13, 0, 7); c.fill();
      });
      const d = todos[dono]!;
      const t = voo ? voo.t / 0.8 : 0;
      const bx = voo ? voo.x + (aro(voo.lado).x - voo.x) * t : d.x + 14;
      const by = voo ? voo.y + (215 - voo.y) * t - Math.sin(t * Math.PI) * 80 : d.y;
      c.fillStyle = "#ea580c"; c.beginPath(); c.arc(bx, by, 8, 0, 7); c.fill();
      id = requestAnimationFrame(loop);
    };
    const tecla = (e: KeyboardEvent) => {
      const t = e.key.toLowerCase();
      if (t.startsWith("arrow") || t === " ") e.preventDefault();
      if (e.type === "keydown") keys.current.add(t); else keys.current.delete(t);
    };
    window.addEventListener("keydown", tecla);
    window.addEventListener("keyup", tecla);
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("keyup", tecla);
    };
  }, [casa, fora, forma, veloc]);

  const botao = (texto: string, tecla: string) => (
    <button className="rounded-2xl bg-blue-600 p-4 text-2xl font-bold !text-white"
      onPointerDown={() => keys.current.add(tecla)}
      onPointerUp={() => keys.current.delete(tecla)}
      onPointerLeave={() => keys.current.delete(tecla)}>
      {texto}
    </button>
  );

  if (!veloc) return <Velocidade escolher={setVeloc} />;

  return (
    <div className="space-y-3">
      <p className="text-center text-3xl font-bold">{placar[0]} x {placar[1]} ({relogio(tempo || TEMPOS[veloc])})</p>
      <canvas ref={ref} width={800} height={430} className="w-full rounded-lg" />
      <div className="grid grid-cols-3 gap-2">
        {botao("←", "a")}{botao("↑", "w")}{botao("→", "d")}
        {botao("Passar (E)", "e")}{botao("↓", "s")}{botao("Arremessar / roubar", " ")}
      </div>
    </div>
  );
}
