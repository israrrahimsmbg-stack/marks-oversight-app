---
title: Monday report flow (Power Automate), build guide
last_reviewed: 2026-12-08
review_every_days: 30
status: draft, ZACK to build in the Esto Care tenant
---

# Monday report flow: one email per person, shaped to their role

ZACK asked on 8 Dec 2026 for the Monday report to be automated in Power Automate. It should go to Mark, Hamida, Zara and ZACK, each shaped to their role, with **test mode** sending everything to ZACK only. The flow can be switched off until the app is fully built.

Claude can't create flows inside the Esto Care Microsoft 365 tenant. Follow this guide to build the flow in about 30 minutes. It uses **standard connectors only**: SharePoint, Office 365 Outlook and Office 365 Users (ADR-0002, licence guardrails). Until it is built, a Claude scheduled task sends the same emails to ZACK every Monday (`scripts/report/monday_role_emails.py` is the reference for the wording and rules).

## 1. Lists it needs (add to the South Oversight site)

The **HeadOffice** list in `POWER_PLATFORM_DESIGN.md` §2 gets three more columns:

| Person | Role (choice) | ReceivesMondayReport | ReportStyle (choice) | FocusAreas (multi choice) |
|---|---|---|---|---|
| Mark Horton | director | Yes | Summary (top 5 per section) | *(blank = all areas)* |
| Hamida El Khamlichi | head_compliance | Yes | Full (top 12 per section) | *(blank = all)* |
| Zara Hussain | operations | Yes | Full | Health & safety, Fire & property, Maintenance, Occupancy |
| Zakir Hussain | super_admin | Yes | Full + data check | *(blank = all)* |

A new one-row list, **ReportSettings**, with three columns:
- **TestMode** (Yes/No). Start on **Yes**.
- **TestRecipient** (Person). Set to ZACK.
- **AppLink** (text).

To stop the emails for a while, either set every ReceivesMondayReport to No, or simply **turn the flow off** (Power Automate → My flows → … → Turn off).

## 2. The flow, step by step

**Type:** Scheduled cloud flow. **Name:** `QA - Monday report`.

1. **Recurrence.** Interval 1 week, on Monday, at 07:00, time zone *(UTC+00:00) Dublin, Edinburgh, Lisbon, London*. For the first test, use **Run** from the flow page or a one-off 19:00 Dubai run, since there's no need to wait for Monday.
2. **Get items: ReportSettings.** Use Top Count 1 and store the result in the variables `TestMode`, `TestEmail` and `AppLink`.
3. **Get items: TrackerItems.** Filter query: `RagStatus ne 'Green' and RagStatus ne 'N/A'`. Turn Pagination on with a threshold of 5000.
4. **Get items: TrackerItems (in date count).** Filter `RagStatus eq 'Green'`, then use `length()` for the "In date" line.
5. **Get items: Actions.** Filter `Status eq 'Open'`, with Pagination on.
6. **Get items: HeadOffice.** Filter `ReceivesMondayReport eq 1`.
7. **Apply to each** HeadOffice person, using Concurrency 1:
   1. **Filter array (my items).** Keep TrackerItems where FocusAreas is empty, or where the item's `TrackerType/Category` is in FocusAreas:
      `@or(empty(items('Apply_to_each')?['FocusAreas']), contains(join(items('Apply_to_each')?['FocusAreas'],','), item()?['TrackerType_x003a_Category']?['Value']))`
   2. **Filter array (my actions).** Use the same test on the action's TrackerItem category.
   3. **Compose: cap.** `@if(equals(items('Apply_to_each')?['ReportStyle']?['Value'],'Summary (top 5 per section)'), 5, 12)`
   4. Build each section from the filtered arrays with **Filter array**, then **Select**, then **Create HTML table**:
      - **Not done:** RagStatus = Red and Kind = Recurring. Sort by DaysOverdue, highest first.
      - **Out of date:** Kind = Certificate or care record. Group repeats per resident reference, and **never show names**.
      - **Deficits:** done, but with not-met answers.
      - **Overdue actions:** NextStepDate earlier than today.
      - **Due in 7 days:** NextStepDate between today and today + 7.
      - **No deadline:** NextStepDate empty.
      Take `take(body('Select_x'), outputs('cap'))`, and add "…and N more in the app" when the length is greater than the cap.
   5. **Other areas line** (only when FocusAreas is set): show the counts of items left out, per section.
   6. **Data check block** (only for ReportStyle "Full + data check"): show the time of the last tracker refresh (from ReportLog) and how many TrackerItems are "Not recorded".
   7. **Compose: subject.** `QA weekly report (@{first(split(items('Apply_to_each')?['Person']?['DisplayName'],' '))}): South @{variables('WorstRag')}, week of @{formatDateTime(utcNow(),'d MMM yyyy')}`
   8. **Compose: to.** `@if(variables('TestMode'), variables('TestEmail'), items('Apply_to_each')?['Person']?['Email'])`
   9. **Send an email from a shared mailbox (V2)** (Office 365 Outlook). Mailbox: the shared mailbox IT gives us (open ask). When TestMode is on, put `[TEST for <name>]` at the front of the subject.
   10. **Create item: ReportLog.** Record ReportDate, SentTo, the totals as JSON and RunOutcome = Sent.
8. **Scope "Catch"**, set to run after the steps above has failed or timed out. Email ZACK the run link (`workflow()?['run']?['name']`) so a failed Monday doesn't go unnoticed (BR-21).

## 3. Rules the email must follow

These come from CLAUDE.md and the BRD:
- **Residents** are shown by reference only (R01). Staff are shown by role or by their work name.
- **Support workers** never receive it.
- "**Not recorded**" never counts as green.
- **Every rule and timing** is labelled UNVERIFIED until Hamida signs it off.
- **Each line** says what it is, how late it is, and links to the app.

## 4. Test plan

1. TestMode = Yes. Run the flow by hand, and check ZACK gets four emails, one per person, each with `[TEST for …]` in the subject.
2. Compare them with the Claude test emails from 8 Dec. The counts should match for the same data (ADR-0008: the flows must match the reference).
3. When Mark is happy, set TestMode = No. Until then, keep the flow **off** or leave TestMode on.
