-- Emails people choose to leave after connecting Wake Lite.
-- Visitors can add a row and nothing else: they cannot read, change or remove any.

create table if not exists public.lite_contacts (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  email         text not null check (char_length(email) between 5 and 254 and email like '%_@_%._%'),
  agent         text check (char_length(agent) <= 40),    -- which agent they connected
  verdict       text check (char_length(verdict) <= 20),  -- what they said about the second answer
  -- where they came from
  angle         text check (char_length(angle) <= 40),
  utm_source    text check (char_length(utm_source) <= 120),
  utm_medium    text check (char_length(utm_medium) <= 120),
  utm_campaign  text check (char_length(utm_campaign) <= 120),
  utm_content   text check (char_length(utm_content) <= 120),
  utm_term      text check (char_length(utm_term) <= 120),
  referrer      text check (char_length(referrer) <= 253)
);

create index if not exists lite_contacts_email_idx on public.lite_contacts (email);

alter table public.lite_contacts enable row level security;
revoke all on public.lite_contacts from anon, authenticated;
grant insert (email, agent, verdict, angle, utm_source, utm_medium, utm_campaign, utm_content, utm_term, referrer)
  on public.lite_contacts to anon, authenticated;

drop policy if exists "Anyone can leave an email" on public.lite_contacts;
create policy "Anyone can leave an email"
  on public.lite_contacts for insert to anon, authenticated with check (true);
