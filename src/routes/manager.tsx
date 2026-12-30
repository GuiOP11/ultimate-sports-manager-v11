import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  Gamepad2,
  GitMerge,
  Info,
  RefreshCw,
  Shield,
  TrendingUp,
  Trophy,
  Users,
  X,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  realPlayers,
  clubLineup,
  slots,
  fitsSlot,
  teamMetrics,
  recentForm,
  simulateMatch,
  validLineup,
  type RealPlayer,
} from "@/game/manager";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
export const Route = createFileRoute("/manager")({
  head: () => ({
    meta: [
      { title: "Modo Manager — Atletas reais | Ultimate Sports Manager" },
      {
        name: "description",
        content:
          "Monte seu onze com atletas reais. Simule partidas com overall EA Sports FC, entrosamento e desempenho recente verificado.",
      },
      { property: "og:title", content: "Ultimate Sports Manager — Modo Manager" },
      {
        property: "og:description",
        content: "Overall não ganha sozinho. Entrosamento e fase também contam.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ManagerPage,
});
function ManagerPage() {
  const [lineup, setLineup] = useState<RealPlayer[]>(() => clubLineup("Real Madrid"));
  const [slot, setSlot] = useState<number | null>(null),
    [club, setClub] = useState("all"),
    [query, setQuery] = useState(""),
    [opponent, setOpponent] = useState("Manchester City");
  const [detail, setDetail] = useState<RealPlayer | null>(null),
    [result, setResult] = useState<ReturnType<typeof simulateMatch> | null>(null),
    [history, setHistory] = useState<{ score: [number, number]; opponent: string; id: number }[]>(
      [],
    );
  const metrics = teamMetrics(lineup),
    away = clubLineup(opponent),
    awayMetrics = teamMetrics(away);
  const pool = realPlayers.filter(
    (p) =>
      (club === "all" || p.club === club) && p.name.toLowerCase().includes(query.toLowerCase()),
  );
  function choose(p: RealPlayer) {
    if (slot === null) return;
    setLineup((prev) => prev.map((old, i) => (i === slot ? p : old)));
    setSlot(null);
    setResult(null);
  }
  function fill(name: string) {
    setLineup(clubLineup(name));
    setSlot(null);
    setResult(null);
  }
  function simulate() {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
    const r = simulateMatch(lineup, away, seed);
    setResult(r);
    setHistory((prev) => [{ score: r.score, opponent, id: seed }, ...prev].slice(0, 5));
  }
  return (
    <div className="manager-page">
      <div className="manager-mode-banner">
        <div>
          <b>Monte seu time com 100 créditos virtuais.</b>
          <p>Dispute o leilão e o torneio contra até 14 bots.</p>
        </div>
        <Link to="/leilao" className="primary-button">
          Abrir leilão <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="page-heading">
        <div>
          <span className="eyebrow">MODO MANAGER · SIMULAÇÃO AUTOMÁTICA</span>
          <h1>
            Talento ganha jogos. Entrosamento faz a diferença<span>.</span>
          </h1>
          <p>Atletas reais. Você escala; a simulação decide o que acontece em campo.</p>
        </div>
        <Link to="/jogar" className="secondary-button">
          <Gamepad2 size={16} />
          Controle direto
        </Link>
      </div>
      <div className="manager-data-notice">
        <Info size={19} />
        <p>
          <b>Catálogo inicial: 26 atletas · 2 clubes reais</b>
          <span>
            Clubes verificados em 30/12/2026. Overall de referências publicadas do FC 26; sem notas
            inventadas. Fase recente verificada para Mbappé e Vini Jr.; demais atletas ficam
            neutros, sem avaliação atual. Não há atualização automática.
          </span>
        </p>
        <span className="small-tag lime">FONTES VISÍVEIS</span>
      </div>
      <div className="manager-factor-grid">
        <Factor
          icon={<Shield size={19} />}
          title="Overall"
          value={metrics.overall}
          label="50% da força · referência FC 26"
        />
        <Factor
          icon={<GitMerge size={19} />}
          title="Entrosamento"
          value={metrics.chemistry}
          label="30% · convivência atual e passada"
        />
        <Factor
          icon={<TrendingUp size={19} />}
          title="Fase recente"
          value={metrics.form}
          label={`20% · ${metrics.knownForm}/11 com dados verificados`}
        />
      </div>
      <div className="manager-workspace">
        <section className="manager-squad">
          <div className="panel-title">
            <h2>
              <Users size={18} /> Seu onze · 4-3-3
            </h2>
            <span className="small-tag">{lineup.length}/11 TITULARES</span>
          </div>
          <div className="manager-presets">
            <span>Escalar elenco:</span>
            <button onClick={() => fill("Real Madrid")}>Real Madrid</button>
            <button onClick={() => fill("Manchester City")}>Manchester City</button>
          </div>
          <div className="squad-list">
            {slots.map((pos, i) => {
              const p = lineup[i];
              return (
                <button
                  key={i}
                  className={"squad-row " + (slot === i ? "editing" : "")}
                  onClick={() => setSlot(slot === i ? null : i)}
                  aria-label={`Trocar ${pos} ${p?.name ?? "vazio"}`}
                >
                  <span className="squad-position">{pos}</span>
                  {p && <img src={p.photo} alt={p.name} width={40} height={46} loading="lazy" />}
                  <span className="squad-player">
                    <b>{p?.name ?? "Escolher atleta"}</b>
                    <small>{p?.club}</small>
                  </span>
                  <b className="squad-ovr">{p?.overall ?? "—"}</b>
                  <RefreshCw size={13} />
                </button>
              );
            })}
          </div>
          <div className="manager-lineup-tip">
            Clique em um titular e escolha um substituto no catálogo. Cada atleta só pode aparecer
            uma vez na sua equipe.
          </div>
          <details className="manager-links">
            <summary>
              <GitMerge size={15} /> {metrics.links.length} vínculos de convivência confirmados
            </summary>
            <div>
              {metrics.links.map((l) => (
                <p key={l.a + l.b}>
                  <b>
                    {l.a} + {l.b}
                  </b>
                  <a href={l.source} target="_blank" rel="noreferrer">
                    {l.label} ↗
                  </a>
                </p>
              ))}
            </div>
          </details>
        </section>
        <section className="manager-catalog">
          <div className="panel-title">
            <h2>Catálogo de atletas reais</h2>
            <span className="small-tag">{pool.length} ATLETAS</span>
          </div>
          <div className="catalog-filters">
            <input
              aria-label="Buscar atleta"
              placeholder="Buscar atleta pelo nome…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <Select value={club} onValueChange={setClub}>
              <SelectTrigger aria-label="Filtrar clube">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os clubes</SelectItem>
                <SelectItem value="Real Madrid">Real Madrid</SelectItem>
                <SelectItem value="Manchester City">Manchester City</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {slot !== null ? (
            <div className="catalog-selection">
              <span>
                Escolha um atleta para <b>{slots[slot]}</b>
              </span>
              <button aria-label="Cancelar troca" onClick={() => setSlot(null)}>
                <X size={15} />
              </button>
            </div>
          ) : (
            <p className="catalog-hint">
              Selecione um titular à esquerda para trocar. Abra a ficha para conferir notas, foto e
              fontes.
            </p>
          )}
          <div className="real-player-grid">
            {pool.map((p, i) => {
              const selected = lineup.some((q) => q.id === p.id),
                eligible = slot !== null && fitsSlot(p, slots[slot] ?? "") && !selected,
                form = recentForm(p);
              return (
                <article className={"real-player-card " + (selected ? "in-lineup" : "")} key={p.id}>
                  <div className="real-player-photo">
                    <img
                      src={p.photo}
                      alt={`Foto real de ${p.name}`}
                      width={300}
                      height={340}
                      loading="lazy"
                    />
                    <span className="real-player-rating">
                      <b>{p.overall}</b>
                      <small>{p.ratingEdition}</small>
                    </span>
                    <span className="real-player-position">{p.position}</span>
                    {selected && (
                      <span className="in-squad">
                        <Check size={11} />
                        ESCALADO
                      </span>
                    )}
                  </div>
                  <div className="real-player-info">
                    <h3>{p.name}</h3>
                    <p>{p.club}</p>
                    <span className={form.known ? "form-label verified" : "form-label"}>
                      {form.known
                        ? `Fase verificada · ${Math.round(form.value)}/100`
                        : "Fase atual: sem dados"}
                    </span>
                    <div>
                      <button onClick={() => setDetail(p)}>Ficha e fontes</button>
                      {slot !== null && (
                        <button disabled={!eligible} onClick={() => choose(p)}>
                          {selected ? "Escalado" : eligible ? "Escalar" : "Outra posição"}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {pool.length === 0 && (
            <div className="catalog-empty">Nenhum atleta encontrado neste catálogo inicial.</div>
          )}
        </section>
      </div>
      <section className="manager-simulation">
        <div className="panel-title">
          <h2>
            <Trophy size={18} /> Simular amistoso
          </h2>
          <span className="small-tag lime">SEM CONTROLE MANUAL</span>
        </div>
        <div className="simulation-setup">
          <div>
            <label>ADVERSÁRIO</label>
            <Select
              value={opponent}
              onValueChange={(v) => {
                setOpponent(v);
                setResult(null);
              }}
            >
              <SelectTrigger aria-label="Adversário da simulação">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Manchester City">Manchester City</SelectItem>
                <SelectItem value="Real Madrid">Real Madrid</SelectItem>
              </SelectContent>
            </Select>
            <p>Elenco inicial do catálogo · não representa a escalação oficial do próximo jogo.</p>
          </div>
          <div className="simulation-comparison">
            <span>
              Seu onze <b>{metrics.quality.toFixed(1)}</b>
            </span>
            <span>FORÇA DO MODELO</span>
            <span>
              {opponent} <b>{awayMetrics.quality.toFixed(1)}</b>
            </span>
          </div>
          <button
            className="primary-button"
            disabled={!validLineup(lineup) || !validLineup(away)}
            onClick={simulate}
          >
            Simular partida <ArrowUpRight size={17} />
          </button>
        </div>
        <p className="simulation-rule">
          Modelo probabilístico: 50% overall + 30% entrosamento + 20% fase. A força altera as
          chances de gol, não define o vencedor. Times mais fortes podem perder; empates também
          acontecem. Dados ausentes de fase são neutros. A simulação é matemática, não uma previsão
          do futebol real.
        </p>
        {result && (
          <div className="simulation-result" aria-live="polite">
            <span className="eyebrow">APITO FINAL · 90 MINUTOS SIMULADOS</span>
            <div className="simulation-score">
              <span>Seu onze</span>
              <b>
                {result.score[0]} <i>:</i> {result.score[1]}
              </b>
              <span>{opponent}</span>
            </div>
            <h2>
              {result.score[0] > result.score[1]
                ? "Vitória do seu onze!"
                : result.score[0] === result.score[1]
                  ? "Equilíbrio em campo."
                  : "O adversário levou a melhor."}
            </h2>
            <p>
              Gols esperados do modelo: {result.homeXg.toFixed(2)} × {result.awayXg.toFixed(2)} ·
              Sorteio #{result.seed}
            </p>
            <div className="result-factor-rows">
              {[
                { label: "Overall", h: result.home.overall, a: result.away.overall },
                { label: "Entrosamento", h: result.home.chemistry, a: result.away.chemistry },
                { label: "Fase recente", h: result.home.form, a: result.away.form },
              ].map((f) => (
                <div key={f.label}>
                  <b>{f.h.toFixed(1)}</b>
                  <span>{f.label}</span>
                  <b>{f.a.toFixed(1)}</b>
                </div>
              ))}
            </div>
            <div className="simulation-events">
              {result.events.length ? (
                result.events.map((e, i) => (
                  <p key={i}>
                    <b>{e.minute}′</b>
                    <Trophy size={13} />
                    <span>
                      Gol de <strong>{e.scorer}</strong>
                    </span>
                    <small>{e.team === 0 ? "Seu onze" : opponent}</small>
                  </p>
                ))
              ) : (
                <p>As defesas seguraram o placar. Nenhum gol nesta partida.</p>
              )}
            </div>
            <small className="result-note">
              Eventos e placar gerados pelo simulador, não por partidas reais. Histórico apenas
              nesta sessão.
            </small>
          </div>
        )}
        {history.length > 0 && (
          <details className="manager-history">
            <summary>Últimos {history.length} amistosos desta sessão</summary>
            {history.map((h) => (
              <p key={h.id}>
                Seu onze{" "}
                <b>
                  {h.score[0]} × {h.score[1]}
                </b>{" "}
                {h.opponent}
              </p>
            ))}
          </details>
        )}
      </section>
      <div className="manager-legal">
        <Info size={16} />
        <p>
          Fotos reais com créditos e licenças nas fichas; algumas são de temporadas anteriores. As
          licenças das fotos não substituem direitos de imagem dos atletas. Este protótipo não é
          afiliado à EA ou aos clubes; uso público/comercial depende dos direitos aplicáveis. Sua
          fonte/API adicional e a edição definitiva do FC aguardam confirmação.
        </p>
      </div>
      <Dialog open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent className="player-detail-dialog">
          <DialogTitle>{detail?.name}</DialogTitle>
          <DialogDescription>
            Ficha do atleta · Dados verificados, referências e créditos.
          </DialogDescription>
          {detail && (
            <>
              <div className="player-detail-top">
                <img src={detail.photo} alt={detail.name} width={140} height={170} />
                <div>
                  <b>
                    {detail.overall} <small>OVR · {detail.ratingEdition}</small>
                  </b>
                  <p>
                    {detail.position} · {detail.club}
                  </p>
                  <span>Clube verificado: 30/12/2026</span>
                  <a href={detail.clubSource} target="_blank" rel="noreferrer">
                    Fonte do clube ↗
                  </a>
                  <a href={detail.ratingSource} target="_blank" rel="noreferrer">
                    Fonte do overall ↗
                  </a>
                  <small>{detail.ratingSnapshot}</small>
                </div>
              </div>
              <div className="player-detail-form">
                <h3>Desempenho recente</h3>
                {detail.recent ? (
                  <>
                    <p>{detail.recent.period}</p>
                    <p>
                      Índice do jogo: <b>{Math.round(recentForm(detail).value)}/100</b> · Notas
                      ponderadas pelos minutos. Não é overall EA.
                    </p>
                    <div>
                      {detail.recent.matches.map((m) => (
                        <span key={m.date}>
                          {m.date.slice(8)}/{m.date.slice(5, 7)} <b>{m.rating.toFixed(1)}</b>
                          <small>{m.minutes} min</small>
                        </span>
                      ))}
                    </div>
                    <a href={detail.recent.source} target="_blank" rel="noreferrer">
                      Fonte das partidas e notas ↗
                    </a>
                  </>
                ) : (
                  <p>
                    Sem dados recentes verificados. O simulador usa um valor neutro, sem afirmar se
                    o atleta está jogando bem ou mal.
                  </p>
                )}
              </div>
              <div className="player-photo-credit">
                <h3>Crédito da foto</h3>
                <p>{detail.credit}</p>
                <a href={detail.photoPage} target="_blank" rel="noreferrer">
                  Arquivo original no Wikimedia Commons ↗
                </a>
                <a href={detail.licenseUrl} target="_blank" rel="noreferrer">
                  {detail.license} ↗
                </a>
                <p>
                  Arquivo preservado; recorte de exibição na tela. Foto não comprova o clube atual.
                  Direitos de personalidade podem restringir o uso.
                </p>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
function Factor({
  icon,
  title,
  value,
  label,
}: {
  icon: React.ReactNode;
  title: string;
  value: number;
  label: string;
}) {
  return (
    <div className="manager-factor">
      <div>
        {icon}
        <span>{title}</span>
        <b>{value.toFixed(1)}</b>
      </div>
      <div className="factor-bar">
        <i style={{ width: `${value}%` }} />
      </div>
      <p>{label}</p>
    </div>
  );
}
