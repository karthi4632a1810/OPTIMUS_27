-- Row Level Security: the application talks to Postgres only from the server
-- (service connection), so public Supabase API roles get no access at all.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
  end loop;
end $$;
