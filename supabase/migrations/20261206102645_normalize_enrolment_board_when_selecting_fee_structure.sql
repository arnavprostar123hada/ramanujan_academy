create or replace function public.apply_enrollment_fee_structure_selected(
  p_enrollment_id uuid,
  p_fee_structure_id uuid,
  p_reason text default 'Apply selected course fee structure'
) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $function$
declare
  v_actor uuid := auth.uid();
  v_enrollment public.student_enrollments%rowtype;
  v_fee public.fee_structures%rowtype;
  v_before jsonb;
  v_after jsonb;
begin
  if v_actor is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may apply a fee structure' using errcode = '42501';
  end if;

  select * into v_enrollment from public.student_enrollments where id = p_enrollment_id for update;
  if not found then raise exception 'Academic-year enrolment not found' using errcode = 'P0002'; end if;

  if v_enrollment.board is not null and v_enrollment.board <> upper(trim(v_enrollment.board)) then
    update public.student_enrollments
    set board = upper(trim(board)), updated_at = now()
    where id = v_enrollment.id
    returning * into v_enrollment;
  end if;

  select * into v_fee
  from public.fee_structures
  where id = p_fee_structure_id and is_active = true
    and academic_year = v_enrollment.academic_year
    and class = v_enrollment.class_name
    and (
      upper(trim(board)) = 'ANY'
      or upper(trim(board)) = upper(trim(coalesce(v_enrollment.board, '')))
    )
    and effective_from <= current_date
    and (effective_to is null or effective_to >= current_date)
  for share;
  if not found then
    raise exception 'No active fee structure matches this enrolment, board and academic year' using errcode = '22023';
  end if;

  if v_enrollment.course_name is distinct from v_fee.course_name then
    if exists (
      select 1 from public.student_enrollments
      where student_id = v_enrollment.student_id
        and academic_year = v_enrollment.academic_year
        and course_name = v_fee.course_name
        and id <> v_enrollment.id
    ) then
      raise exception 'This student already has an enrolment for the selected course in this academic year. Open that enrolment instead.' using errcode = '23505';
    end if;

    v_before := to_jsonb(v_enrollment);
    update public.student_enrollments
    set course_name = v_fee.course_name, updated_at = now()
    where id = v_enrollment.id
    returning * into v_enrollment;
    v_after := to_jsonb(v_enrollment);

    insert into public.finance_audit_log (
      actor_user_id, action, entity_type, entity_id, before_data, after_data, reason
    ) values (
      v_actor, 'select_enrollment_course', 'student_enrollments', v_enrollment.id,
      v_before, v_after,
      coalesce(nullif(btrim(p_reason), ''), 'Selected course from matching fee structure')
    );
  end if;

  return public.apply_enrollment_fee_structure(
    p_enrollment_id, p_fee_structure_id,
    coalesce(nullif(btrim(p_reason), ''), 'Apply selected course fee structure')
  );
end;
$function$;

revoke all on function public.apply_enrollment_fee_structure_selected(uuid, uuid, text) from public, anon;
grant execute on function public.apply_enrollment_fee_structure_selected(uuid, uuid, text) to authenticated;