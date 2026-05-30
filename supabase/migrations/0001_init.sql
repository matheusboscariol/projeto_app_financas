create type transaction_type as enum ('income', 'expense');

create table transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type transaction_type not null,
  amount numeric(12, 2) not null check (amount > 0),
  date date not null,
  category text not null,
  description text,
  created_at timestamptz not null default now()
);

alter table transactions enable row level security;

create policy "own_select" on transactions
  for select using (auth.uid() = user_id);

create policy "own_insert" on transactions
  for insert with check (auth.uid() = user_id);

create policy "own_update" on transactions
  for update using (auth.uid() = user_id);

create policy "own_delete" on transactions
  for delete using (auth.uid() = user_id);

create index transactions_user_date_idx on transactions (user_id, date desc);
