create or replace function public.prevent_duplicate_student_master()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  duplicate_id uuid;
begin
  if nullif(btrim(new.name), '') is null or nullif(regexp_replace(coalesce(new.phone, ''), '[^0-9]', '', 'g'), '') is null then
    return new;
  end if;

  select s.id into duplicate_id
  from public.students s
  where s.id is distinct from new.id
    and lower(regexp_replace(btrim(s.name), '\s+', ' ', 'g')) =
        lower(regexp_replace(btrim(new.name), '\s+', ' ', 'g'))
    and regexp_replace(coalesce(s.phone, ''), '[^0-9]', '', 'g') =
        regexp_replace(coalesce(new.phone, ''), '[^0-9]', '', 'g')
  limit 1;

  if duplicate_id is not null then
    raise exception 'Possible duplicate student: a student with the same name and phone already exists (student record %). Search and reuse the existing student ID instead of creating another record.', duplicate_id
      using errcode = '23505';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_duplicate_student_master on public.students;
create trigger trg_prevent_duplicate_student_master
before insert or update of name, phone on public.students
for each row execute function public.prevent_duplicate_student_master();