-- Run this in your Supabase SQL editor
create table if not exists insights (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  tags text[] default '{}',
  raw text default '',
  source_type text check (source_type in ('text','link','image','voice')) not null,
  created_at timestamptz default now()
);

-- Enable RLS and allow all (adjust for your auth setup)
alter table insights enable row level security;
create policy "Allow all" on insights for all using (true) with check (true);
