# Script format

A script is a Markdown file. The same data can be JSON; the schema is in [../schema.json](../schema.json).

## Front matter

```markdown
---
title: Dumpling Day
credit: Fold your first six
theme: pastel
paper: a4
lang: en
read: ltr
mode: pages
cover: true
cast: Nell = chef, Pip = kid
---
```

| Key | What it does |
| --- | --- |
| `title` | Required. Up to 120 characters. |
| `credit` | A credit line on the cover or strip header. |
| `theme` | `goldenage`, `manga`, `pastel`, `noir` or `cartoon`. Default `pastel`. |
| `paper` | `a4`, `letter` or `comic`. Default `a4`. |
| `lang` | Language tag. `ar` and `he` set text right to left. |
| `read` | `ltr` or `rtl`. `rtl` puts the first panel on the right, as manga. |
| `mode` | `pages` (default) or `strip` (each page entry is one row of panels, on landscape sheets). |
| `cover` | `true` adds a cover page. |
| `cast` | `Name = kind` list. Kinds: `person`, `kid`, `cat`, `robot`, `alien`, `chef`. Unlisted speakers are people. |

## Pages and panels

- `## Page 1` starts a page (or a strip, in strip mode). One to six panels each.
- `### Panel 1 [wide, short]` starts a panel. Size tags: `wide` (two columns), `tall` (two rows), `big` (both), `splash` (the whole page, only panel), `short` (a lower row).
- Panels fill a two-column grid in reading order. Gaps are filled by widening a neighbour.

## Lines inside a panel

| Line | Result |
| --- | --- |
| `Scene: office (night)` | Placeholder scene. See below. `(night)` darkens it. |
| `Art: words` | What the panel shows. Alt text, and listed in the lettering script. |
| `Image: art/one.png` | Your own picture, next to the script. Embedded in the HTML. |
| `Caption: words` or `> words` | A caption box. Before any dialogue it sits at the top; after, at the bottom. |
| `Name: words` | A speech balloon. The tail points at Name's silhouette. |
| `Name (thought): words` | A thought bubble. Also `shout`, `whisper`. |
| `Name (left): words` | Place the speaker `left`, `center` or `right`. `off` means the speaker is outside the panel. |
| `SFX: BOOM` | Sound effect lettering. Tags: `big`, `small`, `left`, `right`, `top`, `bottom`. |
| `Note: words` | A note for the artist. Never drawn; kept in the lettering script. |

A line with no label continues the line above. Use `**bold**` and `*italic*` inside text. Comment lines `<!-- like this -->` are skipped.

## Scenes

`plain`, `sky`, `office`, `kitchen`, `street`, `crosswalk`, `city`, `space`, `cockpit`, `classroom`, `corridor`, `room`, `forest`, `sea`. Run `node "ENGINE" scenes` for the list. With no `Scene:` line, the engine reads the `Art:` words, then falls back to a scene chosen by the theme.

## Limits

Up to 60 pages, 6 panels per page, 12 lines per panel, 240 characters per line. `validate` explains every error with its line number.
