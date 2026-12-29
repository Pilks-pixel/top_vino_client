---
name: Top Vino
description: Working visual guide for a phone-first flashcard app for wine study.
colors:
  background: "#1A1C18"
  surface: "#2E3028"
  surface-elevated: "#363930"
  divider: "#3A3D35"
  outline: "#75796E"
  text: "#F0ECE3"
  text-muted: "#8A9480"
  primary: "#C4825A"
  success: "#7EA878"
  warning: "#D4A359"
  error: "#D97C71"
typography:
  display-lg:
    fontFamily: Roboto Slab
    fontSize: 2.75rem
    fontWeight: 600
    lineHeight: 1.15
  display-lg-mobile:
    fontFamily: Roboto Slab
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 1.2
  display:
    fontFamily: Roboto Slab
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 1.2
  title:
    fontFamily: Roboto Slab
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.25
  heading:
    fontFamily: Roboto Slab
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.3
  reading-lg:
    fontFamily: PT Serif
    fontSize: 1.375rem
    fontWeight: 400
    lineHeight: 1.45
  reading:
    fontFamily: PT Serif
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: DM Sans
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: DM Sans
    fontSize: 0.875rem
    fontWeight: 600
    lineHeight: 1.4
  caption:
    fontFamily: DM Sans
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: 0.08em
rounded:
  subtle: 2px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  card-reveal:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.background}"
    typography: "{typography.label}"
    rounded: "{rounded.subtle}"
    padding: "{spacing.md}"
  study-card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.reading}"
    rounded: "{rounded.subtle}"
    padding: "{spacing.lg}"
  section-divider:
    backgroundColor: "{colors.divider}"
    height: 1px
  deck-metadata:
    textColor: "{colors.text-muted}"
    typography: "{typography.label}"
---

# Top Vino design guide

## Overview

Top Vino helps learners create private decks and build recall through short study sessions. The first journey goes from sign-in to creating a deck and a card, then revealing, rating and saving a review.

This is a working guide for wireframes. The starting point is the [Library visual prototype](src/design-test.html), with dark olive surfaces, warm paper-colored text, ember accents and misty travel-poster landscapes. The tokens above reflect the current Stitch design system and remain candidates for implementation. Update this guide in the frontend repo as shared decisions are agreed, then bring the revised file into Stitch. Use the [first-journey spec](docs/frontend-v1-first-journey-spec.md) for product behavior.

The Stitch project contains phone-sized Library, Deck View, Add Card, Study Prompt, Study Reveal & Rate, Sign In and Session Expired screens. These are design prototypes, not a commitment that every illustrated feature is in the first milestone.

## Colors

- Use olive black for the page and the lighter olive for cards, forms and navigation. Use cream for headings, study text and essential labels.
- Use sage for supporting text such as deck card counts on solid surfaces. Use ember, the primary color, for the primary action, visible focus or a meaningful highlight. Pair a filled ember button with dark text.
- Use the elevated surface for raised or selected elements, and the outline color for control boundaries. The success, warning and error colors support status feedback alongside text or another visible cue.
- Use the divider color for decorative rules. Use a stronger edge or focus outline when a control needs a boundary. Pair errors and selection with text or another visible cue.
- Aim for WCAG AA contrast, including text over gradients and imagery. Keep essential text on a solid surface if contrast varies across an image.

## Typography

- Use Roboto Slab for page and deck titles. Reserve PT Serif for flashcard prompts and answers. Try DM Sans for navigation, buttons, form labels and supporting text so they scan quickly.
- Use sentence case. Let deck names, prompts and answers wrap. Give longer answers room to grow without hiding the rating controls or forcing horizontal scroll.

## Layout

- Start with a single column on phones and about 16 px of side padding. On wider screens, use the extra space for margins and keep the study card and forms at a comfortable reading width.
- Give **Library** and **Study** labeled navigation and a clear current-page state. A bottom bar can work on phones if content and focused controls stay visible above it. Keep **Sign out** easy to find.
- Use the Library list to choose a deck. Open that deck in its own workspace with an **All decks** link. Put **Study now** and **Add card** in the deck view and lead with **Add card** when the deck is empty.

## Elevation & Depth

Use surface color and spacing to group content. Try a short landscape header or a muted gradient for the Library. Keep **Create deck** and the start of the deck list easy to find on a phone. Keep study cards and forms on quiet, solid surfaces. Deck rows should work with a plain surface when artwork is unavailable.

## Shapes

Use lightly squared corners and thin rules. Give interactive controls at least a 44 × 44 px tap area and a visible keyboard focus outline.

## Motion

The Stitch system defines separate timings for state changes, card reveals and surfaces entering or leaving. Respect reduced-motion preferences when implementing transitions.

## Voice & Content Strategy

Use direct labels such as **Create deck**, **Add card**, **Reveal answer** and **Retry**. In each status message, tell learners what happened and what they can do next. Use wine-study examples such as “Wine regions of Spain” and “Grape varieties” in prototypes. Treat the greeting, categories and counts in the visual prototype as sample content. Use a page title that identifies the screen and show counts only when the feature supplies them.

## Components

- **Library list and empty state.** Make the deck name the first thing learners scan. Make the row a single link to the deck and place **Create deck** near the list heading. In an empty Library, explain what a deck is in one sentence and make **Create deck** the primary action.
- **Deck and card forms.** Use persistent labels for **Deck name**, **Prompt** and **Answer**. Keep learner input on save failure and place the error near the relevant field or save action. If the deck saved but the card did not, keep the deck available and let the learner retry adding the card.
- **Study card.** Show one prompt and **Reveal answer**. After reveal, show the answer and **Forgot**, **Hard**, **Good** and **Easy**, in that order. Lay out ratings so they remain readable and easy to tap on small screens. Keep the card and the chosen rating visible while saving.
- **Study status and completion.** Show **Saving review…** while waiting and **Retry** if the save cannot be confirmed. If another tab already reviewed a card, explain what happened and refresh the queue. Update **Reviews today** after confirmation. Show the session's saved review count and a way back to the Library when study is complete. Give an empty queue on arrival its own wording.
- **Sign-in and loading.** Keep sign-in focused on email and password. Give loading, connection failure and session expiry clear messages and a next step when one is available. If sign-in expires during study, prompt the learner to sign in again and reload the queue.

### Stitch prototypes and component kit

- The study screens preview Basic, Cloze and multiple-choice cards; Add Card also shows an open-ended option. The first milestone remains focused on Basic Cards.
- The reveal screen illustrates saving, retry, completion and keyboard rating states. The session-expired screen illustrates signing in again to reload the queue, with unsaved ratings not counted.
- The sign-in prototype also illustrates Google sign-in and password recovery. Treat these, the displayed limits and sample counts as concepts rather than confirmed product behavior.
- Stitch's design system includes component-kit examples for alerts, buttons, cards, input fields and typography. Their `@components/` paths refer to Stitch assets, not files in this frontend repository.

## Do's and Don'ts

- Refine the empty and populated Library alongside an empty deck. Then apply the same styles to prompt, revealed answer, saving, retry and completion screens.
- Review phone and desktop layouts with long titles and answers. Check keyboard navigation, visible focus and announcements for status changes.
- Keep the first milestone focused on private decks, Basic Cards and the confirmed review count. Topics, streaks and fuller progress views come later.
