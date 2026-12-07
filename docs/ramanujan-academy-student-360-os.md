# Ramanujan Academy Student 360 OS
## Product blueprint and implementation contract

Version: 1.0  
Status: Product design baseline  
Product principle: Every student has one longitudinal record, every concern has an owner and next action, and every dashboard metric drills down to its source records.

## 1. Product vision

Ramanujan Academy Student 360 is not a conventional coaching-class ERP. It is a Student Development Operating System connecting:
1. Admission promise and parent expectations.
2. Course, subject, batch and timetable allocation.
3. Lecture attendance and classroom participation.
4. Assessments, marks and topic-level learning gaps.
5. Teacher observations and positive strengths.
6. Student counselling and parent meetings.
7. Suggestions, action plans and follow-up outcomes.
8. Parent communication and acknowledgement.
9. Fees, concessions, receipts and agreed payment schedule.
10. Student growth over time.

The differentiator is the **Student Development Loop**:
Observe → Understand → Counsel → Agree actions → Follow up → Measure change → Share appropriate progress.

A note without an owner or follow-up should not silently disappear. A warning should never become a permanent label about a student.

## 2. Navigation architecture

### Owner Command Centre
- Overview
- Student 360
- Academic Performance
- Student Support & Counselling
- Admissions & Enquiries
- Fee Management Centre
- Attendance & Timetable
- Teachers & Staff
- Parent Communication
- Reports & Insights
- AI Operations
- Settings & Audit

### Role-based workspaces
- Owner: all institute records, approvals, confidential counselling records, audit and financial oversight.
- Authorised counsellor: assigned student profiles, counselling history, parent meetings, confidential notes and follow-ups.
- Teacher: assigned batches/students, attendance, assessments, homework and classroom observations; no confidential counselling notes.
- Academic coordinator: batch-level learning progress, test completion and observation follow-up; no confidential notes unless separately authorised.
- Accounts: fee structures, student fee accounts, concessions, receipts, payment plans and finance reports; no counselling notes.
- Parent/student: only their own authorised profile, attendance, results, notices, fee statement and parent-shareable meeting summary.

Permission is enforced in Supabase RLS and server-side operations, not merely by hiding navigation items.

## 3. Owner Command Centre

### Header
- Ramanujan Academy identity and current academic year.
- Global student search.
- Branch, class, board, batch and date filters.
- Refresh/data freshness indicator.
- Quick actions: Add enquiry, Admit student, Record attendance, Create test, Collect fee, Schedule parent meeting.

### KPI row
Each KPI must be calculated from real records and open a filtered drill-down:
- Active students
- Today's attendance rate (show denominator and unmarked count)
- Admissions pipeline and follow-ups due
- Tests awaiting marks/approval
- Students needing academic review
- Counselling/parent follow-ups due
- Fees overdue (from fee ledger, not legacy half-year payment proxy)
- Collection for selected period (from finance payments)

### Main panels
1. Today's operations: scheduled classes, attendance completion, absent students, teacher reports.
2. Student attention queue: attendance decline, repeated low test performance, unresolved teacher observation, missed follow-up. Every signal shows source, date, owner and suggested review action.
3. Academic pulse: tests scheduled, marks pending, latest test averages, subject/chapter trends.
4. Admission pipeline: enquiry stage counts, counsellor assignments, next follow-ups.
5. Finance pulse: collections, outstanding, overdue instalments, concessions awaiting approval.
6. Parent engagement: pending replies, meetings scheduled, promised follow-ups.
7. Recent activity: admissions, test approvals, attendance exceptions, fee receipts, meetings.

No invented trend percentages. If there is insufficient history, show “Not enough data yet”.

## 4. Student 360 page

Route proposal: /admin/students/:studentId (role-appropriate route for each workspace).

### Persistent student identity header
- Name, student ID, photo/avatar, class, board, academic year, branch, active course, batch and timetable.
- Parent/guardian names and verified contact numbers.
- Status and admission date.
- Actions: Edit profile, Print admission agreement, Schedule meeting, Add observation, Record payment.

### Overview
- Attendance: attended / scheduled lectures, present %, absent and late counts, date range.
- Academics: latest result, rolling average, subject-wise trend, tests pending.
- Fees: agreed total, scholarship, discount, net payable, paid till date, balance, next due.
- Engagement: homework completion if recorded, class participation trend, recent teacher observations.
- Support: open concerns, active action plans, next counselling/parent follow-up.

### Tabs
1. Overview
2. Admission & Agreement
3. Subjects, Batch & Timetable
4. Attendance & Lecture History
5. Tests & Academic Growth
6. Teacher Observations
7. Counselling & Parent Meetings (restricted)
8. Communication Timeline
9. Fees & Receipts
10. Documents & Audit History

### Timeline
Chronological events with filters: admission, attendance, test, teacher observation, counselling, parent meeting, communication, payment and fee change. Confidential events are omitted from all unauthorised queries and exports.

## 5. Teacher observation workflow

A short mobile-first form, designed for completion in under a minute:
- Student, batch, subject, lecture/date.
- Observation category: participation, attention, preparation/homework, peer collaboration, classroom conduct, confidence, learning strategy, strength/achievement.
- Evidence-based description: what was observed and in what context.
- Positive strength.
- Support needed.
- Suggested classroom action.
- Optional coordinator/counsellor referral.
- Visibility: teaching team / coordinator / counsellor referral. Confidential counselling content is never entered here.

Avoid subjective labels such as “lazy”, “weak”, “problem child” or fixed personality judgements. Record observable behaviours, context, strengths and support strategies. Provide correction history rather than silent overwrites.

## 6. Counselling and parent meeting workflow

Record:
- Meeting type: student counselling, parent meeting, joint meeting, follow-up.
- Date, participants and counsellor.
- Discussion summary.
- Confidential internal notes (restricted to authorised counsellors and owner).
- Student suggestions.
- Parent suggestions.
- Agreed actions, action owner and due date.
- Follow-up status and outcome.
- Separate parent-shareable summary.

The default is private. Sharing a summary with a parent requires an explicit action and preview. Confidential notes must never be copied into WhatsApp templates, parent PDFs, teacher views or general Student 360 exports.

## 7. Academic growth and analysis

Show multiple lenses, not a single student score:
- Subject trend by test date, with marks normalised to percentage where max marks differ.
- Chapter/topic mastery where question-level data exists.
- Class/batch context only where cohort data is sufficient.
- Attendance trend alongside assessment dates.
- Improvement after support/intervention.
- Missing-data indicators.

An early-attention signal is a prompt for a human review, not a diagnosis or automatic decision. Use explainable rules initially; evaluate thresholds against Ramanujan Academy's own historical data before enabling predictive AI.

## 8. Fee Structure & Admission Agreement Centre

### Fee structure master
Academic year, class, board, course, fee components, effective dates, active status and approval history.

### Student-level agreement
- Fee structure selected.
- Total course fee.
- Scholarship and eligibility/reason.
- Additional discount and approval.
- Final net fee.
- Instalment schedule with amount and due date.
- Payment mode commitments and notes.
- Agreed-by parent and staff, date/time.
- Versioned printout.

### Financial safety
- Duplicate structure: offer edit-existing, not duplicate insert.
- Wrong payment: reversal/void workflow with reason and owner approval.
- Never delete posted financial transactions silently.
- Preserve old fee agreements when a new structure is created.
- Receipt must show course fee, scholarship, discount, net payable, cumulative paid, balance due and payment received now.

## 9. Data model: reuse first, add only where needed

Existing tables identified in the current project include:
- students, student_enrollments, student_subjects
- student_attendance, class_sessions, class_logs
- tests, test_results, student_progress_reviews
- student_complaints, student_concerns, academic_interventions
- communications, parent_messages
- fee_structures, fee_accounts, fee_installments, fee_payments
- user_profiles

New structured records to consider:
- student_teacher_observations: student, teacher, batch/session, category, evidence, strength, support needed, visibility, follow-up, correction audit.
- student_counselling_sessions: meeting type, counsellor, summary, confidential notes, suggestions, actions, follow-up and separate parent-shareable summary.
- student_action_items: source event, action owner, due date, status, completion evidence.
- student_meeting_participants: meeting and participant role, if multiple parent/guardian participants are needed.

Before adding tables, inspect existing migrations and constraints; avoid duplicate concepts and preserve historical IDs.

## 10. Security, privacy and governance

- Supabase RLS on every student-linked table.
- Counselling records: only active authorised counsellors and owner; not generic admin by default.
- Teacher observations: teacher sees/creates observations for assigned students; coordinator access is scoped; owner has oversight.
- Parent-shareable summaries stored separately from confidential notes.
- Exports and printouts use role-specific field allowlists.
- Log view/export/edit/delete of sensitive counselling records where technically supported.
- Require a reason for corrections to sensitive notes.
- Soft-delete or void for operational records; preserve audit history.
- Do not expose sensitive content in client-side prefetches, broad dashboard queries or browser logs.

## 11. Delivery roadmap

### Phase 0 — Foundation
- Confirm current RLS and roles.
- Correct counselling migration policy to owner + explicitly authorised counsellor.
- Add action ownership and audit strategy.
- Verify fee and admission agreement data integrity.

### Phase 1 — Student 360 read view
- Student profile route.
- Unified profile header and overview.
- Read-only tabs using existing records.
- Timeline with strict confidential filtering.

### Phase 2 — Teacher observations
- Mobile-first teacher form.
- Batch-scoped access.
- Coordinator review queue.
- Student timeline integration.

### Phase 3 — Counselling and parent meetings
- Private counselling form.
- Parent meeting workflow.
- Action items and follow-up reminders.
- Separate parent-shareable summary.

### Phase 4 — Analytics
- Subject performance trends.
- Attendance/marks comparison.
- Support intervention outcomes.
- Explainable early-attention queue.

### Phase 5 — Dashboard and reporting
- Owner Command Centre.
- Counsellor daily worklist.
- Teacher batch workspace.
- Printable Student Development Report.

### Phase 6 — Quality and rollout
- Role-based test accounts.
- RLS tests for every role.
- Verify exports and PDFs do not leak confidential notes.
- Responsive/mobile testing.
- Build, smoke test, production deployment and rollback plan.

## 12. Acceptance criteria

- Any student can be found from the global search.
- Every dashboard metric drills down to its underlying records.
- Student 360 shows only verified records and clearly marks missing data.
- A teacher cannot read counselling notes via UI, API, direct table query or export.
- An authorised counsellor can see private notes and action history.
- Parent-shared summaries never contain confidential internal notes.
- A student performance chart shows assessment date, subject, obtained marks, maximum marks and missing results.
- Fee balance reconciles to net payable minus cumulative posted payments.
- Corrections preserve old values, author, timestamp and reason.
- No AI-generated risk label is shown as fact or used to make an automated student decision.

## Research references

- Canop coaching ERP: attendance, exams, fees, parent communication and engagement/early-warning workflows — https://www.canop.in/
- VTAVA coaching ERP: batch, test-series, chapter analytics, attendance and instalments — https://vtava.com/education/coaching-management
- TuitionERP: instalment fee management, attendance, tests, report cards and parent alerts — https://tuitionerp.com/features.html
- OECD Digital Education Outlook: tiered access and role-based access to identifiable education records — https://www.oecd.org/en/publications/oecd-digital-education-outlook-2023_c74f03de-en/full-report/data-and-technology-governance-fostering-trust-in-the-use-of-data_171e56b9.html
- OECD early-warning indicators: accuracy, accessibility, actionability and accountability — https://www.oecd.org/en/publications/2021/06/oecd-digital-education-outlook-2021_0f1487d9/full-report/component-12.html
