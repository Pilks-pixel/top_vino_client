# Top Vino frontend V1 roadmap

Last updated: 24 December 2026

This roadmap shows what we are building, what is finished and what to do next. For full details of each step, see the [ticket drafts](./frontend-v1-tickets.md). For the first milestone in detail, see the [first-journey spec](./frontend-v1-first-journey-spec.md).

## What to do next

1. **Check issue [#2: Sign in and restore a learner session](https://github.com/Pilks-pixel/top_vino_client/issues/2).** The code is written, but no one has checked it against the checklist in the issue yet. Then close the issue.
2. **Start issue [#3: Discover and copy a Starter Deck](https://github.com/Pilks-pixel/top_vino_client/issues/3).** Start with the backend work. The backend does not yet have starter decks.
3. **Plan the screen-design session.** Agree the look and layout before building the final screens for #3 to #6. Backend work does not need to wait for this.
4. **Fix the issue links on GitHub.** Three "blocked by" links in the issue text are missing on GitHub: #5 by #4, #6 by #5, and #7 by #6. Add them so the issue board shows the right order.

## The big picture

V1 has 4 phases. Phase 1 is in progress. Most of Phase 3 can run alongside Phases 1 and 2.

```mermaid
flowchart LR
    P1["<b>Phase 1</b><br/>First study journey<br/>(test accounts only)"]:::now
    P2["<b>Phase 2</b><br/>Full learning features"]:::later
    P3["<b>Phase 3</b><br/>Safety checks for real users<br/>(email, backups, beta setup)"]:::later
    P4["<b>Phase 4</b><br/>Final check and<br/>beta launch"]:::later
    P1 --> P2 --> P4
    P3 --> P4
    classDef now fill:#fde68a,stroke:#b45309,color:#000
    classDef later fill:#e5e7eb,stroke:#6b7280,color:#000
```

| Phase | What a learner gets | Ticket IDs | Status |
| --- | --- | --- | --- |
| 1. First study journey | Sign in, copy a starter deck, study a card, see progress | V1-02, V1-05A | In progress (2 of 8 issues done) |
| 2. Full learning features | Make own decks, Topics, cloze cards, archive, full progress | V1-05 to V1-12 | Not started |
| 3. Safety checks for real users | Invitations, password reset, backups, a separate beta setup | V1-01, V1-03, V1-04 | Not started |
| 4. Final check and launch | A tested app for 5 to 10 invited learners | V1-13, V1-14 | Not started |

We use only test accounts with made-up data until Phase 4. Real learners join only at the very end.

## Phase 1: First study journey

**Goal:** A test learner can sign in, copy a starter deck, study one card, rate it and see their progress go up. If the connection drops while saving, a retry must not save the review twice.

Do the issues in this order. Each one needs the one before it.

| Step | Issue | What it does | Status |
| --- | --- | --- | --- |
| 1 | [#1](https://github.com/Pilks-pixel/top_vino_client/issues/1) | Set up the app and save a copy of the backend's API description | ✅ Done |
| 2 | [#8](https://github.com/Pilks-pixel/top_vino_client/issues/8) | Turn backend errors into clear, predictable messages | ✅ Done |
| 3 | [#2](https://github.com/Pilks-pixel/top_vino_client/issues/2) | Sign in, stay signed in after a reload, sign out | ▶️ Next: built, needs checking |
| 4 | [#3](https://github.com/Pilks-pixel/top_vino_client/issues/3) | Find a starter deck and copy it to your library | ⏳ Waiting for #2 and backend work |
| 5 | [#4](https://github.com/Pilks-pixel/top_vino_client/issues/4) | Open the copied deck and its list of cards to study | ⏳ Waiting |
| 6 | [#5](https://github.com/Pilks-pixel/top_vino_client/issues/5) | Rate a card, save the review and show progress | ⏳ Waiting |
| 7 | [#6](https://github.com/Pilks-pixel/top_vino_client/issues/6) | Recover safely when a save is interrupted | ⏳ Waiting |
| 8 | [#7](https://github.com/Pilks-pixel/top_vino_client/issues/7) | Test the whole journey on the hosted app | ⏳ Waiting |

The parent spec is backend issue [#74](https://github.com/Pilks-pixel/top_vino_backend/issues/74).

**Backend work is the main risk.** Issues #3 to #6 each need new backend features. None of these exist yet:

- listing and copying starter decks
- a study queue that shows due cards first and allows 10 new cards a day
- saving a review so that a retry cannot count twice
- recording each review's local date
- a count of today's reviews

## Phase 2: Full learning features

**Goal:** Learners can make and organise their own material and study all of it.

Start when Phase 1 is done. The arrows show which step must finish first.

```mermaid
flowchart LR
    A["After Phase 1"]:::wait --> S05["V1-05<br/>Own decks and<br/>basic cards"]
    A --> S08["V1-08<br/>Full deck study and<br/>daily new-card limit"]
    S05 --> S06["V1-06<br/>Topics"]
    S05 --> S07["V1-07<br/>Cloze cards"]
    S06 --> S09["V1-09<br/>Study everything,<br/>practise forgotten cards"]
    S07 --> S09
    S08 --> S09
    S06 --> S10["V1-10<br/>Copy starter decks<br/>into a Topic"]
    S07 --> S10
    S06 --> S11["V1-11<br/>Archive and restore"]
    S08 --> S11
    S11 --> S12["V1-12<br/>Full progress and<br/>upcoming work"]
    classDef wait fill:#e5e7eb,stroke:#6b7280,color:#000
```

| ID | What a learner can do |
| --- | --- |
| V1-05 | Create a deck, add basic question-and-answer cards and edit them |
| V1-06 | Group decks into Topics, and remove a Topic without losing its decks |
| V1-07 | Make fill-in-the-blank (cloze) cards and preview them |
| V1-08 | Study any deck and change their daily new-card limit |
| V1-09 | Study the whole library, a Topic or a deck, and practise forgotten cards |
| V1-10 | Copy starter decks, including cloze cards, into a Topic or into Ungrouped |
| V1-11 | Archive cards or decks and restore them with their history |
| V1-12 | See what is due, recent activity, their study streak and upcoming work |

V1-05 and V1-08 can start at the same time.

## Phase 3: Safety checks for real users

**Goal:** Prove that it is safe and free to let real people use the app.

V1-01 and V1-04 do not depend on Phase 1 or 2, so you can start them now. V1-03 also needs sign-in (#2).

| ID | What it proves | Needs first |
| --- | --- | --- |
| V1-01 | A separate beta setup that costs $0 and cannot be wiped by sandbox tools | Nothing |
| V1-03 | Invitations, password reset and password change work by email | V1-01 and sign-in (#2) |
| V1-04 | An encrypted backup can be restored | V1-01 |

**Start V1-03 as soon as V1-01 and #2 are done.** One check must show that the email sender still works after more than 7 days.

Today we have only a disposable sandbox. It is not the separate beta setup that V1-01 needs.

## Phase 4: Final check and launch

**Goal:** Test the full app on real devices, then invite the first 5 to 10 learners.

| ID | What happens | Needs first |
| --- | --- | --- |
| V1-13 | Test the whole app on real phones and desktops, including keyboard and screen-reader use | V1-03, V1-09, V1-10, V1-11, V1-12 |
| V1-14 | Invite the first 5 to 10 learners | V1-04, V1-13 |

### Launch gates

Before V1-14, all of these must be true on the real setup:

- [ ] **Separate and free:** beta data is kept apart from the sandbox, and nothing can create a bill.
- [ ] **Safe in the browser:** sign-in, browser sessions and the backend connection work. We can undo a frontend or backend release on its own.
- [ ] **Email works:** invitations and password resets reach real inboxes.
- [ ] **Backups work:** we have restored an encrypted backup and checked the data.
- [ ] **Ready for learners:** starter content is original. We have tested the app on phones, and with keyboards and screen readers. Learners know the limits of the beta and who to contact.

If any gate fails, the launch waits. We do not lower the bar.

## Decisions that changed

The first-journey spec replaces these points in the ticket drafts:

| Topic | Ticket drafts said | Now |
| --- | --- | --- |
| Frontend framework | Next.js | Vite single-page app with TanStack Router, hosted on Vercel |
| Timezone | The learner confirms a suggested timezone | The app reads the timezone from the browser. There is no setting yet. |
| Screen design | Light and pastel style | A separate screen-design session must agree designs first |
| Where Phase 1 runs | Sign-in (V1-02) waits for the beta setup (V1-01) | Phase 1 runs on the disposable sandbox with test accounts. V1-01 is still needed before real learners join. |

## Open questions

- **Screen design:** When will the design session happen? We should agree the designs before building the final screens for #3 to #6.
- **Backend issues:** Should each frontend issue get its own backend issue? At the moment, the backend work is written inside the frontend issues.

## Words used

| Word | Meaning |
| --- | --- |
| API | The way the app talks to the backend server |
| Starter deck | A ready-made deck that learners copy and then own |
| Review | One saved rating of one card |
| Cloze card | A card with words blanked out |
| Topic | A group of decks |
| Ungrouped | Where decks go when they are not in a Topic |
| Sandbox | A test setup with made-up data that can be wiped at any time |
| Beta | The first real release, for a small invited group |
