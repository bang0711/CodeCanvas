# CodeCanvas

A lightweight, VS Code-style code editor built with **Tauri 2** (Rust) + **React/Vite** — small binary, low memory, native performance. Visual identity: the "Islands Dark" floating-panel look.

## Features

- **Editor** — CodeMirror 6 with syntax highlighting, multiple tabs (scroll or wrap), optional minimap, smooth caret + typing, editor right-click actions (cut/copy/paste/select-all), reveal-in-tree, go-to-line. Open files **auto-reload when changed externally** (e.g. edited in another IDE); unsaved edits are preserved.
- **File explorer** — real filesystem tree with live watching, Material file/folder icons, full context menu (new/cut/copy/paste/rename/delete), collapsible search results.
- **Custom folder picker** — in-app (not the OS dialog); browse drives/home, filter, open a folder or a file.
- **Integrated terminal** — real PTY (ConPTY on Windows, openpty elsewhere) via xterm.js, opens at the project root (Ctrl+J), with multiple sessions (tabbed).
- **Extensions marketplace** — powered by [Open VSX](https://open-vsx.org). Search, install/uninstall, enable/disable, detail pages (README) as editor tabs. Applies declarative contributions:
  - **Color themes** (recolor the whole app + editor, live)
  - **TextMate grammars** (syntax highlighting via `vscode-textmate` + oniguruma), including **injection/embedded grammars** (highlight fenced code in Markdown, CSS/JS in HTML)
  - **Language configuration** (`language-configuration.json`) — per-language comment toggle (Ctrl+/), auto-closing/surrounding brackets, folding markers
  - **Snippets** (into autocomplete)
  - **Icon themes** (SVG and icon-font)

  > Note: extension-provided **formatters, language servers, and commands** run their own JavaScript in a VS Code extension host, which CodeCanvas does not have — only the declarative contributions above are applied. Formatting is handled by bundled Prettier (below).
- **Settings** — font size, tab size, word wrap, line numbers, smooth caret/typing, **auto save** (+ delay), **format on save** with **Prettier**, color/icon theme, sidebar side, wrap tabs, and **check for updates**.
- **Formatting** — Prettier (js/ts/jsx/tsx/mjs/cjs, json/json5, css/scss/less, html/vue, markdown/mdx, yaml, graphql). SQL/PHP/etc. need extra Prettier plugin deps — ask to add them.
- **In-app updates** — Tauri updater checks GitHub releases and self-updates.
- Cross-platform: Windows, macOS, Linux.

## Prerequisites

- [Bun](https://bun.sh) (used for **all** package/run commands)
- [Rust](https://rustup.rs) toolchain
- Platform WebView deps (Linux: `libwebkit2gtk-4.1-dev`, etc.)

## Development

```bash
bun install
bun dev          # vite + tauri dev, concurrently
```

## Testing

```bash
bun run test         # vitest, one shot
bun run test:watch   # watch mode
```

Unit tests cover the pure logic (extension contributions, theme token matching, icon resolution, formatter). Add a test with each feature — this is the project convention.

## Build

```bash
bun run build    # tsc + vite build, then `tauri build`, then copy artifacts to release/
```

Installers land in `release/`.

## Releasing a new version

1. Bump the version everywhere at once:
   ```bash
   bun run update-version 2.0.0   # updates package.json, tauri.conf.json, Cargo.toml
   ```
2. Commit and tag:
   ```bash
   git commit -am "release v2.0.0"
   git tag v2.0.0 && git push origin v2.0.0
   ```
3. The tag triggers `.github/workflows/release.yml`, which runs tests and builds signed installers + updater artifacts for all three OSes, publishing a draft GitHub release.

## In-app updater setup (one-time)

The updater needs a signing keypair. Generate it once:

```bash
bun tauri signer generate -w ~/.tauri/codecanvas.key
```

Then:

- Put the **public** key in `src-tauri/tauri.conf.json` → `plugins.updater.pubkey` (replace `REPLACE_WITH_TAURI_SIGNING_PUBLIC_KEY`).
- Point `plugins.updater.endpoints` at your repo's `releases/latest/download/latest.json`.
- Add the **private** key + password as GitHub repo secrets: `TAURI_SIGNING_PRIVATE_KEY` and `TAURI_SIGNING_PRIVATE_KEY_PASSWORD`.

After that, Settings → Updates → **Check for Updates** will find and install new releases.

## Stack

Tauri 2 · Rust (portable-pty, notify, reqwest, zip) · React 19 · Vite · TypeScript · CodeMirror 6 · xterm.js · zustand · Tailwind v4 + shadcn/ui · Remix Icon · vscode-textmate · Prettier.
