import { AuctionArena, ClubPicker } from "@/game/AuctionArena";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import type { RoomView, ApprovedRoom } from "@/game/online-room";
function approved(
  data: RoomView | undefined,
): data is ApprovedRoom & { id: string; code: string; expiresAt: string; serverNow: number } {
  return data?.pending === false;
}
import { Users, Trophy, ArrowUpRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createOnlineRoom,
  joinOnlineRoom,
  getOnlineRoom,
  actOnlineRoom,
} from "@/lib/online-room.functions";
import { slots, fitsSlot } from "@/game/manager";
import { standings } from "@/game/auction";
export const Route = createFileRoute("/online")({
  validateSearch: z.object({ room: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "Salas com amigos — Ultimate Sports Manager" },
      {
        name: "description",
        content:
          "Crie uma sala online com código de cinco dígitos, convide amigos e dispute o leilão e torneio simulado.",
      },
      { property: "og:title", content: "Salas online com amigos" },
      {
        property: "og:description",
        content: "Um código, 100 créditos por técnico e uma taça para disputar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: OnlinePage,
});
function OnlinePage() {
  const { room } = Route.useSearch(),
    navigate = Route.useNavigate(),
    client = useQueryClient();
  const [hydrated, setHydrated] = useState(false),
    [name, setName] = useState("Meu time"),
    [code, setCode] = useState(""),
    [capacity, setCapacity] = useState(4),
    [lots, setLots] = useState(70),
    [format, setFormat] = useState<"league" | "cup" | "league-cup">("league-cup"),
    [amount, setAmount] = useState(1),
    [copied, setCopied] = useState(false);
  useEffect(() => setHydrated(true), []);
  const create = useServerFn(createOnlineRoom),
    join = useServerFn(joinOnlineRoom),
    get = useServerFn(getOnlineRoom),
    act = useServerFn(actOnlineRoom);
  const creation = useMutation({
      mutationFn: create,
      onSuccess: (data) => {
        void navigate({ to: "/online", search: { room: data.id } });
      },
    }),
    joining = useMutation({
      mutationFn: join,
      onSuccess: (data) => {
        void navigate({ to: "/online", search: { room: data.id } });
      },
    });
  const query = useQuery({
    queryKey: ["online-room", room],
    queryFn: () => get({ data: { id: room! } }),
    enabled: hydrated && !!room,
    refetchInterval: query => query.state.data && approved(query.state.data) && query.state.data.stage==="auction" ? 500 : 2000,
    retry: false,
  });
  const mutation = useMutation({
    mutationFn: act,
    onSuccess: () => client.invalidateQueries({ queryKey: ["online-room", room] }),
  });
  const data = query.data,
    active = approved(data) ? data : null,
    a = active?.auction,
    coachIndex = active?.members.findIndex((m) => m.id === active.myId) ?? -1,
    me = a?.coaches[coachIndex],
    admin = active?.host === active?.myId,
    p = a?.lots[a.index];
  function action(action: Parameters<typeof act>[0]["data"]["action"]) {
    if (room) mutation.mutate({ data: { id: room, action } });
  }
  const error = creation.error ?? joining.error ?? mutation.error ?? query.error;
  return (
    <div className="auction-page clean-auction">
      <div className="page-heading">
        <div>
          <span className="eyebrow">ONLINE · LEILÃO COM AMIGOS</span>
          <h1>
            Uma sala. Seus amigos<span>.</span>
          </h1>
          <p>100 créditos virtuais por técnico. O site simula as partidas para todos.</p>
        </div>
        <Link to="/leilao" className="secondary-button">
          Jogar contra bots <ArrowUpRight size={16} />
        </Link>
      </div>
      <div className="auction-notice">
        Código de convite de 5 dígitos + aprovação do administrador. Sem dinheiro real. Sala
        disponível por 24 horas. Online para leilão e torneio simulado; controle direto em campo
        continua local.
      </div>
      {!room && (
        <div className="auction-columns">
          <section className="auction-panel">
            <h2>
              <Users size={20} /> Criar sala online
            </h2>
            <label htmlFor="online-name">Nome do seu time</label>
            <input
              id="online-name"
              value={name}
              maxLength={30}
              onChange={(e) => setName(e.target.value)}
            />
            <label htmlFor="online-capacity">Limite de técnicos</label>
            <input
              id="online-capacity"
              type="number"
              min={2}
              max={15}
              value={capacity}
              onChange={(e) => setCapacity(Number(e.target.value))}
            />
            <label htmlFor="online-lots">Atletas no leilão</label>
            <input
              id="online-lots"
              type="number"
              min={70}
              max={100}
              value={lots}
              onChange={(e) => setLots(Number(e.target.value))}
            />
            <label>Formato do torneio</label>
            <Select value={format} onValueChange={(v) => setFormat(v as typeof format)}>
              <SelectTrigger aria-label="Formato online">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="league">Pontos corridos</SelectItem>
                <SelectItem value="cup">Mata-mata</SelectItem>
                <SelectItem value="league-cup">Pontos corridos + mata-mata</SelectItem>
              </SelectContent>
            </Select>
            <button
              className="primary-button"
              disabled={creation.isPending}
              onClick={() => creation.mutate({ data: { name, capacity, lots, format } })}
            >
              {creation.isPending ? "Criando…" : "Criar sala online"}
            </button>
          </section>
          <section className="auction-panel">
            <h2>Entrar com código</h2>
            <p>Peça o código ao amigo que criou a sala. Depois, aguarde ele aprovar sua entrada.</p>
            <label htmlFor="join-name">Seu time na sala</label>
            <input
              id="join-name"
              value={name}
              maxLength={30}
              onChange={(e) => setName(e.target.value)}
            />
            <label htmlFor="join-code">Código de 5 dígitos</label>
            <input
              id="join-code"
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
            <button
              className="primary-button"
              disabled={joining.isPending || code.length !== 5}
              onClick={() => joining.mutate({ data: { code, name } })}
            >
              {joining.isPending ? "Entrando…" : "Pedir para entrar"}
            </button>
          </section>
        </div>
      )}
      {room && !data && !query.error && (
        <section className="auction-panel">
          <p role="status">Carregando sala…</p>
        </section>
      )}
      {data?.pending && (
        <section className="auction-panel">
          <h2>Aguardando aprovação</h2>
          <p>
            Seu pedido foi enviado. O administrador precisa aprovar seu time antes de você ver a
            sala.
          </p>
        </section>
      )}
      {active && (
        <>
          <section className="auction-panel">
            <div className="online-code">
              <div>
                <span className="eyebrow">CÓDIGO DA SALA</span>
                <strong data-testid="room-code">{active.code}</strong>
              </div>
              <button
                className="secondary-button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(active.code ?? "");
                    setCopied(true);
                  } catch {
                    setCopied(false);
                  }
                }}
              >
                {copied ? "Código copiado" : "Copiar código"}
              </button>
            </div>
            <p>
              {admin
                ? "Você é o administrador. Compartilhe o código e aprove seus amigos."
                : "Você entrou na sala!"}{" "}
              · Lances e relógio sincronizados com a sala.
            </p>
            <div className="coach-grid">
              {active.members
                .filter((m) => m.approved || admin)
                .map((m) => (
                  <div className="coach-card" key={m.id}>
                    <b>
                      {m.name}
                      {m.id === active.myId ? " · Você" : ""}
                      {m.id === active.host ? " · ADM" : ""}
                    </b>
                    <span>{m.approved ? "Aprovado" : "Pediu para entrar"}</span>
                    {admin && m.id !== active.host && active.stage === "lobby" && (
                      <div className="auction-actions">
                        {!m.approved && (
                          <button
                            className="secondary-button"
                            disabled={mutation.isPending}
                            onClick={() => action({ kind: "approve", member: m.id })}
                          >
                            Aprovar {m.name}
                          </button>
                        )}
                        <button
                          className="text-link"
                          disabled={mutation.isPending}
                          onClick={() => action({ kind: "remove", member: m.id })}
                        >
                          Remover {m.name}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
            </div>
            {active.stage === "lobby" && <ClubPicker value={active.members.find(m=>m.id===active.myId)?.club ?? ""} taken={active.members.filter(m=>m.id!==active.myId).map(m=>m.club ?? "")} onChange={club=>action({kind:"club",club})}/>}
            {active.stage === "lobby" && (
              <>
                <p>
                  {active.members.filter((m) => m.approved).length}/{active.capacity} técnicos ·{" "}
                  {active.lots} lotes. Cada técnico começa com 11 atletas fictícios grátis da base;
                  os 100 atletas reais do catálogo são reforços exclusivos do leilão.
                </p>
                {admin ? (
                  <button
                    className="primary-button"
                    disabled={
                      mutation.isPending || active.members.filter((m) => m.approved).length < 2
                    }
                    onClick={() => action({ kind: "start" })}
                  >
                    Iniciar leilão online
                  </button>
                ) : (
                  <p>Aguarde o administrador iniciar o leilão.</p>
                )}
              </>
            )}
          </section>
          {a && active.stage === "auction" && p && <AuctionArena a={a} myIndex={coachIndex} clubs={active.members.map(m=>m.club ?? "")} admin={admin} disabled={mutation.isPending} serverNow={active.serverNow} onBid={amount=>action({kind:"bid",amount})} onPause={()=>action({kind:"pause"})}/>}
          {a && me && active.stage === "lineup" && (
            <section className="auction-panel">
              <h2>Seu onze online</h2>
              <p>
                Suas compras já foram escaladas automaticamente. Você pode trocar seus próprios
                titulares.
              </p>
              {me.lineup.map((p, i) => (
                <div className="auction-slot" key={i}>
                  <b>{slots[i]}</b>
                  <Select
                    value={p.id}
                    disabled={mutation.isPending}
                    onValueChange={(id) =>
                      action({
                        kind: "lineup",
                        lineup: me.lineup.map((old, j) => (j === i ? id : old.id)),
                      })
                    }
                  >
                    <SelectTrigger aria-label={`Titular online ${i + 1}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[
                        p,
                        ...me.roster.filter(
                          (r) =>
                            r.id !== p.id &&
                            fitsSlot(r, slots[i] ?? "") &&
                            !me.lineup.some((l, j) => j !== i && l.id === r.id),
                        ),
                      ].map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name} · {r.overall}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              ))}
              {admin ? (
                <button
                  className="primary-button"
                  disabled={mutation.isPending}
                  onClick={() => action({ kind: "launch" })}
                >
                  Iniciar torneio online <Trophy size={16} />
                </button>
              ) : (
                <p>Avise o administrador quando sua escalação estiver pronta.</p>
              )}
            </section>
          )}
          {a && active.stage === "tournament" && (
            <>
              <section className="auction-panel">
                <h2>
                  {active.champion !== null
                    ? `${a.coaches[active.champion]?.name} é campeão!`
                    : active.bracket
                      ? `Mata-mata · ${active.bracket.length} técnicos`
                      : `Pontos corridos · rodada ${active.round} de ${scheduleCount(a.coaches.length)}`}
                </h2>
                {admin && active.champion === null && (
                  <button
                    className="primary-button"
                    disabled={mutation.isPending}
                    onClick={() => action({ kind: "round" })}
                  >
                    Simular rodada online
                  </button>
                )}
                <p>
                  Os mesmos resultados aparecem para todos. Overall, entrosamento, fase verificada e
                  imprevisibilidade influenciam o jogo. Fase recente disponível apenas para Mbappé e
                  Vini Jr.; demais neutros.
                </p>
                {active.latest.map((g, i) => (
                  <div className="auction-fixture" key={i}>
                    <span>{a.coaches[g.home]?.name}</span>
                    <b>
                      {g.score[0]} × {g.score[1]}
                    </b>
                    <span>{a.coaches[g.away]?.name}</span>
                    {g.penalties && (
                      <small>
                        Pênaltis: {g.penalties[0]} × {g.penalties[1]}
                      </small>
                    )}
                  </div>
                ))}
              </section>
              {active.format !== "cup" && (
                <section className="auction-panel">
                  <h2>Classificação online</h2>
                  <div className="auction-table">
                    <table>
                      <thead>
                        <tr>
                          <th>Time</th>
                          <th>PTS</th>
                          <th>J</th>
                          <th>SG</th>
                        </tr>
                      </thead>
                      <tbody>
                        {standings(a.coaches.length, active.games).map((r) => (
                          <tr key={r.id}>
                            <td>{a.coaches[r.id]?.name}</td>
                            <td>{r.points}</td>
                            <td>{r.played}</td>
                            <td>{r.goals - r.conceded}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </>
          )}
        </>
      )}
      {error && (
        <p className="auction-error" role="alert">
          {error instanceof Error ? error.message : "Não foi possível concluir. Tente novamente."}
        </p>
      )}
      {room && (
        <button
          className="text-link"
          onClick={() => {
            void navigate({ to: "/online", search: {} });
          }}
        >
          Voltar às salas
        </button>
      )}
      <p className="auction-footnote">
        O código é um convite, não uma senha pessoal: quem receber pode pedir entrada. Aprove apenas
        seus amigos. Se remover alguém, ele perde acesso, mas poderá pedir novamente. Use o mesmo
        navegador para retomar sua participação durante as 24 horas.
      </p>
    </div>
  );
}
function scheduleCount(n: number) {
  return n % 2 ? n : n - 1;
}
