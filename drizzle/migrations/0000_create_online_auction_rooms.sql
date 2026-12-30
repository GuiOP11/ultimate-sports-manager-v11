CREATE TABLE public.online_auction_rooms (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 code text NOT NULL UNIQUE,
 state jsonb NOT NULL,
 version integer NOT NULL DEFAULT 0,
 created_at timestamptz NOT NULL DEFAULT now(),
 expires_at timestamptz NOT NULL DEFAULT (now() + interval '24 hours')
);
GRANT ALL ON public.online_auction_rooms TO service_role;
REVOKE ALL ON public.online_auction_rooms FROM anon, authenticated;
ALTER TABLE public.online_auction_rooms ENABLE ROW LEVEL SECURITY;
CREATE INDEX online_auction_rooms_expires_at_idx ON public.online_auction_rooms(expires_at);