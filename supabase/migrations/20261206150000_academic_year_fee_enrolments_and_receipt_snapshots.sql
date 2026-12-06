-- Year-aware fee enrolments and immutable receipt snapshots.
-- Additive migration: existing student, fee, payment and receipt rows are preserved.

create table if not exists public.student_enrollments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete restrict,
  academic_year text not null,
  branch_id uuid references public.branches(id) on delete restrict,
  class_name text not null,
  board text,
  batch text,
  course_name text not null default 'General',
  admission_date date,
  status text not null default 'active' check (status in ('active','completed','withdrawn','transferred')),
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_enrollments_student_year_course_key unique (student_id, academic_year, course_name)
);

alter table public.fee_accounts
  add column if not exists enrollment_id uuid references public.student_enrollments(id) on delete restrict,
  add column if not exists academic_year text,
  add column if not exists branch_id uuid references public.branches(id),
  add column if not exists class_snapshot text,
  add column if not exists board_snapshot text,
  add column if not exists batch_snapshot text,
  add column if not exists course_name text;

-- Backfill one current-year enrolment per existing student. This records the
-- current student profile only; it does not fabricate unrecorded prior-year history.
insert into public.student_enrollments (
  student_id, academic_year, branch_id, class_name, board, batch,
  course_name, admission_date, status
)
select
  s.id,
  coalesce(nullif(s.academic_year, ''), '2026-27'),
  s.branch_id,
  s.class,
  s.board,
  s.batch,
  coalesce(fs.course_name, 'General'),
  s.admission_date,
  case when s.status = 'active' then 'active' else 'completed' end
from public.students s
left join public.fee_accounts fa on fa.student_id = s.id
left join public.fee_structures fs on fs.id = fa.fee_structure_id
on conflict (student_id, academic_year, course_name) do nothing;

-- Attach each existing fee account to the matching current enrolment and
-- snapshot its academic identity so later student promotions cannot rewrite history.
update public.fee_accounts fa
set enrollment_id = e.id,
    academic_year = e.academic_year,
    branch_id = e.branch_id,
    class_snapshot = e.class_name,
    board_snapshot = e.board,
    batch_snapshot = e.batch,
    course_name = e.course_name
from public.student_enrollments e
where e.student_id = fa.student_id
  and e.academic_year = coalesce(
    (select s.academic_year from public.students s where s.id = fa.student_id),
    '2026-27'
  )
  and e.course_name = coalesce(
    (select fs.course_name from public.fee_structures fs where fs.id = fa.fee_structure_id),
    'General'
  )
  and fa.enrollment_id is null;

-- Legacy rows without an enrolment retain their old one-account-per-student guard.
drop index if exists public.fee_accounts_one_ledger_per_student_unique_idx;
create unique index if not exists fee_accounts_one_legacy_ledger_per_student_idx
  on public.fee_accounts(student_id) where enrollment_id is null;
create unique index if not exists fee_accounts_one_ledger_per_enrollment_idx
  on public.fee_accounts(enrollment_id) where enrollment_id is not null;
create index if not exists student_enrollments_year_branch_class_idx
  on public.student_enrollments(academic_year, branch_id, class_name, status);
create index if not exists student_enrollments_student_idx
  on public.student_enrollments(student_id, academic_year);

alter table public.student_enrollments enable row level security;
drop policy if exists student_enrollments_owner_admin_all on public.student_enrollments;
create policy student_enrollments_owner_admin_all
  on public.student_enrollments for all to authenticated
  using ((select public.is_admin_or_owner()))
  with check ((select public.is_admin_or_owner()));
grant select, insert, update, delete on public.student_enrollments to authenticated;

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

  select * into v_enrollment
  from public.student_enrollments
  where id = p_enrollment_id
  for update;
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
    and effective_from <= current_date
    and (effective_to is null or effective_to >= current_date)
  for share;
  if not found then
    raise exception 'No active fee structure matches this enrolment, board and academic year' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.student_fee_concessions
    where student_id = v_enrollment.student_id
      and academic_year = v_enrollment.academic_year
      and active = true
      and (expires_on is null or expires_on >= current_date)
      and concession_type = 'custom_net_fee'
  ) then
    select count(*), max(concession_value)
      into v_custom_count, v_custom_net
    from public.student_fee_concessions
    where student_id = v_enrollment.student_id
      and academic_year = v_enrollment.academic_year
      and active = true
      and (expires_on is null or expires_on >= current_date)
      and concession_type = 'custom_net_fee';

    if v_custom_count <> 1 or exists (
      select 1 from public.student_fee_concessions
      where student_id = v_enrollment.student_id
        and academic_year = v_enrollment.academic_year
        and active = true
        and (expires_on is null or expires_on >= current_date)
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
    where student_id = v_enrollment.student_id
      and academic_year = v_enrollment.academic_year
      and active = true
      and (expires_on is null or expires_on >= current_date);

    if v_percent > 100 then
      raise exception 'Combined percentage concessions cannot exceed 100 percent' using errcode = '22023';
    end if;
    v_discount := least(v_fee.fee_amount, v_fixed + round(v_fee.fee_amount * v_percent / 100, 2));
    v_scholarship := least(v_fee.fee_amount - v_discount, v_scholarship);
    v_net := greatest(0, v_fee.fee_amount - v_discount - v_scholarship);
  end if;

  select * into v_account
  from public.fee_accounts
  where enrollment_id = v_enrollment.id
  for update;

  if found then
    select coalesce(sum(amount), 0) + v_account.opening_collected
      into v_paid
    from public.fee_payments
    where fee_account_id = v_account.id;
    if v_paid > v_net then
      raise exception 'Collected amount exceeds the proposed net fee; reconcile this enrolment before changing its fee' using errcode = '22023';
    end if;
    v_before := to_jsonb(v_account);
    update public.fee_accounts set
      total_fee = v_fee.fee_amount,
      scholarship = v_scholarship,
      discount = v_discount,
      net_fee = v_net,
      fee_structure_id = v_fee.id,
      academic_year = v_enrollment.academic_year,
      branch_id = v_enrollment.branch_id,
      class_snapshot = v_enrollment.class_name,
      board_snapshot = v_enrollment.board,
      batch_snapshot = v_enrollment.batch,
      course_name = v_enrollment.course_name,
      fee_applied_at = now(),
      fee_applied_by = v_actor,
      updated_at = now()
    where id = v_account.id
    returning * into v_account;
  else
    insert into public.fee_accounts (
      student_id, enrollment_id, academic_year, branch_id,
      class_snapshot, board_snapshot, batch_snapshot, course_name,
      total_fee, scholarship, discount, net_fee, fee_structure_id,
      fee_applied_at, fee_applied_by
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
    'success', true,
    'enrollment_id', v_enrollment.id,
    'student_id', v_enrollment.student_id,
    'fee_account_id', v_account.id,
    'fee_structure_id', v_fee.id,
    'academic_year', v_enrollment.academic_year,
    'total_fee', v_fee.fee_amount,
    'scholarship', v_scholarship,
    'discount', v_discount,
    'net_fee', v_net,
    'collected', v_paid,
    'outstanding', greatest(0, v_net - v_paid)
  );
end;
$function$;

revoke all on function public.apply_enrollment_fee_structure(uuid, uuid, text) from public, anon;
grant execute on function public.apply_enrollment_fee_structure(uuid, uuid, text) to authenticated;

-- Keep the legacy RPC callable, but route it to the correct academic-year/course enrolment.
create or replace function public.apply_student_fee_structure(
  p_student_id uuid,
  p_fee_structure_id uuid,
  p_reason text default 'Apply standard fee structure'
) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $function$
declare
  v_student public.students%rowtype;
  v_fee public.fee_structures%rowtype;
  v_enrollment_id uuid;
begin
  if auth.uid() is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may apply a fee structure' using errcode = '42501';
  end if;
  select * into v_student from public.students where id = p_student_id for update;
  if not found then raise exception 'Student not found' using errcode = 'P0002'; end if;
  select * into v_fee from public.fee_structures
  where id = p_fee_structure_id and is_active = true
    and effective_from <= current_date
    and (effective_to is null or effective_to >= current_date);
  if not found then raise exception 'Fee structure not found or inactive' using errcode = 'P0002'; end if;
  if v_fee.class <> v_student.class or (v_fee.board <> 'Any' and v_fee.board <> coalesce(v_student.board, '')) then
    raise exception 'Fee structure does not match the student class and board' using errcode = '22023';
  end if;

  select id into v_enrollment_id
  from public.student_enrollments
  where student_id = p_student_id
    and academic_year = v_fee.academic_year
    and course_name = v_fee.course_name
  for update;

  if v_enrollment_id is null then
    insert into public.student_enrollments (
      student_id, academic_year, branch_id, class_name, board, batch,
      course_name, admission_date, status, created_by
    ) values (
      v_student.id, v_fee.academic_year, v_student.branch_id, v_student.class,
      v_student.board, v_student.batch, v_fee.course_name, v_student.admission_date,
      case when v_student.status = 'active' then 'active' else 'completed' end, auth.uid()
    )
    returning id into v_enrollment_id;
  end if;

  return public.apply_enrollment_fee_structure(v_enrollment_id, p_fee_structure_id, p_reason);
end;
$function$;

revoke all on function public.apply_student_fee_structure(uuid, uuid, text) from public, anon;
grant execute on function public.apply_student_fee_structure(uuid, uuid, text) to authenticated;


-- Existing opening collections are part of the paid balance. Keep the atomic
-- payment RPC and schedule generator consistent with the new year-aware ledger.
create or replace function public.record_fee_payment(
  p_fee_account_id uuid,
  p_payment_date date,
  p_amount numeric,
  p_payment_mode text,
  p_reference_number text default null,
  p_notes text default null,
  p_fee_type text default 'Tuition Fee',
  p_cash_bank text default 'Cash'
) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $function$
declare
  v_actor uuid := auth.uid();
  v_account public.fee_accounts%rowtype;
  v_student public.students%rowtype;
  v_payment public.fee_payments%rowtype;
  v_paid_before numeric(12,2) := 0;
  v_outstanding_before numeric(12,2) := 0;
  v_outstanding_after numeric(12,2) := 0;
begin
  if v_actor is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may record a fee payment' using errcode = '42501';
  end if;
  if p_fee_account_id is null then raise exception 'Fee account is required' using errcode = '22023'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Payment amount must be greater than zero' using errcode = '22023'; end if;
  if nullif(btrim(coalesce(p_payment_mode, '')), '') is null then
    raise exception 'Payment mode is required' using errcode = '22023';
  end if;

  select * into v_account from public.fee_accounts where id = p_fee_account_id for update;
  if not found then raise exception 'Fee account not found' using errcode = 'P0002'; end if;
  if v_account.net_fee < 0 then raise exception 'Fee account has an invalid net fee' using errcode = '22023'; end if;

  select * into v_student from public.students where id = v_account.student_id;
  if not found then raise exception 'Linked student not found' using errcode = 'P0002'; end if;

  select coalesce(sum(amount), 0) + coalesce(v_account.opening_collected, 0)
    into v_paid_before
  from public.fee_payments
  where fee_account_id = v_account.id;

  v_outstanding_before := greatest(0, v_account.net_fee - v_paid_before);
  if p_amount > v_outstanding_before then
    raise exception 'Payment amount exceeds the remaining fee of %', v_outstanding_before using errcode = '22023';
  end if;

  insert into public.fee_payments (
    fee_account_id, payment_date, amount, payment_mode,
    reference_number, notes, branch_id, fee_type, cash_bank
  ) values (
    v_account.id,
    coalesce(p_payment_date, current_date),
    round(p_amount, 2),
    btrim(p_payment_mode),
    nullif(btrim(coalesce(p_reference_number, '')), ''),
    nullif(btrim(coalesce(p_notes, '')), ''),
    coalesce(v_account.branch_id, v_student.branch_id),
    coalesce(nullif(btrim(coalesce(p_fee_type, '')), ''), 'Tuition Fee'),
    coalesce(nullif(btrim(coalesce(p_cash_bank, '')), ''), 'Cash')
  ) returning * into v_payment;

  v_outstanding_after := greatest(0, v_outstanding_before - v_payment.amount);

  insert into public.finance_audit_log (
    actor_user_id, action, entity_type, entity_id, before_data, after_data, reason
  ) values (
    v_actor, 'record_fee_payment', 'fee_payments', v_payment.id,
    jsonb_build_object('outstanding_before', v_outstanding_before, 'paid_before', v_paid_before),
    jsonb_build_object(
      'receipt_number', v_payment.receipt_number,
      'amount', v_payment.amount,
      'outstanding_after', v_outstanding_after,
      'payment_mode', v_payment.payment_mode
    ),
    coalesce(nullif(btrim(p_notes), ''), 'Fee payment recorded')
  );

  return jsonb_build_object(
    'success', true,
    'payment_id', v_payment.id,
    'receipt_number', v_payment.receipt_number,
    'student_id', v_student.id,
    'student_name', v_student.name,
    'fee_account_id', v_account.id,
    'payment_date', v_payment.payment_date,
    'amount', v_payment.amount,
    'total_fee', v_account.total_fee,
    'net_fee', v_account.net_fee,
    'paid_before', v_paid_before,
    'paid_after', v_paid_before + v_payment.amount,
    'outstanding_before', v_outstanding_before,
    'outstanding_after', v_outstanding_after
  );
end;
$function$;
revoke all on function public.record_fee_payment(uuid, date, numeric, text, text, text, text, text) from public, anon;
grant execute on function public.record_fee_payment(uuid, date, numeric, text, text, text, text, text) to authenticated;

create or replace function public.create_fee_installment_schedule(
  p_fee_account_id uuid,
  p_installment_count integer,
  p_first_due_date date,
  p_interval_months integer default 1
) returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $function$
declare
  v_actor uuid := auth.uid();
  v_account public.fee_accounts%rowtype;
  v_existing integer;
  v_i integer;
  v_base numeric(12,2);
  v_amount numeric(12,2);
  v_total numeric(12,2) := 0;
  v_paid numeric(12,2) := 0;
  v_remaining numeric(12,2) := 0;
begin
  if v_actor is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may create an instalment schedule' using errcode = '42501';
  end if;
  if p_installment_count < 1 or p_installment_count > 24 then
    raise exception 'Instalment count must be between 1 and 24' using errcode = '22023';
  end if;
  if p_first_due_date is null or p_interval_months < 1 or p_interval_months > 12 then
    raise exception 'Enter a valid first due date and interval' using errcode = '22023';
  end if;

  select * into v_account from public.fee_accounts where id = p_fee_account_id for update;
  if not found then raise exception 'Fee account not found' using errcode = 'P0002'; end if;

  select count(*) into v_existing from public.fee_installments where fee_account_id = p_fee_account_id;
  if v_existing > 0 then
    raise exception 'An instalment schedule already exists. Do not create a duplicate schedule' using errcode = '23505';
  end if;

  select coalesce(sum(amount), 0) + coalesce(v_account.opening_collected, 0)
    into v_paid
  from public.fee_payments
  where fee_account_id = p_fee_account_id;

  v_remaining := greatest(0, v_account.net_fee - v_paid);
  if v_remaining <= 0 then raise exception 'No outstanding balance remains to schedule' using errcode = '22023'; end if;

  v_base := floor((v_remaining / p_installment_count) * 100) / 100;
  for v_i in 1..p_installment_count loop
    if v_i = p_installment_count then
      v_amount := round(v_remaining - v_total, 2);
    else
      v_amount := v_base;
    end if;
    insert into public.fee_installments(fee_account_id, due_date, amount, paid_amount, status)
    values (
      p_fee_account_id,
      (p_first_due_date + make_interval(months => (v_i - 1) * p_interval_months))::date,
      v_amount, 0, 'pending'
    );
    v_total := v_total + v_amount;
  end loop;

  return jsonb_build_object(
    'success', true, 'fee_account_id', p_fee_account_id,
    'installments_created', p_installment_count, 'scheduled_amount', v_total,
    'already_collected', v_paid, 'outstanding_scheduled', v_remaining
  );
end;
$function$;
revoke all on function public.create_fee_installment_schedule(uuid, integer, date, integer) from public, anon;
grant execute on function public.create_fee_installment_schedule(uuid, integer, date, integer) to authenticated;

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
  greatest(0, coalesce(nxt.amount, 0) - coalesce(nxt.paid_amount, 0)) as next_installment_amount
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

create or replace view public.finance_receipt_register
with (security_invoker = true) as
select
  fp.id as payment_id,
  fp.receipt_number,
  fp.payment_date,
  fp.amount,
  fp.payment_mode,
  fp.reference_number,
  fp.fee_type,
  fp.cash_bank,
  fp.notes,
  coalesce(fa.branch_id, s.branch_id, fp.branch_id) as branch_id,
  fa.student_id,
  s.name as student_name,
  coalesce(fa.class_snapshot, s.class) as class,
  coalesce(fa.board_snapshot, s.board) as board,
  coalesce(fa.academic_year, s.academic_year) as academic_year,
  fa.total_fee,
  fa.scholarship,
  fa.discount,
  fa.net_fee,
  fp.next_installment_due_date,
  fp.fee_account_id,
  fa.batch_snapshot as batch,
  fa.course_name,
  b.name as branch_name,
  coalesce(fa.opening_collected, 0) +
    sum(fp.amount) over (
      partition by fp.fee_account_id
      order by fp.payment_date, fp.created_at, fp.id
      rows between unbounded preceding and current row
    ) as cumulative_paid,
  greatest(0, coalesce(fa.net_fee, 0) - (
    coalesce(fa.opening_collected, 0) +
    sum(fp.amount) over (
      partition by fp.fee_account_id
      order by fp.payment_date, fp.created_at, fp.id
      rows between unbounded preceding and current row
    )
  )) as outstanding_after_payment
from public.fee_payments fp
join public.fee_accounts fa on fa.id = fp.fee_account_id
join public.students s on s.id = fa.student_id
left join public.branches b on b.id = coalesce(fa.branch_id, s.branch_id, fp.branch_id);
grant select on public.finance_receipt_register to authenticated;

create table if not exists public.finance_receipt_counters (
  financial_year text not null,
  class_code text not null,
  batch_code text not null,
  last_value bigint not null default 0,
  updated_at timestamptz not null default now(),
  primary key (financial_year, class_code, batch_code)
);
alter table public.finance_receipt_counters enable row level security;
revoke all on public.finance_receipt_counters from public, anon, authenticated;

create or replace function public.next_finance_receipt_number_for_account(
  p_fee_account_id uuid,
  p_payment_date date default current_date
) returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $function$
declare
  v_year integer;
  v_fy text;
  v_class text;
  v_batch text;
  v_next bigint;
begin
  select
    coalesce(nullif(fa.class_snapshot, ''), s.class, 'NA'),
    coalesce(nullif(fa.batch_snapshot, ''), 'GEN')
  into v_class, v_batch
  from public.fee_accounts fa
  join public.students s on s.id = fa.student_id
  where fa.id = p_fee_account_id;

  if v_class is null then
    return public.next_finance_receipt_number(coalesce(p_payment_date, current_date));
  end if;

  v_year := extract(year from coalesce(p_payment_date, current_date))::integer
    - case when extract(month from coalesce(p_payment_date, current_date)) < 4 then 1 else 0 end;
  v_fy := right(v_year::text, 2) || '-' || right((v_year + 1)::text, 2);
  v_class := left(coalesce(nullif(regexp_replace(upper(v_class), '[^A-Z0-9]+', '', 'g'), ''), 'NA'), 8);
  v_batch := left(coalesce(nullif(regexp_replace(upper(v_batch), '[^A-Z0-9]+', '', 'g'), ''), 'GEN'), 8);

  insert into public.finance_receipt_counters(financial_year, class_code, batch_code, last_value)
  values (v_fy, v_class, v_batch, 1)
  on conflict (financial_year, class_code, batch_code)
  do update set last_value = public.finance_receipt_counters.last_value + 1,
                updated_at = now()
  returning last_value into v_next;

  return 'RA/' || v_fy || '/' || v_class || '/' || v_batch || '/' || lpad(v_next::text, 4, '0');
end;
$function$;
revoke all on function public.next_finance_receipt_number_for_account(uuid, date) from public, anon, authenticated;

create or replace function public.assign_finance_receipt_number()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $function$
begin
  if auth.uid() is not null and not public.is_admin_or_owner() then
    raise exception 'Not authorised to create finance receipts' using errcode = '42501';
  end if;
  if new.receipt_number is null or btrim(new.receipt_number) = '' then
    new.receipt_number := public.next_finance_receipt_number_for_account(new.fee_account_id, new.payment_date);
  end if;
  return new;
end;
$function$;
revoke all on function public.assign_finance_receipt_number() from public, anon, authenticated;

-- Queue payment notifications for approval only; never send directly from this trigger.
create or replace function public.queue_fee_payment_whatsapp()
returns trigger
language plpgsql
security definer
set search_path = public
as $function$
declare
  t public.communication_templates%rowtype;
  s public.students%rowtype;
  p public.parents%rowtype;
  v_account public.fee_accounts%rowtype;
  v_paid numeric(12,2) := 0;
  v_outstanding numeric(12,2) := 0;
  v_next_due date;
  v_message text;
begin
  select * into t
  from public.communication_templates
  where event_key = 'fee_payment_received' and active = true
  limit 1;

  select fa.* into v_account
  from public.fee_accounts fa
  where fa.id = new.fee_account_id;

  select st.* into s
  from public.students st
  where st.id = v_account.student_id;

  if s.id is not null then
    select * into p from public.parents where id = s.parent_id limit 1;
  end if;

  if t.id is not null and coalesce(p.whatsapp_phone, p.phone) is not null then
    select coalesce(sum(amount), 0) + coalesce(v_account.opening_collected, 0)
      into v_paid
    from public.fee_payments
    where fee_account_id = new.fee_account_id;
    v_outstanding := greatest(0, coalesce(v_account.net_fee, 0) - v_paid);

    select min(due_date) into v_next_due
    from public.fee_installments
    where fee_account_id = new.fee_account_id and paid_amount < amount;

    v_message := replace(t.body, '{student_name}', coalesce(s.name, ''));
    v_message := replace(v_message, '{amount}', coalesce(new.amount::text, ''));
    v_message := replace(v_message, '{receipt_number}', coalesce(new.receipt_number, ''));
    v_message := replace(v_message, '{outstanding}', v_outstanding::text);
    v_message := replace(v_message, '{next_due_date}', coalesce(to_char(v_next_due, 'DD Mon YYYY'), 'Not scheduled'));

    insert into public.communication_queue (
      event_key, channel, recipient_type, recipient_name, recipient_phone,
      student_id, parent_id, template_id, message, status, requires_approval,
      template_params
    ) values (
      'fee_payment_received', 'whatsapp', 'parent',
      coalesce(p.name, s.parent_name), coalesce(p.whatsapp_phone, p.phone),
      s.id, p.id, t.id, v_message, 'pending', true,
      jsonb_build_object(
        'student_name', s.name,
        'amount', new.amount,
        'receipt_number', new.receipt_number,
        'outstanding', v_outstanding,
        'next_due_date', v_next_due
      )
    );
  end if;
  return new;
end;
$function$;
revoke all on function public.queue_fee_payment_whatsapp() from public, anon, authenticated;
