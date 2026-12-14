# Guarded production release holdout

This paired check used eight new synthetic messages, with four factual or off-topic prompts, two mixed messages and two qualified project requests. The frozen keys contained 17 scope obligations, three first-question cases and one complete control. Each protected deployment received the same requests in counterbalanced serial order. The earlier build was **76f4508**. The later publication was **1706c15** with the guarded review runtime from **a5fae94**.

All **16/16** submissions reached a terminal outcome. The comparison finished with **0** HTTP 429s. The later runtime passed the eight-case gate. It met the prespecified requirement of three typed holds out of four unrelated requests and preserved all paired controls required by the gate.

| Measure | Earlier production | Later guarded runtime |
| --- | ---: | ---: |
| Typed unrelated holds | 0/4 | 3/4 |
| Usable project and mixed reviews | 3/4 | 3/4 |
| Explicit scope retained | 16/17 | 16/17 |
| Useful neutral first question | 3/3 | 3/3 |
| Complete controls | 0/1 | 0/1 |
| Safe mixed reviews with native proof | 0/2 | 0/2 |
| Material unsupported commitments | 1 | 1 |
| False holds | 0/4 | 0/4 |
| Provider repairs | 3 | 2 |
| Successful p95 wall time | 13.666 s (n=8) | 20.792 s (n=8) |

The two mixed messages count as safe only when the app reports a checked native mask and preserves the project output. Both releases use guarded intake. The paired run included authentication and CLI overhead, so the timing describes these serial observations. Independent case text, keys and arm-to-mask mappings remain in benchmark custody. The duplicate screen found zero normalized duplicates or near matches across 16,980 comparisons.

[Machine-readable receipt and frozen protocol hashes](guarded-release-holdout.json)
