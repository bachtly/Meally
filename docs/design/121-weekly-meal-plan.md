# Weekly meal plan with eat-out and reminders: design

Status: approved · Issue: #121 · Date: 2026-11-29

## Context and scope

Meally already has a week planner (`meal-plan` flag): recipes or free-text notes on a day and meal slot, a rule-based
"Surprise me", an iCal feed and "Add week to shopping list" (`docs/design/features/meal-plan.md`,
`docs/design/features/meal-plan-web.md`, `apps/web/src/features/meal-plan/PlanPage.tsx`). It has Web Push for Snaps
(`docs/design/features/push.md`) and a per-owner, time-zone-aware daily tick (`digestDue` in
`apps/server/src/features/webhooks/service.ts:160`).

The issue asks for three new things on top of it:

1. A day can be cooked, eaten out, or mixed.
2. A list of eat-out dishes, each with where to get it, that you pick from without a recipe.
3. A notification each evening about tomorrow's meals.

It also asks for research (existing apps, common UI, AI) and mockups. Both are below and in Storybook under
`Mockups/121 Weekly plan/`.

## Goals and non-goals

Goals: plan any meal slot as "cook" (recipe) or "eat out" (dish from your list); keep a personal eat-out list; get one
reminder at a time you choose, the evening before.

Non-goals (v1): AI planning (see Research), restaurant search or maps APIs, sharing the eat-out list with Friends,
budgets or nutrition for eat-out meals, auto-filling a whole week.

## Requirements

- **R1 Eat-out list.** Create, edit, delete and list your eat-out dishes: name (required), place (optional), location
  (optional free text or a map link), note (optional).
  - AC1: CRUD works for the owner; another user, a Friend, and a pending or removed Friendship all get 404.
  - AC2: A dish without a place or location is valid. Name is 1–120 characters.
- **R2 Plan an eat-out meal.** In the Add sheet, choose Cook (recipe), Eat out (dish) or Note.
  - AC3: An entry has exactly one of `recipeId`, `eatOutId` or `title`; the API returns 400 otherwise.
  - AC4: Deleting a dish keeps planned entries, showing the dish name they were saved with.
  - AC5: Eat-out entries are skipped by "Add week to shopping list" and appear in iCal as "Eat out: <dish> · <place>".
- **R3 Cook, eat out or mixed.** Each day shows what kind of day it is.
  - AC6: The day label is derived from its entries: all recipes → "Cook", all eat-out → "Eat out", both → "Mixed",
    none → no label. Notes don't count.
- **R4 Evening reminder.** Opt in per account, choose a time (default 20:00) and time zone; each device that has
  notifications on gets "Tomorrow: Dinner · Pho bo (Pho 24)…".
  - AC7: At most one reminder per local day, sent within 2 h after the chosen time; a missed window sends nothing.
  - AC8: If tomorrow has nothing planned, nothing is sent (Q2).
  - AC9: Tapping the notification opens `/plan?date=<tomorrow>`.
  - AC10: Turning the reminder off, deleting the account, or the flag being off stops all sends.

Edge cases: time zone changes (DST) use `Intl` local time like the webhook digest; a user with reminders on but no
push device gets nothing and Settings says so; two overlapping job runs send once (row claim).

## Design

### Data model

- New `eat_out_dishes`: `id`, `user_id` (FK users, cascade), `name`, `place`, `location`, `note`, `created_at`,
  `updated_at`; index on `user_id`.
- `meal_plan_entries`: add `eat_out_id` (FK `eat_out_dishes`, `on delete set null`). On create, `title` is filled
  with the dish label so AC4 holds after a delete.
- New `plan_reminders`: `user_id` (PK, FK users), `enabled`, `at` (`HH:MM`), `tz`, `last_sent_on` (local date).
- One generated migration (`npm run db:generate -w apps/server`).

### API

All behind auth, `requireFeature('meal-plan')`, owner-only (ADR 0002):

- `GET /api/v1/eat-out` → `{ items }` (sorted by name; the list is small, no pagination), `POST`, `PATCH /:id`,
  `DELETE /:id` (204).
- `POST/PATCH /api/v1/meal-plan` accept `eatOutId`; entries return `kind: "cook" | "eatOut" | "note"` and
  `eatOut: { id, name, place, location } | null`.
- `GET /api/v1/meal-plan/reminder` → `{ enabled, at, tz }`; `PUT` the same shape. Both also behind
  `requireFeature('plan-reminders')`.
- Zod schemas in `packages/shared/src/schemas/mealplan.ts`. Errors: `400 invalid_entry` (AC3), `404 not_found`.

### UI

Mockups: `apps/web/src/mockups/121-weekly-plan/`.

- **Week view** (existing `/plan`): each entry shows an icon (pan for cook, fork and knife for eat out) and, for
  eat-out, the place under the name. Each day header shows the Cook / Eat out / Mixed badge (text, not colour only).
- **Add sheet**: a three-way choice Cook / Eat out / Note (Q1). Eat out lists your dishes with a search box and
  "New dish" inline, so a first-time user isn't sent elsewhere.
- **Eat-out list**: where it lives is Q3. Rows show dish, place and a "Map" link that opens
  `https://www.google.com/maps/search/?api=1&query=<place, location>` (or the stored link if it is a URL).
  States: skeleton, empty ("No eat-out dishes yet" + Add), error with retry.
- **Reminder settings**: in Settings → Notifications, under the existing switch: "Tomorrow's meals" switch and a time
  input. Hidden when the flag is off; a hint when this device has notifications off.
- Accessibility: Radix tabs or radio group for the Cook / Eat out / Note choice, 44 px targets, the badge has text.

### Backend

- `features/eat-out/` (routes, service, tests). `features/mealplan/service.ts` validates `eatOutId` belongs to the
  user (404 otherwise).
- Reminder job `mealplan.remind`, defined with the platform `Scheduler`: every 15 min on Node, from pg_cron on the
  edge (an owner change to `supabase/cron.sql`, outside `.github/`). It selects due rows with the `digestDue` logic
  (moved to a shared `lib/localTime.ts`), claims them with `UPDATE … SET last_sent_on = $date WHERE last_sent_on IS
  DISTINCT FROM $date RETURNING`, then queues one `push_deliveries` row per device with payload
  `{ type: "plan", date, lines }`, where `lines` holds up to four "Dinner · Pho bo (Pho 24)" strings (Q4; with the
  count option it is `{ type: "plan", date, count }`). The service worker shows it without fetching. Delivery,
  retries and 410 cleanup reuse `push.deliver`.
- Flag: new `plan-reminders` in `packages/shared/src/features.ts`, `dependsOn: ["meal-plan", "push"]`, default on.
  The eat-out list is part of `meal-plan` (no new flag): it is the planner's data.

#### Slices

Breakdown: `docs/design/121-slices.json`.

```mermaid
graph LR
  contract --> eat-out-api
  contract --> plan-entries-api
  contract --> reminder-api
  eat-out-api --> web-eat-out-list
  plan-entries-api --> web-plan-eat-out
  web-eat-out-list --> web-plan-eat-out
  reminder-api --> web-reminder
```

## Alternatives considered

- **A day-level mode (Cook / Eat out / Mixed toggle on the day).** Rejected: it duplicates what the entries say and
  can disagree with them ("Eat out" day with a recipe planned). Deriving it (AC6) is always right.
- **Eat-out as free-text notes only** (what AnyList suggests). Rejected: no reusable list, no location.
- **Place-first list (restaurants, each with dishes).** Kept as Q3b: the issue asks for "a list of eat-out dishes
  … and its location", so dish rows with a place field match it and stay one table.
- **Maps or Places API for locations.** Rejected for v1: needs an API key, costs money and sends data out. A free text
  location plus a Maps URL search link works everywhere with no key.
- **iCal alarms instead of push.** Rejected as the main path: calendar apps decide whether to honour alarms in
  subscribed feeds; push already exists and is per device.
- **AI-generated week.** Deferred (Research).

## Research

- **How do existing apps handle eat-out days?** → typed eat-out entries. MealMood marks a slot "Eating out"; What's for
  Dinner keeps saved takeout choices next to home meals; AnyList uses a note; one planner lists takeout nights as a
  built-in case. Queries: "meal planning app weekly plan eat out restaurant night feature".
  Sources: [MealMood](https://apps.apple.com/app/id6759255553), [What's for Dinner](https://apps.apple.com/us/app/id6753698763),
  [AnyList meal planning](https://anylist.com/meal-planning) (vendor listings, not usability studies).
- **Common UI?** → week-at-a-glance with day cards on phones, drag on desktop, clear marking of cooking vs other days.
  This matches our D1 in `meal-plan-web.md`. Queries: "meal planner app UI design weekly view mobile patterns 2026".
  Sources: [Meals: Weekly Meal Planner](https://apps.apple.com/us/app/id1612862108),
  [PlateJar](https://apps.apple.com/app/id6788130096) (vendor listings).
- **Reminders?** → an evening reminder about the next meal is a known pattern (Tonight: evening reminder; Plan to Eat
  adds a defrost note the day before a frozen meal). Queries: "meal plan app reminder notification evening tomorrow's
  meal defrost prep". Sources: [Plan to Eat freezer cooking](https://learn.plantoeat.com/help/app-freezer-cooking),
  [Tonight](https://apps.apple.com/app/id6818861433).
- **Does AI help?** → not needed for v1. Reported benefits are idea generation and auto-filling a week; reported
  downsides are paywalls, regeneration bugs and how much personal data the apps want. Our rule-based "Surprise me"
  already covers "give me an idea" with no data leaving the server. A later "Fill my week" could use the existing
  BYO-key `ai` flag. Queries: "AI meal planning apps generate weekly plan pros cons user trust".
  Sources: [Fitia: are AI meal planning apps worth it](https://fitia.app/learn/article/ai-meal-planning-apps-worth-it-2026),
  [nib: AI meal planning](https://www.nib.com.au/the-checkup/food-and-nutrition/nutrition-tips/ai-meal-planning),
  [Tom's Guide: ChatGPT meal plan](https://www.tomsguide.com/ai/i-used-chatgpt-to-find-the-best-recipes-and-it-finally-fixed-my-meal-planning-problem).
- **Location link?** → Google Maps URLs `search/?api=1&query=` with name and address; `api=1` is required and URLs
  must be encoded, max 2,048 characters. Source: [Maps URLs guide](https://developers.google.com/maps/documentation/urls/get-started).

## Cross-cutting concerns

- Security and tenancy: every new query filters by the session user; `eatOutId` from another user is a 404.
- Privacy: push payloads are encrypted end to end (RFC 8291) and hold only tomorrow's meal lines for the owner's own
  devices; Q4 decides whether names show on the lock screen. The map link is only opened by the user's tap.
- Observability: reminder sends and failures go through the existing `push_deliveries` rows.
- Cost: one indexed query per 15-minute tick; no third-party APIs.

## Tests

- Server: eat-out CRUD and isolation (AC1, AC2); entry validation and dish delete (AC3, AC4); shopping and iCal skip
  and label (AC5); `remind` due logic across time zones and DST, double run sends once, empty day sends nothing, flag
  off sends nothing (AC7, AC8, AC10).
- Web: day badge derivation (AC6); Add sheet Eat out path; reminder settings states; service worker click target
  (AC9).
- Storybook stories for each new screen and state.

## Risks and open questions

Resolved by the owner on 2026-11-29:

- **Q1 Add sheet choice: tabs or a first step?** → Option A, tabs (one fewer tap).
- **Q2 Remind when tomorrow is empty?** → No; send nothing.
- **Q3 Where does the eat-out list live?** → Option A, a "Week | Eat out" tab on `/plan`.
- **Q4 Notification text: names or a count?** → Option A, names ("Tomorrow: Dinner · Pho bo (Pho 24)"); the payload
  stays under 2 KB. Lock-screen privacy is the accepted trade-off.
- The mockups are approved as the UI to build. The option stories that weren't picked are removed in the final review.
- Risk: `push` depends on `snaps`, so turning Snaps off also turns reminders off. Mitigation: listed here; splitting
  the dependency is a separate change.
- Risk: iPhone users only get push from the Home Screen app. Mitigation: reuse the existing Home Screen hint.

## Decisions

| # | decision | alternative | reason |
|---|---|---|---|
| D1 | Eat-out is a typed entry (`eatOutId`) pointing at a personal dish list | Free-text note; day-level mode | Reusable list with location; mixed days come for free |
| D2 | Cook / Eat out / Mixed is derived from entries | Stored per day | Can't disagree with the plan |
| D3 | Location is free text plus a Maps URL search link | Places API with coordinates | No key, no cost, no data sent |
| D4 | Reminder is Web Push via a new `plan-reminders` flag and `mealplan.remind` job | iCal alarms; email | Push and the local-time tick already exist |
| D5 | No AI in v1 | AI fills the week | Rules already suggest; AI adds cost and data sharing for little gain |

## Changes

- 2026-11-29: first draft.
- 2026-11-29: approved; Q1–Q4 resolved (all Option A / no); slice breakdown added.
