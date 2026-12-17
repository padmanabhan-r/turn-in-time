<div align="center">

<img src="assets/banner.jpg" alt="Turn In Time: your initials become your sentence, with the conversation screen beside the headline" width="100%">

# Turn In Time

[![Set up and run](https://img.shields.io/badge/Set_up_and_run-0f3a2c?style=for-the-badge&logo=readme&logoColor=white)](SETUP.md)
[![Design system](https://img.shields.io/badge/Design_system-b4471a?style=for-the-badge&logo=readme&logoColor=white)](DESIGN.md)

[![Fireworks Ultra-fast Buildathon](https://img.shields.io/badge/Fireworks_Ultra--fast_Buildathon-2026-e0602a?style=flat-square&labelColor=0f3a2c)](https://ultra-fast-buildathon.fireworks.ai/)
![Track](https://img.shields.io/badge/track-Indie-2f9e63?style=flat-square&labelColor=0f3a2c)
![Model option](https://img.shields.io/badge/Nexus_Auto-open--weight_only-b4471a?style=flat-square&labelColor=0f3a2c)
![Status](https://img.shields.io/badge/status-active-2f9e63?style=flat-square&labelColor=0f3a2c)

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
      <sub>The screen. One Next.js app holds the conversation state, keeps the key on the server, and serves the conversation screen</sub>
    </td>
    <td align="center" valign="top" width="270">
      <img src="assets/logos/react.svg" alt="React" width="56" height="56" /><br />
      <b>React</b><br />
      <sub>The interface. The partner band, reply rows, key strip and profile are components over one shared conversation state</sub>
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

An entry for the [Fireworks Ultra-fast Buildathon](https://ultra-fast-buildathon.fireworks.ai/), 14 to 21 December
2026, by **Padmanabhan** and **Natarajan**.

**For the judges:** run it with [SETUP.md](SETUP.md); the model settings are below.

## The problem

A conversation runs faster than a typing device. Someone who types a word or two a second watches the talk move
on while their sentence is still half typed. Choosing from a list of whole sentences takes one action instead of
forty keystrokes, and speaking the choice puts the reply back into the conversation in time.

The reply has to sound like the person, not like a machine. Turn In Time keeps a profile of who they are, how they
speak and the phrases they have used before, so the five offers read like something they would say.

## How it works

![The Turn In Time conversation screen: the partner band across the top, the typed initials as a copper monogram, the reply rows, the spoken column and the key strip](assets/screens/conversation.jpg)

1. **Listen to your partner.** In Chrome or Edge the app listens through the browser's speech recognition and shows
   the partner's words large enough to read across a table. Interim words appear in muted type while they speak;
   a final line becomes the partner's turn. Where speech recognition is unavailable or the microphone is off, the
   partner types their line into the band instead.
2. **Type a few letters.** Each key adds a letter to the monogram, with no system keyboard covering the screen. The
   same letters can come from a physical keyboard, the on-screen keys, or one switch.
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
      <img src="assets/screens/partner-band.jpg" alt="The partner band showing Sam's question and Meera is replying" width="100%" />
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

## Coming next

Live reply streaming and phrase recall are being connected to the screen now; the two server routes are in place
and answer with stand-in replies. The measured accuracy table, the hosted link and the demo video will follow once
they are real.

## The tech, part by part

| Part | Built with | What it does |
|---|---|---|
| The screen | Next.js 16 (App Router), React 19, TypeScript 5 | One page holds the conversation: partner band, monogram, reply rows, spoken column and key strip (`app/page.tsx`) |
| The design | CSS custom properties, Archivo and Atkinson Hyperlegible Next through `next/font` | The "Calling card" system: bottle-green stock band, cotton paper, one copper accent, 56 px targets, reduced-motion support (`DESIGN.md`, `app/tokens.css`, `app/globals.css`) |
| Conversation state | A typed reducer and a React context | Turns, typed letters, keys pressed, candidates, status, recalled phrases and keys saved in one place (`lib/session/reducer.ts`, `lib/session/SessionProvider.tsx`) |
| Partner listening | Web Speech API (`SpeechRecognition`, `webkitSpeechRecognition`) | Continuous listening with interim results; restarts after silence; falls back to the typed partner box on denied, missing microphone, network error or unsupported browser (`lib/speech/listen.ts`, `components/PartnerPanel.tsx`) |
| On-screen keys | React, custom CSS | Four letter groups that open into letters plus Back, Space and Delete; every keypress counted (`components/OnScreenKeys.tsx`, `lib/input/key-groups.ts`, `lib/input/typing.ts`) |
| One-switch scanning | React timers and keyboard handling | A highlight steps through replies, quick phrases and key groups; Space advances, Enter selects; 0.6–2.0 s step (`components/ScanController.tsx`) |
| Hover to select | Pointer events | Resting the pointer on a key or reply presses it once, with an underline that fills; off by default, 0.6–2.0 s (`lib/input/dwell.ts`) |
| Quick phrases and replying line | React | Five hold-the-turn phrases that save no keys and keep the draft (`components/QuickPhrases.tsx`, `lib/input/quick-phrases.ts`) |
| Speaking | `speechSynthesis`, `SpeechSynthesisUtterance` | Cancels anything already speaking, applies the chosen voice and rate, and settles on end, error or a length-based timeout (`lib/speech/speak.ts`) |
| History and settings | React, `localStorage` | Oldest-first turns with roles in aria; voice, rate, scanning, dwell and flip settings kept per browser (`components/History.tsx`, `components/Settings.tsx`, `lib/speech/settings.ts`, `lib/settings/input.ts`) |
| Profile | IndexedDB through `idb-keyval` | Loads the demo profile on first visit, saves every change, exports and imports JSON with validation, and resets to the demo with an in-page confirmation (`lib/profile/store.ts`, `components/ProfileEditor.tsx`) |
| Reply suggestions | Next.js route handler, Fireworks API | Streams five replies as NDJSON from the Ultra-fast router; maps rate limits, no credit and upstream errors (`app/api/suggest/route.ts`, `lib/contract.ts`) |
| Phrase recall | Next.js route handler, Fireworks API | Reranks the user's own phrases for the current partner line and returns up to eight ids (`app/api/recall/route.ts`) |
| Tests | Vitest, Testing Library, jsdom, Playwright | Unit and component tests beside each file; Playwright configured for end-to-end runs (`vitest.config.mts`, `playwright.config.ts`) |

**Fallbacks and limits:** the app runs without a key; listening, typing, quick phrases, speaking, history and the
profile work on their own. Where speech recognition is missing or refused, the typed partner box takes over. The
server keeps the Fireworks key; nothing about it reaches the page.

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
npm install
cp .env.example .env.local   # then paste your Fireworks API key
npm run dev                  # open http://localhost:3000
```

| Variable | For |
|---|---|
| `FIREWORKS_API_KEY` | The server routes that call Fireworks models. Server-side only; the app still runs without it |

## Status and limits

Working end to end today: partner listening and the typed partner box, the typed monogram, the on-screen keys,
quick phrases and the replying line, one-switch scanning, hover-to-select, speaking with voice and rate settings,
the running history, the browser profile with export, import and reset, and the flipped band for the person across
the table.

- Listening is English (`en-US`) and relies on the browser's speech recognition: Chrome and Edge provide it, other
  browsers get the typed partner box.
- The profile lives in this browser's IndexedDB. A private window falls back to the in-memory demo profile and says
  so.
- Live reply streaming and phrase recall are being wired to the screen; the two routes currently answer with
  stand-in replies.

## Next steps

- **Live replies and recall on screen.** Connect the typed field and the streaming route, the stale-request guard,
  and the phrase recall route to the reply rows.
- **Calm failure states.** The 1.5 s local-matcher fallback, offline and paused states, and the status line that
  names each one.
- **Keys saved on screen.** The per-turn and daily count against typing each spoken reply in full.
- **Demo mode.** A scripted partner conversation so a judge alone at a laptop can play the user with no microphone.
- **Accuracy check.** A 50-case run reporting top-1 and top-5 hit rate, time to first reply and keys saved, with
  the table added here.

## Repository

| Path | What it is |
|---|---|
| `app/` | The page, layout, design tokens and global styles, and the two API routes (`api/suggest`, `api/recall`) |
| `components/` | The screen's parts: partner band, keys, quick phrases, scanner, history, settings, profile editor |
| `lib/` | Conversation state, speech, input helpers, settings, profile store and the shared contract |
| `assets/` | The banner and its HTML source, screenshots of the running app, and the technology logos |
| `DESIGN.md` | The "Calling card" design system: colour, type, layout, motion and components |
| `SETUP.md` | From a fresh clone to a conversation screen, with troubleshooting |

```bash
npm test        # unit and component tests
npm run lint    # ESLint
npm run build   # production build
npm run e2e     # Playwright end-to-end tests
```
