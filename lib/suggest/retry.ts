// A tiny channel so the status line's retry button can ask the suggestions
// hook to try live replies again, without threading a callback through props.

let listeners: (() => void)[] = [];

export function requestSuggestRetry(): void {
  for (const listener of listeners) listener();
}

export function subscribeSuggestRetry(listener: () => void): () => void {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((candidate) => candidate !== listener);
  };
}
