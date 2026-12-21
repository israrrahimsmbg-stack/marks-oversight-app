---
title: Elicitation questions
status: OPEN
last_reviewed: 2026-11-26
review_every_days: 7
---

# Elicitation questions

From `Elicitation_Questionnaire.docx` (19 Nov 2026), plus specialist additions marked **(new)**. ★ = ask first.

When a question is answered: fill **Answer**, set **Status** to `answered (date, who)`, copy the outcome into `BRD.md`, and log it in `memory/decisions.md`.


## A. Mark: Vision and Purpose (ask Mark/Yasmin)

| ID | Question | Answer | Status |
|---|---|---|---|
| A1 | ★ In one sentence, what does success look like for you three months after this goes live? | | open |
| A2 | ★ What specific incident or question from Abi caught you out? What information would have prevented it? | | open |
| A3 | ★ Is this one app or two? What is your own definition of each? | | open |
| A4 | What decisions will you make from this data each Monday? | | open |
| A5 | Which areas matter most first: compliance, finance, voids, hospital clients, housing benefit, other? Rank them. | | open |
| A6 | What is the deadline you care about, and what is the minimum you need by then? | | open |

## B. Mark: Reporting

| ID | Question | Answer | Status |
|---|---|---|---|
| B1 | ★ Weekly report: what sections, in what order? Can you show an example or sketch? | | open |
| B2 | ★ Format: email, PDF, dashboard, or all? What time Monday? | | open |
| B3 | Do you want a daily update too? Only exceptions or everything? | | open |
| B4 | Who else receives the report (Yasmin, Hamida, Abi, managers)? | | open |
| B5 | ★ RAG: what makes an item Red, Amber, Green? (e.g. Red = expired, Amber = due within 30 days). Different for each type? | | open |
| B6 | What time horizons: 7, 14, 21, 30, 90 days? | | open |
| B7 | When you click a number (e.g. 13 certificates), what do you expect to see? Which columns? | | open |
| B8 | What does 'next action' look like? Free text, owner plus date, status? | | open |
| B9 | Do you want to assign or reprioritise actions inside the app, or just see them? | | open |
| B10 | Should the app alert you instantly for certain reds (which ones)? | | open |

## C. Hamida: Compliance and QA content

| ID | Question | Answer | Status |
|---|---|---|---|
| C1 | ★ Full list of trackers per service (QA audit, fire log, medication, certificates, occupancy, support plans, risk assessments, reviews, support/funding packages, other). Which are final and which are changing? | | open |
| C2 | ★ For each tracker: who completes it, who owns it, how often, what fields, what counts as 'done'? | | open |
| C3 | Old trackers vs new trackers: which should the app use? Is the new set identical for every house? | | open |
| C4 | What do you check when you do a QA visit? Please share the checklist. | | open |
| C5 | Which items are legal requirements versus internal policy? | | open |
| C6 | Rules: expiry periods for each certificate (fire alarm 6 months, EPC 5/10 years, gas, electrical, others). | | open |
| C7 | How should the medication audit work given medication is recorded in PCS? | | open |
| C8 | What evidence should be attached (photos, documents, signatures)? | | open |
| C9 | How do you want to validate the data in the existing app? | | open |
| C10 | (new) For each certificate, who is the duty holder: Esto Care, the landlord / housing association, or both? Do we hold a copy? | | open |
| C11 | (new) Which services are CQC-registered locations, and which are supported living where CQC regulates the personal care only? | | open |

## D. Escalation and Notifications

| ID | Question | Answer | Status |
|---|---|---|---|
| D1 | ★ After how many days without an update should the service manager be notified? Head office? | | open |
| D2 | Who is notified at each level (service manager, deputy, team leader, Mark, Hamida)? Support workers are excluded; confirm. | | open |
| D3 | Channel: email, in-app, Teams, SMS? | | open |
| D4 | What if the manager is on leave? Is there a delegate? | | open |
| D5 | How often should reminders repeat? | | open |
| D6 | (new) Should some reds alert head office instantly, skipping the grace period (e.g. gas certificate expired, fire alarm fault)? | | open |

## E. Users, Roles and Access

| ID | Question | Answer | Status |
|---|---|---|---|
| E1 | List all services and the service manager, deputy, team leaders for each. | | open |
| E2 | Who can view what? Who can edit, close an item, or override? | | open |
| E3 | How should users log in (company Microsoft account)? | Yes: IT requires staff to sign in with company Microsoft accounts (Entra ID). | answered (2026-11-20, ZACK relaying IT) |
| E4 | Who administers the app (add services, users, rules)? | | open |
| E5 | Do managers use PC, phone or tablet? | | open |

## F. Yasmin: Scope, Priority, Governance

| ID | Question | Answer | Status |
|---|---|---|---|
| F1 | ★ Confirm phasing: Operations app live Tue 24 Nov, then reporting, then manager tracker. Correct? | | open |
| F2 | Who signs off requirements for each phase? | | open |
| F3 | Finance scope: what do you and Jawad want in the weekly finance report? | | open |
| F4 | Is the manager tracker meant to replace Hamida's Excel trackers? | | open |
| F5 | Rollout plan: demo date, training for managers, who supports them? | | open |
| F6 | Data sources: where does data live (SharePoint, Excel, PCS, finance system)? Can we get access? | | open |
| F7 | (new) Is the Operations app in the `esto-care-operations` repo the version going live on 24 Nov, or is there another version (e.g. with housing benefit and money loss)? | | open |

## G. Data, Integration, Non-functional

| ID | Question | Answer | Status |
|---|---|---|---|
| G1 | Which existing systems must we connect to or import from? | | open |
| G2 | Who is responsible for data accuracy and uploads? | | open |
| G3 | Data retention and audit trail requirements; any GDPR concerns (service user data)? | | open |
| G4 | Hosting preferences and IT approval needed? | | open |
| G8 | (new) Staff plan: Microsoft 365 Business Basic (answered by ZACK 2026-11-20). Still to ask: Which Power Platform environment should we build in, and is it a Managed Environment? Can we have a SharePoint site and a shared mailbox for the report? | | open |
| G5 | How many users and services at launch and in 12 months? | | open |
| G6 | (new) Is a DPIA already in place for the Operations app, and who is the Data Protection Officer / IG lead? | | open |

## H. Risks and Constraints

| ID | Question | Answer | Status |
|---|---|---|---|
| H1 | What has gone wrong with past tools or trackers? | | open |
| H2 | What could make managers not use it? | | open |
| H3 | Budget, tools and time constraints? | | open |
| H4 | Anything Mark has said he does not want? | | open |

## Q. QA app (new, 26 Nov 2026)

| # | Question | Ask | Answer | Status |
|---|---|---|---|---|
| Q1 | ★ Head office copied into every alert (Mark's email, 24 Nov), or only escalations plus the Monday report (recommended, to keep inboxes usable)? | Mark | | open |
| Q2 | ★ Keep IronOak H&S, maintenance and occupancy on the app against Zara's preference? Built in and switchable per home. | Mark, Zara | | open |
| Q3 | When is a monthly check due (assumed 3 days after its 4th week) and a quarterly (7 days after week 13)? | Hamida | | open |
| Q4 | Supervision frequency (8 weeks assumed) and renewal periods for each mandatory training course? | Hamida | | open |
| Q5 | Hall Close go-live date for alerts, after one week of shadow mode? | Mark, Hamida | | open |
| Q6 | Live front end: Power Apps canvas app, or this web page hosted in SharePoint with Microsoft sign-in? | IT, ZACK | | open |
| Q7 | Do onboarding documents count as late 7 days after move-in, and which documents are required? | Hamida, finance | | open |
| Q8 | Who signs off a completed action: service manager, or always head office for 999 items? | Hamida | | open |
| Q9 | Is the proposed home RAG right? Red = a 999 item (finance, medication, H&S, fire & certificates) not done or out of date, or an action 14+ days over; Amber = anything else outstanding, deficits, overdue actions or no deadline; Green = nothing. | Mark | | open |
| Q10 | Care records (support plans, risk assessments, council reviews, funding packages, DoLS): which tracker holds the review dates per resident, a new per-home tracker or the occupancy tracker? Are 6-monthly support plan and risk assessment reviews the right policy? | Hamida | | open |
| Q12 | Excel trackers become read-only copies written by the app (ADR-0011). Who may still edit them directly (for example the compliance lead and service manager), and should their Excel edits ever flow back into the app or be corrections only? | ZACK, Hamida | | open |
| Q11 | Should certificates and care records alert 30, 14, 7 and 1 days before they fall due, and escalate to head office at 14 days over (as checks do)? | Hamida | | open |

## Documents to request

| Document | From | Status |
|---|---|---|
| Mark's QA documents and where the information sits | | requested |
| Hamida's trackers for one house (all) | | requested |
| Example current weekly/monthly reports | | requested |
| Org chart / service and manager list | | requested |
| Rules and expiry periods for each certificate | | requested |
| (new) Current Excel trackers for the Grange, incl. dashboards | Hamida | requested |
| (new) Landlord / housing association list per service | Yasmin / Hamida | requested |
