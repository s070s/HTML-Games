# Art and assets

Read when documenting the visual style, speccing an asset, auditing asset files or setting technical art budgets. Replacing placeholder art with sourced assets is skill licensed-asset-sourcing.

Read the project's own docs and tasks first. A missing input is reported as "not assessed: <what is missing>", never guessed; an unset value is written `unset`, and zero findings come with what was searched and how many files.

## 1. Visual language document

1. Extract what already exists: UI theme constants, materials, character and prop setups, type definitions, folder and file names. A rule with no file behind it is a proposal for the owner, not a fact.
2. Write these sections, one at a time, each approved before it is saved:

| Section | Content |
|---|---|
| Identity | one line the choices can be tested against |
| Colour | named colours with values and the meaning of each, including gameplay states already colour-coded (rarity, hostility, alert level) |
| Shape and silhouette | shape family per faction or role; how variants differ today (scale, attachment, model) |
| Icons and UI | weight, grid, shared widget styles to reuse |
| Asset standards | naming, formats, units, size and poly budgets, licence rule; `unset` where undecided |
| Prohibitions | what has been ruled out, with the reason |

3. Check a new colour against the colour table before adding one; do not give a used hue a second meaning.
4. When an exception is needed, record the ruling in the document.

## 2. Asset spec per entity

1. Read the design doc of the entity, its data record and the visual language document (if absent, say so and ground the spec in the docs only).
2. Write and have it approved:

| Field | Content |
|---|---|
| Current placeholder | the exact scene, mesh, sprite or sound and its scale |
| Description | two or three sentences from the entity's role, faction and tier; no invented lore |
| Must read as | what tells it apart from its siblings at gameplay distance, checked as a flat silhouette |
| Technical target | dimensions, format, pivot, rig and animation names, budgets; or `unset` |
| Task | the task or design section it serves |
| Generation prompt | only if asked; say it is untested until an output has been checked |

- Never refer to concept art or a pipeline that does not exist.

## 3. Asset audit (read-only)

1. Set the scope and count the files in it. An empty category is "not assessed", not clean.
2. Naming and casing: every file follows its folder's established pattern. A scheme if none exists: `category_subcategory_name_variant_lod.ext`.
3. Missing references: every path or id that code, scenes and data load points to an existing file with the same letter case.
4. Orphans: search for each file's path, name and id, including scene and data files; use the engine's own tools for references text search cannot see.
5. Imported content: format, dimensions, sample rate and compression against the standards; source and licence on record for every third-party file.
6. Roster: files present against entries the design doc or data tables list.
7. Report:

```
Asset audit: <scope>; scanned <count>
Naming or casing | Missing references | Orphans (how searched) | Standards | Roster gaps
Verdict: not assessed | clean | minor issues | needs attention
```

## 4. Technical art budgets

1. State the target hardware and frame rate first; budgets follow from the weakest target.
2. Set per scene or category: draw calls, vertex count, texture memory, particle count, shader cost, overdraw. Undecided stays `unset`.
3. Every effect gets its budget before it ships. A performance gain is claimed only with before and after measurements (skill performance-engineering).
4. Move hard-coded colours, sizes and transforms into editor-exposed values or data files so art can iterate; delete the code assignment afterwards, or it overrides the editor value.
5. Choose a style the budget can hold; simple shapes done consistently read as intended, unfinished realism does not.

## 5. Reviewing an incoming asset

Check style (shape, colour, silhouette) and technical limits (poly count, texture size, levels of detail, naming) separately, looking at it in the engine at gameplay distance, not only at the spec.

```
Asset: <name>; stage: concept | blockout | final
Verdict: approved | revise | reject
Style: <pass or fail per item> | Technical: <actual against budget>
Notes: <what to change and where it shows>
```

## Gotchas

- Mixed letter case loads on case-insensitive file systems and fails in an export to a case-sensitive one.
- Files loaded by a built string (`folder + id`) look orphaned to text search; check the loaders before calling one unused.
- Missing-art findings in a placeholder-only project are expected; audit data naming and references instead of reporting textures as clean.
