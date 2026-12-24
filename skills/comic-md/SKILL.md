---
name: comic-md
description: Turn a story idea into lettered comic pages. Write a Markdown comic script (pages, panels, captions, dialogue, thought balloons, sound effects), then render print-ready pages with panel grids, speech balloons and five themes (golden age, manga, indie pastel, noir, kids cartoon), or a four-panel strip. Use when the user wants a comic, a comic strip, a manga page, a storyboard-style how-to comic, or a lettering script.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/comic-md/
  repository: https://github.com/isatimur/comic-md
---

# comic-md

Turn the user's story into comic pages. You write a Markdown script. The engine draws the panels, places balloons with tails, and keeps all lettering inside its panel. The output is one HTML file the user opens and prints, or saves as PDF. This is for comics, not film boards: use pages, panels and balloons.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/comic-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md. In a clone of the repository, `node cli/comic-md.mjs` runs the same engine. Below, `ENGINE` stands for the full path to `scripts/comic-md.mjs`.

## Rules

- **Original characters only.** Invent the cast. Do not imitate an existing comic, its characters or its logos.
- **Keep the user's words.** If the user gave dialogue, letter it as given. Fix only spelling.
- **Keep it short.** A balloon holds one or two short sentences. Split long speech across balloons or panels.
- **Write for the art you have.** The engine draws the cast and one of 14 scenes, and no other objects. Carry the story with characters, talk and sound effects. When an object must be seen, give that panel an `Image:` file, or tell the user it will not appear. Do not edit the rendered HTML to add art.
- **Keep the user's files.** Do not overwrite their scripts or art.
- Write in the user's language. Set `lang` so Arabic and Hebrew text reads right to left.

## Workflow

### 1. Collect the idea

Ask in one message for what is missing: the story or topic, how many pages (or a four-panel strip), the characters, the tone. If the user says "no questions", take the defaults (theme `pastel`, paper `a4`, one page of six panels) and say so.

### 2. Write the script

Write `story.md`. The full format is in [references/script-format.md](references/script-format.md). A short one:

```markdown
---
title: The Case of the Missing Stapler
theme: noir
cast: Biscuit = cat, Dana = person
---
## Page 1

### Panel 1 [wide]
Scene: office (night)
Caption: Tuesday. 6:02 p.m.

### Panel 2
Dana (left): Has anyone seen my stapler?
Biscuit (right, thought): It was a good stapler.
SFX: THUD
```

Tips: add `mode: strip` for four-panel strips; `read: rtl` with theme `manga` for right-to-left pages; `cover: true` for a cover. Every speaker also gets a silhouette; name the kind in `cast`.

### 3. Validate

```bash
node "ENGINE" validate story.md
```

Fix every error. Read the warnings: "crowded" means a panel holds too much text; split it or give it `[wide]`, `[tall]` or `[big]`.

### 4. Show the themes

Skip this when the user named a theme. Otherwise show the first page in every theme and let the user pick. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview story.md --out story-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

### 5. Render

```bash
node "ENGINE" render story.md --theme noir --paper a4 --out story.html
```

Paper is `a4`, `letter` or `comic` (US comic book size). Open `story.html`. To print: margins "None", "Background graphics" on, scale 100%. `node "ENGINE" pdf story.html` writes a PDF when Playwright is installed.

### 6. Lettering script (when asked)

```bash
node "ENGINE" script story.md --out lettering.txt
```

This writes numbered balloons, page by page, for a human artist or letterer.

## Report back

Tell the user the output path, the theme, the paper, the page count, and any warnings. Keep it short.

## Troubleshooting

- **"crowded" warning.** Too much lettering for the panel. Cut words or enlarge the panel.
- **A panel shows a flat scene.** That is the placeholder art. Name a `Scene:` or add `Image: art/panel1.png` next to the script.
- **Fonts look plain offline.** Themes load Google Fonts. `--no-webfonts` skips them on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.

## Related skills

When the job grows past comic-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/comic-md.

- `storyboard-md`, when the script is for film, not print: `/plugin install storyboard-md@artifacts`
- `zine-md`, when the comic prints as a folded zine: `/plugin install zine-md@artifacts`
- `bookcover-md`, when the comic needs a book cover: `/plugin install bookcover-md@artifacts`
