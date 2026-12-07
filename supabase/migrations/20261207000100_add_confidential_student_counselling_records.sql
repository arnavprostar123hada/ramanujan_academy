create table if not exists public.student_counselling_sessions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  counsellor_id uuid not null references auth.users(id),
  session_date timestamptz not null default now(),
  session_type text not null default 'student_counselling'
    check (session_type in ('student_counselling','parent_meeting','joint_meeting','follow_up')),
  discussion_summary text not null,
  confidential_notes text,
  student_suggestions text,
  parent_suggestions text,
  agreed_actions text,
  follow_up_date date,
  follow_up_status text not null default 'pending'
    check (follow_up_status in ('pending','completed','not_required')),
  parent_shareable_summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_student_counselling_sessions_student_date
  on public.student_counselling_sessions(student_id, session_date desc);

alter table public.student_counselling_sessions enable row level security;
revoke all on table public.student_counselling_sessions from anon, authenticated;
grant select, insert, update, delete on table public.student_counselling_sessions to authenticated;

create policy "Counsellors and owners can view counselling sessions"
on public.student_counselling_sessions for select to authenticated using (
  auth.uid() = 'f7c7515c-ee04-4c47-a461-7d083a0ba517'::uuid
  or exists (select 1 from public.user_profiles up where up.id=auth.uid() and up.active=true and up.role in ('owner','counsellor'))
);

create policy "Counsellors and owners can create counselling sessions"
on public.student_counselling_sessions for insert to authenticated with check (
  counsellor_id=auth.uid() and (
    auth.uid() = 'f7c7515c-ee04-4c47-a461-7d083a0ba517'::uuid
    or exists (select 1 from public.user_profiles up where up.id=auth.uid() and up.active=true and up.role in ('owner','counsellor'))
  )
);

create policy "Counsellors and owners can update counselling sessions"
on public.student_counselling_sessions for update to authenticated using (
  auth.uid() = 'f7c7515c-ee04-4c47-a461-7d083a0ba517'::uuid
  or exists (select 1 from public.user_profiles up where up.id=auth.uid() and up.active=true and up.role in ('owner','counsellor'))
) with check (
  auth.uid() = 'f7c7515c-ee04-4c47-a461-7d083a0ba517'::uuid
  or (counsellor_id=auth.uid() and exists (select 1 from public.user_profiles up where up.id=auth.uid() and up.active=true and up.role in ('owner','counsellor')))
);

create policy "Owners can delete counselling sessions"
on public.student_counselling_sessions for delete to authenticated using (
  auth.uid() = 'f7c7515c-ee04-4c47-a461-7d083a0ba517'::uuid
  or exists (select 1 from public.user_profiles up where up.id=auth.uid() and up.active=true and up.role='owner')
);
