create or replace function public.apply_enrollment_fee_structure(
  p_enrollment_id uuid,
  p_fee_structure_id uuid,
  p_reason text default 'Apply standard fee structure'
) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $function$
declare
  v_actor uuid := auth.uid();
  v_enrollment public.student_enrollments%rowtype;
  v_student public.students%rowtype;
  v_fee public.fee_structures%rowtype;
  v_account public.fee_accounts%rowtype;
  v_paid numeric(12,2) := 0;
  v_custom_count integer := 0;
  v_custom_net numeric(12,2);
  v_scholarship numeric(12,2) := 0;
  v_fixed numeric(12,2) := 0;
  v_percent numeric(12,2) := 0;
  v_discount numeric(12,2) := 0;
  v_net numeric(12,2) := 0;
  v_before jsonb;
begin
  if v_actor is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may apply a fee structure' using errcode = '42501';
  end if;

  select * into v_enrollment from public.student_enrollments where id = p_enrollment_id for update;
  if not found then raise exception 'Academic-year enrolment not found' using errcode = 'P0002'; end if;

  select * into v_student from public.students where id = v_enrollment.student_id;
  if not found then raise exception 'Student not found' using errcode = 'P0002'; end if;

  select * into v_fee
  from public.fee_structures
  where id = p_fee_structure_id
    and is_active = true
    and academic_year = v_enrollment.academic_year
    and class = v_enrollment.class_name
    and (board = 'Any' or board = coalesce(v_enrollment.board, ''))
    and course_name = v_enrollment.course_name
    and effective_from <= current_date
    and (effective_to is null or effective_to >= current_date)
  for share;
  if not found then
    raise exception 'No active fee structure matches this enrolment, course, board and academic year' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.student_fee_concessions
    where student_id = v_enrollment.student_id and academic_year = v_enrollment.academic_year
      and active = true and (expires_on is null or expires_on >= current_date)
      and concession_type = 'custom_net_fee'
  ) then
    select count(*), max(concession_value) into v_custom_count, v_custom_net
    from public.student_fee_concessions
    where student_id = v_enrollment.student_id and academic_year = v_enrollment.academic_year
      and active = true and (expires_on is null or expires_on >= current_date)
      and concession_type = 'custom_net_fee';

    if v_custom_count <> 1 or exists (
      select 1 from public.student_fee_concessions
      where student_id = v_enrollment.student_id and academic_year = v_enrollment.academic_year
        and active = true and (expires_on is null or expires_on >= current_date)
        and concession_type <> 'custom_net_fee'
    ) then
      raise exception 'Custom net fee must be the only active concession for this student and year' using errcode = '22023';
    end if;
    if v_custom_net > v_fee.fee_amount then
      raise exception 'Custom net fee cannot exceed the standard fee' using errcode = '22023';
    end if;
    v_net := greatest(0, v_custom_net);
    v_discount := v_fee.fee_amount - v_net;
  else
    select
      coalesce(sum(concession_value) filter (where concession_type = 'scholarship'), 0),
      coalesce(sum(concession_value) filter (where concession_type = 'fixed_amount'), 0),
      coalesce(sum(concession_value) filter (where concession_type = 'percentage'), 0)
    into v_scholarship, v_fixed, v_percent
    from public.student_fee_concessions
    where student_id = v_enrollment.student_id and academic_year = v_enrollment.academic_year
      and active = true and (expires_on is null or expires_on >= current_date);

    if v_percent > 100 then
      raise exception 'Combined percentage concessions cannot exceed 100 percent' using errcode = '22023';
    end if;
    v_discount := least(v_fee.fee_amount, v_fixed + round(v_fee.fee_amount * v_percent / 100, 2));
    v_scholarship := least(v_fee.fee_amount - v_discount, v_scholarship);
    v_net := greatest(0, v_fee.fee_amount - v_discount - v_scholarship);
  end if;

  select * into v_account from public.fee_accounts where enrollment_id = v_enrollment.id for update;

  if found then
    select coalesce(sum(amount), 0) + v_account.opening_collected into v_paid
    from public.fee_payments where fee_account_id = v_account.id;
    if v_paid > v_net then
      raise exception 'Collected amount exceeds the proposed net fee; reconcile this enrolment before changing its fee' using errcode = '22023';
    end if;
    v_before := to_jsonb(v_account);
    update public.fee_accounts set
      total_fee = v_fee.fee_amount, scholarship = v_scholarship, discount = v_discount, net_fee = v_net,
      fee_structure_id = v_fee.id, academic_year = v_enrollment.academic_year, branch_id = v_enrollment.branch_id,
      class_snapshot = v_enrollment.class_name, board_snapshot = v_enrollment.board,
      batch_snapshot = v_enrollment.batch, course_name = v_enrollment.course_name,
      fee_applied_at = now(), fee_applied_by = v_actor, updated_at = now()
    where id = v_account.id returning * into v_account;
  else
    insert into public.fee_accounts (
      student_id, enrollment_id, academic_year, branch_id, class_snapshot, board_snapshot, batch_snapshot,
      course_name, total_fee, scholarship, discount, net_fee, fee_structure_id, fee_applied_at, fee_applied_by
    ) values (
      v_enrollment.student_id, v_enrollment.id, v_enrollment.academic_year, v_enrollment.branch_id,
      v_enrollment.class_name, v_enrollment.board, v_enrollment.batch, v_enrollment.course_name,
      v_fee.fee_amount, v_scholarship, v_discount, v_net, v_fee.id, now(), v_actor
    ) returning * into v_account;
    v_before := null;
    v_paid := 0;
  end if;

  insert into public.finance_audit_log (
    actor_user_id, action, entity_type, entity_id, before_data, after_data, reason
  ) values (
    v_actor, 'apply_enrollment_fee_structure', 'fee_accounts', v_account.id,
    v_before, to_jsonb(v_account),
    coalesce(nullif(btrim(p_reason), ''), 'Apply fee structure to academic-year enrolment')
  );

  return jsonb_build_object(
    'success', true, 'enrollment_id', v_enrollment.id, 'student_id', v_enrollment.student_id,
    'fee_account_id', v_account.id, 'fee_structure_id', v_fee.id, 'academic_year', v_enrollment.academic_year,
    'total_fee', v_fee.fee_amount, 'scholarship', v_scholarship, 'discount', v_discount,
    'net_fee', v_net, 'collected', v_paid, 'outstanding', greatest(0, v_net - v_paid)
  );
end;
$function$;

revoke all on function public.apply_enrollment_fee_structure(uuid, uuid, text) from public, anon;
grant execute on function public.apply_enrollment_fee_structure(uuid, uuid, text) to authenticated;