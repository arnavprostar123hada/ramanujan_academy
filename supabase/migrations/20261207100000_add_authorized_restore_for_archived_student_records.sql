create or replace function public.restore_student_record(p_student_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student public.students%rowtype;
begin
  if not public.is_admin_or_owner() then
    raise exception 'Only an authorised admin or owner can restore a student record.' using errcode = '42501';
  end if;
  select * into v_student from public.students where id = p_student_id for update;
  if not found then raise exception 'Student record not found.' using errcode = 'P0002'; end if;
  update public.students
  set status = 'active', archived_at = null, archive_reason = null, updated_at = now()
  where id = p_student_id;
  return jsonb_build_object('student_id',p_student_id,'access_code',v_student.access_code,'status','active');
end;
$$;
revoke all on function public.restore_student_record(uuid) from public;
grant execute on function public.restore_student_record(uuid) to authenticated;