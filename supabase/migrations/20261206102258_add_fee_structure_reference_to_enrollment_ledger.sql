create or replace view public.finance_enrollment_ledger
with (security_invoker = true) as
select
  e.id as enrollment_id,
  e.student_id,
  s.name as student_name,
  e.academic_year,
  e.branch_id,
  b.name as branch_name,
  e.class_name as class,
  e.board,
  e.batch,
  e.course_name,
  e.admission_date,
  e.status as enrollment_status,
  fa.id as fee_account_id,
  coalesce(fa.total_fee, 0) as total_fee,
  coalesce(fa.scholarship, 0) as scholarship,
  coalesce(fa.discount, 0) as discount,
  coalesce(fa.net_fee, 0) as net_fee,
  coalesce(pay.paid, coalesce(fa.opening_collected, 0)) as paid,
  greatest(0, coalesce(fa.net_fee, 0) - coalesce(pay.paid, coalesce(fa.opening_collected, 0))) as outstanding,
  nxt.due_date as next_installment_due_date,
  greatest(0, coalesce(nxt.amount, 0) - coalesce(nxt.paid_amount, 0)) as next_installment_amount,
  fa.fee_structure_id
from public.student_enrollments e
join public.students s on s.id = e.student_id
left join public.branches b on b.id = e.branch_id
left join public.fee_accounts fa on fa.enrollment_id = e.id
left join lateral (
  select coalesce(sum(fp.amount), 0) + coalesce(fa.opening_collected, 0) as paid
  from public.fee_payments fp
  where fp.fee_account_id = fa.id
) pay on true
left join lateral (
  select fi.due_date, fi.amount, fi.paid_amount
  from public.fee_installments fi
  where fi.fee_account_id = fa.id and fi.paid_amount < fi.amount
  order by fi.due_date, fi.created_at, fi.id
  limit 1
) nxt on true;

grant select on public.finance_enrollment_ledger to authenticated;