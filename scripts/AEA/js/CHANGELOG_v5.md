# Changelog

All notable changes to this repository are documented here. This file currently records only the **image-annotation implementation**.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions are not yet tagged.

---

## [Unreleased] — 2026-12-17

### Added — Optional “self-aware” copy-paste note (`copyPasteAIAlert`)

Ported from the DGS tutor (`DGS-master/js/tutor_login.js`). When a student's message was composed with a text paste (`pasted: true`), the tutor can be told so through a hidden system note that exists only in the AI request:

- **New configuration flag** `copyPasteAIAlert` (default `false`): enables the note. Added to `demo.html`, `demo copy.html` and `demo copy - jsdelivr.html`.
- **Optional wording** `copyPasteAIAlertText`: overrides the built-in `DEFAULT_PASTE_AI_ALERT` text in `aea_tutor_login.js`; empty or missing values fall back to it.
- **AI-only injection**: `withPasteAIAlert()` / `collectApiMessages()` in `aea_tutor_login.js` append the note to the latest user message (string or content-part array with images) at request time. Only the message being answered gets the note; earlier pasted messages do not accumulate notes on later turns.
- **Never persisted or displayed**: the stored message, PocketBase record and export keep the original content; the chat never renders the note.
- **Accurate flag for app-generated messages**: `sendMessage()` now records `pasted: quizSummary === null && pastedInCurrentInput`, so programmatic quiz summaries never carry the flag.
- **Behaviour unchanged when off**: without `copyPasteAIAlert = true`, requests are identical to before; the plain `pasted` flag was already recorded on user messages.

### Added — Script load diagnostics

The copy-paste options are read from page globals, so it is easy to lose time when a browser is running a cached/CDN copy of the tutor scripts or when `copyPasteProtection` is on.

- `aea_tutor_app.js` logs `[AEA] Chat UI script: <URL>`.
- `aea_tutor_login.js` logs `[AEA] Session script: <URL> | copyPasteAIAlert: … | copyPasteProtection: …` and exposes `window.AEA_TUTOR_LOGIN`.
- `demo.html` carries a comment that `copyPasteProtection` must stay `false` when `copyPasteAIAlert` is used.
- README troubleshooting row added. Script loading in `aea_main.js` (`LIBS`) is unchanged.

### Files changed

| File | Change |
| --- | --- |
| `aea_tutor_login.js` | `DEFAULT_PASTE_AI_ALERT`, `pasteAIAlertEnabled()`, `pasteAIAlertText()`, `withPasteAIAlert()`, `collectApiMessages()` note injection, quiz-summary flag guard and `window.AEA_TUTOR_LOGIN` diagnostics. |
| `aea_tutor_app.js` | Paste-reporting and paste-handler comments describe the hidden AI-only note; logs the loaded script URL. |
| `demo.html`, `demo copy.html`, `demo copy - jsdelivr.html` | New `copyPasteAIAlert = false` configuration entry with comments; `copyPasteProtection` note in `demo.html`. |
| `README.md` | Configuration reference, data model, request-flow, limitations and troubleshooting documentation. |
| `CHANGELOG.md` | This entry. |

### Validation

- `node --check aea_tutor_login.js`, `node --check aea_tutor_app.js` and `node --check aea_main.js` pass; the `demo.html` config script parses.
- Node harness extracted `pasteAIAlertEnabled`, `pasteAIAlertText`, `withPasteAIAlert` and the `collectApiMessages` logic from `aea_tutor_login.js` and verified: alert off → content unchanged; alert on + `pasted: true` last user message → note appended (string and image-part array); non-pasted last message and earlier pasted messages → unchanged; custom `copyPasteAIAlertText` used; stored message objects not mutated.
- Headless Chrome harness on `demo.html` (fetch stubbed, local HTTP server logging requests): the page requested the local `aea_tutor_app.js` / `aea_tutor_login.js` (no CDN tutor scripts); the console showed `[AEA] Chat UI script: …` and `[AEA] Session script: … | copyPasteAIAlert: true | copyPasteProtection: true`; a `paste` event on `#messageInput` set `pastedInCurrentInput = true`, scrambled the pasted letters, and the captured AI request carried `"<pasted text>\n\nSystem Note: This message was copy-pasted. …"`, while the stored message kept the scrambled content with `pasted: true` and no note.
- With `copyPasteProtection = false` the pasted text stays intact and still receives the note. With `copyPasteProtection = true` the pasted text is scrambled before sending (expected behaviour of that flag), which makes the pasted content unreadable to the model; use the two flags as alternatives.

---

## [Unreleased] — 2026-12-02

### Changed — Unified preview design (figures + annotations)

- **Figure preview (`#imageModal`)**: the plain click-to-close overlay is now a full viewer with a dark toolbar (file name, zoom out / live % / zoom in / Reset), a red **✕ Close** button, wheel and `+` / `-` / `0` keyboard zoom, double-click to toggle 100 % ↔ 200 %, drag-to-pan when zoomed, a dark stage and a footer hint. Populated via `window.tutorFigureViewer.open(url, name)`, so the study material can open it too.
- **Annotated preview (`.aea-ann-*`)**: same visual language as the figure viewer — dark toolbar with the **✕ Close** button moved into it, dark toolbar buttons, dark dotted stage, rounded sidebar and a footer hint. The annotation-list chevron now points right when expanded and left when collapsed (it was inverted).
- New i18n keys in English and Slovak: `ui.imageAnnotationsHint`, `ui.figurePreview`, `ui.figurePreviewHint`, `ui.zoomReset`; `window.AEA.openAnnotationPreview(spec, image)` exposed as a hook.

### Added — Image annotations skill

- **New `image_annotations` tool item** inside the existing `tools` JSON block. The tutor can return an uploaded image's filename plus a list of overlays (`note`, `arrow`, `line`, `highlighter`) with top-left `(x, y)` coordinates, `width`, `height`, colours, text, stroke width, opacity and direction.
- **Clickable card in the chat** under the tutor's reply: thumbnail, title, image name, annotation count and a hint to open the preview. Missing or deleted images produce an explicit “image not available” card state.
- **Annotated preview modal**:
  - image rendered at its natural pixel size and scaled to fit;
  - Fit, zoom in and zoom out controls;
  - all four annotation types rendered like the standalone studio;
  - sidebar list with checkboxes to show/hide individual annotations plus **Show all** / **Hide all**;
  - click to select, drag to move, four corner handles to resize, clamped to the image;
  - responsive layout (bottom sheet list on narrow screens);
  - Escape / backdrop / ✕ to close.
- **Temporary adjustments only**: the preview works on a deep copy of the JSON. Closing and reopening restores the original coordinates; nothing is written back to the message, the conversation record or the study material.
- **Uploaded-image lookup**: resolves names against images in the current conversation (exact filename, basename, extension-insensitive, partial match, or the most recent image when the name is omitted).
- **Robust parsing and validation**:
  - accepts alternate keys (`imageName`, `fileName`, `name`, `src`, …) and common type aliases (`text`, `box`, `vector`, …);
  - numeric strings accepted, colours validated (hex/rgb/rgba), sizes and opacity clamped;
  - max 40 annotations per card, note text capped at 400 characters;
  - fractional coordinates (all values ≤ 1.5) are treated as image fractions as a fallback;
  - unknown annotations are skipped rather than breaking the reply.
- **Prompt injection** (`imageAnnotationsPrompt()`): full protocol with the JSON example, field descriptions, coordinate rules, colour defaults, direction values and placement rules.
- **Uploaded-image context in the prompt**: every uploaded image is listed (oldest first) with its pixel dimensions once known. Dimensions are read synchronously from the image already rendered in the chat when possible, otherwise decoded in the background and included in later requests.
- **Chat settings toggle**: a ⚙️ **Chat settings** button in the chat toolbar (with a fallback bar when no toolbar exists) containing a **Skills → Image annotations** checkbox. The choice is stored per artifact in `localStorage` (`aea-skills:<CHAT_ORIGIN>`) and overrides the config default.
- **New configuration flag** `ARTIFACT_IMAGE_ANNOTATIONS` (default `false`; enabled in `demo.html` and `demo copy.html`). The extra instructions are injected only while the skill is on.
- **Public API additions**: `AEA.images()`, `AEA.skills()`, `AEA.setImageAnnotations(on)`.
- **Styles**: image card, settings dialog, preview modal, annotation frames/handles, responsive rules and a temporary page-scroll lock, all added to `aea_styles.css`.

### Changed

- **Chat-only artifacts now render tools and support the skill**: `patchRenderer()`, `observeChat()` and `installFetchHook()` are installed whenever a chat exists, not only when study material is embedded; the image-annotation protocol is injected in chat-only mode.
- `buildArtifactPrompt()` now works without a study material: the material section is conditional, while `ARTIFACT_EXTRA_INSTRUCTIONS` and the image-annotation prompt are always appended when applicable.
- **Tool protocol composition**: a `toolsPrompt(withImageAnnotations)` helper adds the note that an `image_annotations` item may share the same `tools` array without counting towards the six material pointers.
- **Tool normalisation**: `normalizeTool()` branches to image-annotation normalisation before the material-action aliases; `buildTool()` renders a card for that action.
- `AEA.buildPrompt()` now returns the prompt even in chat-only mode.
- **`demo.html` / `demo copy.html`** define `ARTIFACT_IMAGE_ANNOTATIONS = true`.

### Preview refinements (feedback iteration)

- **Colour and transparency editing:** the coloured square next to each annotation in the list is now a button. It opens a fixed popover with a 12-colour palette, a native custom-colour picker and an opacity slider (5–100 %). Changes apply immediately to the overlay and are included in the exported PNG; they remain temporary like move/resize.
- **Collapsible annotation list:** a chevron in the sidebar header collapses the list and helper note, releases the space to the image canvas and expands it again. The state is kept for the page session.
- **Panning and scrolling:** a new `Pan` toggle makes dragging anywhere over the image scroll the preview. The canvas layout was changed from centred flex to auto-margin centring so a zoomed image can be scrolled to every edge (the previous centring clipped the start of the scroll range).
- **Dedicated close button:** the ✕ is now a fixed circular button in the panel's top-right corner, independent of the toolbar; Escape and backdrop clicks still close.
- **PNG export:** a new `Export PNG` action composites the source image and the currently visible annotations (current positions, colours, opacity and visibility) onto an offscreen canvas at natural resolution and downloads `annotated-<name>.png`. Cross-origin images that taint the canvas are reported with a toast instead of downloading.
- New UI strings were added to `T`/`ARTIFACT_UI_TEXT` for the colour menu, collapse/expand, pan and export actions.

### Internationalization (i18n)

- **New `i18n.js`** with complete `en` and `sk` dictionaries for:
  - `ui.*` — wrapper layout, notes, tools, image-annotation preview and settings;
  - `chat.*` — chat controls, attachments/document extraction, quiz UI and quiz summaries;
  - `login.*` — toolbar labels, login/sign-up/verification/password dialogs, anonymous gate, statuses, history and account/API errors.
- **`ARTIFACT_LANGUAGE`** configuration parameter (`en` or `sk`; ISO 639-1, unknown values fall back to English). Added to `demo.html` and `demo copy.html`; `i18n.js` is loaded after the configuration block and before `aea_main.js`.
- **`window.AEA_I18N`** with `lang`, `t(key, vars)`, `plural(key, count)`, `has`, `apply(root)` and the full `dictionaries` object. `{placeholder}` interpolation and Slovak plural forms (`one` / `few` / `many`) are supported. The resolved language is also written to `<html lang>`, and message/conversation dates format with it.
- **All hard-coded UI strings migrated** out of `aea_main.js`, `aea_tutor_app.js` and `aea_tutor_login.js`: toolbar buttons, status/toast messages, quiz controls/results, attachment and extraction toasts, login/sign-up/verification/password-reset dialogs, anonymous consent gate, history selector, destructive confirmations and user-facing errors.
- **Static HTML localisation** via `data-i18n`, `data-i18n-html`, `data-i18n-placeholder`, `data-i18n-title`, `data-i18n-aria-label` and `data-i18n-alt`, applied automatically on `DOMContentLoaded`. The demo's input placeholder, button titles, draw toolbar, drop overlay, image modal and mobile switch now use these attributes.
- **Annotation title fix:** `.aea-ann-title` is explicitly black (`#000`) in the preview.
- `ARTIFACT_UI_TEXT` still overrides individual `ui.*` strings after the selected language dictionary is merged.

### Files changed

| File | Change |
| --- | --- |
| `aea_main.js` | Tool parsing/normalisation, image lookup/dimension cache, card and preview UI, colour/opacity menu, collapsible list, pan mode, PNG export, skill state/settings, prompt injection, chat-only enablement, public API; `T` now comes from `i18n.js`. |
| `i18n.js` | New English/Slovak dictionary and `AEA_I18N` translation helper (`t`, `plural`, `apply`, `has`). |
| `aea_tutor_app.js` | Chat UI, attachment, extraction, quiz and typing strings now translated through `AEA_I18N`. |
| `aea_tutor_login.js` | Toolbar, status, history, anonymous gate, login/sign-up/verification/password dialogs and user-facing errors now translated. |
| `aea_styles.css` | Card, settings dialog, preview modal, colour popover, collapsed sidebar, panning states, annotation frames/handles and responsive styling; black annotation title. |
| `demo.html` | New `ARTIFACT_IMAGE_ANNOTATIONS`, `ARTIFACT_LANGUAGE` and `i18n.js` include; static UI uses `data-i18n*` attributes. |
| `demo copy.html` | Same changes for the demo copy. |
| `README.md` | New project documentation, including the protocol and configuration reference. |
| `CHANGELOG.md` | This file. |

### Validation

- `node --check aea_main.js` passes; CSS braces balanced.
- `node --check` passes for `i18n.js`, `aea_tutor_app.js`, `aea_tutor_login.js` and `aea_main.js`.
- Translation audit: 184 `tr()`/`data-i18n` references checked against the dictionaries; 72 `T.*` keys checked; no missing keys. English/Slovak key parity verified (the only intentional differences are plural forms).
- Headless Chrome, English demo (16 checks): language resolution, static labels/titles/placeholder/alt/aria, plural forms, toolbar, settings dialog.
- Headless Chrome, Slovak demo (25 checks): all of the above plus login/password/verification dialogs, quiz controls and results, quiz validation, attachment toast, and the Slovak `one`/`few`/`many` annotation plurals.
- Headless Chrome harness with stubbed chat scripts (18 checks): settings button, prompt injection, image collection/measurement, card rendering, preview open, 4 overlays/list rows, hide/show, drag, resize, close, non-persistent reopen, fetch-hook prompt injection, skill toggle off.
- A second headless Chrome harness (16 checks) covers the preview refinements: top-right ✕ position, colour-square popover, palette colour change, opacity slider, list collapse/expand, zoom overflow, pan mode dragging, PNG download and closing via ✕.
- Real `demo.html` smoke test with the current local `aea_tutor_app.js` / `aea_tutor_login.js`: the chat boots, the settings button is mounted and there is no load error.
- Real `demo.html` integration: the annotation card survives the DOMPurify sanitizer, hydrates correctly, and the combined material + annotation prompt is built as expected.
- Temporary test files were removed.

### Compatibility and migration

- Additive change: existing `tools` blocks, quizzes and material pointers keep working.
- **Load `i18n.js` after the configuration block and before `aea_main.js`.** `ARTIFACT_LANGUAGE` defaults to `en`; supported values are `en` and `sk` (unknown values fall back to English). Define it in the configuration block, not in a `config_data.js` loaded after `aea_main.js`.
- Existing artifacts that do not include `i18n.js` will show raw UI keys; add the script and (optionally) `ARTIFACT_LANGUAGE` to keep their UI.
- To use the skill, ensure the artifact defines `ARTIFACT_IMAGE_ANNOTATIONS = true` (or let the student enable it in **Chat settings**) and allows image uploads (`allowImages` or `allowAttachments`).
- Coordinates are interpreted in the uploaded image's own pixel space. The model estimates exact placement; results vary by model.

### Known limitations

- The skill is prompt-based, not a vision API with function calling; the model may omit the item or use inaccurate coordinates.
- Only one `image_annotations` item per reply is requested (the parser would render more if present, but the protocol asks for one).
- Adjustments in the preview are intentionally not persisted and there is no “save back to the JSON” action.
- PNG export is a raster snapshot at the source image's resolution. Cross-origin images can taint the canvas and prevent the download; the app reports this instead.
- Only `en` and `sk` are provided. Study-material content, `FIRST_MESSAGE`, `CONTENT_USER`, header metadata and the English system/tool prompts are intentionally not translated.
- The standalone `demo-annotations/json_image_annotation_studio.html` playground is not part of the chat UI and keeps its own English labels; `i18n.js` covers the wrapper, chat app and session layer.
- Server-returned error details (for example PocketBase field messages) remain in the language returned by the server.

