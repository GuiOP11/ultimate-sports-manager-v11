import { useEffect, useRef, useState } from "react";
import type { EmCampo } from "@/game/Partida";

const W = 960, H = 540;
type P = EmCampo & { lado: number; x0: number; y0: number; px: number; py: number; passo: number };

export function Transmissao({ casa, fora, nomes, onFim }: {
  casa: EmCampo[]; fora: EmCampo[]; nomes: [string, string]; onFim: (g: [number, number]) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const vel = useRef(1);
  const fim = useRef(onFim);
  fim.current = onFim;
  const [v, setV] = useState(1);
  const [info, setInfo] = useState({ g: [0, 0] as [number, number], min: 0, lance: "Começa o jogo" });

  useEffect(() => {
    const c = ref.current!.getContext("2d")!;
    const criar = (t: EmCampo[], lado: number): P[] => t.map((j) => {
      const x = 4 + (100 - j.y) * 0.6, y = j.x * 0.68;
      const x0 = lado ? 105 - x : x, y0 = lado ? 68 - y : y;
      return { ...j, lado, x0, y0, px: x0, py: y0, passo: 0 };
    });
    const todos = [...criar(casa, 0), ...criar(fora, 1)];
    const bola = { x: 52.5, y: 34, z: 0 };
    let dono = todos[10]!, voo: null | { x: number; y: number; t: number; d: number; fim: () => void; alto: number } = null;
    let espera = 1, min = 0, cam = 52.5, festa = 0, antes = performance.now(), id = 0, acabou = false;
    const g: [number, number] = [0, 0];
    let lance = "Começa o jogo";
    const publicar = () => setInfo({ g: [...g], min: Math.floor(min), lance });
    const narrar = (s: string) => { lance = s; publicar(); };

    // projeção de câmera de TV: o fundo do campo fica menor que a frente
    const proj = (x: number, y: number) => {
      const s = 0.68 + 0.42 * (y / 68);
      return { x: W / 2 + (x - cam) * 12 * s, y: 130 + (y / 68) * 300 + (y / 68) ** 2 * 80, s };
    };
    const chutar = (x: number, y: number, d: number, alto: number, fim: () => void) => {
      voo = { x, y, t: 0, d, alto, fim };
    };
    const sair = (lado: number) => { dono = todos[lado * 11 + 10]!; bola.x = 52.5; bola.y = 34; todos.forEach((p) => { p.px = p.x0; p.py = p.y0; }); };

    const decidir = () => {
      const lado = dono.lado, gol = lado ? 0 : 105, rival = todos.filter((p) => p.lado !== lado);
      if (Math.abs(gol - dono.px) < 24 && Math.random() < 0.55) {
        const goleiro = rival[0]!, autor = dono;
        const marcou = Math.random() < Math.max(0.08, 0.24 + (autor.nota - goleiro.nota) / 80);
        narrar(`Chute de ${autor.nome}!`);
        chutar(gol, marcou ? 31 + Math.random() * 6 : goleiro.py, 0.6, 2, () => {
          if (marcou) { g[lado]!++; festa = 2.5; narrar(`GOL de ${autor.nome}!`); }
          else { dono = goleiro; narrar(`Defende ${goleiro.nome}`); }
        });
        return;
      }
      const opcoes = todos.filter((p) => p.lado === lado && p !== dono && Math.hypot(p.px - dono.px, p.py - dono.py) < 34);
      const frente = opcoes.filter((p) => (lado ? p.px < dono.px : p.px > dono.px));
      const lista = frente.length && Math.random() < 0.7 ? frente : opcoes;
      const alvo = lista[Math.floor(Math.random() * lista.length)] ?? dono;
      const ladrao = rival.reduce((a, b) => (Math.hypot(a.px - alvo.px, a.py - alvo.py) < Math.hypot(b.px - alvo.px, b.py - alvo.py) ? a : b));
      const erra = Math.random() < Math.max(0.05, 0.22 + (ladrao.nota - dono.nota) / 100);
      const rec = erra ? ladrao : alvo, longe = Math.hypot(rec.px - bola.x, rec.py - bola.y);
      chutar(rec.px, rec.py, 0.25 + longe / 45, longe > 24 ? 5 : 0.3, () => {
        dono = rec;
        narrar(erra ? `Desarme de ${rec.nome}` : `${rec.nome} com a bola`);
      });
    };

    const mover = (dt: number) => {
      if (festa > 0) { festa -= dt; if (festa <= 0) sair(g[0] + g[1] ? 1 - dono.lado : 0); return; }
      min = Math.min(90, min + dt);
      todos.forEach((p, i) => {
        const goleiro = i % 11 === 0;
        let ax = p.x0 + (bola.x - 52.5) * (goleiro ? 0.08 : 0.55);
        let ay = p.y0 + (bola.y - p.y0) * (goleiro ? 0.25 : 0.18);
        if (p === dono) { ax = p.px + (p.lado ? -8 : 8); ay = p.py; }
        else if (p.lado !== dono.lado && !goleiro && Math.hypot(p.px - bola.x, p.py - bola.y) < 12) { ax = bola.x; ay = bola.y; }
        const dx = Math.max(2, Math.min(103, ax)) - p.px, dy = ay - p.py, d = Math.hypot(dx, dy);
        if (d > 0.5) { const s = Math.min(d, (3 + p.nota / 25) * dt); p.px += (dx / d) * s; p.py += (dy / d) * s; p.passo += s * 2.2; }
      });
      if (voo) {
        voo.t += dt;
        const k = Math.min(1, dt / Math.max(dt, voo.d - voo.t + dt));
        bola.x += (voo.x - bola.x) * k; bola.y += (voo.y - bola.y) * k;
        bola.z = Math.sin(Math.PI * Math.min(1, voo.t / voo.d)) * voo.alto;
        if (voo.t >= voo.d) { const f = voo.fim; voo = null; bola.z = 0; espera = 0.4 + Math.random() * 0.8; f(); }
      } else {
        bola.x = dono.px + (dono.lado ? -1 : 1); bola.y = dono.py;
        if ((espera -= dt) <= 0) decidir();
      }
    };

    const linha = (pts: [number, number][], cor: string, preencher = false) => {
      c.beginPath();
      pts.forEach(([x, y], i) => { const q = proj(x, y); if (i) c.lineTo(q.x, q.y); else c.moveTo(q.x, q.y); });
      if (preencher) { c.fillStyle = cor; c.fill(); } else { c.strokeStyle = cor; c.lineWidth = 2; c.stroke(); }
    };
    const ret = (x: number, y: number, w: number, h: number) => linha([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]], "#ffffffcc");
    const oval = (x: number, y: number, rx: number, ry: number, cor: string) => { c.fillStyle = cor; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); };
    const traco = (x: number, y: number, a: number, b: number, l: number, cor: string) => { c.strokeStyle = cor; c.lineWidth = l; c.lineCap = "round"; c.beginPath(); c.moveTo(x, y); c.lineTo(a, b); c.stroke(); };

    const desenhar = (t: number) => {
      c.fillStyle = "#141b2d"; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 1100; i++) { // torcida
        const x = ((i * 53 - cam * 5) % W + W) % W, y = 18 + ((i * 37) % 88) + (festa > 0 ? Math.sin(t / 90 + i) * 4 : 0);
        oval(x, y, 3, 4, ["#e5e7eb", "#64748b", "#dc2626", "#2563eb", "#eab308"][i % 5]!);
      }
      c.fillStyle = "#0f766e"; c.fillRect(0, 108, W, 20);
      linha([[-8, -2], [113, -2], [113, 72], [-8, 72]], "#256b33", true);
      for (let i = 0; i < 14; i++) linha([[i * 7.5, 0], [(i + 1) * 7.5, 0], [(i + 1) * 7.5, 68], [i * 7.5, 68]], i % 2 ? "#2f8a42" : "#369a4b", true);
      ret(0, 0, 105, 68); ret(0, 13.8, 16.5, 40.4); ret(88.5, 13.8, 16.5, 40.4); ret(-2, 30.3, 2, 7.4); ret(105, 30.3, 2, 7.4);
      linha([[52.5, 0], [52.5, 68]], "#ffffffcc");
      linha(Array.from({ length: 41 }, (_, i) => [52.5 + Math.cos(i / 6.366) * 9, 34 + Math.sin(i / 6.366) * 9] as [number, number]), "#ffffffcc");
      [...todos].sort((a, b) => a.py - b.py).forEach((p) => {
        const q = proj(p.px, p.py), s = q.s * 1.15, gira = Math.sin(p.passo) * 7 * s;
        const camisa = todos.indexOf(p) % 11 === 0 ? "#facc15" : p.lado ? "#dc2626" : "#1d4ed8";
        oval(q.x, q.y, 10 * s, 4 * s, "#0005");
        traco(q.x - 2 * s, q.y - 14 * s, q.x - 3 * s + gira, q.y - s, 4 * s, "#f1f5f9");
        traco(q.x + 2 * s, q.y - 14 * s, q.x + 3 * s - gira, q.y - s, 4 * s, "#f1f5f9");
        traco(q.x, q.y - 28 * s, q.x, q.y - 16 * s, 11 * s, camisa);
        traco(q.x - 5 * s, q.y - 27 * s, q.x - 9 * s - gira / 2, q.y - 18 * s, 3 * s, camisa);
        traco(q.x + 5 * s, q.y - 27 * s, q.x + 9 * s + gira / 2, q.y - 18 * s, 3 * s, camisa);
        oval(q.x, q.y - 37 * s, 5 * s, 6 * s, "#b98563");
        if (p === dono) {
          c.font = "bold 14px sans-serif"; c.textAlign = "center";
          const l = c.measureText(p.nome).width + 14;
          c.fillStyle = "#000b"; c.fillRect(q.x - l / 2, q.y - 66 * s, l, 20);
          c.fillStyle = "#fff"; c.fillText(p.nome, q.x, q.y - 66 * s + 15);
        }
      });
      const b = proj(bola.x, bola.y);
      oval(b.x, b.y, 5 * b.s, 2 * b.s, "#0006");
      oval(b.x, b.y - (4 + bola.z * 9) * b.s, 4.5 * b.s, 4.5 * b.s, "#fff");
      if (festa > 0) { c.fillStyle = "#000a"; c.fillRect(0, 230, W, 90); c.fillStyle = "#fde047"; c.font = "900 64px sans-serif"; c.textAlign = "center"; c.fillText("GOOOL!", W / 2, 298); }
    };

    const loop = (agora: number) => {
      const dt = Math.min((agora - antes) / 1000, 0.05);
      antes = agora;
      // 1x ≈ 90 segundos de jogo
      for (let i = 0; i < vel.current && min < 90; i++) mover(dt);
      cam += (Math.max(30, Math.min(75, bola.x)) - cam) * Math.min(1, dt * 2 * vel.current);
      desenhar(agora);
      if (min >= 90 && !acabou) { acabou = true; narrar("Fim de jogo"); fim.current([...g]); }
      if (Math.floor(min) !== Math.floor(min - dt)) publicar();
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="space-y-2 text-center">
      <div className="flex justify-center gap-2">
        {[1, 2, 4].map((n) => (
          <button key={n} onClick={() => { vel.current = n; setV(n); }}
            className={`rounded-full px-5 py-2 font-bold ${v === n ? "bg-green-800 !text-white" : "bg-slate-100"}`}>{n}x</button>
        ))}
      </div>
      <p className="text-3xl font-black">{nomes[0]} {info.g[0]} - {info.g[1]} {nomes[1]}</p>
      <p>{info.min}′ · {info.lance}</p>
      <canvas ref={ref} width={W} height={H} className="w-full rounded-2xl shadow-xl" />
    </div>
  );
}
