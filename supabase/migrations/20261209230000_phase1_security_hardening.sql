-- Phase 1 security hardening: remove unnecessary public reads without disabling public enquiry submission.
-- Apply first in a non-production environment and smoke-test before promotion.

begin;

-- Enquiries: the public enquiry portal only needs INSERT. All reads/management remain authenticated.
drop policy if exists "public enquiry read" on public.enquiries;
revoke select on table public.enquiries from anon, public;

-- Student complaints are confidential student records.
drop policy if exists "public complaints read" on public.student_complaints;
revoke select on table public.student_complaints from anon, public;

-- Finance views must execute with the caller's privileges and underlying table RLS.
-- Do not allow anonymous access to student fee/collection information.
alter view public.finance_dashboard set (security_invoker = true);
alter view public.finance_receivables set (security_invoker = true);
revoke all on table public.finance_dashboard from anon, public;
revoke all on table public.finance_receivables from anon, public;
grant select on table public.finance_dashboard to authenticated;
grant select on table public.finance_receivables to authenticated;

commit;
