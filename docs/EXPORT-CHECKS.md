# Word export verification in 7.4.0

Use Saved presets beside the filename after opening a document. Configure Change names and Update dates and times before saving a combination. Preview applies filters to the original reviewer names in the current working copy. Random dates shown in the preview are retained for that application. Selected-row scopes cannot be saved. Only named, explicitly saved settings persist in browser storage for this origin. They can include reviewer names, so delete sensitive presets on shared computers. No file or comment body is persisted in a preset.

Review & undo shows applied field edits in order. Undo by category rebuilds the working copy from the original XML and replays the edits being kept. A conflicting edit can prevent replay. Undo last edit remains available before download within the memory budget. Download options and summary reports are separate from this edit history.

The updated document download verifies by default. It reads the final ZIP, checks checksums and entries, parses XML, compares edited parts against the working copy, checks untouched parts against the input, and checks review identities, intended values, metadata removal and list references. If a later edit supersedes an earlier text edit, the final XML takes precedence. The check does not render a document, certify Word compatibility, scan for sensitive information or check the separate summary export. Turning it off retains basic package checks on rebuilt files. Review issues, close without saving or explicitly download anyway on a warning.

## Benchmark on December 21, 2026

Headless Chromium 158.0.8127.0 in a Linux environment. Five measured exports after one warmup per synthetic DOCX. Each had one insertion per comment. Each working copy had a reviewer rename and a one-hour time shift on all items. Both export options were enabled. Explicit page starts approximate document length, without desktop Word pagination. Total is time from initiating the save to handing the file to the browser, excluding disk and user interaction. Each column is an independent median.

| Page starts | Comments | Redlines | Verification, ms | Total, ms |
|---|---:|---:|---:|---:|
| 20 | 20 | 20 | 169.8 | 212.3 |
| 100 | 200 | 200 | 207.0 | 257.5 |
| 300 | 600 | 600 | 284.0 | 368.2 |
| 600 | 2,400 | 2,400 | 755.1 | 928.6 |
| 100 with 15 MiB of PNG data | 200 | 200 | 615.1 | 705.6 |

To repeat, run npm run build, then python tools/benchmark-word.py with python-docx, lxml and Playwright installed. Set CHROME_BIN to override the Playwright browser executable. File structure, embedded content and hardware can change the result.
