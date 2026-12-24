# Comment Master Handoff

## Word review 7.8.0 | PRIVATE CANDIDATE | December 23, 2026 ET

The public release is still 7.7.0. This candidate builds on Comment-extractor main at 0aa1c28a3426160df1fb0765e50bce9567b297b4. Build cd0dfd609490bab8171f2b56 includes matching Pages assets. The source of truth remains index.html and src/. Use npm run build:pages to regenerate runtime files.

Named moves in a single story with matching text and attribution share a row with expandable context. Ambiguous, unmatched, or multi-paragraph pairs stay separate. Names and dates apply to every move record. Edit paired move language in Word. Keep raw record IDs for undo and export verification. Document order now threads replies and summary actions use visible comment numbers and resolved status. Laptop date inputs have more room. The unload warning already existed.

Optional encrypted recovery is off by default and covers applied edits for one Word file up to 2 MB. Use a unique passphrase. Unlock after reloading the same tab. Drafts expire after 30 minutes from their last save, with cleanup on the next access for suspended tabs. This feature preserves the edited document and metadata. Undo history and uncommitted text are excluded. See README for deletion and browser behavior.

Passed both legacy suites, all 60 unit tests, five privacy checks and ten targeted Chromium tests, including synthetic move pairs, threaded replies, encrypted recovery and verified Word export. No client document, real Word, or full browser matrix was used. No deployment, signing, Actions cost or public source change. Before publication, run full QA, review the public repository and commit identity, then regenerate and verify the shared Cloudflare utilities package from this exact source. Refresh release pins and verify both public and protected routes.

## Continuous redlines | December 23, 2026 ET

Build 725415db663c130c651a53ee retains version 7.7.0. In index.html, groupRedlines combines adjacent plain insertions or deletions with matching reviewer and date metadata, including across proofing and bookmark markers. Use items for review and records for per-ID verification and undo replay. Keep XML boundaries and original whitespace. Regression in tests/browser/linear-workspace.spec.mjs checks table edits and downloaded XML. Both legacy suites, 60 unit checks, five privacy checks, and three targeted browser tests passed. Synthetic DOCX only. [Cloudflare release](https://github.com/to-shreds/infrastructure/actions/runs/51404353902) succeeded on December 23. Shared toshreds-utilities version f92b5c9f-61e7-46e0-b470-f9e2bc48a11c at 100%. Prior 07cc0263-f4d0-4646-9be7-8c8df72a58b7 for authorized recovery only. Both public hosts matched the reviewed script. Live Chromium showed four synthetic deletion fragments as one row. The downloaded Word file preserved all four IDs and applied the new author to all four, leaving separate deletions untouched. The protected route redirected to Access and public AI paths returned 404. Future releases require updated pins and separate compute authorization.

## Comment Master 7.7.0 | December 22, 2026 ET

[Text cleanup](https://commentmaster.toshreds.com/#text) · [Source](https://github.com/to-shreds/Comment-extractor/commit/999f1ad7888276e87daf37f4b5ae3a3b97be6358)

Open Text cleanup, then Edit rules. Select a numbered rule and use Visual for the connected When, Unless, and Then steps or Text to edit those instructions directly. Both edit the same object in src/rule-editor.mjs. Rule names, scope, enablement and ordering are shared. Test applies the automation to a separate sample. See README.md for text syntax. Use src/rules.mjs for the catalogs and execution semantics. Keep the two views synchronized. Preserve #email, the existing storage keys, preset names and JSON import format for compatibility. Never persist pasted text or fetch pasted URLs.

Build 33a7cc58e393f0f2afd5a730 passed two legacy suites, 60 unit checks, five offline/privacy checks, and 16 targeted browser tests. These cover all 94 triggers and 45 actions through text conversion, regex, switching, editing, and saving, mobile layout, clipboard handling, and Word state. Test changes via npm run build:pages, tests/unit/rule-text.test.mjs and tests/browser/{rules,email}.spec.mjs. Native desktop Outlook rendering remains unverified.

## Comment Master 7.6.0 | December 22, 2026 ET

[Email cleanup](https://commentmaster.toshreds.com/#email) · [App source](https://github.com/to-shreds/Comment-extractor/commit/596e9d976454b0c8fcf77c33eec7afb7979aa39a)

Outlook cleanup now includes curly quotes and apostrophes. Open Edit rules to search 94 triggers and 45 actions. Rules support all or any conditions, exceptions, scopes, ordered actions, confirmation, and calling saved automations. Test with sample text, run on paste or manually, and review Changes before copying. Custom rules stay in local browser storage for that origin. Export and import to transfer them. Never save email contents or follow pasted links.

The catalogs and engine are in src/rules.mjs. The editor is in src/rule-editor.mjs. Regex runs in a dedicated worker with a timeout. It matches within individual text runs and rejects zero-length matches. Signatures and quoted sections use heuristics. Keep protected URLs intact. Rebuild using npm run build:pages and rerun tests/browser/email.spec.mjs and tests/browser/rules.spec.mjs for changes. Native desktop Outlook rendering remains unverified.

Release checks included the two legacy suites, 57 unit and five privacy/offline tests, responsive layouts, and browser checks for rich paste, link preservation, regex captures, approvals, and saved rules. The live clipboard check used an HTML editor and synthetic text.

## Comment Master 7.5.0 | December 22, 2026 ET

[Email cleanup](https://commentmaster.toshreds.com/#email) · [App source](https://github.com/to-shreds/Comment-extractor/commit/41ab12cb77a1bd32ae2173aeff2147d35b41a810)

Use the header button or #email without opening a document. The Outlook preset runs on paste and copies HTML and plain text. It uses 12 pt Calibri, black body text, blue links, one actual blank line between paragraphs, regular spaces, and removal of known tracking parameters. It preserves wrapped lines, compact lists, and basic emphasis. The Links view compares addresses and lets you keep an individual URL or copy it. The More menu has an opaque background on wide and narrow screens.

Only explicitly saved settings persist per browser origin. Never store or send a draft, visit a pasted URL, or load remote images. Plain text cannot recover hidden destinations. Signed links, Safe Links, and redirects are flagged for review. Unsupported links, images, and complex styling may be omitted. Test native desktop Outlook with a disposable HTML draft and Keep Source Formatting if troubleshooting differences. Browser checks do not establish Outlook rendering.

Both legacy suites, 57 unit tests, five privacy and offline tests, and 81 browser tests passed on Chromium 158. The nine new browser scenarios cover rich and plain clipboard input, spacing and repeat paste, link review, protected URLs, local-only handling, clipboard fallback, Word state, and responsive navigation. Additional URL checks passed for 630 query and fragment combinations. Use the current Chromium release for the PDF tests.


## Comment Master 7.4.1 | December 21, 2026 ET

[Application source](https://github.com/to-shreds/Comment-extractor/commit/0d6d1642cf4031043e32b2764d0263ca383336a9) · [Public editor](https://commentmaster.toshreds.com/) · [Owner editor](https://comments.toshreds.com/)

Randomize within a range now takes a local start and a positive duration in minutes, hours, or days. It defaults to one hour and displays the end immediately. Days are 24 elapsed hours. Exact end times remain available, including in existing presets. Preview, apply, and presets use the same calculation.

Build f721791a4a6b9f42a0b0d4cf ships once through toshreds-utilities version e035980f-787d-4994-acfd-ac68fd35a3b9. The owner route consumes the shared assets. Keep that binding intact. Previous utilities version fd0a8d9b-9535-476c-93b3-e8ac08181931.

Both legacy suites, 62 unit tests, 72 browser tests, and shared asset checks passed. Export tests inspected comment and revision dates in Word XML. A saved 90-minute preset applied after a reload kept all 20 sample comments inside the window. The live public export and summary passed. After propagation the checked public assets matched the build. Owner URLs still redirect to Access. No signed-in owner browser test was run. No further release steps are pending.

## Comment Master 7.4.0 | December 21, 2026 ET

[Application source](https://github.com/to-shreds/Comment-extractor/commit/f5cd1049de949977d401c5195268303e1258a3e5) · [Benchmark method and results](https://github.com/to-shreds/Comment-extractor/blob/f5cd1049de949977d401c5195268303e1258a3e5/docs/EXPORT-CHECKS.md) · [Public editor](https://commentmaster.toshreds.com/) · [Owner editor](https://comments.toshreds.com/)

One shared release, build 01d0ef0106877f797bb834e3. Both Word export options default on for each new file. The verifier reopens the generated package, checks intended edits, document properties, review identities, numbering and XML, and holds downloads on failure with review, cancel and explicit override. A warning override keeps edits available. No claim of native Word rendering or PHI detection. Saved presets are explicit per-browser, per-origin settings, including any saved names and dates. Working documents and change history remain in memory. Review & undo, change counts and bulk previews are available after opening a file. Category undo refuses conflicting dependencies.

Checked 62 unit tests, both legacy suites, 71 browser scenarios including injected failures, and 21 targeted browser reruns. Local shared-package and protected service tests covered 262 resources, access isolation and consent. Five timed exports after warmup per synthetic file ranged from 170 to 755 ms median verification on Chromium 158. No live owner login or desktop Word test.

[Shared deployment and recovery](https://github.com/to-shreds/infrastructure/blob/a952ea80f51942048db73b3007d261aa5bbe4f16/utilities/HANDOFF.md). Active fd0a8d9b-9535-476c-93b3-e8ac08181931 at 100%. One editor release serves both entry points. Public runtime hashes matched and the live browser verified and downloaded a synthetic Word file, confirmed the renamed reviewer in XML and exported the report. Private AI paths were unavailable publicly and protected URLs redirected to login. Reuse this single release path. Re-run tools/benchmark-word.py when changing export behavior.

## Shared Comment Master 7.3.3 | Live | December 21, 2026 ET

[Release and verification](https://github.com/to-shreds/infrastructure/blob/60b0ca6b37ec445ad06f0814e400007c1cf05d4b/utilities/HANDOFF.md) · [Application source](https://github.com/to-shreds/Comment-extractor/commit/9901176dfd1eeca0380754b2a2c648d301fc3f2e) · [Public](https://commentmaster.toshreds.com/) · [Protected](https://comments.toshreds.com/) · [Alternate](https://ts-commentmaster.jonathanjablon.workers.dev/)

The owner wants one maintained implementation per tool. Separate directory placement, access policy and runtime ownership. Public, login-required and portal-only links must share the underlying application. No alternate app builds based on where the links appear. The current editor runs from toshreds-utilities 396361ef-f952-4d76-befe-7a132b919392. Owner Worker d979c34f-ca96-4770-80fe-33676a29f224 authenticates before using COMMENT_ASSETS. Both verified at 100%. Only the private AI page remains in the owner comments directory. Changes to the document tools require one utilities release. Retain the binding and private AI gate. No live signed-in test. Earlier two-package release instructions are superseded.

## 7.3.3 | Live | December 21, 2026 ET

One source build 1361162a2b5924d6b0cb2d47. Public [Comment Master](https://commentmaster.toshreds.com/) runs on toshreds-utilities bf016e93-977b-432c-8534-1b9c0a2d84fd. [Owner site](https://comments.toshreds.com/) runs on toshreds-owner-tools 9f580db4-19b1-4c4c-8d0e-9e87e9520fa4. Both confirmed at 100%. These serve distinct asset packages. Keep the owner AI overlay and Access checks out of the public build. No repository visibility changes. The source repository was already public at release.

Applied sections have a green highlight and check. Comment edits synchronize Word dates through paragraph and durable IDs for unambiguous modern records. Inline date editing commits on blur. Word downloads strip creator, last editor, created/modified dates, revision and editing time by default, independently of the working copy. Summary appendices preserve source properties. This is not full anonymization.

Verified legacy suites, 62 unit tests and 68 Chromium tests including a separately rerun asynchronous preview test. Public live checks covered modified asset hashes, synthetic DOCX and report, 46 toolbox operations and denied owner paths. Owner package passed local isolation tests, signed-out live requests redirect to Access. Native Word display and an authenticated owner session remain untested. Next release should build once and verify both targets together. See infrastructure portal/integrated-private utilities/HANDOFF.md for overlay and recovery details.

## Public document tools | Live | December 20, 2026 ET

[Public Comment Master](https://commentmaster.toshreds.com/) is on the [homepage](https://toshreds.com/). [Owner version](https://comments.toshreds.com/) and its optional AI workspace remain behind the existing access policy. The new public origin neither inherits nor migrates browser data from any existing origin.

[Batch 2 source](https://github.com/to-shreds/infrastructure/commit/1d27bcf2c60bac7327e31c6291546eda99c35ad5) • [Release evidence and recovery](https://github.com/to-shreds/infrastructure/blob/533b71d2b22e18bcb65555928091c93dd68ba99a/utilities/HANDOFF.md). Public Worker toshreds-utilities 5bd6a8f1-a1de-4898-a3cf-9beb60f60fda. Input version 7.3.2 from [this private source](https://github.com/to-shreds/Comment-extractor/tree/4a7e64b72d306bef81e26b13e99f267f5724ef3e), build 17335692c1ab55dfe8d68800. The release excludes ai.html, its navigation, server and saved-session access, private materials, installation, and offline caching. Only manifest-verified browser assets, fonts, dependencies, and notices enter the public build. Keep both source repositories private. Never publish the entire repository or change the original access policy to update this tool.

Anonymous production tests used a disposable DOCX, changed the reviewer name, downloaded a new Word copy, and verified both the updated XML and the exported report. Six display widths passed. Public requests for the AI page and owner endpoints were denied, and the protected site still requires authentication. No personal documents were used. The existing owner-only AI check remains separate.

For a new release, re-audit document code and dependencies, update the pinned build and asset hashes in the private infrastructure utilities directory, then rerun the public and denial tests. To withdraw only the public app, set Comment Master to private in the portal. Leave Comment Master (owner) alone.

## Hosting, December 16, 2026

Open [Comment Master](https://comments.toshreds.com/) through the [private launcher](https://apps.toshreds.com/activate). The former Pages URL returns 404. [Deployment records](https://github.com/to-shreds/infrastructure/blob/main/owner-tools/HANDOFF.md) identify the pinned app files from 9aba5aa371641806bcbf48244e98af5f9856930c and the Cloudflare Worker. This repository remains authoritative. Keep the distinct owner-only Access policy and host, private assets, current user data, and prior browser storage. Do not enable public previews. No new login or credentials belong in client code.

The current deploy passed unsigned access checks and local browser tests. Confirm the interface after an actual owner sign-in. The [subsequent private service deployment](https://github.com/to-shreds/infrastructure/actions/runs/49732901643) connects these tools through an owner-only same-origin endpoint. Direct gateway requests from the new addresses remain restricted. No live inference was tested here. Preserve local workflows and consent. Future updates should verify exact source pins and refresh the reviewed asset package without re-running one-time hostname provisioning.

## Historical notes before migration

## Optional AI workspace published December 1, 2026

[Comment Master AI workspace](https://to-shreds.github.io/Comment-extractor/ai.html) is available from the More menu. It extracts selected Word XML parts locally, previews the exact request body, and requires fresh affirmative consent after any edit. The page prominently prohibits PHI, confidential material, and privileged communications. The normal Word and PDF workspaces remain local.

Release merge `89d6915a165752116b0e179dd36a7454d59f8443`. Chromium passed 66 existing scenarios and a targeted review and consent scenario with a simulated provider response. The deployed workspace matched the tested bytes. The live providers are tracked in the [Shared AI handoff](https://github.com/to-shreds/Misc/blob/main/SharedAI/HANDOFF.md).

## Core Word and PDF release

**READY.** Comment Master v7.3.2 is published at https://to-shreds.github.io/Comment-extractor/. The canonical source is `to-shreds/Comment-extractor` on `main`. This release makes the Word comments/redlines editor a proper sortable table by default, retains optional List view, and removes the redundant Home introduction.

- Release pull request: https://github.com/to-shreds/Comment-extractor/pull/7
- Published code merge: `d87ec5d4440bf4b9622d29335b4c31bcc4cea833`.
- Runtime version: `7.3.2`; build ID `45ae1f6a10691ccfc91ada24`.
- Full QA: https://github.com/to-shreds/Comment-extractor/actions/runs/42834630112, success.
- GitHub Pages: https://github.com/to-shreds/Comment-extractor/actions/runs/42835355603, success.
- Previous known-good release: v7.3.1, `adc6f0f7bac3e1201badea44ccc313e711a346f2`.

## What changed

- Removed "Work on your document.", its explanatory sentence, and the redundant "Processed on this device" callout. Kept the `Local processing` control in the application header.
- The comment/redline review opens in a real editable, sortable table, with visible column headers for page, change type, reviewed language/comment, reviewer name, and date/time. Existing filters, selection, paging, and bulk tools still use the same Word editing engine.
- Added accessible `Table view` and `List view` controls. The list preserves card-style editing, with tighter spacing and aligned checkbox, tracked-change badge and change label. Switching views does not reset edits.
- The table scrolls inside the review panel on narrow screens rather than expanding the whole page.
- Reduced top padding after removing the introduction. Kept the paper/petrol/copper editorial visual theme and bundled local fonts.
- Updated versioned CSS/JS and offline runtime to 7.3.2 to avoid the earlier stale-cache nonresponsive-upload bug.
- All other Word, PDF, inspection, comparison, appendix, batch and two-download workflows remain intact.

## Verification

The full GitHub Actions release gate passed with both legacy Word regression suites, 57 Node unit tests, 5 privacy/offline tests, and **all 66 Chromium browser tests**, including 3 new tests for no redundant headings, sortable default table/list toggling with preserved inline edits, compact list spacing, and mobile horizontal scrolling. Existing Word/PDF/summary/offline regressions passed.

`npm run build:pages` completed and synchronized the committed GitHub Pages runtime; the root manifest reports v7.3.2 and build ID `45ae1f6a10691ccfc91ada24`. GitHub Pages deployment for merge commit `d87ec5d4440bf4b9622d29335b4c31bcc4cea833` completed successfully.

## Do not break

- Keep all documents in the browser. Do not introduce uploads, telemetry or persistent document storage.
- Keep the nine collapsible Word sections, left workflow sidebar with applied/viewed status, Undo, and both final downloads.
- Keep the same in-memory editing engine when switching Table/List view; never overwrite the original file or force downloads between changes.
- Export reports from current edited document state. Preserve source OOXML parts when adding a document appendix and fail closed on unsupported structures.
- Preserve all PDF functionality, specialist tools, privacy and offline support.
- Keep every release's app asset URLs versioned and verify the service-worker cache allowlist.
- Run `npm run fonts:install`, `npm run qa`, and `npm run build:pages` for future releases. QA must exercise the visible file picker, sorting, inline edit persistence, mobile overflow, and Word/PDF/offline operations.

## Next action

The requested changes are ready. Gather practical feedback while using the new table. Existing Office/PDF structure, conversion, appendix pagination, and English-only OCR limitations remain documented in `README.md`.
