# Comment Master

[Verified Word exports, category undo, saved presets and timing results](docs/EXPORT-CHECKS.md)

Comment Master v7.8.0 processes pasted text, Word documents, and PDFs in your browser.

The application is a static site. It does not require an installer, a local server, a browser extension, a cloud document-processing service, or a third-party account. Documents are processed in the browser and are not uploaded by Comment Master.

Since v7.2.1, the main Word upload uses the browser's standard file picker. Version-specific URLs for the app's CSS and JavaScript prevent a waiting older service worker from serving incompatible cached code alongside a newer Home page. The current service worker also serves those versioned URLs from its verified offline cache.

## Word review and recovery

In document order, replies follow their parent comments. The parent number and resolved status appear in the review table and the Action column of the Word summary. Expand Original and destination for matching named moves. Reviewer and timestamp changes apply to both locations. Edit moved text in Word. Ambiguous or incomplete move pairs stay separate.

Recovery is off by default. After loading a Word file up to 2 MB, open **Recovery for this tab** and set a unique passphrase of at least 12 characters. Once the encrypted save is confirmed, refresh the same tab and enter the passphrase to restore applied edits. The recovered Word document starts a new undo history. Uncommitted keystrokes, open comparison panels, and PDF work are not included.

The optional draft includes the complete Word file and its metadata. This tab keeps an encrypted copy in session storage using a passphrase-derived, nonextractable Web Crypto key. No passphrase or key is written to storage by Comment Master. A draft expires 30 minutes after its latest save and is cleared when the app next runs if the tab is suspended. Turning recovery off, clearing the workspace, replacing the active protected document, or initiating a successful Word export also clears that draft. A browser may duplicate a tab’s session storage or restore it after a restart. Download the file to retain changes.

## Text cleanup

Select **Text cleanup** in the header or open the site with `#text`. Older links ending in #email still work. Copy from Outlook, Word, or another app and press Ctrl + V in the dialog. Use a normal paste to include the destinations behind linked words. When only plain text is available, the tool warns that it can check only visible URLs.

The Outlook preset uses 12 pt Calibri, black body text, blue links, curly quotes and apostrophes, regular spaces, and a real blank line between paragraphs. Explicit line breaks also count as paragraph breaks. Automatic wrapping, list entries, and table cells do not. The link and paragraph presets offer narrower changes. Customize the options and choose **Save as my default** to remember settings on this browser and site. Closing the dialog clears the draft from the tool. The system clipboard remains under your control.

Choose **Edit rules** to customize a preset or start a new automation. Click a condition or action to search its catalog. Combine all or any conditions, add exceptions, and order actions. Use the sample text to test before saving. Disable Run on paste to run manually. Review individual results in Changes. Export saved automations to transfer them to another browser or site. Exported rules may include sensitive terms you typed into them.

The numbered list shows run order. Select a rule and use **Visual** to edit connected When, Unless, and Then steps. Use **Text** to type the same steps. The name, scope, and On switch are shared. Change order with the arrows. The Test button runs the entire automation on sample text.

```text
WHEN Regex: Sec (\d+)
UNLESS Any hyperlink
THEN Replace match: Section $1
```

Use the exact catalog label or key. Enter one step per line. Add AND or OR for more conditions, UNLESS for each exception, and THEN for each action. Append ! to a condition keyword to match case. The first space after a colon is a separator. Any further spaces are part of the value. Multiline values use a double colon followed by a JSON string. Invalid syntax stays in the editor until corrected or reset.

Regex takes a JavaScript pattern without delimiters, for example `Sec (\d+)`, and supports replacements such as `Section $1`. Matching is per text run, so a match cannot cross a paragraph or a formatting boundary. Patterns must consume text. The worker stops on excessive matches or timeout. Signature and quoted reply detection is approximate.

**Links** shows each target, the changes to it, and any warnings. You can restore an individual link or copy its URL. The checker removes recognized campaign and click identifiers, preserves other query values and fragments, and flags probable signed links, redirects, and Microsoft Safe Links without modifying them. It never opens links. It cannot detect every form of tracking or later changes by a mail gateway.

Choose **Copy text** and paste into an HTML message using Keep Source Formatting. The tool writes both formatted HTML and plain text. The formatted copy retains basic emphasis, lists, and links. It omits images, unsupported link types, and complex Office styling. Keep signatures and attachments outside the selection.

## Interface and workflow

The workspace begins directly with the document sections. The redundant introductory heading, instructions, and repeated local-processing label have been removed; the existing privacy control remains in the application header.

Home is a single linear document workspace. Load a Word document, open the sections you need, make any number of changes, and download at the bottom. The left sidebar links to every main section and shows whether the current document is loaded, a section has actually been applied, an inspection has been viewed, and an export is current or predates later edits. Opening a section does not falsely mark it complete. Undo restores the relevant section status.

The collapsible sections are Load document, Change names, Edit comments and redlines, Update dates and times, Remove metadata, Find and replace, Create redlines, Inspect document, and Compare and combine. The review editor opens in a sortable **table view** with columns for page, type, reviewed language or comment, reviewer name, and date. An accessible **List view** toggle displays the same rows as compact cards. Both views use the same selection, filters, pagination, and inline editing engine; switching views does not discard edits. On narrow screens the table scrolls horizontally inside its section, without widening the page. PDF and other document tools, including clean copy, conversion, batch processing, and spreadsheet/clipboard exports, remain accessible from the sidebar.

The final actions are **Download updated document** and **Download comment/redline summary**. Summary options default to comments and redlines, with all eight columns selected: Name, Date and time, Original text, Action, Redlined language, Comment text, Page, and Document part. **Include original document after the summary** is off by default.

The optional appendix uses the exact current working package from which the summary was generated. It inserts directly formatted summary pages before the original body without reconstructing its contents. Every other package part remains byte-for-byte unchanged, and removing the inserted summary XML restores the exact source main-document XML. Existing document content, images, relationships, comments, revisions, and section properties are retained. Adding pages can change overall pagination and field results. Digitally signed packages or special initial continuous/odd/even/column section breaks are refused rather than silently altering their semantics; download the summary separately in those cases.

No edit forces a download. Original files are never overwritten. Document state stays in memory unless you opt into encrypted tab recovery.

## Previous release: v7.3.1

Comment Master v7.3.1 is published at https://to-shreds.github.io/Comment-extractor/ with the editorial-workbench redesign. Its production QA [passed](https://github.com/to-shreds/Comment-extractor/actions/runs/42703810452) with both legacy regression suites, 57 unit tests, 5 privacy/offline tests, and all 63 Chromium browser tests. The exact Pages runtime was synchronized and verified with build ID `373d00a00a7d9ffb85226dd4`. [GitHub Pages deployment](https://github.com/to-shreds/Comment-extractor/actions/runs/42704301246) for release commit `295482e531a2c013135a66421de26174698f33ef` succeeded.

The redesign uses paper-toned surfaces, petrol controls, copper editorial accents, flatter panels, an annotation-inspired brand mark, and consistent styling across Word, PDF, comparison, dialogs, and batch tools. Source Serif 4, IBM Plex Sans, and IBM Plex Mono are bundled from pinned, checksum-verified open-source font files, served from the app's own origin, and included in the service worker's offline core-asset list. No document processing or in-memory workflow behavior was removed.

## Current capabilities

### Word review and comparison

- Inspect comments, tracked changes, replies, authors, dates, relationships, metadata, package parts, and review activity.
- Edit review attribution, dates, text, links, metadata, and supported OOXML content with undo and explicit export.
- Apply Quick Edits, filters, selections, regular-expression replacement, Tracked replacement, Document structure, and existing advanced tools.
- Compare two DOCX files with word-level changes for ordinary paragraphs and tracked paragraph-format changes.
- Preview a comparison as an inline redline, original, revised, or synchronized side-by-side view, move between changes, then save the redlined DOCX.
- Compare formatted text pasted into two rich-text inputs and export the result as a DOCX redline.
- Combine reviewed copies against one base document while preserving reviewer attribution, importing and deduplicating comments, and keeping overlapping alternatives separately attributed.
- Create a clean DOCX copy by accepting revisions and selectively removing comments, review attribution, personal metadata, hidden runs, custom properties, external relationships, or embedded and active content.

The comparison engine preserves unchanged package parts and uses minimal token changes for ordinary paragraphs. If a changed or inserted paragraph contains structure that cannot be revised safely at token level, comparison fails closed with a clear error instead of flattening or replacing that paragraph wholesale.

### PDF workspace

- Render pages with thumbnails, page navigation, fit-page and fit-width zoom, selectable text, search, keyboard page navigation, scanned-document detection, and local decoder support for common scan encodings including JPEG 2000 and JBIG2.
- Reorder pages by drag and drop, rotate, duplicate, delete, reverse, undo pending page changes, extract ranges, and split every page. Page-subset products are blocked when forms, XFA, signatures, or outlines would be silently discarded.
- Add page numbers, headers, footers, and text watermarks.
- Merge PDFs and create PDFs from PNG, JPEG, WebP, or GIF images.
- Run English OCR on the current page, a range, or the whole document, with progress, cancellation, optional auto-orientation, and an invisible searchable text layer.
- Mark secure redactions by drawing boxes, selecting text, plain-text search, or regular-expression search.
- Apply redactions by rasterizing every page into a fresh PDF, then run local extracted-text and raw-string checks for marked terms. Rebuilding the entire document prevents shared hidden resources from carrying removed content forward.
- Inspect file size, page count and dimensions, searchable coverage, likely scans, metadata, forms, annotations, external-link indicators, attachments, JavaScript and automatic-action indicators, signatures, image and font indicators, and inconsistent page sizes.
- Sanitize selected metadata, annotations, attachments, JavaScript and actions, external links, and stored form values. Every sanitization mode creates a fresh page-only PDF and flattens forms, with the resulting loss of interactive and catalog-level structures disclosed before export.
- Fill, reset, or flatten standard AcroForm fields using standard WinAnsi-compatible Latin values. XFA and signature fields are inspection-only.
- Normalize a parsable PDF by copying its pages into a fresh document and perform a lossless rewrite that reports the actual resulting size.

### Binder, conversion, and batch tools

- Build a PDF binder from supported mixed files, reorder source cards, select PDF page ranges, continue past item-level errors, and optionally add divider pages, source labels, continuous page numbers, a table of contents, and source bookmarks.
- Convert supported files to PDF, plain text, clean HTML, Markdown, basic DOCX, or PDF page images where the selected input and output are compatible.
- Convert DOCX through a semantic HTML and text path, and extract readable text from XLSX, PPTX, ODT, RTF, PDF, CSV, Markdown, HTML, and plain text.
- Sanitize imported HTML before it is displayed or used for conversion.
- Process a queue sequentially for inspection, PDF conversion, metadata removal, page numbering, watermarking, or lossless PDF optimization.
- Save batch outputs individually or package successful results in a ZIP.
- Inspect DOCX, PDF, and supported text-bearing formats in one local workflow.

## Browser-local technology

| Component | Purpose | Loading and offline behavior |
| --- | --- | --- |
| Existing OOXML and JSZip code | DOCX inspection, editing, comparison, export, cleanup, and ZIP output | Core application code |
| PDF.js 6.3.289 | PDF rendering, text extraction, search, page rasterization, and local JPEG 2000 and JBIG2 image decoding | Core same-origin module, worker, decoders, character maps, fonts, and color profile |
| pdf-lib 1.17.1 | PDF page operations, forms, marks, metadata cleanup, and export | Core same-origin module |
| Tesseract.js 7.0.0 and English trained data | English OCR | Lazy-loaded on first OCR use, then eligible for same-origin optional caching |
| Mammoth.js 1.12.2 | Semantic DOCX to HTML and text conversion | Lazy-loaded on first applicable conversion, then eligible for optional caching |
| Marked 18.0.11 | Markdown parsing | Core same-origin module |
| DOMPurify 3.4.14 | Imported HTML sanitization | Core same-origin module |

All production runtime assets are committed under the repository root and served directly by GitHub Pages. The deployed application does not load these libraries from public CDNs.

## Privacy and security

- No document upload endpoint, analytics, or telemetry is present.
- The Content Security Policy permits connections only to the same origin and browser-created blob URLs.
- External links found inside Word files are inventoried without being contacted.
- The service worker caches an exact allowlist of application assets. It does not cache arbitrary requests or opened documents.
- Document state is held in memory by default. Optional recovery stores one encrypted draft in session storage. Comment Master does not place document contents in `localStorage`, IndexedDB, OPFS, or the service-worker cache.
- Clear Local Workspace releases in-memory queues, PDF state, OCR workers, results, and object URLs. Optional cached engines can be cleared separately.
- ZIP-based inputs are checked for unsafe paths, unreasonable entry counts, per-entry and aggregate expanded size, and CRC integrity where applicable. DOCX loading requires core package parts, and edited, comparison, and Clean Word outputs are reopened with CRC checks and validated required or changed XML parts before delivery. Imported XML rejects entity declarations and malformed documents.
- Expanded workbench selection limits are 250 MB per file, 500 MB combined, and 100 files. The PDF viewer also applies a 2,000-page limit and decoded-pixel limits.

See [Privacy architecture](docs/PRIVACY.md) for the complete data-flow and cache boundaries.

## Important browser-only limits

- OCR currently ships English data only.
- Office conversion is semantic, not an embedded desktop Office suite. Text and readable structure are prioritized. Exact pagination, floating objects, charts, macros, fields, and complex layout can differ.
- PDF-to-DOCX creates a basic text document. It is not a high-fidelity page reconstruction.
- Normalize PDF is a fresh parse-and-rewrite path for PDFs that pdf-lib can read. It is not a general qpdf-equivalent repair engine.
- Lossless optimize rewrites the PDF and reports the actual size. It does not guarantee a smaller file and does not rasterize a good text PDF merely to claim compression.
- Secure redaction intentionally rasterizes every page into a new PDF. The entire output loses existing selectable text until OCR is run afterward, and the fresh document does not retain original catalog structures such as forms, bookmarks, tags, metadata, attachments, or signatures.
- Every PDF sanitization mode creates a fresh page-only document. Forms are flattened even when form cleanup was not selected, and catalog structures such as outlines, tags, page labels, attachments, and signatures are not preserved.
- Standard PDF form filling supports WinAnsi-compatible Latin values. Other scripts and characters may not be representable with the built-in standard font path.
- Page duplication, deletion, extraction, splitting, and normalization are refused when detected forms, XFA, signatures, or outlines would be discarded. Create an intentional flattened or sanitized copy first.
- Signature inspection detects signature fields or indicators. Comment Master does not establish certificate trust, revocation status, signer identity, or long-term validation, and it does not create certificate-based signatures.
- Password entry and encrypted PDF editing are not supported. Use a decrypted copy for editing operations.
- Editing any signed PDF can invalidate its signature. XFA forms are not edited.

## Build and test

Requirements for contributors:

- Node.js 24
- npm with the committed `package-lock.json`

```bash
npm ci --ignore-scripts --no-audit --fund=false
npm run fonts:install   # Fetch and verify the six pinned, licensed local font files
npx playwright install chromium
npm run qa
```

Useful commands:

```bash
npm run build        # Create the static production site in dist/
npm run build:pages  # Build and synchronize the committed root Pages runtime
npm run test:legacy  # Established Word and export regressions
npm run test:unit    # Core, PDF, privacy, filename, and Word v7 regressions
npm run test:e2e     # Browser workflow, stress, privacy, offline, and responsive tests
```

`npm run qa` remains the release contract. For v7.3.1 it performs a production build, both legacy regression suites, 57 unit tests, 5 dedicated privacy/offline tests, and 63 Playwright Chromium browser tests. Three of the Node tests cover the separately packaged Word add-in reviewer-name helper. The additional browser tests verify the editorial visual system, local font loading, no external font requests, and responsive widths.

Playwright requires its matching Chromium executable. In a new development environment, prepare it with `npx playwright install chromium` before running `npm run qa` or `npm run test:e2e`. The browser suite starts the generated `dist/` site on a loopback-only static QA server and does not change the browser-only production architecture.

The build copies only the production entry point, workbench assets, six same-origin editorial fonts and their license notices, pinned same-origin vendor files, PDF.js support assets, license notices, web manifest, and generated service worker into `dist/`. It also generates `asset-manifest.json` with a content-derived build ID plus byte sizes and SHA-256 values for every other packaged runtime file. `npm run build:pages` then synchronizes the generated `assets/`, `vendor/`, service worker, and asset manifest to the repository root. GitHub Pages publishes that committed root directly from `main`; there is no custom deployment Action.

See [Architecture](docs/ARCHITECTURE.md), [Deployment](docs/DEPLOYMENT.md), [Test report](TEST_REPORT.md), [Changelog](CHANGELOG.md), and [Third-party notices](THIRD_PARTY_NOTICES.md).

## Accessibility and compatibility

Comment Master includes a skip link, semantic landmarks, labeled controls, status regions, dialog labels, tab and route state, keyboard PDF navigation, visible focus treatment, responsive layouts, reduced-motion treatment, and forced-colors support.

Current Chrome and Edge on desktop are the primary target because they provide the most complete File System Access API. Other current browsers use normal file inputs and download fallbacks. JavaScript modules, Web Workers, WebAssembly, Canvas, Blob URLs, and modern DOM APIs are required. Service-worker offline behavior requires HTTPS, which GitHub Pages provides.

## License notices

Third-party component versions and licenses are recorded in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The repository owner should separately define the license for Comment Master source code if redistribution terms are required.
