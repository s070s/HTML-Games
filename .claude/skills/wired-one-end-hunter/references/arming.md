# Arming a dormant system: checklist

Before switching on something that was authored but never reached (each item cost a real defect when skipped):
1. **Both ends:** its input data exists and is valid; each of its outputs has a consumer.
2. **Disabled/broken-state gates:** siblings honour "destroyed / disabled / EMP'd / out of stock" (destroyed ATMs kept paying; disabled terminals kept working).
3. **Repeatable-reward printers:** one-shot, cooldown or cost per id; travel/reload must not reset it.
4. **Attribution:** who caused the effect is recorded before the effect resolves (kills credited nobody when the tag was written after the damage).
5. **Phantom ids:** every referenced id resolves; permissive consumers that ignore unknown ids hide typos.
6. **Latch lifetime vs reward lifetime:** a "done" flag must live at least as long as the reward it guards (per run, per save, per session); fix both the save end and the reset end.
7. **One real instance fires** in the running product, not only in a test fixture.

Arming one dead thing exposes the next one: budget for it, and file the gap as a task before arming it inside an unrelated cleanup.
