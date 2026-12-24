# comic-md

[![CI](https://github.com/isatimur/comic-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/comic-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/comic-md)](https://github.com/isatimur/comic-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-17181b)](https://isatimur.github.io/comic-md/)

Write a comic script in Markdown and get lettered pages with panels and balloons.

![A 14-second demo: someone asks an agent for a one-page comic about an office cat who steals the stapler, the agent writes story.md, and the engine draws a six-panel cartoon page](site/demo/demo.gif)

A real run, not a mock-up: one sentence in, the agent writes the script, the engine draws and letters the page. [Watch the MP4](site/demo/demo.mp4).

![A one-page sci-fi comic in the golden age theme: halftone dots, a red planet, a robot and an alien in speech balloons](site/shots/theme-goldenage.jpg)

comic-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/comic-md/

## What it does

- Turns a Markdown script into comic pages: a panel grid (1 to 6 panels, wide and tall spans), or a four-panel strip.
- Letters captions, speech, thought, shout and whisper balloons with tails that point at the speaker, and sound effects.
- Keeps every balloon inside its panel. A test and a print check prove it.
- Draws flat-colour scenes and character silhouettes when you have no art yet. Use your own images with one line.
- Ships five themes, each with its own type and look. Manga can read right to left.
- Exports a numbered lettering script for a human artist.
- Escapes all user text. Works with Arabic, Hebrew, Japanese and Cyrillic.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/comic-md
/plugin install comic-md@comic-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/comic-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/comic-md render story.md --theme noir --out story.html
```

## Ask your agent

> Make a four-panel strip about an office cat who steals staplers. Noir style.

The skill will:

1. Ask for the details it does not have yet.
2. Write a Markdown script next to your notes.
3. Validate it and fix every problem it finds.
4. Show the first page in every theme, so you can pick one.
5. Render the pages and open them for you to print.

A script looks like this:

```markdown
### Panel 2
Scene: office (night)
Dana (left): Has anyone seen my stapler?
Biscuit (right, thought): It was a good stapler.
```

## Themes

| | |
| --- | --- |
| ![Golden age](site/shots/theme-goldenage.jpg) **goldenage**: newsprint and halftone | ![Manga](site/shots/theme-manga.jpg) **manga**: ink and screentone |
| ![Pastel](site/shots/theme-pastel.jpg) **pastel**: indie webcomic | ![Noir](site/shots/theme-noir.jpg) **noir**: black page, one red accent |
| ![Cartoon](site/shots/theme-cartoon.jpg) **cartoon**: kids' bold cartoon | |

More in [skills/comic-md/references/themes.md](skills/comic-md/references/themes.md).

## Use the CLI

From a clone, run `node cli/comic-md.mjs <command>`.

```text
comic-md validate <script.md>
comic-md render   <script.md> [--theme goldenage|manga|pastel|noir|cartoon] [--paper a4|letter|comic] [--read ltr|rtl] [--out comic.html]
comic-md preview  <script.md> [--themes a,b,c] [--out previews.html]
comic-md script   <script.md> [--out lettering.txt]
comic-md pdf      <comic.html> [--out comic.pdf]    # only when Playwright is installed
comic-md themes
comic-md scenes
```

The script format is in [skills/comic-md/references/script-format.md](skills/comic-md/references/script-format.md), and the JSON form in [schema/comic-md.schema.json](schema/comic-md.schema.json). The examples in [examples/](examples/) are fictional.

## Develop

```bash
npm test             # engine, lettering, XSS, CLI and repo tests (node --test, no dependencies)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper prints right and keeps lettering in its panel (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.
