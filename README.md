# Clipart Prompt Studio

**Create better AI clipart prompts in seconds.**

A free, browser-based prompt generator for Etsy sellers, digital artists, printable creators and sticker designers. Build detailed prompts with curated creative options, discover fresh ideas, and generate visually distinct variations — without an account, API key or complicated setup.

![Version](https://img.shields.io/badge/version-3.4-8B7CFF)
![JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-F7DF1E?logo=javascript&logoColor=black)
![Hosting](https://img.shields.io/badge/hosting-static-22A06B)

**[Launch Live Demo](https://mydomain.com/clipart-prompt-generator)** — Try the free Clipart Prompt Studio directly in your browser.

> Clipart Prompt Studio generates **text prompts**, not images. Its local, rule-based engine helps you describe artwork for use with your preferred AI image generator.

## Features

| Feature | What it does |
| --- | --- |
| Creative selectors | Browse 287 curated options across seven searchable, multi-select categories. |
| Live prompt builder | Generate an editable prompt as you select attributes. |
| Inspire Me | Discover compatible combinations from a pool of 2,754 configurations, avoiding repeats until the pool is exhausted when storage is available. |
| Smart Optimization | Automatically adds context-aware exclusions for common image-generation problems. Manual and disabled modes are available. |
| Creative variations | Generate 3, 5, 10 or 20 variations with distinct visual directions while retaining explicit selections. |
| Presets | Start with ten built-in presets or save your own reusable configurations. |
| Clipart output controls | Transparent background, isolated subject and printable PNG instructions are selected by default for new workspaces. |
| Favorites and history | Save, search, edit, restore and export prompts; retain up to 20 distinct history entries. |
| Export tools | Copy optimized prompts, copy main or negative prompts separately, and download TXT or PDF files. |
| Backup and restore | Export workspace data as JSON and restore validated backups with confirmation. |
| Responsive interface | Dark and light themes, accessible native controls and highlighted expanded sections. |
| Clipboard fallback | Provides a manual-copy panel when automatic clipboard access is unavailable. |

## Quick start

1. Open `index.html` in a modern browser, or open the [live demo](https://mydomain.com/clipart-prompt-generator).
2. Select a **Main Design** and any other creative attributes, or click **Inspire Me** for instant inspiration.
3. Review and optionally edit your generated prompt.
4. Click **Copy Optimized Prompt** and paste it into your preferred image-generation tool.
5. Expand **Variations & Batch** to explore alternative creative directions.

The application does not require every category to be filled. Choose only the attributes that matter to your artwork.

### Creative categories

- **Main Design** — animals, flowers, characters, seasonal subjects and more.
- **Art Style** — watercolor, gouache, pencil, vintage illustration and other mediums.
- **Cute Details** — accessories, decorative elements and expressive features.
- **Pose / Placement** — subject positioning and actions.
- **Color Combination** — individual colors and coordinated palettes.
- **Layout** — framing and composition.
- **Quality Style** — edges, textures, rendering and resolution instructions.

### Example prompt

> Create clipart featuring bunnies, using watercolor illustration, with neck ribbons and a cotton candy pink palette. Use a single-subject composition with clean edges and high resolution. Present the artwork as an isolated subject on a transparent background, suitable for printable PNG clipart.
>
> Avoid: blurry details, low resolution, watermarks, unwanted text, extra limbs and distorted anatomy.

*Illustrative example; exact wording and exclusions depend on the configuration.*

## Run locally

No build system, backend, database or runtime package installation is required.

Download or clone this repository and open its root directory in a terminal:

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit [http://127.0.0.1:8000/](http://127.0.0.1:8000/) in your browser. On Windows, use `py -m http.server 8000` if necessary. Press `Ctrl+C` to stop the server.

Opening `index.html` directly also works in compatible browsers, although local-file permissions may restrict clipboard access or persistence.

## Deployment

### GitHub Pages

1. Place the project files in the repository root, including `.nojekyll`.
2. Open **Settings → Pages** in the repository.
3. Select **Deploy from a branch**, choose `main` and `/ (root)`, then save.
4. Open the published URL and test copying, exports and storage.

### Static hosting alongside WordPress

Upload the application assets into a dedicated directory such as `public_html/clipart-prompt-generator/`. Keep the relative asset paths intact and enable HTTPS. No WordPress plugin or theme modification is necessary.

Do not overwrite WordPress root files. Development tests and QA documentation are not required in the public hosting directory. Retain applicable license and attribution notices.

For deployment-specific canonical URLs, social metadata, sitemap and indexing guidance, see [SEO-GUIDE.md](SEO-GUIDE.md).

## Project structure

```text
.
├── index.html          # Application markup and SEO metadata
├── styles.css          # Themes, components and responsive layouts
├── data.js             # Creative catalog, presets and option aliases
├── engine.js           # Prompt generation, inspiration and validation
├── app.js              # Workspace state, interactions and persistence
├── pdf.js              # Local PDF generation
├── embed.js            # Optional embedding support
├── logo.svg            # Application logo
├── favicon.svg         # Browser icon
├── artistly-logo.png   # Optional recommended-tool branding
├── tests/              # Regression and browser test scripts
├── SEO-GUIDE.md         # Search and deployment guidance
├── QA-REPORT.md         # Test results and known limitations
├── NOTICE.md            # Source attribution and license information
└── README.md            # Project documentation
```

## Privacy and saved data

Prompts, preferences, favorites, presets and history are stored in your browser using `localStorage`. Prompt generation does not send your input to an external AI API. Data is specific to the browser profile and website origin; it does not synchronize across devices.

Use **Settings → Export JSON backup** before switching browsers, domains or clearing site data. To restore, select **Import JSON backup**, choose a valid backup file and confirm replacement. Backups are plain text and may include private creative instructions. Inspiration tracking is stored separately and is not included in the JSON backup.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl / Cmd + Enter` | Regenerate the prompt |
| `Alt + Shift + C` | Copy the prompt when focus is outside a text field |
| `Tab` | Navigate controls |
| `Enter / Space` | Activate focused buttons and disclosures |

## Testing

Run the following from the project root with Node.js and Python installed:

```bash
node tests/engine.test.cjs
node tests/clipboard.test.cjs
node tests/dom_smoke.test.cjs
node tests/pdf.test.cjs
python3 tests/static_test.py
```

Browser suites are available in `tests/browser_test.py` and `tests/browser_layout_inline.py` and require Playwright and Chromium. See [QA-REPORT.md](QA-REPORT.md) for prerequisites, previously executed checks and outstanding live-browser verification. Physical Safari/iPad and deployment-specific behavior should be tested before release.

## Troubleshooting

| Problem | Solution |
| --- | --- |
| Prompt stops updating | Manual editing protects your text. Use Regenerate to rebuild it from selections. |
| Copy button cannot access clipboard | Use the manual-copy panel, or download TXT. Test on HTTPS. |
| PDF export is restricted | Use Print / Save as PDF or TXT export. |
| Saved prompts are missing | Check the browser profile and domain, or restore a JSON backup. |
| Backup is rejected | Use a complete supported JSON backup under 10 MB. |
| Old interface appears | Refresh the browser cache and ensure all application assets were updated together. |

## Customization and contributions

The project uses HTML, CSS and Vanilla JavaScript. Edit `data.js` to add unique creative options or presets, `styles.css` to adjust the visual theme, and `engine.js` to refine prompt generation. Run the regression tests after making changes.

Bug reports and feature suggestions are welcome through the repository's Issues tab when enabled. Include your browser, device, steps to reproduce and expected behavior. Avoid sharing private prompts or backup files.

## Recommended artwork tool

The application includes an optional Artistly AI recommendation. The affiliate link may earn the publisher a commission at no extra cost to the visitor. Feature availability varies by plan. Clipart Prompt Studio does not require an Artistly account or integrate its API.

## Limitations

- Prompt generation is rule-based rather than powered by a generative AI model.
- Actual image quality, transparency, resolution, format and commercial-use permissions depend on the external image tool and its terms.
- Distinct prompts do not guarantee distinct artwork.
- Browser permissions may affect copying, downloads and persistence.

## Attribution and license

Clipart Prompt Studio is an independently maintained adaptation of an existing prompt generator. See [NOTICE.md](NOTICE.md) for original source attribution and licensing details. The upstream project declares MIT licensing, but its authoritative license file and copyright notice were not supplied. Confirm redistribution permission and obtain the required notices before public distribution.

This project is not affiliated with or endorsed by Etsy or Artistly. Third-party names and logos belong to their respective owners.

---

**Build your next creative idea, one prompt at a time.**
