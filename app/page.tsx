import type { Metadata } from "next";
import Link from "next/link";
import { LandingHero } from "@/components/LandingHero";

export const metadata: Metadata = {
  title: "Turn In Time: reply while it's still your turn",
  description:
    "For people who speak through a typing device. Type a few initials and Turn In Time offers five full replies in your own words. One tap speaks one.",
};

export default function LandingPage() {
  return (
    <div className="landing">
      <header className="wrap top">
        <Link className="wordmark" href="/">
          Turn In Time
        </Link>
        <nav aria-label="Main">
          <a className="link how" href="#turn">
            How it works
          </a>
          <Link className="link" href="/app">
            Open the app
          </Link>
        </nav>
      </header>

      <main>
        <section className="wrap hero" aria-labelledby="h">
          <div className="lead">
            <div>
              <h1 id="h">By the time you&apos;ve typed it, they&apos;ve moved on.</h1>
              <p>
                {
                  "Typing with your eyes usually stays under ten words a minute. Talk runs more than ten times faster. Turn In Time closes the gap: a few initials, five full replies in your own words, one tap to speak."
                }
              </p>
            </div>
            <div className="act">
              <Link className="cta" href="/app?demo=1">
                Try a conversation
              </Link>
              <p className="note">No microphone needed. About two minutes.</p>
            </div>
          </div>

          <LandingHero />
          <p className="note source hero-source">
            <a href="https://doi.org/10.1038/s41467-024-53873-3">
              Source: Cai et al., Nature Communications, 2024
            </a>
          </p>
        </section>

        <section className="block wrap" id="turn" aria-labelledby="turn-h">
          <div className="intro">
            <h2 id="turn-h">One turn, up close.</h2>
            <p>
              {
                "Everything happens on one screen that both people can see: Sam's words across the top, Helen's replies below."
              }
            </p>
          </div>
          <div className="moments">
            <div className="moment">
              <span className="caps">Sam speaks</span>
              <div className="frag">
                <div className="band">Are you coming to dinner Saturday?</div>
              </div>
              <p>
                {
                  "The screen listens and shows Sam's words as he says them, large enough for the whole table."
                }
              </p>
            </div>
            <div className="moment">
              <span className="caps">Helen types</span>
              <div className="frag">
                <span className="mono">YIL</span>
              </div>
              <p>She types the first letter of each word she means. Whole words work too, mixed in.</p>
            </div>
            <div className="moment">
              <span className="caps">Five replies arrive</span>
              <div className="frag">
                <ol>
                  <li className="on">
                    <span className="k">1</span>
                    <span>
                      <i className="m">Y</i>es, <i className="m">I</i>
                      {"'d "}
                      <i className="m">l</i>ove to.
                    </span>
                  </li>
                  <li>
                    <span className="k">2</span>
                    <span>
                      <i className="m">Y</i>es, <i className="m">I</i>
                      {"'ll "}
                      <i className="m">l</i>et Tom know.
                    </span>
                  </li>
                  <li>
                    <span className="k">3</span>
                    <span>
                      <i className="m">Y</i>es, <i className="m">I</i>
                      {"'d "}
                      <i className="m">l</i>ike that.
                    </span>
                  </li>
                </ol>
              </div>
              <p>
                Full sentences, written the way she talks. The copper letters show why each one fits.
              </p>
            </div>
            <div className="moment">
              <span className="caps">One tap speaks</span>
              <div className="frag">
                <span className="speakkey">Speak</span>
              </div>
              <p>
                A tap, a number key or a switch press says it aloud. Nothing is ever spoken until she
                chooses.
              </p>
            </div>
          </div>
        </section>

        <section className="block wrap" aria-labelledby="words-h">
          <div className="words">
            <div>
              <h2 id="words-h">In her own words.</h2>
              <p>
                {
                  'Turn In Time keeps a short list of the person\'s own phrases and a few facts about their life, in their own browser. Replies lean on both, so Helen sounds like Helen: short, dry, and fond of "wonderful".'
                }
              </p>
              <p>Every reply she speaks joins the list, so the next ones sound more like her.</p>
            </div>
            <div>
              <div className="bank">
                <div>
                  <span className="caps">Phrases she uses</span>
                  <ul>
                    <li>
                      {"Yes, I'd love to."}
                      <span>9 times</span>
                    </li>
                    <li>
                      Wonderful, yes.<span>8 times</span>
                    </li>
                    <li>
                      Yes, why not?<span>7 times</span>
                    </li>
                    <li>
                      Could you say that again?<span>6 times</span>
                    </li>
                  </ul>
                </div>
                <div>
                  <span className="caps">Things it knows</span>
                  <ul>
                    <li>Granddaughter Lily is learning the violin</li>
                    <li>Son Tom lives in Boston</li>
                    <li>Drinks black coffee, never tea</li>
                    <li>Keeps a small backyard garden of tomatoes and basil</li>
                  </ul>
                </div>
              </div>
              <p className="note persona">Helen is the demo persona. She and her phrases are invented.</p>
            </div>
          </div>
        </section>

        <section className="block wrap ways" aria-labelledby="ways-h">
          <div className="intro">
            <h2 id="ways-h">However you type.</h2>
            <p>Every control is at least 56 pixels across, and every action has more than one way in.</p>
          </div>
          <dl>
            <dt className="caps">Touch or stylus</dt>
            <dd>Big letter groups, big replies. Tap a group to open its letters.</dd>
            <dt className="caps">Keyboard</dt>
            <dd>Type initials, press 1 to 6 to choose a reply, Enter to speak.</dd>
            <dt className="caps">One switch</dt>
            <dd>A highlight steps through replies and letter groups. One press selects.</dd>
            <dt className="caps">Hover to select</dt>
            <dd>Rest the pointer or a head mouse on a reply for a moment to choose it.</dd>
            <dt className="caps">Holding the turn</dt>
            <dd>
              {
                "Quick phrases like “One moment, I'm answering.” keep the conversation from moving on."
              }
            </dd>
            <dt className="caps">Facing the partner</dt>
            <dd>Turn the band around so the person opposite can check their words were heard right.</dd>
          </dl>
        </section>

        <section className="block wrap" aria-label="Privacy and speed">
          <div className="pair">
            <div>
              <h2>Private until spoken.</h2>
              <p>
                {
                  "Replies are drafts. They stay on Helen's side of the screen, never in the band Sam reads, until she chooses one. Her profile lives in her own browser. There is no account to make."
                }
              </p>
            </div>
            <div>
              <h2>Fast enough to keep up.</h2>
              <div
                className="mini"
                role="img"
                aria-label="First reply after a median of 0.44 seconds, on a ruler from 0 to 1 second"
              >
                <div className="mini-r">
                  <span style={{ left: 0 }}>0 s</span>
                  <span style={{ left: "50%" }}>0.5 s</span>
                  <span style={{ left: "100%" }}>1 s</span>
                </div>
                <div className="mini-t">
                  <i style={{ left: "44%" }} />
                  <b style={{ left: "44%" }}>0.44 s · first reply, median</b>
                </div>
              </div>
              <p>
                Across 50 test conversations on 18 December 2026, the first reply arrived in a median
                of 0.44 seconds. Replies come from open-weight models served by Fireworks AI.
              </p>
              <p className="note source">
                <a href="https://github.com/padmanabhan-r/turn-in-time/blob/main/eval/results.md">
                  How it was measured
                </a>
              </p>
            </div>
          </div>
        </section>
      </main>

      <section className="close on-stock" aria-labelledby="close-h">
        <div className="wrap">
          <div>
            <h2 id="close-h">Your turn.</h2>
            <p>
              {
                "Play Helen at a dinner table. The browser speaks Sam's lines; you answer with a few letters."
              }
            </p>
          </div>
          <div className="acts">
            <Link className="cta light" href="/app?demo=1">
              Try a conversation
            </Link>
            <Link className="link" href="/app">
              Or open the app
            </Link>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap">
          <span className="wordmark">Turn In Time</span>
          <a className="link note" href="https://github.com/padmanabhan-r/turn-in-time">
            Source on GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
