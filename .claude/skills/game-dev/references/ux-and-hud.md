# UX and HUD

Read when speccing, building or reviewing a game screen, flow or HUD element, or when adding or auditing localized UI text.

## 1. Before writing

1. Read the project's own docs, tasks and test command, the design doc of the system the screen serves, the existing UI theme or widget helpers, and earlier UX specs.
2. Reuse existing widgets, styles and patterns by name; a new one is flagged as new.
3. Draft section by section; where a real choice exists give the owner 2-3 options. A missing input is reported as "not assessed: <what is missing>", never guessed.

## 2. Screen or flow spec

| Section | Must contain |
|---|---|
| Purpose | "The player arrives wanting to ___", traced to the system's mechanics |
| Arrival | what they were doing, pressure level (calm, combat), voluntary or forced |
| Position, entry and exit | path from the root; every way in (trigger, context carried) and out; one-way exits and irreversible changes flagged |
| Layout | information ranked, then zones, then components (reused or new) |
| States | empty, error, loading, locked, and what triggers each |
| Interactions | per control: action, inputs for every supported device, immediate feedback, outcome |
| Events | each persistent change (save, wallet, progress): action, event, data; one announcer per fact |
| Data | per item: owning system, read or write, updated how. UI never owns game state |
| Transitions | enter, exit, state changes; reduced-motion alternative |
| Accessibility | interactive elements and colour or flash cues, each with its second channel |
| Localization | longest strings, maximum length per constrained element |
| Acceptance | at least 5 checkable items: open time, navigation, empty or error, accessibility, the screen's own purpose |

## 3. HUD

1. Give each new piece of information one class before any layout: always shown, shown in context, on demand, or never on screen (world or audio only).
2. Keep always-shown survival information to about 3-4 elements; strategic detail goes behind pause.
3. Place it against a written map of who occupies which zone, using layout containers or an explicit overlap rule, not loose pixel offsets.
4. Per element: class, content, form (bar, number, icon, counter), update trigger, visibility trigger, animation.
5. Cover states: default, warning or low, empty or no data; and safe areas and small screens for the target devices.
6. Test layout by intersecting the real widget rectangles at the shipped resolution (keep a list of intended overlaps), not by asserting coordinates.

## 4. Input, focus and modal screens

| Check | Rule |
|---|---|
| Devices | every player action has a path on each supported device; menus work with direction, confirm, cancel; no stick-driven cursor |
| Focus | a control has focus on open; focus is unmistakable (border or glow, not a slight tint); closing returns it to the opener; focus cannot leave a modal |
| Depth and back | about 3 menu levels at most; back behaves the same everywhere |
| Pause | a modal states whether the game pauses; the pause is taken on open and released on close and when the screen is removed by any other route |
| Overlap of modals | closing one of two stacked screens does not unpause the game |
| Feedback | every press is acknowledged at once (about 50 ms); state changes use two channels |
| Destructive actions | confirmation says what is lost; confirm and cancel differ visibly |
| Prompts | hints, tutorials and diagrams show the current binding and active device |
| Onboarding | prompt at the moment a mechanic is first needed; give a returning player a short "what was I doing" |

## 5. Pattern catalogue

1. Extract patterns from existing specs and shared widget code; add one only when used on two or more screens.
2. Per pattern: name, category (navigation, input, feedback, data display, modal), used in, behaviour, input per device, feedback, when to use and when not.
3. List gaps and pairs that behave inconsistently (for example two different "back" behaviours) for the owner.

## 6. Review (read-only)

1. Count required sections present; an empty heading counts as missing.
2. Check claims of reuse against the actual theme and widget code, not the spec's word.
3. Rate each issue blocking or advisory: reuse, pause and focus, layout safety, input coverage, data ownership, design doc coverage, localization, accessibility.
4. Report:

```
UX review: <document>; sections <found>/<required>
| Issue | Blocking or advisory | Where | Fix |
Design doc coverage: aligned | gaps | not assessed
Accessibility: reviewed (notes) | not assessed
Verdict (worst first): major revision | needs revision | not assessed | approved
```

Accessibility findings as a table: finding, category (motor, visual, auditory, cognitive), severity, fix. Do first what is costly to retrofit (rebindable input, hold/toggle, non-colour cues); also check shake and flash intensity settings and separate volume sliders.

## 7. Localization

1. Find untranslated strings: search UI code, scenes and data for literals assigned to text or built into messages, and text baked into images. Report file, line, text, suggested key.
2. Key every new player-facing string, following the existing key convention; keep the existing table format rather than adding a second one.
3. Use whole sentences with placeholders, never concatenation; word order differs. Plurals use the engine's plural forms, not `count == 1`; dates, numbers and currency follow the locale.
4. Validate per locale: every key filled, placeholders match the source, keys used in code but absent, keys no longer used (check built key names first).
5. After editing tables, run the engine's import or build step, register a new language file through the engine's settings, and extend the localization test to the new keys.
6. Text growth: allow about 40% over English (German, Finnish); let containers size to content. CJK needs roughly 15-25% larger glyphs and line-break rules.
7. Right-to-left (only when planned): mirror UI chrome, not world-space or gameplay indicators; confirm glyph coverage, contextual shaping and mixed-direction strings in the engine.
8. Fonts: confirm every target script is covered before calling a language supported. Mark machine-translated rows; the owner decides which languages ship and signs off story text.
9. Report per screen or locale: strings covered of total, failures, layout risks.

## Gotchas

- A screen that skips the shared pause contract can leave the world running and killing a player who cannot act.
- Widgets written to the same offset can overlap for months while every content and structure test passes.
- A headless or test window can default to a tiny size where anchors collapse; set the shipped resolution before any layout check.
- A table-driven hint or tutorial source can look localizable while its text is still literal.
- A setting honoured by only some prompts (remap, text size) is worse than none.
- A missing translation usually shows the raw key; check what actually renders.
