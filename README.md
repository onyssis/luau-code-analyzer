[![Luau Code Analyzer • Luau Refactor agent skill](refactor.png)](https://github.com/onyssis/luau-refactor)

**[Download Luau Refactor](https://github.com/onyssis/luau-refactor/releases/latest/download/luau-refactor.zip)** · [Install in Codex](https://github.com/onyssis/luau-refactor#install) · [Skill repository](https://github.com/onyssis/luau-refactor) · [Offline app](https://github.com/onyssis/luau-code-analyzer/releases/latest/download/Luau-Code-Analyzer.html)

~~~text
$luau-refactor src/Inventory.luau
Fix type errors, review repeated work and verify the changes.
~~~

# Luau Code Analyzer

Check scripts in the browser, scan a folder in the terminal or ask your agent to edit a module. All three use the same [Luau 0.750](https://github.com/luau-lang/luau/releases/tag/0.750) checker.

[**Download the app**](https://github.com/onyssis/luau-code-analyzer/releases/latest/download/Luau-Code-Analyzer.html) · [Agent skill](#agent-skill) · [Terminal guide](#terminal) · [Release notes](https://github.com/onyssis/luau-code-analyzer/releases)

![Black editor showing a quest reward script and three clickable diagnostics](preview.png)

## Try the browser app

Open the downloaded HTML file in a desktop browser. In the example, click the error on line 26. Change `level = "5"` to `level = 5`. The error disappears while the other findings stay visible.

Use **Open file** for your own script. **Ctrl+Enter** or **Cmd+Enter** runs a manual check. **Save** downloads a copy. **Export JSON** includes every diagnostic, even when a filter is active.

## Agent skill

[Download luau-refactor.zip](https://github.com/onyssis/luau-refactor/releases/latest/download/luau-refactor.zip) and extract the entire `luau-refactor` folder into your agent's skills directory. For Codex the default is `~/.codex/skills/`. Use Node.js 22 or newer. Open a new session and try this request.

> Use $luau-refactor on src/Inventory.luau. Preserve the public API, fix type errors, check for repeated work in loops and test the result. Show what changed.

The agent records a baseline, reviews callers and edits the requested code. It checks the changes against the baseline and runs relevant tests when available. The bundled checker itself only reads files. Your agent handles editing and may send code to its model provider.

[Read the skill instructions](skills/luau-refactor/SKILL.md) · [Inspect the runner](skills/luau-refactor/scripts/analyze.cjs)

![Strict mode reports one error for a string assigned to a numeric level and zero after the value becomes a number.](comparison.png)

## Terminal

From the repository root, replace `src` with your file or directory. The headless checker needs no browser or npm packages.

~~~sh
node skills/luau-refactor/scripts/analyze.cjs src > before.json
# Edit your scripts, then compare the same files.
node skills/luau-refactor/scripts/analyze.cjs --compare before.json src
~~~

| Exit code | Meaning |
| --- | --- |
| 0 | No checker errors. Hints may remain. |
| 1 | Checker errors found. The JSON report is valid. |
| 2 | Incomplete scan. Check the error message before comparing. |

A comparison lists added and resolved diagnostics. It counts repeated messages separately and ignores line movement. Keep the working directory and file set unchanged between scans. Scan new files separately.

## Limits

- Each file is checked independently, up to 300,000 characters and 12 seconds per check. Use UTF-8 text. Directory scans skip symlinks, `.git`, `node_modules`, `vendor`, `.venv`, `Packages` and `_Index`.
- Standalone Luau cannot resolve Roblox Studio globals and cross-file types. Confirm environment-specific findings in Studio or your project tools.
- Unused locals and print calls are heuristic hints. They can miss shadowing and skip scripts with backticks or backslash-z escapes.
- The app keeps edits in memory. Files opened in one tab share undo history. Save before closing. Review reports for private snippets before sharing.

## Build and test

Use Node.js 24 and npm for the browser build. The build verifies the SHA-256 digest of the vendored engine in `luau.js`.

~~~sh
npm ci
npm run build
npx playwright-core install chromium --only-shell
npm test
~~~

The build creates **Luau Code Analyzer.html**. The browser tests regenerate the screenshots. Run `node test-headless.mjs` for the CLI tests alone. To assemble a standalone skill, run `node package-skill.mjs` with a fresh output directory. The default destination is `dist/luau-refactor`.

## Project

[Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE) · [Luau license](LUAU-LICENSE.txt)

For a bug report, include a minimal script, the expected result and the analyzer version. Remove private data first.

