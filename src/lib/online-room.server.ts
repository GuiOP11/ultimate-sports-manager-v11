import { getCookie, setCookie, setResponseHeader } from "@tanstack/react-start/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  newRoom,
  applyRoomAction,
  publicRoom,
  settleRoomClock,
  type Room,
  type RoomAction,
  type RoomView,
} from "@/game/online-room";
import type { Json } from "@/integrations/supabase/types";
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] ?? 1;
async function hash(token: string) {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function token() {
  return crypto.randomUUID() + crypto.randomUUID();
}
function cookie(id: string, value: string) {
  setCookie(`room_${id}`, value, {
    httpOnly: true,
    secure: true,
    sameSite: "none",
    partitioned: true,
    path: "/",
    maxAge: 86400,
  });
}
function noCache() {
  setResponseHeader("Cache-Control", "private, no-store");
}
async function load(id: string) {
  const { data, error } = await supabaseAdmin
    .from("online_auction_rooms")
    .select("id,code,state,version,expires_at")
    .eq("id", id)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error || !data) throw new Error("Sala não encontrada ou expirada.");
  return { ...data, state: data.state as unknown as Room };
}
async function save(row: Awaited<ReturnType<typeof load>>, state: Room) {
  const { data, error } = await supabaseAdmin
    .from("online_auction_rooms")
    .update({ state: state as unknown as NonNullable<Json>, version: row.version + 1 })
    .eq("id", row.id)
    .eq("version", row.version)
    .select("id")
    .maybeSingle();
  if (error || !data) throw new Error("A sala mudou. Atualize e tente novamente.");
}
async function actor(row: Awaited<ReturnType<typeof load>>) {
  const t = getCookie(`room_${row.id}`);
  if (!t) throw new Error("Entre na sala para continuar.");
  const h = await hash(t);
  const m = row.state.members.find((m) => m.hash === h);
  if (!m) throw new Error("Sua participação foi encerrada.");
  return m.id;
}
export async function createOnline(name: string, capacity: number, lots: number, format: string) {
  noCache();
  const secret = token();
  const member = { id: crypto.randomUUID(), name, hash: await hash(secret), approved: true };
  const state = newRoom(member, capacity, lots, format);
  for (let i = 0; i < 8; i++) {
    const code = String(random() % 100000).padStart(5, "0");
    const { data, error } = await supabaseAdmin
      .from("online_auction_rooms")
      .insert({ code, state: state as unknown as NonNullable<Json> })
      .select("id")
      .single();
    if (error?.code === "23505") continue;
    if (error || !data) throw new Error("Não foi possível criar a sala.");
    cookie(data.id, secret);
    return { id: data.id };
  }
  throw new Error("Tente criar a sala novamente.");
}
export async function joinOnline(code: string, name: string) {
  noCache();
  const { data, error } = await supabaseAdmin
    .from("online_auction_rooms")
    .select("id")
    .eq("code", code)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (error || !data) throw new Error("Sala indisponível. Confira o código.");
  const row = await load(data.id);
  const existing = getCookie(`room_${row.id}`);
  if (existing) {
    const h = await hash(existing);
    if (row.state.members.some((m) => m.hash === h)) return { id: row.id };
  }
  if (row.state.stage !== "lobby" || row.state.members.length >= 30)
    throw new Error("Sala indisponível para novos pedidos.");
  const secret = token();
  row.state.members.push({
    id: crypto.randomUUID(),
    name,
    hash: await hash(secret),
    approved: false,
  });
  await save(row, row.state);
  cookie(row.id, secret);
  return { id: row.id };
}
export async function getOnline(id: string): Promise<RoomView> {
  noCache();
  let row = await load(id);
  const who = await actor(row);
  if(row.state.members.find(m=>m.id===who)?.approved) {
    const next=settleRoomClock(row.state,Date.now());
    if(next!==row.state) { try {await save(row,next);row={...row,state:next};} catch {row=await load(id);} }
  }
  const view = publicRoom(row.state, who);
  if (view.pending)
    return { pending: true as const, name: view.name, id: row.id, expiresAt: row.expires_at };
  return {
    ...view,
    pending: false as const,
    id: row.id,
    code: row.code,
    expiresAt: row.expires_at,
    serverNow: Date.now(),
  };
}
export async function actOnline(id: string, action: RoomAction) {
  noCache();
  const row = await load(id),
    who = await actor(row);
  const settled=settleRoomClock(row.state,Date.now());
  if(settled!==row.state){await save(row,settled);throw new Error("O tempo acabou. O próximo atleta já está no leilão.");}
  const updated = applyRoomAction(row.state, who, action, random(), Date.now());
  await save(row, updated);
  return { ok: true };
}
