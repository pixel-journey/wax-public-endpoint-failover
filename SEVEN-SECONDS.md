# A 429 cooldown still charges at 7 seconds

The health score starts at `100` for a fresh WAX mainnet head. A 429 inside the last `8` seconds costs `25` points. The check is `age < 8`.

| Age of the last 429 | Score | Reason |
| --- | --- | --- |
| `7` seconds | `75` | `1s remaining` |
| `8` seconds | `100` | `ok` |

Second `8` is already outside the window. Neither score sends a request.

This file does not call a WAX host.
