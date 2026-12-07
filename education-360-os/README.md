# Education 360 OS

A product-neutral, multi-tenant Education SaaS platform. Ramanujan Academy is the first pilot tenant, not the product identity.

## Development
1. Copy .env.example to .env.local.
2. Configure a dedicated staging Supabase project only.
3. Run npm install and npm run dev.
4. Run npm run build before opening a pull request.

## Architecture principles
- Every institute-owned record is tenant-scoped.
- Branch-scoped records also carry branch_id where relevant.
- Supabase Row Level Security is the authorization boundary; UI filters are not security.
- Central user identity is separated from tenant memberships and roles.
- Subscription plans control feature entitlements.
- Financial and admission agreements are immutable snapshots; corrections are audited.
- Never put service-role keys in browser environment variables.
- Do not connect production Ramanujan data until migrations, RLS policies and isolation tests pass.

## Initial module map
Platform administration, tenant onboarding, branches, Student Master, Student 360, Enquiry CRM, Admissions, Fees & Finance, Attendance, Assessments, Counselling, Communication, Reports and Integrations.
