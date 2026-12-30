import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Gamepad2, Shield, Shirt, Users, Eye } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { clubs, formationPositions, names, positions } from "@/game/engine";
import { MatchCanvas } from "@/game/MatchCanvas";
export const Route = createFileRoute("/jogar")({
  head: () => ({
    meta: [
      { title: "Jogar futebol — Ultimate Sports Manager" },
      {
        name: "description",
        content:
          "Escolha seu clube, monte a escalação e jogue futebol 11 contra 11 contra a inteligência artificial.",
      },
      { property: "og:title", content: "Jogar — Ultimate Sports Manager" },
      { property: "og:description", content: "Sua próxima partida começa aqui." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: PlayPage,
});
function PlayPage() {
  const [homeId, setHomeId] = useState("aurora"),
    [awayId, setAwayId] = useState("royal"),
    [formation, setFormation] = useState("4-3-3"),
    [duration, setDuration] = useState("180"),
    [spectator, setSpectator] = useState(false),
    [playing, setPlaying] = useState(false),
    [lineup, setLineup] = useState(names.slice(0, 11)),
    [selected, setSelected] = useState<number | null>(null);
  const home = clubs.find((c) => c.id === homeId) ?? clubs[0]!,
    away = clubs.find((c) => c.id === awayId) ?? clubs[1]!;
  function chooseHome(id: string) {
    setHomeId(id);
    if (id === awayId) setAwayId(clubs.find((c) => c.id !== id)?.id ?? "royal");
  }
  function swap(name: string) {
    if (selected === null) return;
    setLineup((prev) => prev.map((n, i) => (i === selected ? name : n)));
    setSelected(null);
  }
  if (playing)
    return (
      <MatchCanvas
        home={home}
        away={away}
        formation={formation}
        duration={Number(duration)}
        lineup={lineup}
        spectator={spectator}
        onExit={() => setPlaying(false)}
      />
    );
  return (
    <div className="play-page">
      <div className="page-heading">
        <div>
          <div className="eyebrow">AMISTOSO · FUTEBOL</div>
          <h1>
            Sua próxima vitória começa aqui<span>.</span>
          </h1>
          <p>Escolha as cores que vai defender e prepare seu onze inicial.</p>
        </div>
        <span className="available">
          <i />
          11 × 11 CONTRA A IA
        </span>
      </div>
      <div className="manager-mode-banner">
        <div>
          <b>Prefere atletas reais e resultados simulados?</b>
          <p>
            No modo Manager, você monta o time; overall, entrosamento e fase influenciam o
            resultado.
          </p>
        </div>
        <Link to="/manager" className="primary-button">
          Modo Manager
          <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="setup-steps">
        <span className="current">
          <b>01</b>Escolha seu clube
        </span>
        <ArrowRight size={15} />
        <span>
          <b>02</b>Monte seu time
        </span>
        <ArrowRight size={15} />
        <span>
          <b>03</b>Entre em campo
        </span>
      </div>
      <div className="section-heading">
        <h2>
          <Shield size={19} /> Qual é o seu time?
        </h2>
        <span className="subtle-label">CLUBES E ATLETAS ORIGINAIS</span>
      </div>
      <div className="team-grid">
        {clubs.map((c) => (
          <button
            key={c.id}
            className={"team-card " + (homeId === c.id ? "selected" : "")}
            onClick={() => chooseHome(c.id)}
          >
            <div className="team-crest" style={{ color: c.color, borderColor: c.color }}>
              {c.initials}
              <small>FC</small>
            </div>
            <h3>{c.name}</h3>
            <p>{c.city}</p>
            <span className="team-rating">
              {c.rating}
              <small>GERAL</small>
            </span>
            {homeId === c.id && (
              <span className="team-check">
                <Check size={14} />
              </span>
            )}
          </button>
        ))}
      </div>
      <div className="setup-grid">
        <section className="lineup-panel">
          <div className="panel-title">
            <h2>
              <Users size={18} /> Seu onze inicial
            </h2>
            <Select value={formation} onValueChange={setFormation}>
              <SelectTrigger className="formation-select" aria-label="Formação tática">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["4-3-3", "4-4-2", "3-5-2"].map((f) => (
                  <SelectItem key={f} value={f}>
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="formation-pitch">
            <div className="pitch-border" />
            <div className="pitch-center" />
            <div className="pitch-box" />
            {formationPositions(formation).map((p, i) => (
              <button
                className={"formation-player " + (selected === i ? "chosen" : "")}
                style={{ left: `${(p.y / 600) * 100}%`, bottom: `${(p.x / 550) * 100}%` }}
                key={i}
                onClick={() => setSelected(selected === i ? null : i)}
                aria-label={`Selecionar titular ${i + 1}: ${lineup[i]}`}
              >
                <span style={{ background: home.color }}>
                  <Shirt size={19} />
                  <b>{i + 1}</b>
                </span>
                <small>{lineup[i]}</small>
              </button>
            ))}
          </div>
          <div className="bench">
            <h4>
              {selected === null
                ? "BANCO DE RESERVAS"
                : "ESCOLHA UM RESERVA PARA SUBSTITUIR O TITULAR"}
            </h4>
            <div>
              {names
                .filter((n) => !lineup.includes(n))
                .map((n) => (
                  <button key={n} disabled={selected === null} onClick={() => swap(n)}>
                    <Shirt size={15} />
                    {n}
                    <ArrowUpRight size={13} />
                  </button>
                ))}
            </div>
            <p>Clique em um titular no campo e em um reserva para fazer a troca.</p>
          </div>
        </section>
        <section className="match-settings">
          <div className="panel-title">
            <h2>
              <Gamepad2 size={18} /> Prepare a partida
            </h2>
          </div>
          <div className="settings-content">
            <label>SEU ADVERSÁRIO</label>
            <Select value={awayId} onValueChange={setAwayId}>
              <SelectTrigger aria-label="Adversário">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {clubs
                  .filter((c) => c.id !== homeId)
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
            <label>DURAÇÃO REAL DA PARTIDA</label>
            <div className="segmented">
              {[
                { v: "60", label: "1 min" },
                { v: "180", label: "3 min" },
                { v: "300", label: "5 min" },
              ].map((d) => (
                <button
                  key={d.v}
                  className={duration === d.v ? "selected" : ""}
                  onClick={() => setDuration(d.v)}
                >
                  {d.label}
                </button>
              ))}
            </div>
            <label>COMO VOCÊ QUER JOGAR?</label>
            <button
              className={"mode-option " + (!spectator ? "selected" : "")}
              onClick={() => setSpectator(false)}
            >
              <Gamepad2 size={22} />
              <div>
                <b>Dentro de campo</b>
                <p>Controle seus atletas em tempo real.</p>
              </div>
              <span className="radio-circle" />
            </button>
            <button
              className={"mode-option " + (spectator ? "selected" : "")}
              onClick={() => setSpectator(true)}
            >
              <Eye size={22} />
              <div>
                <b>Na área técnica</b>
                <p>Monte a equipe e assista à IA jogar.</p>
              </div>
              <span className="radio-circle" />
            </button>
            <div className="match-preview">
              <span style={{ color: home.color }}>{home.short}</span>
              <b>VS</b>
              <span style={{ color: away.color }}>{away.short}</span>
            </div>
            <button
              className="primary-button start-button"
              onClick={() => {
                setPlaying(true);
                window.scrollTo({ top: 0, behavior: "instant" });
              }}
            >
              <Gamepad2 size={19} />
              Iniciar partida
              <ArrowUpRight size={19} />
            </button>
            <p className="settings-note">
              Amistoso local · Sem conexão com outros jogadores.
              <br />
              Progresso salvo estará disponível em uma próxima etapa.
            </p>
          </div>
        </section>
      </div>
      <div className="control-banner">
        <Gamepad2 size={25} />
        <div>
          <b>Você faz a jogada.</b>
          <p>
            WASD para mover · E para passar · Espaço para chutar · Q para trocar · Shift para correr
          </p>
        </div>
        <span className="small-tag">CONTROLES NO CELULAR INCLUÍDOS</span>
      </div>
    </div>
  );
}
