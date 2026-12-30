import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/leilao")({
  beforeLoad: () => {
    throw redirect({ to: "/arena" });
  },
});
