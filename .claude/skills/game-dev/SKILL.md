---
name: game-dev
description: "Design, balance, art, UX, playtest or release a game, any engine. Not for engine code (tech-guides), reversing (reverse-engineer)."
---

# Game development

The parts of making a game that ordinary software skills do not cover. Each topic is one reference file: find the row, read that file, do what it says. Work that another skill already does goes to that skill, listed below.

## Before the topic
1. Read what the project already has: its design documents, task list, conventions, test command, engine and exact version. A rule of the project beats a rule here.
2. Settle the size: a tuning value, one system or the whole game. Read only the file the size needs, never all of them.
3. Findings and claims carry evidence: a file and line, a measured number, an observed step. What could not be looked at is "not assessed: <what is missing>", and "nothing found" says what was searched.

## Topics
| The task | Read |
|---|---|
| Find or shape an idea, compare with other games, split a big idea, prototype, vertical slice, game jam | `references/concept.md` |
| Write, extend or review a design document, find contradictions between them, spread a design change | `references/design-docs.md` |
| Combat, economy, progression, loot or difficulty numbers; measure a design question in the running game | `references/balance.md` |
| Visual language, asset specs, asset names and references, art budgets | `references/art-and-assets.md` |
| Screens, HUD, input modes, pause behaviour, translated texts | `references/ux-and-hud.md` |
| Playtests, QA plan, smoke and soak runs, is it really done | `references/playtest-and-qa.md` |
| Review gameplay, shader or AI code; change engine settings; measure frame time in a headless run | `references/code-review.md` |
| Which stage is the game in, may it move on, launch, patch, hotfix, patch notes, look-back | `references/stages-and-release.md` |
| A feature that needs several disciplines (combat, level, audio, story, UI, polish) | `references/disciplines.md` |

## Not here
| The task | Skill |
|---|---|
| Engine and language rules (delta time, physics step, saves, nodes, components) | `tech-guides`, folder `games` |
| Choose the engine or stack | `tech-stack-architect` |
| Architecture and decision records | `system-design` |
| Requirements, spec, task list, one task's life, splitting, estimates | `project-requirements`, `project-spec`, `project-task-list`, `project-tasks`, `task-decompose`, `estimate-deadline` |
| Where are we, what is next | `orient`, `progress-report` |
| A bug, a test that sometimes fails, a feature that does nothing in the game | `debug-protocol`, `flake-triage`, `wired-one-end-hunter` |
| General tests, code clean-up, speed work | `test-suite`, `maintainable-code`, `performance-engineering` |
| Find everything wrong with the game | `audit` (domain 2 is games) |
| Free art, sound, fonts and models | `licensed-asset-sourcing` |
| Player or specialist profiles | `persona-users`, `persona-roles` |
| Several helpers at once | `parallel-helpers` |
| Land and push finished work | `gated-ship` |
| Take a shipped game or its formats apart | `reverse-engineer` |

## Gotchas
- A rule taken from another game is a starting value, not a target: say where a number comes from and test it in this game.
- "It feels fine" from the person who built it is no playtest.
- A green test run proves the logic, not the fun, the look or the sound: those need a person or a running game.
- A design document that no longer matches the code misleads everyone after you: change both in the same task.
- A feature list grows by itself: whatever is not in the core loop needs a reason to stay.
