import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { RoomView } from "@/game/online-room";
const name = z.string().trim().min(1).max(30);
export const createOnlineRoom = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      name,
      capacity: z.number().int().min(2).max(15),
      lots: z.number().int().min(70).max(100),
      format: z.enum(["league", "cup", "league-cup"]),
    }),
  )
  .handler(async ({ data }) => {
    const { createOnline } = await import("./online-room.server");
    return createOnline(data.name, data.capacity, data.lots, data.format);
  });
export const joinOnlineRoom = createServerFn({ method: "POST" })
  .inputValidator(z.object({ name, code: z.string().regex(/^\d{5}$/) }))
  .handler(async ({ data }) => {
    const { joinOnline } = await import("./online-room.server");
    return joinOnline(data.code, data.name);
  });
export const getOnlineRoom = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => {
    const { getOnline } = await import("./online-room.server");
    const view: RoomView = await getOnline(data.id);
    return view;
  });
export const actOnlineRoom = createServerFn({ method: "POST" })
  .inputValidator(
    z.object({
      id: z.string().uuid(),
      action: z.object({
        kind: z.enum(["approve", "remove", "start", "bid", "close", "lineup", "launch", "round", "pause", "club"]),
        club: z.string().max(60).optional(),
        member: z.string().optional(),
        amount: z.number().int().optional(),
        lineup: z.array(z.string()).max(11).optional(),
      }),
    }),
  )
  .handler(async ({ data }) => {
    const { actOnline } = await import("./online-room.server");
    return actOnline(data.id, data.action);
  });
