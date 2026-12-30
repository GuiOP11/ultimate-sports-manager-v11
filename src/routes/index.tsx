import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  ArrowUpRight,
  Circle,
  CircleDot,
  Gamepad2,
  Globe2,
  LockKeyhole,
  Medal,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from "lucide-react";
import stadium from "@/assets/stadium.asset.json";
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Ultimate Sports Manager — Seu time. Seu jogo." },
      {
        name: "description",
        content:
          "Monte seu time e controle os atletas em partidas de futebol 11 contra 11. Seu clube, sua história.",
      },
      { property: "og:title", content: "Ultimate Sports Manager" },
      { property: "og:description", content: "Seu time. Sua estratégia. Seu jogo." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});
function Home() {
  return (
    <div className="dashboard">
      <div className="manager-mode-banner">
        <div>
          <b>Futebol, Kings League e NBA</b>
          <p>Escolha seu time e jogue.</p>
        </div>
        <Link to="/times" className="primary-button">Escolher time</Link>
      </div>
      <div className="manager-mode-banner">
        <div>
          <b>Seus amigos também entram em campo.</b>
          <p>Leilão e torneio simulado online, com código criado pelo site.</p>
        </div>
        <Link to="/online" className="primary-button">
          Jogar com amigos <Users size={16} />
        </Link>
      </div>
      <div className="manager-mode-banner">
        <div>
          <b>100 por técnico · Leilão e torneio</b>
          <p>Compre atletas reais com créditos virtuais e enfrente até 14 bots.</p>
        </div>
        <Link to="/leilao" className="primary-button">
          Abrir leilão <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="page-heading">
        <div>
          <div className="eyebrow">BEM-VINDO À SUA NOVA TEMPORADA</div>
          <h1>
            O próximo capítulo é seu<span>.</span>
          </h1>
          <p>Da prancheta ao gramado. Você está no controle.</p>
        </div>
        <div className="season-badge">
          <span className="live-dot" /> PRÉ-TEMPORADA <b>2026 / 27</b>
        </div>
      </div>
      <section className="hero">
        <img
          src={stadium.url}
          alt="Atleta do Ultimate Sports Manager em um estádio iluminado à noite"
          fetchPriority="high"
        />
        <div className="hero-shade" />
        <div className="hero-text">
          <div className="hero-tag">
            <Zap size={13} fill="currentColor" /> MUITO ALÉM DE GERENCIAR
          </div>
          <h2>
            SEU TIME.
            <br />
            SUA ESTRATÉGIA.
            <br />
            <span>SEU JOGO.</span>
          </h2>
          <p>
            Construa uma equipe. Entre em campo.
            <br />
            Transforme decisões em vitórias.
          </p>
          <div className="hero-actions">
            <Link to="/jogar" className="primary-button">
              <Gamepad2 size={19} />
              Jogar agora
              <ArrowUpRight size={18} />
            </Link>
            <Link to="/manager" className="secondary-button">
              <Shield size={17} />
              Modo Manager
            </Link>
          </div>
          <div className="hero-meta">
            <span>
              <CircleDot size={13} /> Futebol 11 × 11
            </span>
            <span>
              <Users size={14} />
              Contra inteligência artificial
            </span>
          </div>
        </div>
        <div className="hero-corner">
          <span>O CAMPO É SEU.</span>
          <b>FAÇA HISTÓRIA.</b>
        </div>
        <div className="hero-number">
          01 <span>/ 01</span>
        </div>
      </section>
      <div className="section-heading">
        <div>
          <h2>Escolha seu esporte</h2>
          <p>Três paixões. Um só jogo.</p>
        </div>
        <span className="subtle-label">
          ENCONTRE O SEU CAMPO <ArrowUpRight size={14} />
        </span>
      </div>
      <section className="sport-grid">
        <Link to="/jogar" className="sport-card football">
          <div className="sport-card-top">
            <span className="available">
              <i />
              DISPONÍVEL
            </span>
            <span className="sport-index">01 /</span>
          </div>
          <div className="sport-art football-art">
            <div className="ball-shape">⬡</div>
            <div className="field-art" />
          </div>
          <div className="sport-card-bottom">
            <div>
              <h3>Futebol</h3>
              <p>11 contra 11 · A paixão mundial</p>
            </div>
            <span className="sport-arrow">
              <ArrowUpRight size={21} />
            </span>
          </div>
        </Link>
        <div className="sport-card futsal">
          <div className="sport-card-top">
            <span className="coming">
              <LockKeyhole size={11} />
              EM DESENVOLVIMENTO
            </span>
            <span className="sport-index">02 /</span>
          </div>
          <div className="sport-art futsal-art">
            <div className="ball-shape">⬡</div>
            <div className="field-art" />
          </div>
          <div className="sport-card-bottom">
            <div>
              <h3>Futsal</h3>
              <p>5 contra 5 · Intensidade a cada segundo</p>
            </div>
            <LockKeyhole size={17} />
          </div>
        </div>
        <div className="sport-card basketball">
          <div className="sport-card-top">
            <span className="coming">
              <LockKeyhole size={11} />
              EM DESENVOLVIMENTO
            </span>
            <span className="sport-index">03 /</span>
          </div>
          <div className="sport-art basketball-art">
            <div className="basketball-shape">
              <i />
              <i />
            </div>
            <div className="court-lines" />
          </div>
          <div className="sport-card-bottom">
            <div>
              <h3>Basquete</h3>
              <p>5 contra 5 · Domine a quadra</p>
            </div>
            <LockKeyhole size={17} />
          </div>
        </div>
      </section>
      <section className="lower-grid">
        <div className="club-panel">
          <div className="panel-title">
            <h2>
              <Shield size={18} /> Seu clube começa com você
            </h2>
            <span className="small-tag">PRIMEIRO PASSO</span>
          </div>
          <div className="club-content">
            <div className="club-shield">
              <Shield size={42} strokeWidth={1.3} />
              <span>?</span>
            </div>
            <div>
              <h3>Toda lenda tem um começo.</h3>
              <p>
                Escolha seu clube, defina a formação e leve
                <br className="desktop-only" /> seus onze titulares para o campo.
              </p>
              <Link to="/jogar" className="text-link">
                Preparar meu time <ArrowRight size={16} />
              </Link>
            </div>
          </div>
          <div className="club-facts">
            <span>
              <Shield size={14} />4 clubes originais
            </span>
            <span>
              <Users size={14} />
              22 atletas em campo
            </span>
            <span>
              <Sparkles size={14} />3 formações
            </span>
          </div>
        </div>
        <div className="challenge-panel">
          <div className="panel-title">
            <h2>
              <Trophy size={18} /> Seu primeiro desafio
            </h2>
            <span className="small-tag lime">AMISTOSO</span>
          </div>
          <div className="challenge-content">
            <span className="challenge-icon">
              <Zap size={24} />
            </span>
            <div>
              <h3>O apito inicial</h3>
              <p>Entre em campo e termine uma partida.</p>
            </div>
          </div>
          <div className="challenge-bottom">
            <span>Seu primeiro passo rumo à vitória</span>
            <Link to="/jogar" aria-label="Começar primeiro desafio">
              <ArrowUpRight size={20} />
            </Link>
          </div>
        </div>
      </section>
      <section className="manager-home-entry">
        <div>
          <Users size={25} />
          <div>
            <span className="eyebrow">NOVO · ATLETAS REAIS</span>
            <h2>Overall não ganha sozinho.</h2>
            <p>
              Monte seu onze com fotos e nomes reais. Entrosamento e fase recente também contam na
              simulação.
            </p>
          </div>
        </div>
        <Link to="/manager" className="primary-button">
          Jogar modo Manager
          <ArrowUpRight size={17} />
        </Link>
      </section>
      <div className="future-strip">
        <div>
          <Globe2 size={20} />
          <div>
            <b>Um mundo de competições vem aí.</b>
            <span>Campeonatos, Copa do Mundo, Olimpíadas e multiplayer.</span>
          </div>
        </div>
        <span className="coming">
          <LockKeyhole size={12} />
          PRÓXIMAS ETAPAS
        </span>
      </div>
    </div>
  );
}
