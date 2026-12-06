-- Record explicit parent opt-in before queueing fee WhatsApp notifications.
alter table public.parents
  add column if not exists whatsapp_consent boolean not null default false,
  add column if not exists whatsapp_consent_at timestamptz,
  add column if not exists whatsapp_consent_source text;

alter table public.parents
  drop constraint if exists parents_whatsapp_consent_evidence_check;
alter table public.parents
  add constraint parents_whatsapp_consent_evidence_check
  check (
    whatsapp_consent = false
    or (
      whatsapp_consent_at is not null
      and nullif(btrim(coalesce(whatsapp_consent_source, '')), '') is not null
    )
  );

-- Parent contact details and consent are staff-managed; parent portal access
-- remains through access-code-validated SECURITY DEFINER RPCs.
drop policy if exists authenticated_all on public.parents;
drop policy if exists owner_admin_manage_parents on public.parents;
create policy owner_admin_manage_parents
  on public.parents for all to authenticated
  using ((select public.is_admin_or_owner()))
  with check ((select public.is_admin_or_owner()));
grant select, insert, update, delete on public.parents to authenticated;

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
  where event_key = 'fee_payment_received'
    and active = true
    and channel = 'whatsapp'
    and requires_approval = true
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

  -- No consent means no notification queue entry. The queue is approval-only;
  -- no provider send is initiated by this trigger.
  if t.id is not null
     and p.whatsapp_consent is true
     and coalesce(p.whatsapp_phone, p.phone) is not null then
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
      template_params, idempotency_key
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
      ),
      'fee_payment:' || new.id::text
    ) on conflict (idempotency_key) do nothing;
  end if;
  return new;
end;
$function$;
revoke all on function public.queue_fee_payment_whatsapp() from public, anon, authenticated;
