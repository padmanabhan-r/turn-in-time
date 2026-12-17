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

The reply suggestions themselves are being wired in now.

## Run it yourself

You need Node.js 22 or later.

```bash
git clone https://github.com/padmanabhan-r/turn-in-time.git
cd turn-in-time
npm install
npm run dev
```

Open http://localhost:3000 in Chrome or Edge, so the microphone works. `npm test` runs the tests.

When the replies are live, they'll need a Fireworks API key in `.env.local` as `FIREWORKS_API_KEY`. The key stays on
the server and never reaches the page.
