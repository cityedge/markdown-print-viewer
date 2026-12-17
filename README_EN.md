# Markdown Print Viewer

[日本語 README](README.md)

Markdown Print Viewer is a lightweight browser app for rendering Markdown as a document, printing it through the browser's native print dialog, and exporting it to an editable Microsoft Word `.docx` file. It deliberately does not include Markdown editing features.

**Version 1.8.0**

## Features

- Drag and drop a Markdown file to render it immediately
- Switch between multiple Markdown documents in tabs and keep a reading position for each one
- CommonMark / GFM-oriented rendering with tables, task lists, footnotes, and embedded HTML
- Embedded HTML is sanitized with DOMPurify
- Render `mermaid` code fences as diagrams, including print, PDF, and Word output
- Browser-native printing for printers and PDF output
- A4-oriented print CSS
- The print page, including margins, remains white even with background graphics enabled.
- One-click **Word (.docx)** export generated entirely in the browser
- Headings, paragraphs, lists, and tables are emitted as native Word document structures
- Japanese / English UI
- Collapse the top toolbar to the title/current-file row for a larger reading area on mobile
- Dark theme only
- Configurable document font, size, weight, and line spacing
- Optional **Japanese compatibility** layer for Japanese/CJK Markdown delimiter edge cases
- Typography settings persist in localStorage
- Relative local images can be resolved with **Open Folder**
- No installation is required for normal browser use
- The GitHub Pages edition can be installed as a PWA; when the current environment is installable, an **Install app** button appears automatically in the initial pane
- The installed PWA can be registered to open Markdown files from Windows Explorer (Chrome / Edge)

## Usage

### Opening multiple documents

On Windows, the installed standard edition requests a separate app window for each Markdown file opened from Explorer in supporting browsers. Arrange the windows side by side to compare documents. Files delivered together to one window open in separate tabs.

In both editions, use **Open Markdown**, Ctrl+O or drag and drop to add files. If you select several at once, the first is displayed.

- Tabs appear above the document when you open a second file. Select a name to switch tabs or × to close one. Numbers distinguish files with the same name.
- When a tab name has focus, use the left and right arrows to switch, Home / End to reach the first or last tab, and Delete to close the selected tab.
- Each tab keeps its reading position and image folder. Print and Word export use only the active document.
- Tabs and document contents stay in the current window. Reloading or closing it clears the tabs. Original files are unchanged.

### Standard edition

Open the repository-root `index.html` in Chrome or Edge.

1. Drag and drop a `.md` file, or select one with **Open Markdown**.
2. Adjust font, size, weight, and line spacing if needed.
3. If the document contains relative local images, select the document root with **Open Folder**.
4. Click **Print** to use the browser's print dialog.
5. Click **Word (.docx)** to generate an editable Word file using the Markdown file's base name.

The standard edition loads pinned JavaScript dependencies from jsDelivr at runtime. Browser caching may reduce subsequent requests, but offline operation is not guaranteed.

### Fully offline edition

`offline/index.html` is a self-contained edition with all required JavaScript libraries embedded into the HTML file.

Users can extract `markdown-print-viewer-v1.8.0-offline.zip` and open the included, already-built `index.html`. No build is required to use it.

To rebuild, run `BUILD_RELEASE.cmd` on Windows while connected. It downloads and SHA-256 verifies the pinned dependencies, embeds the supplied complete notices and source links, and creates `offline/index.html`. It also creates the standard and offline ZIPs plus `SHA256SUMS.txt` under `dist/`. The standard ZIP includes the offline template and build files.

The generated `offline/index.html` contains no external JavaScript references and can render, print, and export Word files without a network connection. It is fine to commit the generated file to GitHub.

## Installation and uninstallation

Installation is not required for ordinary browser use. Installing the GitHub Pages edition as a PWA gives Windows a standalone app entry and enables `.md` file association/double-click opening. On Android, installation adds Markdown Print Viewer to the home screen/app launcher.

See **[INSTALL_GUIDE_EN.md](INSTALL_GUIDE_EN.md)** for detailed Windows Edge / Chrome and Android Chrome instructions, including file association, uninstalling, app-data removal, and update notes.

### Quick Windows setup

1. Open the GitHub Pages edition in Chrome or Edge. If the initial pane shows **Install app**, select it and follow the browser-native install prompt. If it is not shown, use the browser menu to install the PWA.
2. In Windows Explorer, right-click an `.md` file, choose **Open with**, and select **Markdown Print Viewer**. Make it the default if desired.
3. After that, double-clicking an `.md` file launches the installed PWA and opens the file automatically.

For removal, use `edge://apps` for an Edge-installed PWA or the app menu / `chrome://apps` for a Chrome-installed PWA. On Android, uninstall it from **Settings → Apps → Markdown Print Viewer**.

If Markdown Print Viewer does not appear in Windows Open with after a manifest/file-handler update, uninstalling and reinstalling the PWA once can refresh the OS-level registration.

The PWA receives OS-launched files through the File Handling API / `launchQueue`; the application does not upload Markdown contents to its own server. Its Service Worker caches the app shell and pinned runtime dependencies so the installed PWA can start offline after a successful initial load.

## Word (.docx) export

Word export does not invoke Pandoc or Microsoft Word. The app uses `docx.js` to generate OOXML `.docx` files directly in the browser. Markdown content and local images are not sent to a conversion service.

The main mappings are:

- `#` through `######` → Word Heading 1 through Heading 6
- normal text → native Word paragraphs
- bold, italics, and strikethrough
- ordered and unordered lists, including nesting
- blockquotes
- inline code and code blocks
- external hyperlinks
- horizontal rules
- Markdown tables → native Word tables
- task lists → list items containing `☒` / `☐`
- images → embedded PNG content when browser access permits it

The selected document font and size are also used for Word export. Word does not expose the same continuous font-weight model as CSS, so values such as `Medium (500)` may not match the on-screen rendering exactly.

### Word conversion limitations

The feature is intentionally one-way: Markdown → DOCX. DOCX → Markdown round-tripping is not a goal.

Footnotes are currently exported as the rendered footnote reference plus the rendered footnote list at the end, rather than as native Word footnote objects. Arbitrary embedded HTML, `details`, and nonstandard Markdown extensions may be flattened to the closest editable Word representation. Mermaid diagrams are embedded as PNG images, not editable Word shapes. Custom math syntaxes are not converted into dedicated Word objects.

## Mermaid diagrams

Use `mermaid` as the fenced code block language to render a diagram automatically:

````markdown
```mermaid
flowchart LR
  A[Open Markdown] --> B{Review}
  B --> C[Print / PDF]
  B --> D[Word export]
```
````

See [examples/mermaid.md](examples/mermaid.md) for flowchart, sequence, state, pie, class, and ER diagrams.

- Diagrams use light colors on the white document page and SVG images in the viewer and print/PDF output. Large diagrams scale to fit the page.
- The document **Size** control (9–12 pt) also scales diagram text. At 12 pt diagrams retain their original size; 10.5 pt uses 87.5%, and 9 pt uses 75%. Scaling text, boxes and arrows together preserves the layout. The scale applies after fitting to the available width, so wide diagrams respond too, without rerendering.
- The same scale applies to screen, print/PDF and Word's embedded PNG images. Diagram font family, weight and line spacing retain Mermaid's settings. Ordinary images do not follow the document size.
- Print and Word buttons remain disabled during rendering. Invalid diagrams or library-loading failures retain the original code with a message; other diagrams and document content still render.
- The standard edition loads pinned Mermaid 12.3.0 from jsDelivr on the first diagram. The PWA Service Worker also attempts to precache it. The fully offline edition embeds the same library.
- Strict security and isolated SVG images disable diagram click actions, HTML labels, external images, and external icon packs. Diagram types requiring additional libraries and math rendering are not guaranteed.
- Viewer settings take precedence over diagram theme, HTML, and security overrides. Each diagram is limited to 50,000 characters and 500 edges. The original Markdown file is never modified.

## Local images and folder access

A browser cannot automatically read neighboring local files merely because a Markdown file was dropped. To resolve a reference such as:

```markdown
![diagram](images/diagram.png)
```

use **Open Folder** and select the relevant document folder. The app then receives browser-local `File` references and creates Blob URLs only for images needed by the document. Resolved images are also embedded into the generated DOCX file.

Chrome / Edge may display wording similar to “Upload N files to this site?” when selecting a folder. This is generic browser wording for `<input webkitdirectory>`. Markdown Print Viewer contains no code that uploads the selected Markdown, images, or other folder files to a server.

Images referenced by an `https://...` URL naturally require network access. To embed a remote image into DOCX, the image server must also allow the browser to read the image data. If embedding fails, the generated Word document keeps an image placeholder/alt text instead.

## Network behavior

The standard edition's own network access is limited to loading its Markdown renderer, Mermaid renderer, sanitizer, and Word-generation JavaScript dependencies from jsDelivr. The application contains no upload path for user-selected Markdown files, images, or folder contents.

The fully offline edition needs no network connection for the application itself, unless the Markdown document explicitly references external resources.

## Supported Markdown features

The renderer is based on `markdown-it` and supports, among other features:

- headings and paragraphs
- emphasis, strong emphasis, strikethrough
- ordered and unordered lists
- blockquotes
- inline code and fenced code blocks
- links and autolinks
- images
- tables
- task lists
- footnotes
- embedded HTML (after sanitization)

Markdown does not define page typography, so font choices, margins, line spacing, and heading spacing are Markdown Print Viewer's presentation rules rather than part of the Markdown specification.


## Japanese compatibility

The **Japanese compatibility** checkbox is an opt-in compatibility layer for Japanese/CJK-specific Markdown edge cases. It is OFF by default and the choice is stored in `localStorage`. The core markdown-it configuration remains unchanged.

The current version includes a compatibility fix for cases where a bold span ends in punctuation or a symbol (including ASCII characters such as `%`, `)`, or `!`) and Japanese text continues immediately without a space. For example:

```markdown
第二は**因果的な根拠づけ（grounding）**です。
```

It also correctly handles adjacent emphasis such as:

```markdown
**特権（privilege）**と**権威（authority）**
```

The same compatibility rule also covers ASCII/Unicode punctuation and symbols at the end of an emphasized span when Japanese text follows immediately, for example:

```markdown
**171 emotion concepts ... 0%**を一次資料で確認しました。
```

Instead of reinterpreting leftover text after rendering, the compatibility layer temporarily annotates the intended closing delimiter before markdown-it parses the document. This prevents adjacent `**...**` or `__...__` spans from being paired across the conjunction. Fenced code and inline code are excluded, and the original Markdown source is never modified. Word export uses the same rendered structure, so the correction is reflected in `.docx` output as well.

Future Japanese/CJK-specific fixes can be added to this compatibility layer without changing the core parser.

## Line spacing

The **Line** control switches document body line spacing among three presets. The setting is stored in localStorage.

- **Narrow**: screen 1.34 / print 1.32
- **Standard**: screen 1.48 / print 1.45 (the default used through v1.4.0)
- **Wide**: screen 1.64 / print 1.60

Elements with their own explicit line-height, such as headings and code blocks, keep their dedicated styling.

## Fonts

Available presets:

- Standard
- Meiryo
- Yu Gothic
- BIZ UDPGothic
- Yu Mincho
- BIZ UDPMincho

If a font is not installed on the OS, a fallback font is used. Word export sets ASCII and East Asian fonts according to the selected preset.

## Browser target

Google Chrome and Microsoft Edge on Windows are the primary targets. A Chromium-based browser is recommended because folder selection uses `webkitdirectory`.

## Repository layout

```text
.
├─ index.html                 standard edition / PWA entry
├─ manifest.webmanifest       PWA manifest and Markdown file handlers
├─ service-worker.js          PWA cache / offline startup
├─ icons/                     PWA icons
├─ offline/
│  ├─ index.html              Fully offline edition (generated by BUILD_RELEASE.cmd)
│  ├─ index.template.html     Offline source template
│  ├─ BUILD_OFFLINE.cmd
│  └─ build_offline.ps1
├─ examples/                  Test/sample document
├─ BUILD_RELEASE.cmd
├─ README.md
├─ README_EN.md
├─ INSTALL_GUIDE.md
├─ INSTALL_GUIDE_EN.md
├─ CHANGELOG.md
├─ THIRD_PARTY_NOTICES.md
└─ LICENSE
```

## Dependencies

- Mermaid 12.3.0
- markdown-it 15.0.1
- markdown-it-task-lists 2.1.1
- markdown-it-footnote 4.0.0
- DOMPurify 3.4.17
- docx 9.7.1

See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## License

Markdown Print Viewer is released under the MIT License. See [LICENSE](LICENSE).

Third-party dependencies remain subject to their respective licenses. Use **Licenses** in the app to read copyright notices, complete license texts and corresponding source links. These are embedded in the standalone offline HTML and remain readable without a connection. Downloading sources requires a connection.

Keep the notice files when redistributing; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md), [full texts](THIRD_PARTY_LICENSES.txt), and [source links](THIRD_PARTY_SOURCES.md). The version and hash inventory is in `licenses/dependencies.json`. When updating libraries, review bundled components and corresponding sources again before updating the notices and hashes. The build rejects mismatched dependencies or notice documents.
