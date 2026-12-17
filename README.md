# Turn In Time

Some people speak through a typing device, after ALS, a stroke or with cerebral palsy. They usually know exactly
what they want to say. By the time they've typed it, the conversation has moved on.

Turn In Time listens to the person you're talking with. You type the first letter of each word, and it offers whole
replies in your own phrasing. One tap speaks the one you meant.

*Being built for the Fireworks Ultra-fast Buildathon. Screenshots, a live link and the full story are coming.*

## What works today

- **Your partner, large and clear.** In Chrome or Edge, the app listens to the person across the table and shows
  their words big enough to read at arm's length. If the microphone is off, they can type instead.
- **Your voice, your pace.** A chosen reply is spoken in the voice and at the speed you pick. Everything said, by
  both of you, stays in a running history.
- **A profile that stays yours.** Your name, a few facts, your style and your favourite phrases are kept in this
  browser only. Export them to a file, and bring them back on another device.
- **Your turn stays yours.** The moment you start typing, your partner's side of the screen says you're replying.
  Yes, no, "One moment, I'm answering" and "Could you say that again?" are one tap away, with nothing to type.
- **Any way you can point.** Type on the screen's own keys. With one-switch mode, a single button steps through
  everything. Hover to select presses whatever the pointer rests on, for eye-gaze and head pointers.
- **Across the table.** With the tablet lying flat, one setting turns your partner's words to face them.

The reply suggestions themselves are being wired in now.

## Run it yourself

You need Node.js 22 or later.

```bash
git clone https://github.com/padmanabhan-r/turn-in-time.git
cd turn-in-time
npm install
npm run dev
```

Open http://localhost:3000 in Chrome or Edge, so the microphone works. `npm test` runs the tests. Every step, what
you should see and a troubleshooting table are in [SETUP.md](SETUP.md).

When the replies are live, they'll need a Fireworks API key in `.env.local` as `FIREWORKS_API_KEY`. The key stays on
the server and never reaches the page.
