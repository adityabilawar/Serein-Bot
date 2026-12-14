-- Tech Job Apply schema. Apply in the Supabase SQL editor when credentials exist.
-- The app stores each signed-in user as one JSON payload so profile, resume,
-- jobs, applications, and preferences stay together.

create table if not exists app_users (
  id text primary key,
  email text,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

alter table app_users enable row level security;

-- Server routes use the service role key and never expose it to the browser.
-- No public policies are added, so anonymous clients cannot read applicant data.

create table if not exists profiles (
  user_id text primary key references app_users(id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  resume_name text,
  linkedin_url text
);

create table if not exists resumes (
  id uuid primary key default gen_random_uuid(),
  user_id text references app_users(id) on delete cascade,
  filename text,
  extracted_text text,
  created_at timestamptz not null default now()
);

create table if not exists jobs (
  id text not null,
  user_id text not null references app_users(id) on delete cascade,
  payload jsonb not null,
  primary key (user_id, id)
);

create table if not exists applications (
  id text primary key,
  user_id text not null references app_users(id) on delete cascade,
  job_id text,
  status text not null,
  payload jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists preferences (
  user_id text primary key references app_users(id) on delete cascade,
  payload jsonb not null
);
