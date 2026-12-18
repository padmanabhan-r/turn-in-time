# Setup

Everything you need to run Turn In Time on your own machine, from a fresh
clone to a working conversation screen.

## Requirements

- **Node.js 22 or later** (`node --version`)
- **npm** (comes with Node.js)
- **Chrome or Edge** for the microphone; every other feature works in any
  modern browser
- A **Fireworks API key** for live reply suggestions (see below) — the app
  runs without it, and everything except live replies still works

## Get the code and install

```bash
git clone https://github.com/padmanabhan-r/turn-in-time.git
cd turn-in-time
npm ci
```

Dependencies: Next.js (App Router), React, TypeScript, `idb-keyval` for the
in-browser profile store. Development and test tooling: Vitest, Testing
Library, Playwright, ESLint.

## Configure the server key

The two server routes (`/api/suggest` and `/api/recall`) call Fireworks
models. They read one environment variable, and it is used only on the
server — it never reaches the page or the browser.

1. Create a Fireworks platform API key: sign in at
   [fireworks.ai](https://fireworks.ai), open **Account → API keys**, and
   create a key.
2. Copy the example file and paste your key into `.env.local`:

   ```bash
   cp .env.example .env.local
   ```

   ```ini
   FIREWORKS_API_KEY=your-key-here
   ```

`.env.local` is git-ignored; never commit a key. Without a key the app still
starts, and listening, typing, quick phrases, speaking, history, the profile
and the on-screen keyboard all work — reply suggestions simply do not come
back live.

## Run

```bash
npm run dev
```

Open <http://localhost:3000> in Chrome or Edge. That is the front page; the
conversation screen is at <http://localhost:3000/app>. "Try a conversation"
on the front page opens `/app?demo=1`, the scripted demo with Sam.

## What you should see

The front page explains the problem and plays a short illustration of one
turn. Below 900 px wide it stacks for a phone.

The conversation screen at `/app` is one full-height screen, set like a
calling card:

- A deep green **partner band** across the top: the speaker's name with a
  listening dot, their words large enough to read across a table, and a
  microphone button ("Listen to Sam"). While the microphone is off or
  unavailable, a typed box takes its place.
- Your work area: **You typed** with your initials as a large copper
  monogram, the reply rows beneath, and — on the right — **Spoken so far**
  with the running history, the demo controls, the voice and rate settings,
  one-switch and hover-to-select settings, and your profile.
- The **key strip** along the bottom: quick phrases, four letter groups
  (open one for its letters plus Back, Space and Delete), Space, Delete, and
  the Speak key.
- On a first visit a five-step **guided tour** starts by itself above the
  key strip; Skip or Esc ends it, and "Show me around" replays it.
- On a phone (below 900 px wide) the layout rearranges for one hand, with a
  **More** view for keys saved, spoken so far, the demo, the tour, settings
  and your profile.
- A demo profile ("Meera") loads on the first visit. Edit it under **Your
  profile**; it stays in this browser, and you can export it as a file and
  import it on another machine.

Say something like "Are you coming to dinner Saturday?" to the microphone,
type a few letters with the on-screen keys, and a history entry appears when
a reply is spoken.

## Voice input

Partner listening uses the browser's Web Speech API, which Chrome and Edge
provide reliably. The first time you press "Listen", allow the microphone.
`localhost` counts as a secure context, so the permission prompt appears
there. In browsers without speech recognition, the typed partner box appears
with a note, and everything else works.

## Tests

```bash
npm test          # unit tests (Vitest + Testing Library)
npm run e2e       # end-to-end tests (Playwright; first run: npx playwright install)
npm run lint      # ESLint
npm run build     # production build
```

## Troubleshooting

| What you see | Why | What to do |
|---|---|---|
| Typed partner box with "Voice input isn't available in this browser." | The browser has no Web Speech API | Use Chrome or Edge for microphone listening |
| "Microphone is off" on the band | Permission denied, or no microphone | Allow the microphone in the site settings, or type the partner's line instead |
| No live replies; rows stay empty or fall back to saved phrases | Missing or invalid `FIREWORKS_API_KEY`, or the Fireworks account has no credit | Check `.env.local`, restart `npm run dev`, and check the account balance |
| "Slow down a moment." | Too many requests in a short stretch | Wait a few seconds; typing resumes automatically |
| "This browser won't keep your profile after you close it." | Storage (IndexedDB) is unavailable, usually a private window | Use a normal browser window to keep the profile |
| No sound when a reply is chosen | System volume, or no voice selected | Check volume; pick a voice and rate under the voice settings |
| Port 3000 already in use | Another dev server is running | `npm run dev -- -p 3001` |
| `npm ci` fails on Node version | Next.js needs Node 22+ | Upgrade Node.js and retry |
| `npm ci` fails because the lockfile and `package.json` disagree | The lockfile was edited by hand | Run `npm install` once to refresh `package-lock.json`, or reset it to the committed copy |
