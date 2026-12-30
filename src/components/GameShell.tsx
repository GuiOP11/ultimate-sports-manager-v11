import { useState, type ReactNode } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Bell,
  CircleHelp,
  Gamepad2,
  Globe2,
  House,
  Medal,
  Settings2,
  Shield,
  ShoppingBag,
  Trophy,
  Users,
  X,
  ChevronRight,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "./ui/dialog";
export function GameShell({ children }: { children: ReactNode }) {
  const path = useLocation({ select: (l) => l.pathname });
  const [info, setInfo] = useState<string | null>(null);
  const upcoming = [
    { label: "Meu clube", icon: Shield },
    { label: "Campeonatos", icon: Trophy },
    { label: "Copa do Mundo", icon: Globe2 },
    { label: "Olimpíadas", icon: Medal },
    { label: "Loja", icon: ShoppingBag },
  ];
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link to="/" className="brand" aria-label="Ultimate Sports Manager início">
          <div className="brand-symbol">
            U<span>/</span>
          </div>
          <div>
            ULTIMATE<span>SPORTS MANAGER</span>
          </div>
        </Link>
        <div className="nav-caption">CENTRAL DO JOGADOR</div>
        <nav>
          <Link to="/" className={path === "/" ? "nav-item active" : "nav-item"}>
            <House size={19} />
            Visão geral
          </Link>
          <Link to="/jogar" className={path === "/jogar" ? "nav-item active" : "nav-item"}>
            <Gamepad2 size={20} />
            Jogar
            <small className="live-dot" />
          </Link>
          <Link
            to="/manager"
            className={path === "/manager" ? "nav-item active" : "nav-item"}
            aria-label="Modo Manager"
          >
            <Users size={19} />
            Modo Manager
            <small className="live-dot" />
          </Link>
          <Link to="/leilao" className={path === "/leilao" ? "nav-item active" : "nav-item"}>
            <Trophy size={19} /> Leilão · 100 por técnico
          </Link>
          <Link to="/online" className={path === "/online" ? "nav-item active" : "nav-item"}>
            <Users size={19} /> Salas online
          </Link>
          {upcoming.map(({ label, icon: Icon }) => (
            <button className="nav-item" key={label} onClick={() => setInfo(label)}>
              <Icon size={19} />
              {label}
              <span className="soon-dot" />
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="early-card">
            <span className="eyebrow">O JOGO COMEÇA AQUI</span>
            <b>Seu clube. Sua história.</b>
            <p>Entre em campo e escreva o próximo capítulo.</p>
            <Link to="/jogar">
              Começar a jogar <ArrowUpRight size={17} />
            </Link>
          </div>
          <button className="nav-item" onClick={() => setInfo("Configurações")}>
            <Settings2 size={19} />
            Configurações
          </button>
          <button className="nav-item" onClick={() => setInfo("Ajuda e controles")}>
            <CircleHelp size={19} />
            Ajuda e controles
          </button>
          <div className="version">
            <span className="live-dot" /> ACESSO ANTECIPADO <span>v0.1</span>
          </div>
        </div>
      </aside>
      <div className="app-content">
        <header className="topbar">
          <div className="breadcrumbs">
            Central do jogador <ChevronRight size={13} />
            <span>
              {path === "/online"
                ? "Salas online"
                : path === "/leilao"
                  ? "Leilão"
                  : path === "/manager"
                    ? "Modo Manager"
                    : path === "/jogar"
                      ? "Jogar"
                      : "Visão geral"}
            </span>
          </div>
          <div className="header-right">
            <span className="alpha-tag">VERSÃO ALPHA</span>
            <button
              className="icon-button notification"
              aria-label="Novidades do jogo"
              onClick={() => setInfo("Novidades do jogo")}
            >
              <Bell size={19} />
              <i />
            </button>
            <div className="header-divider" />
            <button className="profile-button" onClick={() => setInfo("Perfil do jogador")}>
              <div className="avatar">M</div>
              <div>
                <b>Manager</b>
                <small>Novo jogador</small>
              </div>
              <ChevronRight size={14} />
            </button>
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <span>ULTIMATE SPORTS MANAGER</span>
          <span>Seu talento decide. Seu time conquista.</span>
          <span>Alpha 0.1 · Futebol jogável</span>
        </footer>
      </div>
      <Dialog open={info !== null} onOpenChange={(open) => !open && setInfo(null)}>
        <DialogContent className="info-dialog">
          <span className="eyebrow">ULTIMATE SPORTS MANAGER</span>
          <DialogTitle>{info}</DialogTitle>
          <DialogDescription>
            {info === "Ajuda e controles" || info === "Configurações"
              ? "W, A, S, D: movimentar · Shift: correr · E: passar · Espaço: chutar · Q: trocar atleta · Esc: pausar. Mire com o mouse. No celular, arraste o analógico para andar, toque em Passe e Chute e segure Correr. Role sobre o campo para ajustar o zoom."
              : info === "Novidades do jogo"
                ? "Alpha 0.1 disponível: futebol 11 contra 11, quatro clubes originais, escalação, três formações e partidas contra inteligência artificial."
                : "Em desenvolvimento. Esta versão oferece partidas amistosas de futebol. Contas, progresso salvo, economia, competições e online serão adicionados nas próximas etapas."}
          </DialogDescription>
          <div className="info-note">
            <Gamepad2 size={24} />
            <div>
              <b>O campo já está aberto.</b>
              <p>Monte a escalação e dispute seu primeiro amistoso.</p>
            </div>
          </div>
          <Link to="/jogar" className="primary-button" onClick={() => setInfo(null)}>
            Jogar futebol <ArrowUpRight size={17} />
          </Link>
        </DialogContent>
      </Dialog>
    </div>
  );
}
