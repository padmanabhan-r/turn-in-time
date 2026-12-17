import type { CSSProperties } from "react";

// App shell in the comp's layout: partner band on top, the user's work area
// (typed field and replies, spoken column aside), and the key strip below.
// Each region is filled in by its feature; the skeleton rows stand in for
// replies that have not loaded yet.

const SKELETON_WIDTHS = [62, 48, 70, 55, 40];

const KEY_GROUPS = ["A–F", "G–L", "M–R", "S–Z", "Space", "Delete"];

export default function Home() {
  return (
    <>
      <header className="band" aria-label="Your partner">
        <p className="partner" aria-live="polite">
          <span className="interim">What your partner says will appear here.</span>
        </p>
        <div className="band-side">
          <span className="wordmark">Turn In Time</span>
          <div className="today caps" aria-live="polite">
            Keys saved today<b>0</b>
          </div>
        </div>
      </header>

      <main>
        <section className="turn" aria-label="Your reply">
          <div className="typed">
            <span className="caps">You typed</span>
            <span className="mono" aria-label="Nothing typed yet" />
          </div>
          <ol aria-label="Replies">
            {SKELETON_WIDTHS.map((width, i) => (
              <li key={i}>
                <div className="row skeleton" style={{ "--w": `${width}%` } as CSSProperties}>
                  <span className="key">{i + 1}</span>
                  <span className="reply" />
                  <span />
                </div>
              </li>
            ))}
          </ol>
        </section>

        <aside aria-label="Spoken so far">
          <span className="caps">Spoken so far</span>
          <div className="history" />
          <div className="status" role="status">
            <span className="sdot" aria-hidden="true" />
            <div>
              <span>Live replies</span>
            </div>
          </div>
        </aside>
      </main>

      <nav className="keys" aria-label="Keys">
        <div className="keyset">
          {KEY_GROUPS.map((group) => (
            <button key={group} type="button">
              {group}
            </button>
          ))}
        </div>
        <button type="button" className="speak" disabled>
          Replies coming
        </button>
      </nav>
    </>
  );
}
