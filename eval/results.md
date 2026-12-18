# Reply accuracy check

Run on December 18, 2026 at 10:22 AM UTC, against https://turn-in-time.vercel.app (the app's real /api/recall + /api/suggest path, demo persona, keys held server-side).

- Reply model: accounts/fireworks/routers/deepseek-v4p1-flash-1017-ultrafast
- Recall model: fireworks/qwen3-reranker-8b
- Cases: 50 (34 typed as initials, 16 mixing initials and whole words), temperature 0.4, max_tokens 200, reasoning off

| Measure | Result |
|---|---|
| Top-1 hit rate | 22% (11/50) |
| Top-5 hit rate | 28% (14/50) |
| Median time to first reply | 480 ms |
| p90 time to first reply | 665 ms |
| Mean keys saved per hit | 8.0 |

A hit means the case's intended reply appears verbatim among the five, after normalising case, spacing and punctuation. Keys saved counts the non-space characters of the spoken reply minus the keys pressed for it (one per typed character), counted over hits only: a case whose intended reply was not offered is left out.
