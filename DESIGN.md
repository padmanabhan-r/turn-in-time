---
name: Turn In Time
description: Your initials become your sentence. One working screen, engraved like a personal calling card.
colors:
  stock: "#0f3a2c"
  stock-raised: "#16473a"
  on-stock: "#e9f1ec"
  on-stock-muted: "#a9c2b6"
  paper: "#f6f7f3"
  paper-sunk: "#e8ede9"
  ink: "#15201b"
  ink-muted: "#4b5a53"
  rule: "#d5dad5"
  rule-strong: "#15201b"
  copper: "#b4471a"
  copper-display: "#e0602a"
  live: "#2f9e63"
  saved-mode: "#a86a12"
  voice-error: "#b8382f"
  voice-error-on-stock: "#ff8f80"
  listening: "#7fe0a8"
  focus: "#0f3a2c"
  scan-fill: "#e3ece7"
typography:
  partner:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "2.875rem"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  monogram:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "4.75rem"
    fontWeight: 800
    lineHeight: 0.9
    letterSpacing: "0.04em"
    fontVariation: "'wdth' 125"
  reply:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 400
    lineHeight: 1.2
  exact:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 400
    lineHeight: 1.2
  history:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.35
  meta:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.35
  label:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    letterSpacing: "0.14em"
    fontVariation: "'wdth' 125"
  key:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "1.625rem"
    fontWeight: 700
    letterSpacing: "0.12em"
    fontVariation: "'wdth' 125"
  count:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    letterSpacing: "0em"
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 125"
  wordmark:
    fontFamily: "Archivo, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 800
    letterSpacing: "0.2em"
    fontVariation: "'wdth' 125"
rounded:
  key: "6px"
  dot: "50%"
spacing:
  hairline: "1px"
  gutter: "48px"
  gutter-laptop: "32px"
  gutter-narrow: "20px"
  band-height: "184px"
  row-height: "66px"
  keycap: "36px"
  keys-height: "112px"
  aside-width: "360px"
  hit-min: "56px"
components:
  partner-band:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.on-stock}"
    typography: "{typography.partner}"
    padding: "28px 48px 30px"
    height: "{spacing.band-height}"
  monogram:
    textColor: "{colors.copper-display}"
    typography: "{typography.monogram}"
  reply-row:
    textColor: "{colors.ink}"
    typography: "{typography.reply}"
    height: "{spacing.row-height}"
    padding: "6px 10px 6px 0"
  reply-row-hover:
    backgroundColor: "{colors.scan-fill}"
  keycap:
    textColor: "{colors.ink}"
    rounded: "{rounded.key}"
    size: "{spacing.keycap}"
  keycap-current:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.key}"
    size: "{spacing.keycap}"
  key-group:
    textColor: "{colors.ink}"
    typography: "{typography.key}"
    height: "{spacing.hit-min}"
  key-group-hover:
    backgroundColor: "{colors.paper-sunk}"
  speak:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.on-stock}"
    width: "190px"
  speak-hover:
    backgroundColor: "{colors.stock-raised}"
  speak-disabled:
    backgroundColor: "{colors.paper-sunk}"
    textColor: "{colors.ink-muted}"
  partner-input:
    backgroundColor: "{colors.stock-raised}"
    textColor: "{colors.on-stock}"
    rounded: "{rounded.key}"
    padding: "0 20px"
    height: "64px"
  retry-button:
    textColor: "{colors.ink}"
    rounded: "{rounded.key}"
    padding: "0 18px"
    height: "{spacing.hit-min}"
---

# Design System: Turn In Time

## Overview

**Creative North Star: "The Calling Card"**

The screen is a personal engraved card, not a medical device and not a chat window. A band of bottle-green, edge-painted card stock carries the partner's words across the top, where both people can read them. Below it lies a cool cotton-white work area that belongs to the user alone: their initials, engraved large in copper, and the five full sentences those initials could become. The partner sees a person answering. The user sees their own letters turning into their own words.

Everything is set like stationery. Hairline rules divide regions; there are no cards, no floating panels, no drop shadows, no rounded blue tiles. Two typefaces do all the work: a wide, engraved-feeling Archivo for labels, the monogram and the keys, and Atkinson Hyperlegible Next for every sentence a person reads or says. Colour is spent sparingly, so that the one copper accent, the matched initials, explains at a glance why each reply fits what was typed.

The screen must read at arm's length on a mounted tablet in daylight, and a reply must be chosen with one action. Calm is the tone in every state, including failure: when live replies falter, the user still has replies and a plain sentence saying why.

**Key Characteristics:**
- Bottle-green partner band over a cotton-white work area, split by a 6px copper edge.
- The typed initials as a large copper monogram; the same letters inked copper inside each reply.
- Hairline rules instead of boxes; flat, with no elevation.
- Six full-width reply rows, each a single target, chosen by tap, number key or one switch.
- Wide caps labels (Archivo at 125% width) against plain, highly legible sentences.

## Colors

A two-material palette, green card stock and white paper, with green-black ink, one copper accent and a small set of state colours that each mean exactly one thing.

### Primary
- **Bottle-Green Stock** (#0f3a2c): the partner band and the Speak key, the two places the conversation is shared or acted on. Also the focus ring on paper.
- **Raised Stock** (#16473a): hover on stock, and the fill of controls that sit inside the band (the typed partner box).
- **On-Stock Text** (#e9f1ec): the partner's final words, the wordmark, the keys-saved count (11:1 on stock).
- **On-Stock Muted** (#a9c2b6): the partner's interim words while they are still speaking, the speaker's name, labels on stock (6.7:1 on stock).

### Tertiary
- **Copper Engraving Ink** (#b4471a): the matched initials inside each reply sentence (5.1:1 on paper, 4.5:1 on the scan fill).
- **Copper Display** (#e0602a): the typed monogram and its side rules, and the 6px bottom edge of the band. Large or non-text use only (3.3:1 on paper).

### Neutral
- **Cotton Paper** (#f6f7f3): the work area, the spoken column and the key strip.
- **Sunk Paper** (#e8ede9): key hover and the disabled Speak key.
- **Scan Fill** (#e3ece7): reply-row hover and the one-switch scan highlight.
- **Green-Black Ink** (#15201b): every sentence, the current key cap fill, the rule under the monogram and above the keys (15.6:1 on paper).
- **Muted Ink** (#4b5a53): labels, key-cap outlines, "keys saved", the partner's lines in the spoken column, the status line (6.8:1 on paper).
- **Hairline Rule** (#d5dad5): the 1px rules between reply rows, history entries, the spoken column edge and between keys.

### State
- **Live** (#2f9e63): the status dot when live replies are on. Nothing else.
- **Saved Phrases** (#a86a12): the status dot whenever replies come from the user's saved phrases (fallback, offline, rate limited, live replies paused). Nothing else.
- **Voice Error** (#b8382f): the dot beside "Microphone is off" when the microphone is denied or fails. Nothing else.
- **Listening** (#7fe0a8): the dot beside the partner's name on the band while the microphone is listening (7.9:1 on stock).

### Named Rules

**The Copper Rule.** Copper appears in exactly three places: the matched initials inside replies (#b4471a), the typed monogram (#e0602a), and the band's bottom edge (#e0602a). Never on buttons, links, icons, counts, states or hover. If copper shows up anywhere else, it no longer explains anything.

**The One Meaning Rule.** Each state colour means one thing and only that thing: green dot is live, amber dot is saved phrases, red dot is the microphone. A state is always a dot plus a plain sentence; the colour never carries the meaning alone.

**The Private Until Spoken Rule.** Replies are drafts that live only in the user's work area. The partner band shows the partner's words, the wordmark and the keys-saved total, never a reply, a draft or the typed letters. A sentence reaches the partner only by being spoken, and then it joins the spoken column.

## Typography

**Label, Monogram and Key Font:** Archivo (fallback system-ui, sans-serif), always at 125% width (`font-stretch: 125%`, axis `wdth` 125) and almost always in caps. It gives the screen its engraved, stationery voice.
**Sentence Font:** Atkinson Hyperlegible Next (fallback system-ui, sans-serif), for every sentence anyone reads or speaks: the partner's words, replies, history, status. Chosen for letterforms that cannot be confused at arm's length.

Both fonts are self-hosted by the app through `next/font` (variable Archivo with the `wdth` axis; Atkinson Hyperlegible Next at 400, 500 and 700), served from the app's own origin. Never load them from a third-party font CDN at runtime.

### Hierarchy
- **Monogram** (Archivo 800, 76px, line-height 0.9, tracking 0.04em, caps): the typed initials, copper, with 2px copper rules on each side. Steps to 64px under 1280px and 48px under 900px.
- **Partner** (Atkinson 500, 46px, line-height 1.12, tracking -0.01em, max 32ch, balanced wrap): the partner's words on the band. 38px under 1280px, 28px under 900px.
- **Count** (Archivo 700, 40px, tabular figures): the keys-saved-today total on the band. 32px under 900px.
- **Reply** (Atkinson 400, 30px, line-height 1.2): the five reply sentences; matched initials set at 700 in copper, upright. 28px under 1280px, 22px under 900px.
- **Key** (Archivo 700, 26px, tracking 0.12em): the letter-group keys (A–F, Space, Delete). The Speak key is 18px. 20px with 0.06em tracking under 900px.
- **Exact** (Atkinson 400, 22px, muted ink): the sixth row, "Say exactly what I typed", with the typed letters in ink at 0.08em tracking.
- **History** (Atkinson 400, 18px, line-height 1.35): what the user has spoken. The partner's lines in the column drop to 16px muted ink.
- **Meta** (Atkinson 400, 15px, tabular figures): "11 keys saved", the status sentence.
- **Label** (Archivo 700, 13px, tracking 0.14em, caps): region labels ("You typed", "Spoken so far", "Keys saved today") and the microphone-off prompt. Wordmark is the same face at 15px, 800, tracking 0.2em.

**The Sentence Rule.** Anything a person reads as language is set in Atkinson Hyperlegible Next, sentence case. Archivo caps is for naming things, never for saying things.

## Layout

A single full-height screen in three bands, laid out as a CSS grid: the partner band (184px), the work area (fills the rest), and the key strip (112px). The work area splits into the reply column (fluid) and the spoken column (360px) with a 1px rule between them.

- **Gutter:** 48px; 32px under 1280px; 20px under 900px.
- **Partner band:** 28px top, 30px bottom padding; partner words left, wordmark and keys-saved count right-aligned.
- **Reply column:** "You typed" label and monogram (28px apart, 16px below, then a 1px ink rule), then six rows at 66px minimum (62px under 1280px, 60px under 900px). Each row is a grid of key cap (36px), sentence (fluid), and "keys saved" (right-aligned, tight), 22px apart.
- **Spoken column:** 24px by 28px padding; entries 14px apart with a hairline beneath each; the status line pinned to the bottom.
- **Key strip:** six keys sharing the width (four letter groups, a wider Space at 1.3 parts, Delete), then Speak at 190px on the far right. A letter group opens into its letters plus Back (seven keys) in the same strip.

**Breakpoints:** 1279px (tablet landscape and small laptops step down) and 900px (single column: band stacks, spoken column moves below replies, the key strip becomes a sticky four-column grid with 60px rows, and per-row "keys saved" hides).

**The Arm's Length Rule.** Every interactive target is at least 56px in its smaller dimension. A reply row is one target across its full width; the 36px key cap inside it is a label, not a separate button.

## Elevation & Depth

Flat. There are no shadows for elevation anywhere. Depth comes from material alone: green stock above, paper below, a 6px copper edge where they meet, and 1px rules for structure. The only `box-shadow` in the system is the listening halo, a motion effect on a 12px dot (see Motion in the sidecar), and reduced motion removes it.

**The Hairline Rule.** Regions are divided by 1px rules (#d5dad5 between rows and entries, #15201b under the monogram and above the keys), never by cards, boxes or shadows.

## Shapes

Mostly square. Corners are 6px on everything a finger presses that has its own outline: key caps, band controls, the typed partner box, the retry button. Status and listening dots are circles (10 to 12px). The key strip and reply rows have no radius; they are bounded by rules. Outlines are 1.5px muted ink on paper, 1.5px muted on-stock on the band. The monogram is framed by 2px copper rules on its left and right, like an engraved plate.

## Components

### Partner band
*The shared surface: what the partner said, large enough to read across the table.* Stock background, 6px copper-display bottom edge. The speaker's name with the listening dot leads the line in muted on-stock; final words in on-stock, interim words in muted on-stock until they settle. Right side: wordmark, then "Keys saved today" label over the count. The band is `aria-live="polite"`. It never shows a reply, a draft or the typed letters.

### Typed field and monogram
*The user's letters, engraved.* Label "You typed", then the typed letters as the copper monogram with a 4px ink caret. In the app this is a real, focusable text input styled as the monogram, with `inputmode="none"` so the tablet's system keyboard never opens and covers the screen; the on-screen keys and a physical keyboard both type into it. It carries an accessible name that reads the letters individually.

### Reply row
*Five full replies and a sixth for exactly what was typed.* A full-width button: key cap with its number, the sentence, and "N keys saved" on the current row only. Hover fills with scan fill (160ms). The current row (`aria-current="true"`) fills its key cap with ink and paper-coloured numeral. The sixth row, "Say exactly what I typed: y i l", is set smaller in muted ink. Loading shows five skeleton rows: rule-coloured bars at varied widths, key caps at 40% opacity, the sixth row still live. New rows arrive with a 6px rise and 40ms stagger.

**Keys saved** is computed as `max(0, non-space characters in the spoken reply − keys pressed for this turn)`. It is shown on the current reply row only and added to the band's "Keys saved today" total when a reply is spoken. The exact-typed row saves 0.

### Key strip
*Big letter groups and one Speak key.* Each key is a full-height cell divided by hairlines, Archivo caps, hover to sunk paper. Speak sits on stock at the far right and names its target ("Speak 1"); hover goes to raised stock. While replies load it is disabled: sunk paper, muted ink, "Replies coming". Number keys 1–6 speak the matching row directly.

### Spoken column
*What has been said, in order.* "Spoken so far" label, then entries: the user's in 18px ink, the partner's in 16px muted ink. A newly spoken reply arrives at the bottom and the column scrolls to it.

### Status line
*Calm, plain, always present.* A state dot and one sentence, pinned to the bottom of the spoken column, `role="status"`. Live: "Live replies". Saved phrases: the sentence turns ink and names why ("Offline. Using your saved phrases.", "Live replies are paused. Using your saved phrases.") with a "Try live replies again" button (56px, 1.5px muted outline, 6px radius).

### Microphone off
*The partner types instead.* The partner line is replaced by a voice-error dot, the caps label "Microphone is off" (with the `voice-error-on-stock` dot), and a 64px input whose placeholder reads "Type what Sam says, then press Enter" on raised stock (28px Atkinson 500, 1.5px muted on-stock outline). This box is for the partner, so it keeps `inputmode="text"`.

### One-switch scanning
*One press is all it takes.* When scanning is on, a highlight steps automatically through the reply rows and the key groups at the user's chosen pace; one press of the switch selects whatever is highlighted. The highlight is scan fill plus a 4px stock outline inset by 4px. The status line says "One-switch mode. Press your switch when the highlight reaches what you want."

### Focus
On paper: a 3px stock outline, 3px offset. On stock (anything in the band, and the Speak key): the outline switches to on-stock. Inside the key strip the outline is inset by 6px so it stays visible within the cell. Focus is never removed.

## Do's and Don'ts

### Do:
- **Do** reserve copper for matched initials (#b4471a), the monogram and the band's bottom edge (#e0602a).
- **Do** pair every state dot with a plain sentence; green #2f9e63 means live, amber #a86a12 means saved phrases, red #b8382f means the microphone.
- **Do** keep every target at least 56px, and make each reply row a single full-width target.
- **Do** give the typed field `inputmode="none"` so the system keyboard never covers the screen.
- **Do** show "keys saved" on the current reply row only, and add it to the band total when spoken.
- **Do** keep replies in the work area until spoken; only spoken sentences join the spoken column.
- **Do** set Archivo at 125% width, and self-host both fonts through `next/font`.
- **Do** switch the focus ring to on-stock (#e9f1ec) on the band and the Speak key.
- **Do** remove all animation, including the caret blink and listening halo, under `prefers-reduced-motion: reduce`.

### Don't:
- **Don't** show replies, drafts or typed letters in the partner band.
- **Don't** use copper for buttons, links, hover, counts or states.
- **Don't** introduce cards, floating panels or elevation shadows; divide with 1px rules.
- **Don't** use rounded blue tiles, chat bubbles, clinical iconography or anything that reads as a medical device or a chatbot.
- **Don't** set sentences in Archivo caps, or labels in Atkinson.
- **Don't** use the paper voice-error red on the band: on stock the dot uses `voice-error-on-stock` (#ff8f80, 5.7:1), and the sentence beside it still carries the meaning.
- **Don't** speak anything without an explicit choose action: a tap, a number key, Speak, or a switch press.
- **Don't** load fonts from a third-party CDN in the app.
