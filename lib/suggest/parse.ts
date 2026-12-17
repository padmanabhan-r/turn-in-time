// Cleans a single reply line coming from the model and splits a stream of
// text deltas into completed lines. Both halves are pure string work so the
// route and the tests can pin the messy-output cases.

export function cleanReply(line: string): string | null {
  let text = line.trim();
  if (!text) return null;
  text = text.replace(/^\s*(?:reply\s*\d*\s*[:.)]\s*)/i, "");
  text = text.replace(/^\s*(?:\d+\s*[.)]\s*|[-*•]+\s*)+/, "");
  text = text.replace(/^["“”'‘’]+/, "").replace(/["“”'‘’]+$/, "");
  text = text.trim();
  return text ? text : null;
}

export function lineSplitter(): (delta: string) => string[] {
  let buffer = "";
  return (delta: string) => {
    buffer += delta;
    const lines: string[] = [];
    let newline = buffer.indexOf("\n");
    while (newline >= 0) {
      lines.push(buffer.slice(0, newline).replace(/\r$/, ""));
      buffer = buffer.slice(newline + 1);
      newline = buffer.indexOf("\n");
    }
    return lines;
  };
}
