alter table public.students drop constraint if exists students_status_check;
alter table public.students add constraint students_status_check check (status = any (array['active','inactive','completed','left','archived']::text[]));
alter table public.student_enrollments drop constraint if exists student_enrollments_status_check;
alter table public.student_enrollments add constraint student_enrollments_status_check check (status = any (array['active','completed','withdrawn','transferred','archived']::text[]));

begin;
update public.students
set status = 'archived',
    archived_at = coalesce(archived_at, now()),
    archive_reason = coalesce(nullif(btrim(archive_reason), ''), 'Legacy student record archived for the fresh branch-wise admissions setup; historical records retained.'),
    updated_at = now()
where status <> 'archived' or archived_at is null;

update public.student_enrollments
set status = 'archived',
    updated_at = now()
where status = 'active';
commit;