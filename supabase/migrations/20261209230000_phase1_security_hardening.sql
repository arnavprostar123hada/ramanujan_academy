-- Phase 1 security hardening: remove unnecessary public enquiry reads and secure finance views.
-- Apply first in a non-production environment and smoke-test before promotion.

begin;

-- The public enquiry portal only needs INSERT. All reads and management remain authenticated.
drop policy if exists "public enquiry read" on public.enquiries;
revoke select on table public.enquiries from anon, public;

-- Finance views must execute with the caller's privileges and underlying table RLS.
-- Do not allow anonymous access to student fee/collection information.
alter view public.finance_dashboard set (security_invoker = true);
alter view public.finance_receivables set (security_invoker = true);
revoke all on table public.finance_dashboard from anon, public;
revoke all on table public.finance_receivables from anon, public;
grant select on table public.finance_dashboard to authenticated;
grant select on table public.finance_receivables to authenticated;

commit;
