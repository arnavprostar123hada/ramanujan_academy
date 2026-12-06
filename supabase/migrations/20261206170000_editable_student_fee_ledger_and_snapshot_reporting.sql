-- Editable student finance ledger with audited profile/fee changes and account snapshot-aware batch reporting.
create or replace function public.update_student_finance_ledger(
  p_student_id uuid,p_fee_account_id uuid,p_class text,p_board text,p_batch text,p_branch_id uuid,
  p_total_fee numeric,p_scholarship numeric,p_discount numeric,p_reason text default null
) returns jsonb
language plpgsql security definer set search_path = public, auth
as $function$
declare
  v_actor uuid := auth.uid();
  v_student public.students%rowtype;
  v_account public.fee_accounts%rowtype;
  v_before_student jsonb;
  v_before_account jsonb;
  v_paid numeric(12,2) := 0;
  v_net numeric(12,2) := 0;
  v_scheduled numeric(12,2) := 0;
begin
  if v_actor is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may edit student fee records' using errcode = '42501';
  end if;
  if p_student_id is null or nullif(btrim(coalesce(p_class,'')), '') is null then
    raise exception 'Student and class are required' using errcode = '22023';
  end if;
  if p_total_fee is not null and (p_total_fee < 0 or coalesce(p_scholarship,0) < 0 or coalesce(p_discount,0) < 0) then
    raise exception 'Fee, scholarship and discount cannot be negative' using errcode = '22023';
  end if;
  select * into v_student from public.students where id = p_student_id for update;
  if not found then raise exception 'Student not found' using errcode = 'P0002'; end if;
  v_before_student := to_jsonb(v_student);
  update public.students
  set class = btrim(p_class), board = nullif(upper(btrim(coalesce(p_board,''))), ''),
      batch = nullif(btrim(coalesce(p_batch,'')), ''), branch_id = p_branch_id, updated_at = now()
  where id = p_student_id returning * into v_student;

  if p_fee_account_id is not null then
    select * into v_account from public.fee_accounts
    where id = p_fee_account_id and student_id = p_student_id for update;
    if not found then raise exception 'Fee account does not belong to this student' using errcode = 'P0002'; end if;
    if p_total_fee is null or p_scholarship is null or p_discount is null then
      raise exception 'Enter total fee, scholarship and discount' using errcode = '22023';
    end if;
    if p_scholarship + p_discount > p_total_fee then
      raise exception 'Scholarship and discount cannot exceed total fee' using errcode = '22023';
    end if;
    v_net := greatest(0, p_total_fee - p_scholarship - p_discount);
    select coalesce(sum(amount),0) + coalesce(v_account.opening_collected,0)
      into v_paid from public.fee_payments where fee_account_id = p_fee_account_id;
    if v_paid > v_net then
      raise exception 'New net fee is below the amount already collected. Adjustments would make the account inconsistent.' using errcode = '22023';
    end if;
    select coalesce(sum(greatest(0, amount - paid_amount)),0)
      into v_scheduled from public.fee_installments
      where fee_account_id = p_fee_account_id and paid_amount < amount;
    if v_scheduled > 0 and abs(v_scheduled - greatest(0, v_net - v_paid)) > 0.01 then
      raise exception 'This account has an active instalment plan. Update or recreate the instalment plan before changing its net fee.' using errcode = '22023';
    end if;
    v_before_account := to_jsonb(v_account);
    update public.fee_accounts
    set total_fee = p_total_fee, scholarship = p_scholarship, discount = p_discount, net_fee = v_net,
        branch_id = p_branch_id, class_snapshot = btrim(p_class),
        board_snapshot = nullif(upper(btrim(coalesce(p_board,''))), ''),
        batch_snapshot = nullif(btrim(coalesce(p_batch,'')), ''), updated_at = now()
    where id = p_fee_account_id returning * into v_account;
    if v_account.enrollment_id is not null then
      update public.student_enrollments
      set class_name = btrim(p_class), board = nullif(upper(btrim(coalesce(p_board,''))), ''),
          batch = nullif(btrim(coalesce(p_batch,'')), ''), branch_id = p_branch_id, updated_at = now()
      where id = v_account.enrollment_id;
    end if;
    insert into public.finance_audit_log(actor_user_id, action, entity_type, entity_id, before_data, after_data, reason)
    values (v_actor, 'edit_student_fee_terms', 'fee_accounts', v_account.id, v_before_account, to_jsonb(v_account),
      coalesce(nullif(btrim(p_reason),''), 'Updated student fee ledger details'));
  end if;
  insert into public.finance_audit_log(actor_user_id, action, entity_type, entity_id, before_data, after_data, reason)
  values (v_actor, 'edit_student_academic_details', 'students', v_student.id, v_before_student, to_jsonb(v_student),
    coalesce(nullif(btrim(p_reason),''), 'Updated student class, board, batch and branch'));
  return jsonb_build_object('success', true, 'student_id', v_student.id, 'fee_account_id', p_fee_account_id,
    'total_fee', case when p_fee_account_id is null then null else v_account.total_fee end,
    'scholarship', case when p_fee_account_id is null then null else v_account.scholarship end,
    'discount', case when p_fee_account_id is null then null else v_account.discount end,
    'net_fee', case when p_fee_account_id is null then null else v_account.net_fee end);
end;
$function$;
revoke all on function public.update_student_finance_ledger(uuid,uuid,text,text,text,uuid,numeric,numeric,numeric,text) from public, anon;
grant execute on function public.update_student_finance_ledger(uuid,uuid,text,text,text,uuid,numeric,numeric,numeric,text) to authenticated;

create or replace view public.finance_student_ledger
with (security_invoker = true) as
select
  s.id as student_id, s.name as student_name,
  coalesce(fa.class_snapshot, s.class) as class,
  coalesce(fa.board_snapshot, s.board) as board,
  coalesce(fa.batch_snapshot, s.batch) as batch,
  coalesce(fa.branch_id, s.branch_id) as branch_id,
  coalesce(fa.academic_year, s.academic_year) as academic_year,
  fa.id as fee_account_id,
  coalesce(fa.total_fee, 0) as total_fee,
  coalesce(fa.scholarship, 0) as scholarship,
  coalesce(fa.discount, 0) as discount,
  coalesce(fa.net_fee, 0) as net_fee,
  coalesce(fa.opening_collected, 0) + coalesce(pay.paid, 0) as paid,
  greatest(0, coalesce(fa.net_fee, 0) - coalesce(fa.opening_collected, 0) - coalesce(pay.paid, 0)) as pending,
  nxt.due_date as next_instalment_due_date,
  greatest(0, coalesce(nxt.amount, 0) - coalesce(nxt.paid_amount, 0)) as next_instalment_amount,
  fa.enrollment_id,
  fa.course_name
from public.students s
left join lateral (
  select fa0.* from public.fee_accounts fa0 where fa0.student_id = s.id order by fa0.created_at desc limit 1
) fa on true
left join lateral (
  select sum(fp.amount) as paid from public.fee_payments fp where fp.fee_account_id = fa.id
) pay on true
left join lateral (
  select fi.due_date, fi.amount, fi.paid_amount from public.fee_installments fi
  where fi.fee_account_id = fa.id and fi.paid_amount < fi.amount
  order by fi.due_date asc, fi.created_at asc limit 1
) nxt on true
where s.status = 'active';
grant select on public.finance_student_ledger to authenticated;
