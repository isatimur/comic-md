# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.1] - 2026-12-25

### Documentation

- The README opens with a video of a real run: one sentence, the script the agent writes, and the result.

### Fixed

- Sound effects stay off the characters' faces. In a tight panel they take the spot that covers a face the least.

### Changed

- The skill tells the agent that the engine draws the cast and a scene, but no other objects, so stories fit the art.

## [0.1.0] - 2026-12-04

First release.

### Added

- Agent skill `comic-md` for Claude Code, Cursor, Codex and other agents. The skill collects the idea, writes a Markdown script, validates it, shows theme previews and renders the pages.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `script`, `pdf`, `themes` and `scenes`.
- Markdown comic script format: pages, panels with size tags, captions, dialogue, thought, shout and whisper balloons, off-panel speakers, sound effects, scenes and panel images. The same data works as JSON.
- Panel grids of 1 to 6 panels with wide, tall, big and splash spans, and a four-panel strip mode on landscape sheets.
- Lettering that keeps every balloon, tail, caption and sound effect inside its panel, checked by tests and by `npm run print-check`.
- Placeholder art: 14 flat-colour scenes and 6 character silhouettes, so no panel is empty.
- Five themes: `goldenage`, `manga`, `pastel`, `noir` and `cartoon`. Right-to-left reading order for manga.
- A lettering script export for human artists.
- Print-ready HTML for A4, US Letter and US comic book size. All user text is escaped.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/comic-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/comic-md/releases/tag/v0.1.0
