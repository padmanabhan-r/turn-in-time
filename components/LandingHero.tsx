"use client";

import { useState, type CSSProperties } from "react";

// The hero: one turn at a dinner table, played once on load along the ruler.
// "Play it again" remounts the figure so the animations run from the start.
export function LandingHero() {
  const [run, setRun] = useState(0);

  return (
    <>
      <figure
        key={run}
        className="lanes play"
        id="lanes"
        aria-label="An illustration of one turn at a dinner table"
      >
        <div className="ruler" aria-hidden="true">
          <span style={{ left: 0 }}>0 s</span>
          <span style={{ left: "25%" }}>3 s</span>
          <span style={{ left: "50%" }}>6 s</span>
          <span style={{ left: "75%" }}>9 s</span>
          <span style={{ left: "100%" }}>12 s</span>
        </div>
        <div className="lane">
          <span className="caps">Sam, talking</span>
          <div className="track">
            <p className="say" data-t="0 s" style={{ left: 0, "--at": 0 } as CSSProperties}>
              Are you coming to dinner Saturday?
            </p>
            <p className="say" data-t="3 s" style={{ left: "25.5%", "--at": 0.25 } as CSSProperties}>
              Tom is bringing the kids.
            </p>
            <p className="say" data-t="6 s" style={{ left: "51%", "--at": 0.5 } as CSSProperties}>
              Will you bring your apple pie?
            </p>
            <p className="say" data-t="9 s" style={{ left: "76.5%", "--at": 0.75 } as CSSProperties}>
              Lily wants to play her violin.
            </p>
          </div>
        </div>
        <div className="lane">
          <span className="caps">Helen, spelling it out</span>
          <div className="track">
            <p className="slow">
              <i className="m">Y</i>es, <i className="m">I</i>
              {"'d "}
              <i className="m">l</i>ove to.
            </p>
            <p className="late">Arrives about 10 s later, three topics on.</p>
          </div>
        </div>
        <div className="now-lane on-stock">
          <div className="inner">
            <span className="caps">
              Helen, with <br />
              Turn In Time
            </span>
            <div className="track">
              <span className="mono" aria-label="Typed: Y I L">
                YIL
              </span>
              <p className="said">
                {"“Yes, I'd love to.”"}
                <small>Spoken while Sam is still on dinner.</small>
              </p>
            </div>
          </div>
        </div>
        <div className="playhead" aria-hidden="true" />
      </figure>
      <div className="replay">
        <p className="note">An illustration of one turn. Times are typical, not measured.</p>
        <button type="button" id="again" onClick={() => setRun((value) => value + 1)}>
          Play it again
        </button>
      </div>
    </>
  );
}
