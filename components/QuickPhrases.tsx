"use client";

import { QUICK_GROUP_ID, QUICK_PHRASES } from "@/lib/input/quick-phrases";
import { useScanHighlight } from "@/components/ScanController";

export { QUICK_PHRASES, isReplying } from "@/lib/input/quick-phrases";

// Quick phrases sit in the key strip before the letter groups: one tap says
// the thing without typing. Speaking one saves no keys, because nothing was
// typed for it.

export function QuickPhrases({
  choose,
}: {
  choose: (text: string, opts?: { quick?: boolean }) => void;
}) {
  const scan = useScanHighlight();
  const groupClass = scan.groupClass(QUICK_GROUP_ID);

  return (
    <div
      className={groupClass ? `quickset ${groupClass}` : "quickset"}
      role="group"
      aria-label="Quick phrases"
      data-tour="quick"
      data-scan={scan.groupOn(QUICK_GROUP_ID)}
    >
      {QUICK_PHRASES.map((phrase, index) => (
        <button
          key={phrase}
          type="button"
          className={scan.itemClass(QUICK_GROUP_ID, index)}
          data-scan={scan.itemOn(QUICK_GROUP_ID, index)}
          data-dwell
          onClick={() => choose(phrase, { quick: true })}
        >
          {phrase}
        </button>
      ))}
    </div>
  );
}
