import { useEffect, useRef, useState } from "react";
import { Maximize2, Pause, Play, RotateCcw, Trophy, ZoomIn, ZoomOut } from "lucide-react";
import {
  createMatch,
  HEIGHT,
  kick,
  step,
  switchPlayer,
  WIDTH,
  type Club,
  type Match,
} from "./engine";
import { keyboardAction, joystickKeys } from "./controls";
export function MatchCanvas({
  home,
  away,
  formation,
  duration,
  lineup,
  spectator,
  onExit,
}: {
  home: Club;
  away: Club;
  formation: string;
  duration: number;
  lineup: string[];
  spectator: boolean;
  onExit: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    wrap = useRef<HTMLDivElement>(null),
    engine = useRef<Match>(createMatch(duration, formation, spectator, lineup)),
    keys = useRef(new Set<string>()),
    pausedRef = useRef(false),
    view = useRef({ zoom: 1, x: 0, y: 0 });
  const touchPointers = useRef(new Map<number, { x: number; y: number }>()),
    pinchDistance = useRef(0);
  const [hud, setHud] = useState({
    score: [0, 0],
    time: 0,
    event: "A bola está rolando!",
    finished: false,
    selected: lineup[9] ?? "",
    owner: "Seu time",
    shots: [0, 0],
    possession: 50,
  });
  const [stick, setStick] = useState({ x: 0, y: 0 });
  const stickPointer = useRef<number | null>(null);
  function releaseStick() {
    stickPointer.current = null;
    ["w", "a", "s", "d"].forEach((k) => keys.current.delete(k));
    setStick({ x: 0, y: 0 });
  }
  function moveStick(e: React.PointerEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    const scale = Math.min(1, 38 / (Math.hypot(dx, dy) || 1));
    const x = dx * scale,
      y = dy * scale;
    ["w", "a", "s", "d"].forEach((k) => keys.current.delete(k));
    joystickKeys(x, y).forEach((k) => keys.current.add(k));
    setStick({ x, y });
  }
  const [paused, setPaused] = useState(false);
  const [restart, setRestart] = useState(0);
  function pause() {
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
    keys.current.clear();
  }
  function reset() {
    engine.current = createMatch(duration, formation, spectator, lineup);
    pausedRef.current = false;
    setPaused(false);
    keys.current.clear();
    view.current = { zoom: 1, x: 0, y: 0 };
    setRestart((v) => v + 1);
  }
  const action = (kind: "pass" | "shot" | "switch") => {
    if (pausedRef.current) return;
    kind === "switch" ? switchPlayer(engine.current) : kick(engine.current, kind);
  };
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    let raf = 0,
      last = 0,
      lastHud = 0;
    function draw(m: Match) {
      if (!ctx) return;
      ctx.clearRect(0, 0, WIDTH, HEIGHT);
      ctx.save();
      ctx.translate(view.current.x, view.current.y);
      ctx.scale(view.current.zoom, view.current.zoom);
      ctx.fillStyle = "#163b2a";
      ctx.fillRect(0, 0, WIDTH, HEIGHT);
      for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? "#1c4932" : "#205039";
        ctx.fillRect(20 + i * 96, 20, 96, 560);
      }
      ctx.strokeStyle = "rgba(230,255,230,.48)";
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, 960, 560);
      ctx.beginPath();
      ctx.moveTo(500, 20);
      ctx.lineTo(500, 580);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(500, 300, 77, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#d9ebd7";
      ctx.beginPath();
      ctx.arc(500, 300, 3, 0, Math.PI * 2);
      ctx.fill();
      for (const x of [20, 825]) {
        ctx.strokeRect(x, 170, 155, 260);
        ctx.strokeRect(x === 20 ? 20 : 925, 235, 55, 130);
      }
      for (const x of [125, 875]) {
        ctx.beginPath();
        ctx.arc(x, 300, 3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,.6)";
      ctx.strokeRect(0, 245, 20, 110);
      ctx.strokeRect(980, 245, 20, 110);
      ctx.strokeStyle = "rgba(255,255,255,.15)";
      for (let y = 245; y <= 355; y += 10) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(20, y);
        ctx.moveTo(980, y);
        ctx.lineTo(1000, y);
        ctx.stroke();
      }
      m.players.forEach((p) => {
        if (!ctx) return;
        ctx.fillStyle = "rgba(0,0,0,.22)";
        ctx.beginPath();
        ctx.ellipse(p.x + 2, p.y + 5, 13, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        if (p.id === m.selected && !spectator) {
          ctx.strokeStyle = home.color;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 19, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = home.color;
          ctx.beginPath();
          ctx.moveTo(p.x - 5, p.y - 29);
          ctx.lineTo(p.x + 5, p.y - 29);
          ctx.lineTo(p.x, p.y - 23);
          ctx.fill();
        }
        ctx.fillStyle = p.number === 1 ? "#f2bd59" : p.team === 0 ? home.color : away.color;
        ctx.strokeStyle = "rgba(0,0,0,.4)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#132019";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(String(p.number), p.x, p.y + 3.5);
        if (p.id === m.selected) {
          ctx.font = "11px sans-serif";
          ctx.fillStyle = "#fff";
          ctx.fillText(p.name, p.x, p.y + 33);
        }
      });
      ctx.fillStyle = "rgba(0,0,0,.25)";
      ctx.beginPath();
      ctx.ellipse(m.ball.x + 2, m.ball.y + 4, 7, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(m.ball.x, m.ball.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#222";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#222";
      ctx.beginPath();
      ctx.arc(m.ball.x, m.ball.y, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(5,15,11,.75)";
      ctx.fillRect(825, 490, 150, 90);
      ctx.strokeStyle = "rgba(255,255,255,.35)";
      ctx.lineWidth = 1;
      ctx.strokeRect(830, 495, 140, 80);
      ctx.beginPath();
      ctx.moveTo(900, 495);
      ctx.lineTo(900, 575);
      ctx.stroke();
      m.players.forEach((p) => {
        if (!ctx) return;
        ctx.fillStyle = p.team === 0 ? home.color : away.color;
        ctx.beginPath();
        ctx.arc(830 + p.x * 0.14, 495 + p.y * 0.133, 2, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(830 + m.ball.x * 0.14, 495 + m.ball.y * 0.133, 2, 0, Math.PI * 2);
      ctx.fill();
    }
    function loop(now: number) {
      const m = engine.current;
      const dt = last ? Math.min((now - last) / 1000, 0.04) : 0;
      last = now;
      if (!pausedRef.current) step(m, dt, keys.current);
      draw(m);
      if (now - lastHud > 100) {
        lastHud = now;
        const total = m.possession[0] + m.possession[1];
        setHud({
          score: [...m.score],
          time: m.elapsed,
          event: m.eventTime > 0 ? m.event : "",
          finished: m.finished,
          selected: m.players[m.selected]?.name ?? "",
          owner:
            m.owner === null
              ? "Bola livre"
              : m.players[m.owner]?.team === 0
                ? "Seu time"
                : "Adversário",
          shots: [...m.shots],
          possession: total ? Math.round((m.possession[0] / total) * 100) : 50,
        });
      }
      raf = requestAnimationFrame(loop);
    }
    const down = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        [
          " ",
          "arrowup",
          "arrowdown",
          "arrowleft",
          "arrowright",
          "w",
          "a",
          "s",
          "d",
          "q",
          "e",
          "shift",
          "escape",
        ].includes(k)
      )
        e.preventDefault();
      if (k === "escape" && !e.repeat) {
        pause();
        return;
      }
      if (pausedRef.current) return;
      keys.current.add(k);
      if (!e.repeat) {
        const kind = keyboardAction(k);
        if (kind) action(kind);
      }
    };
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase());
    const blur = () => {
      keys.current.clear();
      if (!engine.current.finished) {
        pausedRef.current = true;
        setPaused(true);
      }
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = c.getBoundingClientRect(),
        px = ((e.clientX - r.left) / r.width) * WIDTH,
        py = ((e.clientY - r.top) / r.height) * HEIGHT;
      const v = view.current,
        dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      const next = Math.max(1, Math.min(2, v.zoom * Math.exp(-dy * 0.0015))),
        ratio = next / v.zoom;
      v.x = px - (px - v.x) * ratio;
      v.y = py - (py - v.y) * ratio;
      v.zoom = next;
      v.x = Math.min(0, Math.max(WIDTH * (1 - next), v.x));
      v.y = Math.min(0, Math.max(HEIGHT * (1 - next), v.y));
    };
    c.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      c.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [restart, home, away, spectator]);
  function zoom(f: number) {
    const v = view.current,
      next = Math.max(1, Math.min(2, v.zoom * f)),
      k = next / v.zoom;
    v.x = WIDTH / 2 - (WIDTH / 2 - v.x) * k;
    v.y = HEIGHT / 2 - (HEIGHT / 2 - v.y) * k;
    v.zoom = next;
  }
  const scoreHome = hud.score[0] ?? 0,
    scoreAway = hud.score[1] ?? 0;
  return (
    <div className="match-view">
      <div className="section-heading">
        <div>
          <span className="eyebrow">AMISTOSO · FUTEBOL 11 × 11</span>
          <h1>{spectator ? "Na área técnica" : "É hora de entrar em campo."}</h1>
        </div>
        <button className="secondary-button" onClick={pause}>
          <Pause size={16} />
          Pausar
        </button>
      </div>
      <div className="match-scorebar">
        <span style={{ color: home.color }}>{home.name}</span>
        <div className="score">
          <b>{scoreHome}</b>
          <span>:</span>
          <b>{scoreAway}</b>
        </div>
        <span style={{ color: away.color }}>{away.name}</span>
        <div className="match-clock" aria-label="Cronômetro" data-testid="match-clock">
          {String(Math.floor(hud.time / 60)).padStart(2, "0")}:
          {String(Math.floor(hud.time % 60)).padStart(2, "0")}
        </div>
      </div>
      <div className="pitch-wrap" ref={wrap}>
        <canvas
          ref={canvas}
          width={WIDTH}
          height={HEIGHT}
          aria-label="Campo de futebol com 22 atletas"
          onPointerDown={(e) => {
            if (e.pointerType !== "touch") return;
            e.currentTarget.setPointerCapture(e.pointerId);
            touchPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
            const points = [...touchPointers.current.values()];
            if (points.length === 2 && points[0] && points[1])
              pinchDistance.current = Math.hypot(
                points[0].x - points[1].x,
                points[0].y - points[1].y,
              );
          }}
          onPointerUp={(e) => {
            touchPointers.current.delete(e.pointerId);
            pinchDistance.current = 0;
          }}
          onPointerCancel={(e) => {
            touchPointers.current.delete(e.pointerId);
            pinchDistance.current = 0;
          }}
          onPointerMove={(e) => {
            if (e.pointerType === "touch") {
              if (!touchPointers.current.has(e.pointerId)) return;
              touchPointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
              const points = [...touchPointers.current.values()];
              const a = points[0],
                b = points[1];
              if (a && b) {
                const distance = Math.hypot(a.x - b.x, a.y - b.y);
                if (pinchDistance.current > 0) {
                  const r = e.currentTarget.getBoundingClientRect(),
                    v = view.current,
                    px = (((a.x + b.x) / 2 - r.left) / r.width) * WIDTH,
                    py = (((a.y + b.y) / 2 - r.top) / r.height) * HEIGHT,
                    next = Math.max(1, Math.min(2, (v.zoom * distance) / pinchDistance.current)),
                    ratio = next / v.zoom;
                  v.x = Math.min(0, Math.max(WIDTH * (1 - next), px - (px - v.x) * ratio));
                  v.y = Math.min(0, Math.max(HEIGHT * (1 - next), py - (py - v.y) * ratio));
                  v.zoom = next;
                }
                pinchDistance.current = distance;
              }
              return;
            }
            if (e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect(),
              v = view.current;
            engine.current.aim = {
              x: (((e.clientX - r.left) / r.width) * WIDTH - v.x) / v.zoom,
              y: (((e.clientY - r.top) / r.height) * HEIGHT - v.y) / v.zoom,
            };
          }}
          onPointerLeave={() => {
            engine.current.aim = null;
          }}
        />
        <div className="zoom-controls">
          <button aria-label="Aumentar campo" onClick={() => zoom(1.15)}>
            <ZoomIn size={16} />
          </button>
          <button aria-label="Diminuir campo" onClick={() => zoom(1 / 1.15)}>
            <ZoomOut size={16} />
          </button>
          <button
            aria-label="Restaurar campo"
            onClick={() => {
              view.current = { zoom: 1, x: 0, y: 0 };
            }}
          >
            <Maximize2 size={16} />
          </button>
        </div>
        {hud.event && !hud.finished && (
          <div className="match-event" aria-live="polite">
            {hud.event}
          </div>
        )}
        {(paused || hud.finished) && (
          <div className="match-overlay">
            <div>
              {hud.finished ? <Trophy size={38} /> : <Pause size={32} />}
              <span className="eyebrow">
                {hud.finished ? "APITO FINAL" : "TEMPO PARA RESPIRAR"}
              </span>
              <h2>
                {hud.finished
                  ? scoreHome > scoreAway
                    ? "Vitória do seu time!"
                    : scoreHome === scoreAway
                      ? "Tudo igual!"
                      : "O próximo jogo é seu."
                  : "Partida pausada"}
              </h2>
              {hud.finished ? (
                <>
                  <div className="result-score">
                    {scoreHome} — {scoreAway}
                  </div>
                  <p>
                    Finalizações: {hud.shots[0]} × {hud.shots[1]}
                    <br />
                    Posse de bola: {hud.possession}% × {100 - hud.possession}%
                  </p>
                  <small>Amistoso concluído · Sem progresso salvo nesta alpha</small>
                </>
              ) : (
                <p>Ajuste sua estratégia e volte ao jogo.</p>
              )}
              <div className="overlay-actions">
                {!hud.finished && (
                  <button className="primary-button" onClick={pause}>
                    <Play size={16} />
                    Continuar partida
                  </button>
                )}
                <button className="secondary-button" onClick={reset}>
                  <RotateCcw size={16} />
                  {hud.finished ? "Jogar novamente" : "Reiniciar"}
                </button>
                <button className="text-link" onClick={onExit}>
                  Voltar à seleção
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="match-status">
        <span>
          <i className="live-dot" />
          {spectator ? "Modo treinador" : hud.selected}
        </span>
        <span>Posse: {hud.owner}</span>
        <span>Seu time ataca para a direita →</span>
      </div>
      {!spectator && (
        <div className="touch-controls">
          <div
            className="virtual-stick"
            role="group"
            aria-label="Analógico para andar"
            data-testid="joystick"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              stickPointer.current = e.pointerId;
              moveStick(e);
            }}
            onPointerMove={(e) => {
              if (stickPointer.current === e.pointerId) moveStick(e);
            }}
            onPointerUp={releaseStick}
            onPointerCancel={releaseStick}
            onLostPointerCapture={releaseStick}
          >
            <span style={{ transform: `translate(${stick.x}px, ${stick.y}px)` }} />
            <small>ANDAR</small>
          </div>
          <div className="action-pad">
            <button onClick={() => action("pass")}>Passe</button>
            <button onClick={() => action("shot")}>Chute</button>
            <button onClick={() => action("switch")}>Trocar</button>
            <button
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                keys.current.add("shift");
              }}
              onPointerUp={() => keys.current.delete("shift")}
              onPointerCancel={() => keys.current.delete("shift")}
            >
              Correr
            </button>
          </div>
        </div>
      )}
      <div className="controls-legend">
        <span>
          <kbd>W A S D</kbd> Movimentar
        </span>
        <span>
          <kbd>SHIFT</kbd> Correr
        </span>
        <span>
          <kbd>E</kbd> Passar
        </span>
        <span>
          <kbd>ESPAÇO</kbd> Chutar
        </span>
        <span>
          <kbd>Q</kbd> Trocar
        </span>
        <span>
          <kbd>ESC</kbd> Pausar
        </span>
      </div>
      <p className="match-tip">
        No celular: arraste o analógico para andar, segure Correr e toque em Passe ou Chute. No PC:
        mire com o mouse antes de chutar. Sem apontar, a finalização vai em direção ao gol.
      </p>
    </div>
  );
}
