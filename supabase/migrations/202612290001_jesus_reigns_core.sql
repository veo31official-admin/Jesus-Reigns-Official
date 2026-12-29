-- Jesus Reigns core schema: private cloud journals and public Bible content.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 email text, display_name text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.journal_entries (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 title text not null default 'My reflection', body text not null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists journal_entries_user_created_idx on public.journal_entries(user_id,created_at desc);
create table if not exists public.bible_books (
 id smallint primary key, name text not null unique, testament text not null check(testament in ('Old','New')), chapters smallint not null
);
create table if not exists public.bible_verses (
 id bigint generated always as identity primary key, book_id smallint not null references public.bible_books(id) on delete cascade,
 chapter smallint not null, verse smallint not null, translation text not null default 'KJV', text text not null,
 unique(book_id,chapter,verse,translation)
);
create index if not exists bible_verses_lookup_idx on public.bible_verses(book_id,chapter,verse);
create table if not exists public.bible_stories (
 id uuid primary key default gen_random_uuid(), title text not null, scripture_reference text not null,
 summary text not null, lesson text not null, icon text not null default '✧', published boolean not null default true,
 created_at timestamptz not null default now()
);
create table if not exists public.devotions (
 id uuid primary key default gen_random_uuid(), title text not null, scripture_reference text not null,
 scripture_text text not null, reflection text not null, prayer text not null,
 devotion_date date not null default current_date, published boolean not null default true, created_at timestamptz not null default now()
);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$
begin
 insert into public.profiles(id,email,display_name) values(new.id,new.email,coalesce(new.raw_user_meta_data->>'display_name',''))
 on conflict(id) do update set email=excluded.email;
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
alter table public.profiles enable row level security;
alter table public.journal_entries enable row level security;
alter table public.bible_books enable row level security;
alter table public.bible_verses enable row level security;
alter table public.bible_stories enable row level security;
alter table public.devotions enable row level security;
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles for select to authenticated using(auth.uid()=id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);
drop policy if exists "Users manage own journal" on public.journal_entries;
create policy "Users manage own journal" on public.journal_entries for all to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
drop policy if exists "Bible books are readable" on public.bible_books;
create policy "Bible books are readable" on public.bible_books for select to anon,authenticated using(true);
drop policy if exists "Bible verses are readable" on public.bible_verses;
create policy "Bible verses are readable" on public.bible_verses for select to anon,authenticated using(true);
drop policy if exists "Published stories are readable" on public.bible_stories;
create policy "Published stories are readable" on public.bible_stories for select to anon,authenticated using(published=true);
drop policy if exists "Published devotions are readable" on public.devotions;
create policy "Published devotions are readable" on public.devotions for select to anon,authenticated using(published=true);
grant select on public.bible_books,public.bible_verses,public.bible_stories,public.devotions to anon,authenticated;
grant select,update on public.profiles to authenticated;
grant select,insert,update,delete on public.journal_entries to authenticated;
