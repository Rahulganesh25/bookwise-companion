create extension if not exists vector;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  profession text,
  onboarding jsonb not null default '{}'::jsonb,
  plan text not null default 'free' check (plan in ('free','reader','deep_reader')),
  stripe_customer_id text,
  stripe_subscription_id text,
  plan_renews_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "profiles_own" on public.profiles for all to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name) values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email,'@',1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

create table public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  file_name text,
  file_type text,
  page_count int not null default 0,
  has_index boolean not null default false,
  last_studied_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.books to authenticated;
grant all on public.books to service_role;
alter table public.books enable row level security;
create policy "books_own" on public.books for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.topics (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  chapter_number int,
  chapter_title text not null,
  title text not null,
  is_chapter boolean not null default false,
  manual boolean not null default false,
  sort_order int not null default 0,
  mastery numeric,
  last_studied_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.topics to authenticated;
grant all on public.topics to service_role;
alter table public.topics enable row level security;
create policy "topics_own" on public.topics for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.book_chunks (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete set null,
  chapter_title text,
  topic_title text,
  page int,
  kind text not null default 'page',
  text text not null,
  embedding vector(1536),
  sort_order int not null default 0
);
grant select, insert, update, delete on public.book_chunks to authenticated;
grant all on public.book_chunks to service_role;
alter table public.book_chunks enable row level security;
create policy "chunks_own" on public.book_chunks for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  topic_id uuid references public.topics(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  sources jsonb,
  created_at timestamptz not null default now()
);
grant select, insert, delete on public.chat_messages to authenticated;
grant all on public.chat_messages to service_role;
alter table public.chat_messages enable row level security;
create policy "chat_own" on public.chat_messages for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.assessments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid not null references public.books(id) on delete cascade,
  difficulty text not null default 'medium',
  question_count int not null default 10,
  status text not null default 'in_progress' check (status in ('in_progress','graded')),
  overall numeric,
  summary text,
  understood_well jsonb,
  revisit jsonb,
  recommendations jsonb,
  topic_scores jsonb,
  difficulty_scores jsonb,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.assessments to authenticated;
grant all on public.assessments to service_role;
alter table public.assessments enable row level security;
create policy "assessments_own" on public.assessments for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.assessment_questions (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  topic_id uuid,
  topic_title text,
  chapter_title text,
  prompt text not null,
  type text not null default 'conceptual',
  difficulty text not null default 'medium',
  options jsonb,
  max_score int not null default 8,
  expected_concepts jsonb,
  context text,
  answer text,
  score numeric,
  verdict text,
  why_lost text,
  correct_idea text,
  sort_order int not null default 0
);
grant select, insert, update, delete on public.assessment_questions to authenticated;
grant all on public.assessment_questions to service_role;
alter table public.assessment_questions enable row level security;
create policy "questions_own" on public.assessment_questions for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create table public.study_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  book_id uuid references public.books(id) on delete cascade,
  topic_id uuid,
  kind text not null,
  label text not null,
  meta jsonb,
  created_at timestamptz not null default now()
);
grant select, insert on public.study_events to authenticated;
grant all on public.study_events to service_role;
alter table public.study_events enable row level security;
create policy "events_own" on public.study_events for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);