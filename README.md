<div align="center">

<img src="assets/banner.jpg" alt="Turn In Time: your initials become your sentence, with the conversation screen beside the headline" width="100%">

# Turn In Time

<img src="app/icon.svg" alt="Turn In Time app icon: a green partner band with a paper T and a copper bottom edge" width="72" height="72">

[![Open Turn In Time](https://img.shields.io/badge/Open_Turn_In_Time-0f3a2c?style=for-the-badge&logo=vercel&logoColor=white)](https://turn-in-time.vercel.app)
[![Set up and run](https://img.shields.io/badge/Set_up_and_run-0f3a2c?style=for-the-badge&logo=readme&logoColor=white)](SETUP.md)
[![Design system](https://img.shields.io/badge/Design_system-b4471a?style=for-the-badge&logo=readme&logoColor=white)](DESIGN.md)

[![Fireworks Ultra-fast Buildathon](https://img.shields.io/badge/Fireworks_Ultra--fast_Buildathon-2026-e0602a?style=flat-square&labelColor=0f3a2c)](https://ultra-fast-buildathon.fireworks.ai/)
![Track](https://img.shields.io/badge/track-Indie-2f9e63?style=flat-square&labelColor=0f3a2c)
![Model option](https://img.shields.io/badge/Nexus_Auto-open--weight_only-b4471a?style=flat-square&labelColor=0f3a2c)
![Status](https://img.shields.io/badge/status-live-2f9e63?style=flat-square&labelColor=0f3a2c)

<br />

<table align="center">
  <tr>
    <td align="center" valign="top" width="270">
      <img src="assets/logos/fireworks.svg" alt="Fireworks" width="56" height="56" /><br />
      <b>Fireworks</b><br />
      <sub>The speed. DeepSeek V4.1 Flash on the Ultra-fast router writes the five replies, and the Qwen3 reranker finds the user's own past phrases</sub>
    </td>
    <td align="center" valign="top" width="270">
      <img src="assets/logos/nextjs.svg" alt="Next.js" width="56" height="56" /><br />
      <b>Next.js</b><br />
      <sub>The site. One Next.js app serves the front page, the guided tour, the conversation screen and the two server routes that keep the key on the server</sub>
    </td>
    <td align="center" valign="top" width="270">
      <img src="assets/logos/react.svg" alt="React" width="56" height="56" /><br />
      <b>React</b><br />
      <sub>The interface. The partner band, reply rows, key strip, tour, phone More view and profile are components over one shared conversation state</sub>
    </td>
  </tr>
</table>

<br />

![Next.js](https://img.shields.io/badge/Next.js-16.5.3-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.3.1-149eca?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?style=flat-square&logo=typescript&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22%2B-339933?style=flat-square&logo=nodedotjs&logoColor=white)

</div>

Some people speak through a typing device, after ALS, cerebral palsy or a stroke. They know exactly what they
want to say. The trouble is the speed: a conversation moves on while they are still typing the first sentence.

Turn In Time listens to the person you are talking with. You type the first letter of each word, or a few letters,
and it offers whole replies in your own phrasing. One tap speaks the one you meant, while the moment is still
there.

**[Try it live at turn-in-time.vercel.app](https://turn-in-time.vercel.app)** — no microphone or account needed.
"Try a conversation" plays a short dinner-table demo with Sam; "Open the app" takes you straight to the screen.

An entry for the [Fireworks Ultra-fast Buildathon](https://ultra-fast-buildathon.fireworks.ai/), 14 to 21 December
2026, by **Padmanabhan** and **Natarajan**.

**For the judges:** run it with [SETUP.md](SETUP.md); the model settings and the accuracy check are below.

## The problem

A conversation runs faster than a typing device. Typing with your eyes usually stays under ten words a minute.
Talk runs more than ten times faster ([Cai et al., Nature Communications, 2024](https://doi.org/10.1038/s41467-024-53873-3)).
Someone who types a word or two a second watches the talk move on while their sentence is still half typed.
Choosing from a list of whole sentences takes one action instead of forty keystrokes, and speaking the choice puts
the reply back into the conversation in time.

The reply has to sound like the person, not like a machine. Turn In Time keeps a profile of who they are, how they
speak and the phrases they have used before, so the five offers read like something they would say.

## The front page

The front page at `/` explains the problem in one scroll: the headline, a played-once illustration of one turn at
a dinner table, a close look at each moment of the screen, and the ways in to the app.

<table align="center">
  <tr>
    <td align="center" valign="top" width="62%">
      <img src="assets/screens/landing-desktop.jpg" alt="The Turn In Time front page on a laptop: the headline, the two-minute Try a conversation button and the timeline illustration" width="100%" />
    </td>
    <td align="center" valign="top" width="38%">
      <img src="assets/screens/landing-phone.jpg" alt="The Turn In Time front page on a phone: the headline, Try a conversation and the stacked timeline" width="100%" />
    </td>
  </tr>
</table>

The page plays its illustration once on load and respects reduced motion: with `prefers-reduced-motion: reduce`
it shows the settled final state with no playhead. "Play it again" replays it. Below 900 px wide the lanes stack
and each of Sam's lines carries its time stamp.

## The conversation screen

![The Turn In Time conversation screen mid-turn: Sam's question in the green band, Y I L typed as the copper monogram, five replies with copper initials, the spoken column and the key strip](assets/screens/app-replies.jpg)

1. **Listen to your partner.** In Chrome or Edge the app listens through the browser's speech recognition and shows
   the partner's words large enough to read across a table. Interim words appear in muted type while they speak;
   a final line becomes the partner's turn. Where speech recognition is unavailable or the microphone is off, the
   partner types their line into the band instead.
2. **Type a few letters.** Each key adds a letter to the monogram, with no system keyboard covering the screen. The
   same letters can come from a physical keyboard, the on-screen keys, or one switch. A space shows as a visible gap.
   To add a whole word, press Space, type the word, then press Space again: Space, a word, Space.
3. **Hold the turn if you need to.** The moment you start typing, the band says you are replying. Five quick
   phrases — "Yes.", "No.", "One moment, I'm answering.", "Could you say that again?", "Not that one." — are one tap
   away, and speaking one leaves your draft exactly where it was.
4. **Choose a reply.** Five full replies in your own phrasing stream in as you type, with a sixth row that says
   exactly what you typed. Tap one, press 1 to 6, or select with a switch. Nothing is spoken until you choose it.
5. **Speak it.** The chosen sentence is spoken through the browser's voices, in the voice and at the rate you pick.
   It joins the running history, and the phrase joins your profile so the next suggestions sound more like you.
6. **Keep your profile yours.** Your name, a few facts, your style and your phrase bank live in this browser only.
   Export them to a file and import them on another device.

<table align="center">
  <tr>
    <td align="center" valign="top" width="50%">
      <b>The partner band</b><br /><br />
      <img src="assets/screens/partner-band.jpg" alt="The partner band showing Sam's question and Helen is replying" width="100%" />
    </td>
    <td align="center" valign="top" width="50%">
      <b>The key strip</b><br /><br />
      <img src="assets/screens/key-strip.jpg" alt="The key strip with the five quick phrases, the four letter groups, Space, Delete and Speak" width="100%" />
    </td>
  </tr>
</table>

<table align="center">
  <tr>
    <td align="center" valign="top" width="50%">
      <b>One-switch scanning</b><br /><br />
      <img src="assets/screens/scanning.jpg" alt="One-switch mode: the highlight rests on the quick phrases, with the scanning settings open in the spoken column" width="100%" />
    </td>
    <td align="center" valign="top" width="50%">
      <b>Your profile</b><br /><br />
      <img src="assets/screens/profile-editor.jpg" alt="The profile editor: name, facts, style, the phrase bank, paste phrases, export, import and reset to demo" width="100%" />
    </td>
  </tr>
</table>

![The partner band turned to face the person across the table](assets/screens/flipped-band.jpg)

## Your first visit

There is no sign-up: the profile lives in this browser and never leaves it. On a first visit to `/app`, a short
setup explains the product in two sentences and asks for a name, the twelve neutral starter phrases you often say
(tick or untick any), a few things about you and a voice. "Start talking" saves it and starts the tour; "Skip for
now" keeps the neutral starter set; "Just looking? Try the demo conversation" starts the demo without saving
anything. Setup is reachable again from Your profile ("Run setup again"). Outside the demo the partner is "your
partner" unless you add their name for this tab.

![The first-visit setup screen: the green partner band above the two-sentence introduction, the name field, twelve ticked starter phrases, the optional facts box, the voice picker and Start talking, Skip for now and the demo link](assets/screens/first-visit.jpg)

## The guided tour

On a first visit to the app, a five-step strip docks above the key strip and spotlights each part of the screen
in turn: Sam's side, the typed field, the replies, the quick phrases and the Speak key. Next and Back move
through it, Enter is Next and Esc is Skip, and in one-switch mode its buttons join the scan cycle. Skip, Done,
Try a conversation or Esc remembers the tour is finished; "Show me around" in the aside (and in the phone's More
view) replays it any time.

![The guided tour on the first visit: the partner band spotlit and the tour strip docked above the key strip](assets/screens/guided-tour.jpg)

## On a phone

Below 900 px wide the app rearranges itself for a phone in one hand: the partner band keeps Sam's label and Listen
on one row with the words below; the work area scrolls on its own with a sticky typed field; and the dock in thumb
reach holds the quick phrases, the four letter groups, More, Space, Delete and Speak. The More view holds keys
saved today, spoken so far, the demo, the tour, settings and your profile. In landscape the band and replies sit
on the left and the dock on the right.

<table align="center">
  <tr>
    <td align="center" valign="top" width="40%">
      <img src="assets/screens/phone-layout.jpg" alt="The conversation screen on a phone: Sam's question in the band, Y I L typed, five replies, and the dock with quick phrases, letter groups, More, Space, Delete and Speak" width="100%" />
    </td>
    <td align="center" valign="top" width="40%">
      <img src="assets/screens/phone-more.jpg" alt="The phone More view: keys saved today, spoken so far, demo conversation, Show me around, Settings and Your profile" width="100%" />
    </td>
  </tr>
</table>

## Demo mode

For a judge alone at a laptop, "Try a conversation" loads the demo persona and plays Sam's side of a dinner-table
conversation. While the demo runs, a strip across the top reads "Demo · You're Helen, at dinner with Sam" with an
Exit demo button; leaving the demo restores your own profile and partner label. When it starts from a click — the
aside's button, the empty state's button, the tour's last step, the setup link or the front page's "Try a
conversation" — Sam's first line is spoken and shown at once. Arriving at `/app?demo=1` waits for Next line,
because browsers block speech without a click; the reply area says so and never asks for the microphone while the
demo is on. The demo never listens and never overwrites your own saved profile.

## Accuracy

Measured against the running app's real `/api/recall` and `/api/suggest` path, with the demo persona's phrase bank
and the keys held server-side. A hit means the case's intended reply appears verbatim among the five, after
normalising case, spacing and punctuation.

| Measure | Result |
|---|---|
| Top-1 hit rate | 20% (10/50) |
| Top-5 hit rate | 24% (12/50) |
| Median time to first reply | 438 ms |
| p90 time to first reply | 499 ms |
| Mean keys saved per hit | 8.3 |

Keys saved counts the non-space characters of the spoken reply minus the keys pressed for it, counted over hits
only: a case whose intended reply was not offered is left out. The 50 cases, the method and the latest run
(against the live link) are in [eval/results.md](eval/results.md).

## The tech, part by part

| Part | Built with | What it does |
|---|---|---|
| The front page | Next.js App Router, React, CSS | The headline, the played-once timeline illustration and the links into the app (`app/page.tsx`, `components/LandingHero.tsx`) |
| The screen | Next.js 16 (App Router), React 19, TypeScript 5 | One page holds the conversation: partner band, monogram, reply rows, spoken column and key strip (`app/app/page.tsx`) |
| The guided tour | React, `localStorage` | Five spotlight steps docked above the key strip, first-visit start, replay from the aside and More view (`components/Tour.tsx`, `lib/tour/steps.ts`) |
| The phone layout | CSS media queries, a pointer/viewport hook | Stacked band and work area, thumb-reach dock, full-screen More view and landscape two columns (`lib/layout/use-is-phone.ts`, `components/MoreView.tsx`, `app/globals.css`) |
| The design | CSS custom properties, Archivo and Atkinson Hyperlegible Next through `next/font` | The "Calling card" system: bottle-green stock band, cotton paper, one copper accent, 56 px targets, reduced-motion support (`DESIGN.md`, `app/tokens.css`, `app/globals.css`) |
| Conversation state | A typed reducer and a React context | Turns, typed letters, keys pressed, candidates, status, recalled phrases, demo state and keys saved in one place (`lib/session/reducer.ts`, `lib/session/SessionProvider.tsx`) |
| Partner listening | Web Speech API (`SpeechRecognition`, `webkitSpeechRecognition`) | Continuous listening with interim results; restarts after silence; falls back to the typed partner box on denied, missing microphone, network error or unsupported browser (`lib/speech/listen.ts`, `components/PartnerPanel.tsx`) |
| On-screen keys | React, custom CSS | Four letter groups that open into letters plus Back, Space and Delete; every keypress counted (`components/OnScreenKeys.tsx`, `lib/input/key-groups.ts`, `lib/input/typing.ts`) |
| One-switch scanning | React timers and keyboard handling | A highlight steps through replies, quick phrases, key groups and the tour; Space advances, Enter selects; 0.6–2.0 s step (`components/ScanController.tsx`) |
| Hover to select | Pointer events | Resting the pointer on a key or reply presses it once, with an underline that fills; off by default, 0.6–2.0 s (`lib/input/dwell.ts`) |
| Quick phrases and replying line | React | Five hold-the-turn phrases that save no keys and keep the draft (`components/QuickPhrases.tsx`, `lib/input/quick-phrases.ts`) |
| Speaking | `speechSynthesis`, `SpeechSynthesisUtterance` | Cancels anything already speaking, applies the chosen voice and rate, and settles on end, error or a length-based timeout (`lib/speech/speak.ts`) |
| History and settings | React, `localStorage` | Oldest-first turns with roles in aria; voice, rate, scanning, dwell and flip settings kept per browser (`components/History.tsx`, `components/Settings.tsx`, `lib/speech/settings.ts`, `lib/settings/input.ts`) |
| Profile | IndexedDB through `idb-keyval` | Loads the demo profile on first visit, saves every change, exports and imports JSON with validation, and resets to the demo with an in-page confirmation (`lib/profile/store.ts`, `components/ProfileEditor.tsx`) |
| Reply suggestions | Next.js route handler, Fireworks API | Streams five replies as NDJSON from the Ultra-fast router; maps rate limits, no credit and upstream errors (`app/api/suggest/route.ts`, `lib/contract.ts`) |
| Phrase recall | Next.js route handler, Fireworks API | Reranks the user's own phrases for the current partner line and returns up to eight ids (`app/api/recall/route.ts`) |
| Tests | Vitest, Testing Library, jsdom, Playwright | Unit and component tests beside each file; Playwright end-to-end runs for the core loop, offline fallback, one-switch, landing page, tour, phone layout and front-end polish (`vitest.config.mts`, `playwright.config.ts`, `e2e/`) |

**Fallbacks and limits:** the app runs without a key; listening, typing, quick phrases, speaking, history and the
profile work on their own. Where speech recognition is missing or refused, the typed partner box takes over. When
live replies fail, the 1.5 s local matcher falls back to the user's saved phrases and the status line says why,
with a retry when the network returns. The server keeps the Fireworks key; nothing about it reaches the page.

## Model settings

- **Built with Fireworks Nexus on `auto`, open-weight only.**
- **Replies at runtime:** DeepSeek V4.1 Flash on the Ultra-fast router,
  `accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast`, streamed with `max_tokens: 200`. If a platform
  key cannot call the router, the fallback is standard serverless DeepSeek V4.1 Flash, with nothing else changed.
- **Phrase recall at runtime:** the Qwen3 reranker, `fireworks/qwen3-reranker-8b`, through
  `POST https://api.fireworks.ai/inference/v1/rerank`, once per partner turn.
- **Endpoint:** `https://api.fireworks.ai/inference/v1` (OpenAI-compatible).
- **Key:** `FIREWORKS_API_KEY`, server only. Never `NEXT_PUBLIC_*`, never logged, never in the page.

## Run it yourself

The full guide — requirements, the key, what you should see and a troubleshooting table — is in
[SETUP.md](SETUP.md).

You need Node.js 22 or later, and Chrome or Edge for the microphone.

```bash
git clone https://github.com/padmanabhan-r/turn-in-time.git
cd turn-in-time
npm ci
cp .env.example .env.local   # then paste your Fireworks API key
npm run dev                  # open http://localhost:3000 (front page); the app is at /app
```

| Variable | For |
|---|---|
| `FIREWORKS_API_KEY` | The server routes that call Fireworks models. Server-side only; the app still runs without it |

## Status and limits

Working end to end today on the live link: the front page at `/`, the conversation screen at `/app`, the
five-step guided tour, partner listening and the typed partner box, the typed monogram with visible spaces and
on-screen keys, quick phrases and the replying line, one-switch scanning, hover-to-select, speaking with voice and
rate settings, the running history, the browser profile with export, import and reset, the flipped band for the
person across the table, demo mode, live reply streaming with phrase recall, the local fallback and status line,
keys saved, and the phone layout with the More view.

- Listening is English (`en-US`) and relies on the browser's speech recognition: Chrome and Edge provide it, other
  browsers get the typed partner box.
- The profile lives in this browser's IndexedDB. A private window falls back to the in-memory demo profile and says
  so.
- The demo script and Helen's persona and phrases are invented; they are not real people's data.

## Sources

- Typing speed: Cai et al., "Using large language models to accelerate communication for eye gaze typing users with ALS", *Nature Communications* 15, 9449 (2024), https://doi.org/10.1038/s41467-024-53873-3.

## Repository

| Path | What it is |
|---|---|
| `app/page.tsx` | The front page served at `/` |
| `app/app/page.tsx` | The conversation screen served at `/app` |
| `app/api/` | The two server routes: `/api/suggest` (reply streaming) and `/api/recall` (phrase reranking) |
| `app/globals.css`, `app/tokens.css` | The "Calling card" styles, landing page styles and design tokens |
| `components/` | The screen's parts: partner band, keys, quick phrases, scanner, history, settings, profile editor, tour, More view, landing hero |
| `lib/` | Conversation state, speech, input helpers, settings, profile store, tour steps, layout hook and the shared contract |
| `e2e/` | Playwright end-to-end tests: core loop, offline fallback, one-switch, landing page, tour, phone layout, front-end polish |
| `eval/` | The 50-case accuracy check and its latest results (`eval/results.md`) |
| `assets/` | The banner, screenshots of the running app, and the technology logos |
| `DESIGN.md` | The "Calling card" design system: color, type, layout, motion and components |
| `SETUP.md` | From a fresh clone to a conversation screen, with troubleshooting |

```bash
npm test        # unit and component tests
npm run lint    # ESLint
npm run build   # production build
npm run e2e     # Playwright end-to-end tests
```
