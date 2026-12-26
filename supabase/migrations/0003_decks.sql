-- Deck Maker: proposal / presentation decks exported as PDF.

create table if not exists decks (
  id             uuid primary key,
  kind           text not null default 'proposal',
  status         text not null,
  title          text not null,
  brief          text not null,
  outline        jsonb,
  deck           jsonb,
  feedback       text,
  error          text,
  failed_status  text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index if not exists decks_created_idx on decks (created_at desc);

alter table decks enable row level security;
