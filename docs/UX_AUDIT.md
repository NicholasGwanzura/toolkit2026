# UX and UI audit

Date: 11 December 2026. Desktop web view (1440 × 900), from 221 screenshots checked against the source code.

**Overall: about 5/10.** The visual base is tidy, and several flows are well made (student learning, trainer tools, reorder approval, empty states). The problem is trust: in several places the app states something that is not true, or lets an unsafe action through.

| Area | Score | Critical | High | Medium | Low |
|---|---|---|---|---|---|
| Public website and sign-up | 5 | 5 | 8 | 12 | 7 |
| Technician modules | 4.5 | 9 | 16 | 33 | 28 |
| Supplier, student, trainer, lecturer, contractor, NOU | 5 | 4 | 16 | 25 | 14 |
| Admin | 5 | 5 | 16 | 45 | 19 |

## Fix first

### 1. Safety
- Pressure-temperature tables are wrong, so superheat and subcooling results are wrong (`components/SizingTool.tsx:76`). Hide the calculator until verified.
- New jobs default to refrigerant safety class A1 (non-flammable), even for propane (`components/JobPlanner.tsx:93`).
- One checkbox marks every pre-job safety check as done (`components/JobPlanner.tsx:162`).
- The ASHRAE safety checklist is never saved (`app/(app)/health-safety/page.tsx:348`).
- Cold Room is sized as a freezer (`components/SizingTool.tsx:174`).

### 2. False verification
- The public portal's "Verified" badge is hardcoded, whatever the technician's status (`components/verify/TechnicianVerificationPortal.tsx:429`).
- Verify Buyer says "Sale authorized" for inactive and pending technicians (`app/api/technician-verifications/route.ts:82`).
- Choosing a name search result re-checks by partial name, so it can return someone else.
- Certificate requests appear as "Valid" certificates on the technician dashboard.

### 3. Broken everyday tasks
- Pop-up forms lose focus after one typed character (`components/ui/Modal.tsx:56`). Reproduced live; a small fix that affects many screens.
- Synced gas logs disappear from the list, and new logs cannot be completed offline.
- NOU officers hit pages they are not allowed to open.
- The newsletter "Subscribe" button saves nothing.

### 4. Wrong compliance figures
- CO2 equivalent shows 0 for gases such as R-134a.
- Gas logs and the supplier ledger use different technician IDs, so NOU reconciliation never matches.
- NOU dashboard shows 0 kg of supplier sales when there are 55 kg.

### 5. Contradictions the public can see
- Membership says "Free"; the FAQ and student sign-up say $7 a year.
- Supplier access is called invitation-only, but open registration exists.
- Privacy and Terms pages say "For legal review".

## How far these were checked
Confirmed by me in the code: the pressure tables, A1 default, single safety checkbox, hardcoded badge, inactive technicians passing Verify Buyer, and the cause of the focus bug. The rest comes from the area audits below (screenshots and code reading, mostly not run live). Mobile layouts were not audited.



---

# HEVACRAZ public site and auth screens: UX/UI audit

## Verdict: 5/10

The site looks credible and mostly tidy, and the "Check your email" success screens clearly explain what happens next. It cannot yet be trusted on the facts: price, supplier sign-up and review times contradict each other, the public verification tool can show a green "Verified" badge whatever the technician's status, and the newsletter form does nothing. The verification pages and some forms look and behave like separate products, with real accessibility gaps.

Scope: desktop screenshots 01-65 (filled-form variants only spot-checked) plus source. Behaviour marked "from code" was not run. Paths are relative to the repo root; `M/` means `app/(marketing)/`.

Counts: Critical 5, High 8, Medium 12, Low 7.

---

## Findings by screen / flow

### Verify a technician / certificate

**C1. Critical. "Verified" badge is shown whatever the record's status.**
- Wrong: the green "Verified" badge is hard-coded for every match. The public search returns all technicians with no status filter, and statuses include suspended, inactive and pending. Expired certificates get the same badge. From code; the screenshot shows an active record only.
- Why: a customer or supplier could hire or sell gas to a suspended technician because the page says "Verified".
- Fix: drive the badge from status and expiry date (green only if active and in date; red "Suspended" / "Expired" otherwise).
- `57_verify_technician_found.png`; `components/verify/TechnicianVerificationPortal.tsx:429`, `app/api/public/technicians/route.ts` (query has no status condition), `db/schema/technicians.ts:3-8`.

**C2. Critical. "Verify a COC" does nothing if the token is empty.**
- Wrong: the search silently returns when either field is blank. The empty state says "Enter a certificate number above to verify it", which implies the number is enough. "Verification token" is never explained. From code.
- Why: someone holding a paper certificate clicks Verify and nothing happens.
- Fix: say where the token is found (or accept the QR link only), mark both fields required, show an inline error.
- `59_verify_coc_empty.png`; `app/verify-coc/page.tsx:31`, `:88-96`, `:161`.

**H1. High. Name search shows only one person.**
- Wrong: the API returns up to 20 matches, but the page displays only the first. From code.
- Why: with a common name the user may see, and trust, the wrong person.
- Fix: list all matches with registration number and province, then let the user pick.
- `56_verify_technician_empty.png`; `components/verify/TechnicianVerificationPortal.tsx:97-100`, `:223`.

**M1. Medium. The result is confusing.**
- Wrong: a "Verified" badge sits next to an amber "Registry match only... no issued certificate record is stored locally yet". A phone icon is shown with nothing beside it, and "No email published" always appears, because the public API always blanks both.
- Why: the user cannot tell whether the technician passed.
- Fix: one plain verdict ("Registered and active. No training certificate on file."); remove the phone and email rows.
- `57_verify_technician_found.png`; `TechnicianVerificationPortal.tsx:450`, `:529`; `lib/server/public-technician.ts` (contactNumber '' and email undefined).

**M2. Medium. The portal looks like a different site.**
- Wrong: its own header with no site navigation, a "Back" button that always goes home, a "Recent Activity" button that only ever reflects the current certificate search, a drawer close button drawn as a warning icon, blue tabs, an orange-red gradient button, a navy panel. `/verify-coc` has no header or footer at all.
- Why: this is the main public trust tool; it should obviously belong to HEVACRAZ.
- Fix: put both pages inside the marketing layout, use brand colours and buttons, drop Recent Activity.
- `56`-`61`; `TechnicianVerificationPortal.tsx:243-290`, `:332`, `:371`, `:541`; `app/verify-coc/page.tsx`.

### Membership, FAQ and student sign-up

**C3. Critical. Price contradicts itself.**
- Wrong: the Membership cards say "Free" and "Membership is free". The FAQ on the same page asks about the "$7/year Student plan". The FAQ page and student sign-up also say $7/year. Student sign-up then says no payment is taken, without saying how to pay. The Membership FAQ also mentions a "Free" tier that does not exist, and "Best Value" labels one of two free plans.
- Why: users cannot know whether they will be charged.
- Fix: decide the price, keep it in one config value, update all copy.
- `05_membership.png`, `03_faq.png`, `15_signup_student_empty.png`; `M/membership/page.tsx:11,27,39,45,50`; `M/faq/page.tsx:33,53,160`; `M/join/student/page.tsx:123`.

**H2. High. Review times conflict.**
- Wrong: FAQ and Membership say 5-7 working days, up to 21. Join cards and forms say about 5 (students 2, suppliers up to 10).
- Why: applicants will chase "late" applications, or distrust both numbers.
- Fix: generate the FAQ text from `APPLICANT_ROLES.reviewTime`.
- `10_join_choose_role.png`, `03_faq.png`; `M/faq/page.tsx:79`, `M/membership/page.tsx:58`, `lib/application-roles.ts:23-78`.

### Supplier flow

**C4. Critical. Invite-only and open sign-up both claimed.**
- Wrong: the FAQ and the supplier sign-in tab say access is by invitation only. `/join` offers "Register as Supplier" and `/supplier-register` is open (`supplier: true`). `/for-suppliers`, the sign-in tab and the mobile menu's "Supplier onboarding" all send people to the contact form instead.
- Why: many suppliers will send a message and wait when they could have applied.
- Fix: since sign-up is open, point every supplier CTA to `/supplier-register` and delete the invitation-only copy (or close the flag).
- `36_login_supplier_tab.png`, `07_for_suppliers.png`, `31`; `M/faq/page.tsx:111`; `app/(auth)/login/page.tsx:192-198`; `lib/signup-config.ts`; `M/for-suppliers/page.tsx:66,74,155`; `components/marketing/SiteNav.tsx:227-233`.

**M3. Medium. Long required survey blocks the application.**
- Wrong: suppliers must answer a "Sector survey (required)" (8 questions) before submitting; the error only says "complete the supplier questionnaire".
- Why: research questions add drop-off to an application.
- Fix: make it optional or move it after approval; name the missing answer.
- `33_signup_supplier_error.png`; `components/SupplierRegistrationForm.tsx:93-94`.

### All sign-up forms

**H3. High. Labels are not connected to inputs.**
- Wrong: on technician sign-up, supplier sign-up, contact and accept-invite, `<label>` has no `htmlFor` and does not wrap the field. Survey fields follow the same pattern (labels without `htmlFor`).
- Why: screen readers announce unnamed fields; tapping a label does not focus it.
- Fix: add `id`/`htmlFor`, and `autoComplete`. `RegistrationApplicationForm` already does this correctly; reuse it.
- `11`, `31`, `50`, `62`; `M/join/technician/page.tsx:541-558`; `components/SupplierRegistrationForm.tsx:398-415`; `M/contact/page.tsx:173,184,196,214`; `app/accept-invite/page.tsx:132,142,154`.

**H4. High. Errors appear only at the bottom, one at a time.**
- Wrong: "Passwords do not match" shows above the submit button, far from the password fields; no field is highlighted or focused. Technician, student and supplier error boxes also lack `role="alert"`. Supplier's "complete the required company and contact fields" does not say which.
- Why: on a form over 3,000px tall, users must hunt for the problem.
- Fix: inline per-field errors, validate on blur, focus the first invalid field.
- `13`, `17`, `33`; `M/join/technician/page.tsx:126-131,499`; `M/join/student/page.tsx:344`; `SupplierRegistrationForm.tsx:86-104,360`.

**H5. High. No privacy or terms link where consent is given.**
- Wrong: forms collect National ID, phone and survey data; consent checkboxes link to neither document.
- Why: weak consent and weak trust.
- Fix: link both in the checkbox label.
- `11`, `15`, `19`, `31`; `M/join/technician/page.tsx:483-495`, `M/join/student/page.tsx:325-340`.

**M4. Medium. Submit stays greyed out with no reason.**
- Wrong: the button is disabled until the checkbox is ticked.
- Why: users think the form is broken.
- Fix: keep it enabled and show an error on the checkbox.
- `11`, `15`, `19`; `M/join/technician/page.tsx:511`; `components/marketing/RegistrationApplicationForm.tsx:267`.

**M5. Medium. Technician form is long and oddly ordered.**
- Wrong: about 14 optional survey questions sit between the real fields and Submit. "Years of experience" splits ID and email; password and confirm are on different rows. Required fields are starred here and on supplier, but not on student, trainer, lecturer or contractor.
- Why: higher abandonment, especially on phones.
- Fix: collapse the survey or ask it after approval; order Identity, Work, Password; one required/optional convention.
- `11`, `15`, `27`; `M/join/technician/page.tsx:220-290`.

**M6. Medium. Selection buttons do not announce their state.**
- Wrong: refrigerant chips and 1-5 rating buttons show selection by colour only, with no `aria-pressed`.
- Fix: add `aria-pressed` or use checkboxes/radios.
- `11`; `M/join/technician/page.tsx:394-410`, `components/technician/SectorSurveyFields.tsx:141-165`.

**L1. Low. Broken sentence for suppliers.** "usually within up to 10 working days (HEVACRAZ and NOU both review)"; the join card repeats "HEVACRAZ and NOU review" twice. Fix the template. `34`, `10`; `components/marketing/ApplicationSubmittedNotice.tsx:45`, `M/join/page.tsx:134`, `lib/application-roles.ts:78`.

**L2. Low. Supplier sign-up has no site header or footer**, unlike other sign-up pages. Move it into the marketing layout. `31`, `34`; `app/supplier-register/page.tsx`.

### Sign in, reset, invite

**H6. High. Sign-in is a dead end for new users.**
- Wrong: no "Create account / Join" link and no link home. The tabs offer only Technician or Supplier; a footnote covers students, trainers and administrators but not lecturers or contractors.
- Why: new visitors are stuck; contractors and lecturers do not know which tab to use.
- Fix: add "New here? Join" and a clickable logo; replace the tabs with a single sign-in form.
- `35`, `36`; `app/(auth)/login/page.tsx:59-62,89-105,180-186`.

**L3. Low. Developer jargon.** "8-72 UTF-8 bytes", "other active sessions have been invalidated", "This invite link is missing a token". Use "At least 8 characters", "You've been signed out elsewhere", "This invite link is incomplete. Ask for a new one." `43`, `45`, `49`; `app/(auth)/reset-password/page.tsx:65`, `app/accept-invite/page.tsx:36`.

**L4. Low. Accept-invite is styled differently and has faint focus** (grey fields, square button, `outline-none` with a pale blue border; light grey labels at about 2.5:1). Use the shared auth input style. `50`; `app/accept-invite/page.tsx:132-160`.

### Contact

**C5. Critical. Newsletter "Subscribe" is fake.**
- Wrong: the form only calls `preventDefault()`. Nothing is saved and no message appears. The input also has no background class, so dark text sits on a dark section and is practically invisible.
- Why: users believe they subscribed.
- Fix: remove the block until it works.
- `62`, `64_contact_error.png`; `M/contact/page.tsx:244-262`.

**M7. Medium. Error message breaks the form layout.**
- Wrong: the error box is rendered inside the two-column grid, so it takes the Name slot and pushes fields around. It also has no `role="alert"`. (The error text itself is a local-setup artefact; the layout bug affects any error.)
- Fix: move it above the grid or next to the button.
- `64_contact_error.png`; `M/contact/page.tsx:164-171`.

### Home and marketing pages

**H7. High. Privacy and Terms are published as drafts.**
- Wrong: both show a "For legal review" badge and a banner saying HEVACRAZ should have them approved by counsel before treating them as final. Privacy also calls HEVACRAZ the "intended" operator, while the home page says the NOU operates the platform.
- Why: badly damages trust on a government-linked registry asking for national IDs.
- Fix: get sign-off, remove the draft wording, name one operator.
- `08_privacy.png`, `09_terms.png`; `components/marketing/LegalPage.tsx:31,37`; `M/privacy/page.tsx:13`.

**M8. Medium. Home page talks about the system, not the visitor.**
- Wrong: the header shows two small logos and no name. Copy leads with "National Ozone Unit Platform", HFC/HCFC, SI 49, "Architecture", "Three integrated platforms", "34 modules", "6 user roles". About adds "Five functions", "four modules" and "RAG AI". The member of the public who wants to check a technician gets only the header button.
- Why: a technician or customer cannot quickly see what to do.
- Fix: add the HEVACRAZ wordmark; hero with three plain paths (Check a technician / Register / Sign in); move architecture and counts to About.
- `01_home.png`, `02_about.png`; `M/page.tsx:72-98,204-227`; `components/marketing/SiteNav.tsx:67-85`; `M/about/page.tsx:77,441,513`.

**M9. Medium. Links that go to the wrong place.** Home "NOU" opens the UNEP OzonAction site (same URL as the UNEP link). For Businesses "Learn More" about compliance opens the FAQ, which has no business section. Fix the targets or remove. `01`, `06`; `M/page.tsx:149`, `M/for-businesses/page.tsx:28`.

**M10. Medium. Claims that may not be backed by the product (uncertain).** "Public supplier directory" (I found it only in copy, no public route), "API access" for enterprise, "under three seconds", "zero grey-market liability". Confirm or remove. `06`, `07`; `M/for-suppliers/page.tsx:21`, `M/for-businesses/page.tsx:130`.

**M11. Medium. Training calendar CTAs dead-end at sign-in.** "Reserve Seat", "Join Waitlist" and "View Training Center" go to `/login` with no return path or "join first" note. "Upload courses" is a staff action on a public hero. Pass `next=`, label "Sign in to reserve", remove Upload. `04_training.png`; `M/training/page.tsx:32,40,53`, `components/events/TrainingCalendar.tsx:485`.

**L5. Low. Same career CTA on every audience page**, including For Businesses ("Ready to Advance Your HVAC-R Career?"). Make it per-page. `06`; `components/marketing/FinalCTA.tsx:25`.

**L6. Low. Hero photos rotate every 5.5s** with no pause control, and ignore reduced-motion (only the zoom respects it). `01`; `M/page.tsx:160-170`.

### 404

**L7. Low. Primary button is "Go to dashboard"** for anonymous visitors, and there is no site header. Make Home primary. `65_not_found.png`; `app/not-found.tsx:9`.

---

## Cross-page consistency and accessibility

**H8. High. Contrast fails WCAG AA.** White on `#D97706` is 3.19:1 (needs 4.5:1 at these sizes): Join Now, most primary buttons. The same orange is used for small eyebrow text on white. Light greys `#9CA3AF` / `#A8A29E` on white are about 2.5:1 (accept-invite labels, certificate result labels, hints). Footer legal links are about 3.6:1. Fix: use `#B45309` (5.0:1) for buttons and small orange text, `#78716C` or darker for grey text. `components/marketing/SiteNav.tsx:136`, `FinalCTA.tsx:33`, `app/accept-invite/page.tsx:132`, `app/verify-coc/page.tsx:134-155`.

**M12. Medium. Names and terms do not match.**
- Ministry: "Climate and Tourism" (`M/page.tsx:138`), "Water and Climate" (`M/contact/page.tsx:120`, `M/about/page.tsx:148`), "Climate and Wildlife" (logo alt text, `SiteNav.tsx:76`).
- COC: "Certificate of Conformity" (FAQ, verify page) vs "Certificate of Compliance" (`lib/application-roles.ts:37,70`).
- Reorder approval: "two-step NOU approval" (`M/for-suppliers/page.tsx:15`) vs HEVACRAZ then NOU (`M/faq/page.tsx:123`).
- Product names: HEVACRAZ, CertifyZim, RAC Field Companion, "Digital HVAC-R Registration System", "Compliance Platform v1.4".

Visual (counted under M2, L2, L4):
- Primary button is `#D97706` on most pages, `#B45309` on home and sign-in, gradient on verification, and a different colour per role on sign-up (green, blue, purple, teal, brown, orange).
- Corners are mixed: rounded on forms, square on email-confirmation, signup-closed, 404 and COC verification elements. `app/globals.css:15-40` rounds by element and class-name pattern, so results vary.
- Four different shells: marketing nav, verification header, bare centred card, split-screen sign-in.

## Mobile (from code only)
- The mobile menu has a "Supplier onboarding" button that goes to `/contact` (`SiteNav.tsx:227-233`, see C4).
- The menu is `role="dialog"` but has no focus trap or focus move (`SiteNav.tsx:162-175`).
- Layouts otherwise use responsive grid classes; not visually checked.

## Top 5 fixes, in order
1. Make the verification badge reflect real status and expiry, and list all name matches (C1, H1).
2. Settle price, supplier sign-up policy and review times, then fix every page from one source (C3, C4, H2).
3. Remove or wire up the newsletter, and make COC verification explain the token and show errors (C5, C2).
4. Finalise Privacy and Terms, remove the draft banner, and link them at consent (H7, H5).
5. Fix forms and contrast: connected labels, inline errors, `#B45309` buttons (H3, H4, H8).


---

# HEVACRAZ technician modules: UX and UI audit

Repo: /Users/spiritus/Documents/SYS/coolpro2026. Screenshots are in docs/screens/. File paths below are relative to the repo root. Desktop only; mobile remarks are limited to what the code shows.

## Verdict: 4.5 / 10

The visual base is tidy and several pieces are well made (gas register layout, offline queues, rewards confirmation, getting-started checklist, empty states). But core tasks fail or mislead: forms in dialogs lose focus after one character, synced gas logs vanish from the register, and a new gas log cannot be completed offline. Several safety-relevant outputs are wrong or overstated (P-T data, cold room defaulting to freezer temperature, refrigerant class defaulting to A1, one tick completing five safety items, requests shown as "Valid" certificates).

## Module scores

| Module | Score |
|---|---|
| Dashboard | 4 |
| Incentive points / rewards | 7 |
| Sizing tool and calculators | 3 |
| Field toolkit: scan | 7 |
| Field toolkit: checklist | 7 |
| Field toolkit: installations | 4 |
| Field toolkit: gas register | 3 |
| Field toolkit: photo notes | 4 |
| Field operations / job planner / jobs | 4 |
| COC request | 4 |
| Safety centre and hazards library | 4 |
| Learning hub and course | 7 |
| Certifications and verification | 5 |
| Resources | 8 |
| Events | 5 |
| WhatGas and refrigerant catalogue | 5 |
| Emergency mode | 3 |
| Offline behaviour | 3 |
| Empty states | 8 |

---

## Dashboard (4/10)

- **Critical. COC requests are shown as certificates.** `(cocQ.data ?? []) as unknown as CertificateRecord[]` casts requests to certificates. The panel shows blank type, blank "Exp." and "Valid", including a request that is only Submitted (compare 98); the header says "0 active" above rows marked Valid. A technician could believe unapproved work is certified. Fix: use real certificate data, or label the panel "COC requests" with the real status. 66_tech_dashboard.png; app/(app)/dashboard/page.tsx:222, 475-485, 947.
- **High. Contradictory certificate counts.** "Your certificates: 1 valid" appears while the same screen says none issued and Certifications says none. Two data sources (registry record vs issued certificates). Fix: one source, or name them differently. 66, 123, 130; app/api/me/standing/route.ts:34-44; app/(app)/certifications/page.tsx:501.
- **Medium. Schedule "Open" button is invisible until hover** (`opacity-0 group-hover:opacity-100`), so it does not exist on touch screens. Fix: always visible. 66; dashboard/page.tsx:888.
- **Medium. "Log refrigerant action" opens the Scan tab**, not the register, because the links go to /field-toolkit and Scan is the default. Fix: link to ?tab=register and add a "Log gas" primary action at the top. 66; dashboard/page.tsx:964, 972; components/FieldToolkit.tsx:33-34.
- **Medium. Default period is Today**, so the stat cards mostly read 0. Default to month. 66; dashboard/page.tsx:166.
- **Low. The tool launcher repeats the sidebar** and pushes work and activity down. 66; components/dashboard/DigitalToolkitLauncher.tsx:25-39.

## Incentive points / rewards (7/10)

Good: clear balance, held points, confirm step, points-needed on locked rewards.

- **Medium. Load errors are not handled**; only `data` is read, so a failed request leaves the balance as a placeholder and history looking empty. Fix: error message with retry. components/RewardsHub.tsx:16-17, 54.
- **Low. "How to earn" does not link to the actions** and omits that unapproved-supplier purchases earn nothing. 67, 124; components/RewardsHub.tsx.
- **Low. Disabled Redeem is grey-400 on grey-100** and about 36px tall. 67; components/RewardsHub.tsx:101-102.

## Sizing tool and calculators (3/10)

- **Critical. P-T data is wrong, so superheat/subcooling results are wrong.** R-290 table gives 3.2 bar at 0 C; a Lee-Kesler check (the method in lib/equipment-selection.ts) gives about 4.8 bar absolute (about 3.8 gauge). The table matches neither, an error of several kelvin or more. R-32 also looks well off (from reference knowledge, not computed). R-744 lists saturation at 40 C, above its 31 C critical point. Gauge vs absolute is not stated, out-of-range input is silently clamped, and only four refrigerants are offered. Fix: generate from verified property data, label bar(g), reject out-of-range. 71, 72; components/SizingTool.tsx:76-113, 123.
- **Critical. "Cold Room" calculates a freezer by default.** Job type is COLD_ROOM but processing mode is FREEZING with -18 C product; picking Cold Room only applies +2 C when mode is already HOLDING. The result is titled Cold Room but sized for about -20 C room temperature. Fix: default Cold Room to Holding and set temperatures from the job type. 68-70; SizingTool.tsx:171-202, 973-974.
- **High. Number fields fight the user.** Each keystroke is converted with Number() and clamped to the minimum, so fields cannot be cleared, and a thickness field with a minimum jumps to that minimum mid-typing. Negative values are likely hard to type (not tested). Fix: keep a string draft, validate on blur. SizingTool.tsx:2093-2125.
- **High. No export without the AI report.** "Download Technical Sheet" only renders once AI advice exists, so offline or without AI there is no PDF. Fix: always offer it for a valid calculation. 70; SizingTool.tsx:1668-1687.
- **Medium. Validation shows variable names** ("roomWidth must be greater than zero") and says "Correct the highlighted inputs" when nothing is highlighted. Continue does not validate. SizingTool.tsx:572-592, 733.
- **Medium. Input labels are not tied to inputs** (no htmlFor/id). SizingTool.tsx:2090, 2113.
- **Medium. P-T chart has no axis values**, so nothing can be read from it. 72; SizingTool.tsx:1829-1880.
- **Low. Very long steps** (step 1 is about 3400px), references and disclaimers repeated on each step, two near-identical save actions, confusing mode names ("Freezer / Holding" vs "Holding / Storage"). 68-70; SizingTool.tsx:870, 1609.
- **Low. "Equivalent car journeys" uses an unexplained factor** (CO2e x 245). 73; SizingTool.tsx:796.

## Field toolkit: shell and scan (7/10)

- **Medium. Two stacked headers both titled "Field Toolkit"** push the working area about 450px down on every tab. Fix: drop the hero. 75-79; components/FieldToolkit.tsx.
- Scan tab itself: clear steps, tips and empty state; tabs have proper ARIA. AI reading was not testable. 75.

## Field toolkit: checklist (7/10)

Good: draft is kept, confirm dialogs, large checkboxes, PDF.

- **Medium. A tick means "done" or "not applicable"**, so the saved record cannot show which. Fix: Done / N/A control. 76, 80; components/field-toolkit/checklists.ts:26.
- **Low. Not linked to a client or job at the time of filling** (it attaches to "the next installation you save", which can be the wrong one), and 25 items have no section-level progress shortcut. 80; components/field-toolkit/ChecklistTab.tsx:117-135.

## Field toolkit: installations (4/10)

- **Critical. Typing in the form is broken** (shared Modal bug, see Cross-module 1). 85-87; components/field-toolkit/InstallationsTab.tsx:274.
- **High. An installation saved without a complete checklist can never get a COC.** The card button is disabled "Checklist incomplete" and there is no edit or attach action; `updateInstallation` is defined but never called. The copy implies it can be done later. Fix: "Attach checklist" / edit on the card, or warn clearly before saving. 77, 85-88; InstallationsTab.tsx:282, 301, 445; lib/api.ts:1366.
- **Low. Floor space accepts any text** and always appends the unit, giving "20 m2 m²" when the user types a unit. Use a number input. 77; InstallationsTab.tsx:321, 425.
- **Low. Validation style differs from the gas form** (browser bubbles here, inline text there). 82, 86; InstallationsTab.tsx:308-327.

## Field toolkit: gas register (3/10)

- **Critical. Typing in the log form is broken** (shared Modal bug). components/field-toolkit/GasRegisterTab.tsx:403.
- **Critical. Saved logs disappear after sync.** `createGasLogs` revalidates the exact key `/api/gas-logs`, but the tab reads `/api/gas-logs?limit=50`. Offline entry shows 6 logs / 17 kg; once back online it shows 5 / 12 kg with "All logs are synced". The technician will think it was lost and enter it again, duplicating a regulatory record. Fix: mutate every key starting with /api/gas-logs (as at line 1025). 84, 121, 122; lib/api.ts:980-995.
- **Critical. A new log cannot be completed offline** unless the refrigerant was picked while online. Saving requires a choice from the autocomplete, which only searches the server; the service worker never caches /api. The screen promises offline logging. Fix: ship a local list of common refrigerants, or cache the catalogue. 120; GasRegisterTab.tsx:196; components/RefrigerantAutocomplete.tsx:92; public/sw.js:96.
- **High. Queued logs are not sent on reload.** The queue is restored but never synced until an `online` event or manual retry, and only while this tab is mounted. Fix: sync on load, at app-shell level (also applies to installation and photo queues for the tab-mounted part). 119-122; lib/gas-log-queue.ts:36-54, 89-98.
- **High. The compliance banner is false.** It says only R-290, R-744 and R-32 are permitted for new entries, but any refrigerant can be picked and the API accepts it. It may also deter logging legitimate recovery of R-22 or R-404A. Fix: reword, or enforce for Charge only. 78, 126; GasRegisterTab.tsx:275; app/api/gas-logs/route.ts:75-81.
- **Medium. Errors stay after the field is fixed**; filled fields still read "Enter the client name", "Choose the refrigerant". Fix: clear on change. 83; GasRegisterTab.tsx:206, 469-487.
- **Medium. Refrigerant combobox has no accessible name**, a hard-coded listbox id and a truncated placeholder. 81; RefrigerantAutocomplete.tsx:180-204.
- **Low. Success message still says "saved on this device" after sync**, contradicting the synced banner. 122; GasRegisterTab.tsx:234.
- **Low. 11px light-grey (#A8A29E, about 2.5:1) stat labels**, hard to read in sunlight. 78; GasRegisterTab.tsx:520.

## Field toolkit: photo notes (4/10)

- **High. Job ID is pre-filled with the fake value `job-plan-001`**, so photos are filed against a job that does not exist unless the user notices. Fix: job picker, empty by default. 79; components/ImageAnnotationWorkbench.tsx:23.
- **Medium. Markers cannot carry a note** (auto "Issue N"), and tapping a marker deletes it with no confirm or undo. 79; ImageAnnotationWorkbench.tsx:153-163.
- **Medium. Upload is not keyboard reachable** (`className="hidden"` input), markers are pointer-only, and there is no `capture` attribute to open the camera directly. ImageAnnotationWorkbench.tsx:138, 145.
- **Low. GPS is typed by hand**; no "use my location". ImageAnnotationWorkbench.tsx:200-203. The image is `object-cover`, which may crop and shift marker positions (not verified), line 150.

## Field operations / job planner / jobs (4/10)

- **Critical. Refrigerant safety class is not taken from the gas.** New Job defaults to A1 and picking R-290 (A3) leaves it A1, which removes the flammable-gas safety step. The server stores what it is sent. Add Equipment also lets class and gas disagree (it has no default, but nothing links them). Fix: derive the class from the selected gas and lock it. 92, 95, 96; components/JobPlanner.tsx:93, 100, 411; app/api/planner-jobs/route.ts:100; components/AddEquipmentDialog.tsx:65-72.
- **Critical. One checkbox records five safety checks.** "PPE, ventilation, and gas detection confirmed" marks every item completed, including "Ignition sources isolated" and "Pre-job briefing signed". It is also required when booking, possibly days before the visit. Fix: allow scheduling with the list open and tick each item on site. 96; JobPlanner.tsx:136, 162, 462-468; constants/job-planner.ts:6-10.
- **High. Errors appear as green success banners behind the dialog.** All messages go to one emerald notice on the page, under the modal overlay. Fix: red inline error inside the dialog. JobPlanner.tsx:137, 141, 170, 180.
- **High. No offline support**: planner, jobs and equipment pages are not saved and writes are not queued. public/sw.js:19.
- **Medium. New Job dialog is hand-built**: labels not tied to inputs, no dialog role or Escape, unlabeled close button, province is free text here but a dropdown in Add Equipment. 95; JobPlanner.tsx:347-480.
- **Medium. Jobs & Logs shows raw ISO timestamps** (2026-12-11T09:18:33.677Z) for installations, and mixes jobs, installations and logs with no filter or search. 97, 100; components/FieldOperations.tsx:134, 201.
- **Medium. "Schedule Service" creates a job immediately** with no confirm or date choice, location set to the province and type fixed to Cold Room. 89; components/FieldScheduling.tsx:32-45, 321.
- **Medium. Equipment table actions are cut off at 1440px** and need horizontal scrolling. 89; FieldScheduling.tsx:286-340.
- **Low. "Complete" is offered on a job with five open checklist items** (the server blocks it). 94, 97.
- **Low. Naming**: nav says Field Job Planner, URL is field-operations, default tab "Schedule" is really the equipment register, "Unified tool" badge is filler. 89, 125; FieldOperations.tsx:282.

## COC request (4/10)

- **High. Dead end from a completed job.** "Request COC" on a planner job opens a form that still requires a saved installation with a complete checklist, which the job never creates. With none, the page shows text only, no link. Fix: build the request from the job, or link to "Record installation" with fields pre-filled. 97, 128; components/FieldOperations.tsx:215; app/(app)/jobs/request-coc/page.tsx:204-219.
- **Medium. Two COC flows with different required fields** (installation card dialog vs this page, which requires a serial number). InstallationsTab.tsx:163-170; request-coc/page.tsx:225-249.
- **Medium. Labels not tied to inputs**, grey labels and placeholders on the dark card, unlabeled back button, raw job UUID shown. 98, 99; request-coc/page.tsx:136, 165, 172-249.
- **Low. Success redirects after a timer**, so the confirmation is easy to miss; page is not in the sidebar. 100; request-coc/page.tsx:101.

## Safety centre and hazards library (4/10)

- **Critical. The ASHRAE safety checklist is never saved.** Ticks, dates and places live only in component state and are lost on tab switch or reload, while the UI says "Recorded:". Fix: persist, or present it as read-only guidance. 105, 106; app/(app)/health-safety/page.tsx:348, 486.
- **High. Checklist rows cannot be used by keyboard or screen reader** (clickable div, icon instead of checkbox). health-safety/page.tsx:430-440.
- **High. Incident reports need a connection**; no offline queue, and the page is not saved offline. Fix: queue like gas logs. components/OccupationalAccidentSection.tsx:173-206; public/sw.js:19.
- **Medium. 20-character minimum is only revealed by a toast on submit.** OccupationalAccidentSection.tsx:175-176.
- **Medium. Headers and five stat cards come before the task**; the severity guide sits beside the list, below the form where severity is chosen. 101-103.
- **Low. /health-safety duplicates the Hazards tab** exactly. 105, 106; components/SafetyCenter.tsx:97.

## Learning hub and course (7/10)

Good: clear course card, next action and empty state (129).

- **Low. Welcome banner, stats, course card and events widget repeat information** before the content. 108.
- **Low (uncertain, may be seed data). Passed course shows 0/2 modules, 0%** while the stepper marks Modules complete. 109.
- **Low. Lessons are not available offline.** public/sw.js:19.

## Certifications and verification (5/10)

- **Medium. A technician who passed an exam sees only "No certificates issued yet"** and "No completed training records found", with no pending state or next step they can track. Fix: show "Exam passed, awaiting trainer/admin". 110, 130; app/(app)/certifications/page.tsx:501, 552.
- **Medium. Expiry is computed in the browser as issue date plus two years**, so it can disagree with the record of authority. certifications/page.tsx:508-509.
- **Low. "Public Verification Portal" sits inside the signed-in app** with marketing copy, and offers the technician no way there to share their own proof. 111; components/layout/sidebar-nav.ts:108.
- **Low. Nav says "Certifications", page says "Certification".** 110; sidebar-nav.ts:107.

## Resources (8/10)

Clean search and filters, easy to scan.

- **Low. Links need a connection and nothing is saved for site use.** 112; public/sw.js:19.

## Events (5/10)

- **High. No way to book.** Cards show seats left and price, but the page passes `reserveHref={null}`, so there is no Reserve button and no contact. Fix: add reserve/enquire action. 113; app/(app)/events/page.tsx:19; components/events/TrainingCalendar.tsx:483-491.
- **Low. A large month grid fills the first screen for one event**; month arrows are small (they are labelled). 113; TrainingCalendar.tsx:193-215.

## WhatGas and refrigerant catalogue (5/10)

- **Medium. Two modules for one job** (look up a gas), with different layouts and data and no link between them. Fix: merge; one search, one detail page with safety first. 114-116; sidebar-nav.ts:80, 86.
- **Medium. Detail page buries and under-signals safety**: A3 badge is grey here but red in the list, flammability/toxicity often "—", no handling precautions. 116; app/(app)/refrigerants/[id]/page.tsx:62, 97.
- **Medium. Neither works offline**, exactly when identifying a cylinder matters. public/sw.js:19, 96.
- **Low. WhatGas puts a hero and three explainer cards before a small search box**; checklist items look tappable but are not; "See the WhatGas record" has no link; "sync status unknown" is noise. 114; app/(app)/whatgas/page.tsx:41-60; components/RefrigerantIntelligencePanel.tsx:102-106, 151, 162.

## Emergency mode (3/10)

- **High. Not enough to act on in an emergency**: three scripts of three one-line steps, no emergency phone numbers, no first aid, no R-744 (an asphyxiation and pressure risk the app itself promotes). Fix: tap-to-call numbers at top, first aid, one script per supported gas. 117, 118; components/EmergencyModePanel.tsx:36-55; lib/emergencySafety.ts:14-50.
- **Medium. "Activate" does almost nothing.** It promises a high-contrast state; the panel only turns pale pink. It stays on across screens, and the button reads "Emergency mode active" instead of "Turn off". 117-122; EmergencyModePanel.tsx:16, 22, 31.
- **Medium. Badges say "RED / ORANGE / BLUE"** instead of a meaning. 117; EmergencyModePanel.tsx:43.
- **Low. Three entry points** (nav item, sidebar toggle, dashboard tile). components/layout/Sidebar.tsx:235-258.

## Offline behaviour (3/10)

The queues for gas logs, installations and photos are a good foundation. See also the gas register Critical and High findings.

- **High. The global banner contradicts the toolkit and covers the header**: "Changes may not be saved" over a screen promising "saved on this device"; it is fixed at top with z-50 (on mobile the code puts it over the menu button). Fix: non-overlapping, accurate text with queued count. 119-121; components/OfflineBanner.tsx:12-14; app/layout.tsx:36.
- **High. Only Field Toolkit and Emergency Mode are saved**; any other uncached page silently shows the toolkit instead. Fix: an explicit offline page saying what is available; add safety, catalogue and sizing. public/sw.js:19, 48.
- Cold-start offline was not captured (service worker runs in production only); this section is from code and 119-122.

## Empty states (8/10)

Mostly good: 123 (getting-started checklist), 124, 125, 126, 127, 129, 130 explain what is missing and what to do.

- **Medium. COC request empty state has no button** to record an installation. 128; request-coc/page.tsx:219.
- **Low. 125-127 show full filters and rows of zero cards over nothing**; hide until there is data.

---

## Cross-module issues

1. **Critical. Dialogs steal focus on every keystroke.** The effect depends on `[open, onClose]` and calls `panelRef.current?.focus()`; callers pass a new inline `onClose` each render. Reproduced by bundling the real component in a browser: typing "Hello" left the value "H" with focus on the dialog. Affects gas log, installation and sizing "save case". There is also no focus trap. Fix: hold onClose in a ref and focus only when `open` changes. components/ui/Modal.tsx:43-56; GasRegisterTab.tsx:403; InstallationsTab.tsx:274; SizingTool.tsx:2012.
2. **Medium. Navigation is long, overlapping and misnamed.** The dashboard is labelled "Commercial Refrigeration Digital Technical Toolkit", next to "Field Toolkit" and "Field Job Planner"; installations and logs live in two places; WhatGas vs Catalogue; Rewards is hidden under a collapsed "Compliance". Fix: Home, Jobs, Toolkit, Refrigerants, Safety, Learn. components/layout/sidebar-nav.ts:76-109.
3. **Medium. COC has two names**: "Certificate of Compliance" (dashboard) and "Certificate of Conformity" (installations, COC page, rewards). lib/dashboard-stats.ts:69, 87.
4. **Medium. Low contrast and tiny text**: #A8A29E and grey-400 at 10-12px for labels, table headers and dates, poor outdoors. dashboard/page.tsx:608, 981-985; InstallationsTab.tsx:370-374; GasRegisterTab.tsx:412.
5. **Medium. Oversized headers, "Unified tool" badges and zero-value stat cards** push the task below the fold on most modules. 75-79, 89, 101, 114.
6. **Low. "My Profile" in the user menu does nothing** (no handler). components/layout/Topbar.tsx:67-70.
7. **Low. Inconsistent form and visual patterns**: three dialog implementations, two palettes (stone/amber vs grey/blue), native vs inline vs toast validation.
8. **Low (mobile, from code only). The floating voice button is fixed bottom-right** on every page and can cover content or actions. app/(app)/layout.tsx:60; seen over a toast in 104.

## Functional bugs (summary)

1. Modal focus steal (components/ui/Modal.tsx:56).
2. Gas log list not revalidated after save/sync (lib/api.ts:982).
3. Offline queue not synced on load (lib/gas-log-queue.ts:36-54).
4. COC requests cast to certificates (dashboard/page.tsx:222).
5. Wrong P-T tables (SizingTool.tsx:76-113).
6. Cold Room defaults to freezing (SizingTool.tsx:174-175, 973).
7. Number inputs clamp while typing (SizingTool.tsx:2099, 2121).
8. Refrigerant class independent of gas (JobPlanner.tsx:93, 411).
9. One checkbox completes all safety items (JobPlanner.tsx:162).
10. Safety checklist not persisted (health-safety/page.tsx:348).
11. No way to complete a checklist on a saved installation (lib/api.ts:1366 unused).
12. Raw ISO dates (FieldOperations.tsx:134).
13. Hard-coded job id on photos (ImageAnnotationWorkbench.tsx:23).
14. Dead "My Profile" button (Topbar.tsx:67).

## Top 5 fixes, in order

1. Fix the Modal focus bug (one small change, unblocks gas logs and installations).
2. Make safety data honest: derive refrigerant class from the gas, tick safety items individually, persist the ASHRAE checklist.
3. Correct the P-T tables and cold room defaults; withdraw the superheat calculator until verified.
4. Make the gas register reliable offline: local refrigerant list, revalidate all gas-log keys, sync on app load, fix the offline banner.
5. Stop showing COC requests as "Valid" certificates and reconcile the certificate counts.


---

# HEVACRAZ UX/UI audit: supplier, student, trainer, lecturer, contractor, NOU officer

## Verdict

The learning flows (course, exam, course editor, grading) are well made, but the two areas with regulatory consequences are not safe to rely on: Verify Buyer can authorise a sale to someone who should be refused, and the NOU dashboard accuses compliant technicians of grey-market activity while missing real discrepancies. The NOU officer also hits dead ends (a blocked course-approval button, a 403 panel, an admin-only invite button), and suppliers cannot record purchases or mark entries as filed. Across roles, tasks that need action sit below events and stat cards, and many forms have no programmatic labels.

**Score: 5/10**

Method: screenshots 53 and 131-168 (146 not opened) plus source reading. The app was not run, so behaviour described from code is not click-tested. Paths are relative to /Users/spiritus/Documents/SYS/coolpro2026. "No screenshot" means code only.

Area scores: Student 7, Supplier 4, Trainer 7, Lecturer 5, Contractor 5, NOU officer 3.

---

## Student: 7/10

Course page and exam are the best flows in scope: stepper, drafts kept on the device, confirm before submit, results by module, next steps.

| # | Sev | What is wrong | Why it matters | Fix | Screenshot | File:line |
|---|-----|---------------|----------------|-----|------------|-----------|
| S1 | Medium | "Available Courses" panel lists every managed course, including ones already enrolled, while the stat card says 0 available. /learn says "Available courses 1". | Three numbers and lists that contradict each other. | One definition (not yet enrolled); filter the panel. | 131, 132 | app/(app)/dashboard/page.tsx:787-818; lib/dashboard-stats.ts:211-247 |
| S2 | Medium | "Open" on a course row goes to /learn, not that course. My Courses rows are not clickable. | Extra step to find the course just chosen. | Link rows to /learn/{id}. | 131 | app/(app)/dashboard/page.tsx:721-747, 811 |
| S3 | Medium | The From/To date filter appears but the student cards take no date range. (Also trainer and lecturer.) | A control that does nothing. | Hide it for these roles. | 131 | app/(app)/dashboard/page.tsx:242-243, 535-549 |
| S4 | Low | Exam dialog still reads "You have 2 attempts left" after passing. | Suggests the student must retake. | Hide the description on the result view. | 138 | components/ExamPanel.tsx:159 |
| S5 | Low | "Submitting uses one attempt if you do not pass." | Hard to parse. | "A failed submission uses one of your attempts." | exam screens | components/ExamPanel.tsx:238 |
| S6 | Medium | Confirm modal has role="dialog" but no Escape handling, focus trap or initial focus. Possible conflict where it sits over the React Aria exam dialog (uncertain, not tested). | Keyboard and screen-reader users can lose focus during exam submission. | Rebuild on the existing React Aria Dialog. | exam screens | components/ui/ConfirmModal.tsx:25-41 |
| S7 | Low | After passing, certificate depends on a trainer action and no pending status is tracked. Copy says "Certification", nav says "Certifications". | Student cannot tell whether anything is happening. | Show "Certificate: waiting for trainer" on dashboard. | 138 | components/ExamPanel.tsx |
| S8 | Low | /learn is titled "RAC Technician Learning Hub" for students and repeats dashboard stats. | Wrong audience, redundant. | "My learning"; drop duplicate stats. | 132 | app/(app)/learn/page.tsx:30-44 |

## Supplier: 4/10

| # | Sev | What is wrong | Why it matters | Fix | Screenshot | File:line |
|---|-----|---------------|----------------|-----|------------|-----------|
| V1 | Critical | **Bug.** Verification only refuses not-found, suspended or expired. Status "inactive" or "pending" (with unexpired date) returns valid: "Registered. Sale authorized". | Refrigerant can be sold to an unapproved person. | Pass only status = active; show a distinct reason otherwise. | 148-151 (flow) | app/api/technician-verifications/route.ts:82; db/schema/technicians.ts:3-8 |
| V2 | Critical | **Bug.** Choosing a person from name results re-verifies by their name using a partial match, first row only. | May show a different technician with the same or overlapping name as the verified buyer. | Verify by technician id. | name search screens | app/(app)/suppliers/verify-buyer/page.tsx:154; route.ts:74 |
| V3 | Medium | **Bug.** Registration number match is exact and case-sensitive. | Lowercase input gives "DO NOT SELL" for a valid technician. | Normalise case and trim. | 148 | app/api/technician-verifications/route.ts:60 |
| V4 | High | Sales ledger only creates sales. No way to log a purchase, although quick action says "Log a sale or purchase". | Stock balance and quota figures are wrong. | Add a Sale/Purchase choice. | 141 | components/VendorReportingPanel.tsx:210-213; app/(app)/dashboard/page.tsx:370-376 |
| V5 | High | No way to mark an existing entry as filed with NOU (no update endpoint). | "Pending NOU" never clears. | Add a "Mark as filed" action and PATCH route. | 141 | app/api/supplier-ledger/route.ts |
| V6 | High | Quantity and price are prefilled with 25 kg and $28, and reset to 25 after saving. | One careless click creates a false regulatory record. | Start empty. | 141 | components/VendorReportingPanel.tsx:86-87, 242 |
| V7 | High | Internal note shown to users: "These are self-attested without a counter-signature. A future phase should add NOU-side confirmation..." | Tells suppliers the declaration is unchecked. | Delete or rewrite. | 141 | components/VendorReportingPanel.tsx:496 |
| V8 | High | **Bug.** "Gross value" adds purchases and sales together ($1,200 + $360 = $1,560 in seed data). | Misleading money figure. | Show sales and purchases separately. | 141 | components/VendorReportingPanel.tsx:151 |
| V9 | High | An invited supplier with no application gets no dashboard prompt or nav link to /supplier-onboarding; compliance page tells them to ask an admin to resend the invite and links to /contact. Only the invite-acceptance page links to the form. | If they leave that page once, they appear stuck. | Add "Complete registration" banner and button. | supplier dashboard/compliance | components/SupplierManagement.tsx:317-320; lib/vendor-status.ts; app/accept-invite/page.tsx:76 |
| V10 | High | Registration form labels are not associated with inputs. Reorder form mostly the same. Verify Buyer inputs have no labels. | Screen readers announce unnamed fields. | Use htmlFor/id. | 145, 148, onboarding | components/SupplierRegistrationForm.tsx:398-409; app/(app)/suppliers/reorder/page.tsx:136-195; app/(app)/suppliers/verify-buyer/page.tsx:201-248 |
| V11 | High | **Bug.** Compliance application submit has no try/catch or busy state; sites defaults to 3. No duplicate-month check in the API. | Failures are silent, double submits possible, invented data filed. | Add error and pending states, empty default, uniqueness check. | compliance screen | components/SupplierComplianceHub.tsx:32, 51-74; app/api/supplier-compliance-applications/route.ts |
| V12 | Medium | Role tasks and alerts sit below events calendar and quick actions; "Supply" nav section is collapsed on the dashboard. | The supplier's main jobs are hidden. | Alerts first; keep Supply open. | supplier dashboard | app/(app)/dashboard/page.tsx:618-663; components/layout/Sidebar.tsx:215 |
| V13 | Medium | Ledger form: one generic validation message, success and error look the same, placed under the button, not announced. | Users cannot tell what failed. | Field errors; role=status / role=alert. | 141 | components/VendorReportingPanel.tsx:181-189, 520 |
| V14 | Medium | Ledger "table" is built from divs; filter selects have no accessible name; buyer select lists the whole registry with no search. | Unusable by screen reader; slow at scale. | Real table, aria-labels, searchable combobox. | 141 | components/VendorReportingPanel.tsx:394-405, 558-704 |
| V15 | Medium | "No matches" appears while typing, before Search is pressed. Result tabs have no tab semantics; errors not announced. | Reads as "not registered" at the counter. | Show only after a completed search. | 149 | app/(app)/suppliers/verify-buyer/page.tsx:176-196, 295-300 |
| V16 | Medium | QR option requires pasting a token; there is no camera scan. | Not usable at a sales counter. | Add camera scanning or remove the tab. | 151 | app/(app)/suppliers/verify-buyer/page.tsx:226-248 |
| V17 | Medium | Reorder: success message disappears after 6s and is not announced; errors not linked to fields. | Supplier may resubmit. | Persistent confirmation with reference; aria-describedby. | 145, 147 | app/(app)/suppliers/reorder/page.tsx:95-96, 146-191 |
| V18 | Medium | Registration submit is disabled until consent is ticked with no explanation; error only at the bottom, not announced. | Users do not know why they cannot submit. | Keep enabled and show inline errors. | onboarding | components/SupplierRegistrationForm.tsx:360-372 |
| V19 | Low | Banner copy lacks punctuation ("DO NOT SELL Technician not found"); region and province print as "Harare Harare"; placeholder TEC-2024-001 does not match ZIM/TECH/2026/001. | Confusing at the moment of decision. | Fix copy, dedupe, correct example. | 148-150 | app/(app)/suppliers/verify-buyer/page.tsx:19-32, 206 |
| V20 | Low | Raw values shown ("nou reporting", "submitted", "1 sites"); reviewer's rejection note not shown on compliance page; reorder history repeats the submitted date; Rewards has no h1; autocomplete has a hard-coded listbox id and no label. | Polish and accessibility. | Label maps, plurals, show note. | compliance, rewards, 147 | components/SupplierComplianceHub.tsx:181-187; app/(app)/suppliers/reorder/page.tsx:247-255; components/VendorRewardsPanel.tsx:54; components/RefrigerantAutocomplete.tsx:184-203 |

## Trainer: 7/10

Course editor (autosave status, readiness checklist, confirms), course list, exam editor and grading queue are strong.

| # | Sev | What is wrong | Why it matters | Fix | Screenshot | File:line |
|---|-----|---------------|----------------|-----|------------|-----------|
| T1 | High | Session form uses placeholders only; start and end date-time inputs have no label or placeholder at all. | Users cannot tell start from end; fails screen readers. | Visible labels. | none | components/TrainerLearningHub.tsx:218-268 |
| T2 | High | "Learning Hub" opens a session scheduler ("Training Operations"), whose button says "Add Training Course" but creates a session. "Courses" are managed elsewhere. | Trainers will create the wrong thing. | Rename to "Training sessions" and "Schedule session". | trainer dashboard | app/(app)/learn/page.tsx:30-44; components/TrainerLearningHub.tsx:281; components/layout/sidebar-nav.ts:82 |
| T3 | Medium | Dashboard "Training Sessions" shows all trainers' sessions, with no manage or create link. The hub filters by trainer. | Looks like these are yours. | Filter and link. | 53, 162 | app/(app)/dashboard/page.tsx:753-775 |
| T4 | Medium | Grading rows are not clickable; "Manage" opens the Courses tab, not grading. Course rows also not clickable. | Main task takes extra steps. | Link to /learn/manage?tab=grading and to each course. | trainer dashboard | app/(app)/dashboard/page.tsx:666-747 |
| T5 | Low | Status reads "PENDING NOU" on dashboard and "Awaiting approval" in the list; approval is actually by admin. | Wrong expectation of who is reviewing. | One label: "Awaiting admin approval". | 159, dashboard | app/(app)/dashboard/page.tsx:744; app/api/courses/[id]/approve/route.ts:14 |
| T6 | Low | Disabled "Submit" explains itself only in a title tooltip; some inputs look disabled (grey fill). | Invisible on touch. | Visible reason text; white inputs. | 160, 161 | components/course-management/CourseEditor.tsx |

## Lecturer: 5/10

Identical to Trainer (app/(app)/dashboard/page.tsx:181), so T1-T6 all apply.

| # | Sev | What is wrong | Why it matters | Fix | Screenshot | File:line |
|---|-----|---------------|----------------|-----|------------|-----------|
| L1 | Medium | A new lecturer sees four zero cards and empty panels, with no getting-started steps (technician and contractor have a checklist). | No obvious first action. | Checklist: create course, add exam, submit. | 53 | app/(app)/dashboard/page.tsx:181, 699-720 |
| L2 | Medium | New lecturer sees another trainer's session as the only content (same cause as T3; counted once there for the fix). | Confusing first impression. | Filter by owner. | 53 | app/(app)/dashboard/page.tsx:753-775 |
| L3 | Low | Nothing explains how Lecturer differs from Trainer. | Role confusion. | Merge labels or state the difference. | 53, 162 | app/(app)/dashboard/page.tsx:181 |

## Contractor: 5/10

| # | Sev | What is wrong | Why it matters | Fix | Screenshot | File:line |
|---|-----|---------------|----------------|-----|------------|-----------|
| C1 | High | Onboarding banner sits below the toolkit, stat cards and events. | The one required step is easy to miss. | Move to top. | 163 | app/(app)/dashboard/page.tsx:824 |
| C2 | High | Onboarding field labels are not associated with inputs. | Unnamed fields for screen readers. | htmlFor/id or wrap; fieldset for services. | 165, 166 | app/(app)/contractor-onboarding/page.tsx:94-148 |
| C3 | Medium | Validation errors appear only as toasts; the services requirement has no inline error; name is not prefilled. | Hard to find the failing field. | Inline errors, focus first error, prefill. | 165, 166 | app/(app)/contractor-onboarding/page.tsx:57-64 |
| C4 | Medium | Job "Open" link is invisible until hover (opacity-0). | Hidden on touch and for keyboard focus. | Always visible. | contractor dashboard | app/(app)/dashboard/page.tsx:888 |
| C5 | Medium | Five zero stat cards and a launcher that duplicates the sidebar come before getting-started guidance. | New user scrolls past noise. | Checklist first; hide zero stats. | 163 | components/DigitalToolkitLauncher.tsx; app/(app)/dashboard/page.tsx:600-650 |
| C6 | Low | "Browse assessments" leads to an empty Certifications page; "Field Ops" and "Field Job Planner" name the same thing; long section title "Commercial Refrigeration Digital Technical Toolkit" wraps. | Misleading, inconsistent. | Rename. | 163, 164 | app/(app)/dashboard/page.tsx:925; components/layout/sidebar-nav.ts |

The onboarding page may also show the blank form after submission (uncertain, not verified).

## NOU officer: 3/10

| # | Sev | What is wrong | Why it matters | Fix | Screenshot | File:line |
|---|-----|---------------|----------------|-----|------------|-----------|
| N1 | Critical | **Bug.** Reconciliation compares gas logs keyed by user id (session.id) with supplier ledger keyed by technician record id; approval creates these as two different UUIDs. | Every technician who logs a charge is flagged "grey market" (seeded Tariro is flagged, province "Unknown", despite 30 kg of recorded sales), and discrepancy alerts never fire. A regulator could act on this. | Store or join on one id; backfill; add a test. | 167 | app/api/gas-logs/route.ts:122; components/VendorReportingPanel.tsx:214; app/api/technician-applications/[id]/approve/route.ts:74-76; components/NouDashboard.tsx:406, 420 |
| N2 | Critical | **Bug.** "Course Approvals" button routes to /learn/approvals, which is admin only (as are the approve/reject APIs). NOU is bounced to the dashboard. | A listed pending action cannot be done. | Remove for NOU or grant the permission. | 167 | components/NouDashboard.tsx:718; lib/route-access.ts:51; app/api/courses/[id]/approve/route.ts:14 |
| N3 | High | **Bug.** First-time charges panel calls an admin-only API: "Could not load first-time charges. Request failed: 403". | Permanent error on the main screen. | Allow nou_officer or hide the panel. | 167 | app/api/admin/first-charges/route.ts:14 |
| N4 | High | "Invite supplier" goes to /admin/suppliers/add, which NOU cannot open. | Dead button. | Hide for NOU. | 167 | components/NouDashboard.tsx:941; lib/route-access.ts:38 |
| N5 | High | "Generate UNEP Report" works while data is loading or has failed. | An official report of zeros can be exported. | Disable unless data is ready. | 167 | components/NouDashboard.tsx:267-268, 513-585 |
| N6 | Medium | Year-to-date breakdown includes recovery returns as approved reorders; the headline purchased figure excludes them. | Totals disagree in a regulatory report. | Exclude recovery. | 167 | components/NouDashboard.tsx:179, 306-316 |
| N7 | Medium | Reorder approvals tells NOU "N requests awaiting your review" for the HEVACRAZ stage, where they have no buttons, and puts it above their own queue. No supplier history or quota to inform a decision. | Wrong queue first; uninformed approvals. | NOU queue first, relabel the other; add history. | 168 | app/(app)/suppliers/approvals/page.tsx:278-325 |
| N8 | Medium | Reject modal has no dialog role, Escape handling or textarea label. | Inaccessible decision step. | Use the shared Dialog. | 168 (trigger) | app/(app)/suppliers/approvals/page.tsx:40-84 |
| N9 | Medium | "Suspicious Verification Attempts" is a box with no link to the attempts. | Cannot investigate. | Link to a filtered list. | 167 | components/NouDashboard.tsx:749-762 |
| N10 | Low | Two headings ("NOU Dashboard", "NOU Compliance Dashboard"); nav has both "Dashboard" (which redirects) and "NOU Dashboard"; NOU gets the Emergency Mode toggle but cannot open the guide; raw status strings in activity. | Clutter. | One heading, one link, hide emergency. | 167 | app/(app)/nou-dashboard/page.tsx:10; components/layout/sidebar-nav.ts:77, 213; lib/route-access.ts:63; components/NouDashboard.tsx:357 |

---

## Cross-area issues

| # | Sev | Issue | Fix | Screenshot | File:line |
|---|-----|-------|-----|------------|-----------|
| X1 | High | **Bug.** Events page offers no Reserve Seat or any booking instruction inside the app (reserveHref is null). | Pass a booking route or state how to book. | 157 | app/(app)/events/page.tsx:19; components/events/TrainingCalendar.tsx:483-489 |
| X2 | Medium | **Bug.** "My Profile" in the top bar has no click handler, for every role. | Link it or remove it. | all (menu closed in shots) | components/layout/Topbar.tsx:67-69 |
| X3 | Medium | Events calendar and quick actions sit above role work on dashboards; a "How this is counted" disclosure on every stat card adds height. | Tasks and alerts first; one disclosure per group. | 53, 131, 162, 163 | app/(app)/dashboard/page.tsx:609-663 |
| X4 | Medium | Low contrast: #A8A29E text (about 2.5:1) and #D97706 small links (about 3.2:1) on white. Ratios are estimates. | Use #78716C or darker and #B45309. | dashboards | app/(app)/dashboard/page.tsx:608, 675, 981-985 |
| X5 | Low | "Emergency Mode" appears as both a nav link and a toggle button with different behaviour. | Rename or merge. | sidebar | components/layout/sidebar-nav.ts:85; components/layout/Sidebar.tsx |
| X6 | Low | Vendor vs Supplier naming; raw enum text ("Nou Officer", "VENDOR", "nou reporting"). | One term; a label map. | several | components/layout/Sidebar.tsx |
| X7 | Low | Primary buttons come in blue, orange, near-black, emerald and amber, with mixed corner radius. | One button component. | 145, 163, 166 | app/(app)/suppliers/reorder/page.tsx:208-214 |

---

## Top 5 fixes, in order

1. **Make Verify Buyer safe** (V1, V2, V3): only "active" passes, verify by technician id, case-insensitive registration number.
2. **Fix the reconciliation id mismatch** (N1): one technician identifier in gas logs and supplier ledger, backfill, test. Until then hide the grey-market list.
3. **Remove the NOU dead ends** (N2-N5): course approvals, first-charges 403, invite supplier; block report export until data loads.
4. **Make the supplier ledger a trustworthy record** (V4-V8): purchases, mark as filed, no prefilled values, remove the internal note, correct gross value.
5. **Put required actions first and label forms** (V9, V10, V12, C1, C2, T1): onboarding banners and alerts above events, a route to supplier onboarding, htmlFor on every field.

## Functional bugs

V1, V2, V3, V4/V5 (missing functions), V8, V11, N1, N2, N3, N4, N5, N6, S3 (dead date filter), T3/L2 (unfiltered sessions), X1, X2.


---

# HEVACRAZ admin modules: UX/UI audit

## Verdict
The admin area looks tidy and covers a lot, and a few flows (reorder two-step approval, reward rejection, error states on reports) are well built. It cannot yet be trusted for compliance decisions: GWP totals read 0 when they should not, vendor and contractor accounts display as "Technician", supplier sales disagree between screens, and parts of two review screens are hardcoded text. Review work is also scattered across overlapping screens, and several irreversible actions fire on one click.

**Score: 5/10**

Paths: `A/` = `app/(app)/`. Screenshots are in `docs/screens/`. Findings come from screenshots plus source reading; nothing was run live.

---

## 1. Admin dashboard: 7/10
Good: the "Needs your action" panel is the best entry point in the product.

- **High: Reorder tile and badge send you to the wrong screen.** "3 refrigerant reorders to review" links to the NOU Dashboard, which shows only the NOU-stage one; two are HEVACRAZ-stage and are actioned on Supplier Approvals, which has no badge. Why: the admin lands on a 4,400px page showing "1". Fix: link and badge `/suppliers/approvals`. `169`, `173` · `lib/action-queue.ts:48`, `components/layout/sidebar-nav.ts:133,161`
- **Medium: Period and region controls look page-wide but are not.** They sit beside the title; the action queue ignores them and most cards say "all provinces" with no period (only "Refrigerant Reordered" says today). Fix: move the controls onto the cards they affect. `169` · `A/dashboard/page.tsx:536-566`
- **Low: Filler.** "Active Techs" and "Total Technicians" are separate large cards, each card repeats "How this is counted", and Quick Actions duplicates the queue and sidebar. Fix: merge cards into one row, drop Quick Actions. `169` · `A/dashboard/page.tsx:609,623`
- **Low: Region select has no accessible label.** Fix: add `aria-label`. `169` · `A/dashboard/page.tsx:551`

## 2. Compliance report: 4/10
- **Critical: GWP is 0 tCO2e for 55 kg of approved R-134a.** The calculation uses a four-gas table (R-290, R-32, R-744, R-22); any other gas counts as 0. R-134a is in the synced catalogue with GWP 1430, so the figure should be about 79 tCO2e. The wrong value is also in the exported PDF. Why: understates national emissions in a regulatory report. Fix: take GWP from the `refrigerants` table; show "GWP unknown for X kg" instead of adding 0. `170`, `exports/hevacraz-compliance-2026-12-11.pdf` · `constants/refrigerants.ts:7`, `app/api/admin/compliance-summary/route.ts:94`, `lib/compliance-stats.ts:59`
- **Medium: "Export PDF" sits on the chart card but exports only a six-row KPI table** (no chart, leaks, expiries or accidents). Fix: move to the page header and include the sections, or rename "Export summary". `170`, `202` · `components/ComplianceDashboard.tsx:37-63,147`
- **Medium: Full accident triage desk is embedded below the report.** It is a work queue on a read-only page, duplicated on two other screens. Fix: replace with a summary and link. `170` · `components/ComplianceDashboard.tsx:235`
- **Low: Chart** is a smoothed area that draws a curve between zero and a single month, with a skipped month label (Nov) and no y-axis unit. Fix: monthly bars labelled kg. `170` · `components/ComplianceDashboard.tsx:156-172`

## 3. Reporting: 5/10
- **Medium: CSV contains a placeholder row**: `Accidents,Logged,(see accidents section on the page)`. Why: unusable in a submitted report. Fix: export the count or remove the row. `201`, `exports/hevacraz-report-all-2026-12-11.csv` · `A/admin/reporting/page.tsx:296`
- **Medium: Accident desk duplicated again** at the bottom of a 2,357px page. Fix: link to Accidents. `171` · `A/admin/reporting/page.tsx:607`
- **Medium: Summary cards and pipeline cards show the same numbers twice**, and the bars have inconsistent bases that are not stated. Fix: keep one set; use a compact table (role x total/approved/pending/rejected). `171`
- **Low: Technician activity and "View" go to the registry, not the application.** Fix: link to the applicant record. `171` · `A/admin/reporting/page.tsx:133,460`

## 4. Refrigerant analytics and sync: 6/10
- **Medium: Charts are hard to read.** No axis units; "Most Installed" plots job count with no y label; months are `2026-07`; the pie is used for two values and has both slice labels and legend. Fix: label axes, format months, use horizontal bars for recovery. `172` · `A/admin/refrigerant-analytics/page.tsx:50-122`
- **Medium: Classification chart is nearly empty**: seven empty categories and one "Not linked to catalogue" bar, with no way to fix the unlinked logs. Natural refrigerants have no category. Fix: hide zero rows, add "Natural", link to the unlinked logs. `172` · `lib/whatgas/analytics.ts:50-82`
- **Low: Filter chips do not expose selected state** (`aria-pressed` missing). `188` · `A/admin/refrigerants/page.tsx:257`
- Good: stale-catalogue banner explains what to do.

## 5. NOU dashboard: 4/10
- **Critical: Supplier sales show "0 kg sold this year" while Supplier Management shows 55 kg for the same supplier.** This screen matches ledger rows on `supplierId === application.id`, but vendor-logged sales are saved with `supplierId` undefined; the other screen matches by email. Why: quota percentages and over-quota alerts here will not trigger. Fix: use the `/api/suppliers/approved` figures. `173` vs `191` · `components/NouDashboard.tsx:249`, `app/api/supplier-ledger/route.ts:103`, `app/api/suppliers/approved/route.ts:62`
- **High: Emissions avoided and first-charge CO2 use the same four-gas table**, so other gases count as 0. Fix as in module 2. `173` · `components/NouDashboard.tsx:184`, `app/api/admin/recovery-totals/route.ts:35`, `app/api/admin/first-charges/route.ts:56`
- **High: "Review Flags" scrolls to the wrong thing.** The flag shown is a suspicious verification attempt; the button scrolls to "Discrepancy Alerts", which says none. The flag card itself is not clickable. Fix: link to a verification-flag list. `173` · `components/NouDashboard.tsx:588,750-762,1076`
- **Medium: One very long page (4,400px)** with two stacked titles ("NOU Dashboard", "NOU Compliance Dashboard"), supplier intake, quotas, certificates and rankings, plus two near-identical gas-volume panels. Fix: tabs (Actions, Volumes, Suppliers, Flags). `173`

## 6. Applications and applicant review: 4/10
- **Critical: Applicant detail always says "No documents attached. File upload is not yet supported".** It is hardcoded. Applicants can upload (verify-email page) and the Applications list can show those files. Why: a reviewer may reject, or approve without checking proof. Fix: render `<ApplicationDocuments entityType="technician_application">`. `198` · `A/admin/applicants/[id]/page.tsx:316-322`
- **High: Approve in the Applications list is one click**, creating the account/registry record and emailing the applicant. The detail page does ask for confirmation. Fix: confirm in both, showing name and consequences. `174` · `A/admin/applications/page.tsx:222,500`
- **High: Two overlapping screens** ("Applications" for all roles, "Applicants" for technicians) with different layouts, actions and rejection forms. Fix: one queue with a detail view per applicant. `174`, `175`
- **Medium: No success message after approve or reject in the list**; the card just disappears. Fix: toast naming the applicant. `174` · `A/admin/applications/page.tsx:222-255`
- **Medium: Rejection rules differ.** List requires a message to the applicant; detail requires only an internal reason, so the applicant can be rejected with no explanation. Fix: one shared dialog. `176` · `A/admin/applicants/[id]/page.tsx:382-425` vs `A/admin/applications/page.tsx:98-165`
- **Medium: Detail page offers Approve without showing "Email not confirmed"**; the server then refuses. Fix: show the badge and disable. `176` · `A/admin/applicants/[id]/page.tsx:188-196`, `app/api/technician-applications/[id]/approve/route.ts:42`
- **Medium: Eight tabs for about 20 fields**, wrapping to two rows, several empty. A reviewer must click through them all. Fix: one scrolling review page with sticky Approve/Reject. `176`, `194`-`200`
- **Medium: Applicants page buries the table** under six KPI cards, "Recent", "Awaiting Review" (same people) and a province panel. Sort headers are click-only `th`, not keyboard reachable. Fix: table first; buttons in headers. `175` · `A/admin/applicants/page.tsx:186-250,319-322`
- **Low: No bulk approve/reject or oldest-first age indicator** in either queue. `174`

## 7. Technician registry and program administration: 4/10
- **Critical: Certification Approvals shows made-up figures**: badge "3 New", "3 assessments awaiting verifier", and "12 technicians whose GWP certifications expire in the next 30 days. Auto-notifications have been queued". All hardcoded; the list behind it is a constant empty array, and "Approve & Issue" only edits local state. Why: admins will believe reminders were sent. Fix: remove the tab until it has data. `178` (badge) · `A/technician-registry/manage/page.tsx:17,202-206,335,523,571`
- **High: Green "Approve" appears on every technician without an active membership**, including Active, Inactive and expired ones. One click sets status active and creates a membership, with no confirmation; two separate calls, so it can half-succeed. Fix: label "Grant membership", confirm, do it server-side in one step. `178` · `A/technician-registry/manage/page.tsx:101-115,467`
- **High: Certificate can be generated and emailed for a suspended, inactive or pending technician.** Neither button nor API checks status, and sending has no confirmation. Fix: block unless active and in date. `179` · `A/technician-registry/[id]/page.tsx:519-563`, `app/api/technicians/[id]/send-certificate/route.ts:18-36`
- **Medium: Delete and Suspend dialogs do not name the technician**; row actions are icon-only (X means suspend, grey bin means delete). Fix: name in dialog, labelled menu. `178` · `A/technician-registry/manage/page.tsx:218-235,476-498`
- **Medium: "Send Digital ID Card" downloads a file; it sends nothing.** Fix: rename "Download ID card". `179` · `A/technician-registry/[id]/page.tsx:684,692`
- **Medium: Low density.** Each registry entry is about 240px tall; no sortable table. Registry and Program Administration list the same people, and the latter is not in the sidebar. Fix: one table with admin row actions. `177`, `178`
- **Medium: Admin add-technician requires a 16-question self-report survey** ("How often does load shedding affect your work?"). Why: admin will invent answers. Fix: make optional for direct entry. `217`, `218`

## 8. Users: 3/10
- **Critical: Vendor and contractor accounts display as "Technician".** The role dropdown has no vendor, contractor or org admin option, so the browser shows the first one. "Sample Cold Supplies" and "Casey Testcontractor" both read Technician. Why: wrong information, and no way to restore the real role once changed. Fix: include every role. `180` · `A/admin/users/page.tsx:12-18,136-148`
- **High: Role and status change instantly on dropdown selection; bulk Suspend is one click.** No confirmation or undo; success is silent for single rows. Fix: confirm with names/count, toast. `180` · `A/admin/users/page.tsx:61-83,345-353`
- **Medium: Row selects have no accessible label**; metadata is 11px light grey. `180` · `A/admin/users/page.tsx:128,136,150`

## 9. Students: 5/10
- **High (functional bug): A student's region is saved as their institution** ("Harare Polytechnic"). Visible in Invites. Why: region filters and reports miss them. Fix: collect province. `213` · `app/api/student-applications/admin-create/route.ts:71,87`, `app/api/student-applications/[id]/approve/route.ts:34`
- **Medium: Directory is a dead end**: rows are not clickable, and "Pending Review" students cannot be reviewed or their documents opened from here. Fix: link rows to the application. `181` · `A/admin/students/page.tsx:119-163`
- **Medium: Admin add-student requires survey answers on the student's behalf.** Fix: optional. `208`, `209` · `A/admin/students/add/page.tsx:62`
- Good: clear success toast (`210`).

## 10. Contractors: 5/10
- **Medium: Read-only list.** No detail view, review link, resend or revoke, even for a "Submitted" contractor. Fix: row opens the application. `182` · `A/admin/contractors/page.tsx:111-131`
- **Low: Not in the same layout as Students** (button colour, card styles, label case). `181`, `182`

## 11. Suppliers (management and invite): 5/10
- **High: Supplier Approve is one click**, updating the vendor account. Fix: confirm. `191` · `components/SupplierManagement.tsx:201-215,467`
- **Medium: Supplier applications are reviewed in two places** (here and Applications > Suppliers) with different rejection fields. Fix: one place. `191`, `174`
- **Medium: Selected-application panel sits above the list it is chosen from**, under a repeated page heading and hero; filters stack vertically and addresses truncate. Fix: list left, detail right. `191`
- **Low: Invite form is clear**; back arrow has no accessible name. `214` · `A/admin/suppliers/add/page.tsx:40`

## 12. Invites: 6/10
- **Medium: Revoke is one click**, no confirmation or success message. `207` · `A/admin/invites/page.tsx:53-59,217`
- **Medium: Resend exists only for supplier invites.** `216` · `A/admin/invites/page.tsx:201`
- **Medium: Region is free text here but a province list on the other invite forms.** `205` · `A/admin/invites/page.tsx:116-122`
- **Low: No search, status filter or pagination.** `216` · `A/admin/invites/page.tsx:175`
- **Low: Failed email delivery is reported in a green success toast/box.** Fix: amber warning. `213`, `207` · `A/admin/suppliers/add/page.tsx:22-25`

## 13. COC requests: 5/10
- **High: Approve is one click** from the collapsed row and issues a verifiable certificate without the file being opened. Fix: approve inside the review panel with a confirmation. `183` · `A/admin/coc-requests/page.tsx:101-107`
- **High: Evidence photos are 64px thumbnails that cannot be opened.** Why: the reviewer cannot inspect the evidence. Fix: click to enlarge. Verified in code (no seeded images). `183` · `A/admin/coc-requests/page.tsx:249-257`
- **Medium: Only 12 checklist items and 6 images are shown, silently.** `A/admin/coc-requests/page.tsx:231,250`
- **Medium: "Note required" error appears at the top of the page**, away from the field; no search or pagination on Reviewed. `A/admin/coc-requests/page.tsx:30,58,149`
- **Low: Raw value "COLD_ROOM" shown.** `183`

## 14. Memberships: 6/10
- **High: Suspend is one click**, no confirmation. `184` · `A/admin/memberships/page.tsx:76-86,202`
- **Medium: Search accepts membership number only, not member name.** `184` · `A/admin/memberships/page.tsx:122`
- **Medium: A membership expiring in 20 days (31 Dec 2026) is not highlighted.** Fix: "Expires in N days" chip and bulk renew. `184` · `A/admin/memberships/page.tsx:188`
- **Low: Filters have no labels.** `A/admin/memberships/page.tsx:119-141`

## 15. Accidents: 6/10
Good: severity/status filters, priority queue, closing requires investigator and actions.
- **Medium: Three headers before the first case** (page title, black hero, five stat cards); the side queue repeats the same two cases. Fix: drop hero and duplicate queue. `185` · `A/admin/accidents/page.tsx:23-30`, `components/OccupationalAccidentSection.tsx:410-440`
- **Medium: Investigation dialog lacks `role="dialog"`**, so it is not announced as a dialog. `components/OccupationalAccidentSection.tsx:750-770`
- **Low: Filter text "All Region", "All Status".** `185`

## 16. Audit trail: 6/10
- **Medium: Records are shown as raw UUIDs, not names, and are not links.** Why: cannot tell which application was changed. Fix: name plus link. `186` · `A/admin/audit-trail/page.tsx:95`
- **Medium: No export.** `186`
- Good: labelled filters, retry on error.

## 17. Email log: 6/10
- **High: "Send again" is cut off at 1440px**; the table scrolls sideways and long error text makes rows about 175px tall. Fix: truncate errors with expand; keep the action column visible. `187` · `A/admin/email-log/page.tsx:198,227,239`
- **Medium: Problems can never be dismissed**, so the dashboard and sidebar count every failure ever and only grows. Fix: resolve/acknowledge, or count recent only. `169`, `187` · `app/api/admin/action-queue/route.ts:30`
- Good: clear status definitions and filters.

## 18. Course approvals: 7/10
Good: full content and exam preview; reason required to reject; blocks approval with no exam; success message.
- **Medium: Approve publishes to learners with no confirmation.** `189` · `A/learn/approvals/page.tsx:158`
- **Low: Approved table has no column headers.** `189`

## 19. Reorder approvals: 8/10
Best review flow: confirmation with quantities, two-person rule explained, success banner (`220`, `221`).
- **Medium: Completed list shows no reviewer, decision date, search or paging.** `190` · `A/suppliers/approvals/page.tsx:378-390`
- **Low: Three names for one screen** ("Supplier Approvals" in nav, "Gas Reorder Approvals" title, "Reorder approvals"). `190` · `components/layout/sidebar-nav.ts:161`

## 20. Reward requests: 7/10
- **Medium: Fulfil is one click** and spends the user's points; Reject asks for a reason. Fix: confirm. `192` · `components/RewardsHub.tsx:227`
- **Low: Catalogue note "Changing it needs a code change today" is developer language.** `192` · `components/RewardsHub.tsx:242`

## 21. Exports: 5/10
- Compliance PDF carries the wrong GWP (see module 2).
- Reporting CSV placeholder row (module 3).
- **Medium: Registry CSV is open to spreadsheet formula injection**: applicant-supplied text starting `=`, `+`, `-` or `@` is not neutralised (code reading, not exploited). Fix: prefix with an apostrophe. `204` · `A/technician-registry/manage/page.tsx:186-191`
- Registry PDF and CSV are otherwise clean and complete.

## 22. Sidebar navigation: 4/10
- **High: About 35 items in seven groups; the main queue (Applications) is under "People", below the fold** at 900px, while "Reviews" omits Applications, Supplier Approvals, Supplier Compliance and Rewards. Fix: put every queue with a badge under Reviews at the top. `169` · `components/layout/sidebar-nav.ts:123-195`
- **Medium: Confusable pairs**: Applications / Applicants; Gas Reorders / Supplier Approvals; Certifications / COC Requests; Refrigerant Catalogue / Refrigerant Sync / WhatGas. Fix: merge or rename. `169`
- **Low: Nine field-technician tools occupy the admin menu.** `components/layout/sidebar-nav.ts:139-151`

---

## Cross-module issues
- **High: Irreversible or outward-facing actions are inconsistently confirmed.** Confirmed: technician delete/suspend, reorder approve, applicant-detail approve. Not confirmed: list approve, supplier approve, COC approve, course approve, membership suspend, user role/status/bulk suspend, invite revoke, reward fulfil, technician membership approve, send certificate.
- **Medium: Dialog accessibility.** At least three separate confirm dialog implementations; the shared `ConfirmModal` has no Escape key or focus handling (`components/ui/ConfirmModal.tsx:39-95`); the application reject dialogs have no `role="dialog"` (`A/admin/applications/page.tsx:98`, `A/admin/applicants/[id]/page.tsx:377`).
- **Medium: Date formats vary**: "11 Dec 2026", "2026-05-25", "11/12/2026", and US-style "12/11/2026" (reads as 12 November locally). `181`, `205` · `A/admin/students/page.tsx:154`, `A/admin/invites/page.tsx:195`
- **Medium: Visual inconsistency**: four page-header styles; primary buttons in brown, amber, green, blue and near-black; mixed square and rounded corners. `174`, `181`, `182`, `190`, `191`
- **Medium: Low contrast** light grey 10-12px metadata throughout. `176`, `180`, `186`
- **Low: Bulk actions exist only on Users**; review queues have none.
- **Low: "Valid certificates" is 6 on the registry and NOU dashboard, 5 on the compliance report** (active technicians only), with the same label. `170`, `173`, `177`

## Functional bugs (summary)
1. GWP 0 for gases outside the four-gas table (compliance report, PDF, NOU CO2 figures).
2. NOU supplier sales/quota shows 0 (ID vs email match).
3. Vendor/contractor/admin roles missing from user role dropdown.
4. Applicant documents tab hardcoded empty.
5. Hardcoded certification counts and "notifications queued" text.
6. Student region saved as institution name.
7. Certificates can be sent for non-active technicians.
8. Reorder action link points at the NOU stage only.
9. CSV placeholder row; possible CSV formula injection.

## Top 5 fixes, in order
1. Compute all GWP/CO2 figures from the refrigerant catalogue and flag unknown gases.
2. Fix the three screens that state false things: user role dropdown, applicant documents tab, hardcoded Certification Approvals tab.
3. Fix NOU supplier sales matching (and student region).
4. One shared confirm dialog on every approve/suspend/revoke/fulfil action; block certificates for non-active technicians; fix the "Approve" button in Program Administration.
5. Consolidate review work: one Applications queue with documents inline, all queues under "Reviews", badges linking to the screen where the action happens.
