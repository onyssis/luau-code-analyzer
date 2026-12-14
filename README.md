![Luau Code Analyzer. Offline syntax and type checks for Luau.](banner.png)

Check a Luau script in your browser, even offline. The app runs the [Luau 0.750 checker](https://github.com/luau-lang/luau/releases/tag/0.750) in a worker. Your script is never executed or sent to a server.

[**Download the offline app**](https://github.com/onyssis/luau-code-analyzer/releases/latest/download/Luau-Code-Analyzer.html) · [Releases](https://github.com/onyssis/luau-code-analyzer/releases) · [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

![Editor with a quest reward example](preview.png)

## Quick start

Download the HTML file above and open it in a modern desktop browser. Use **Open file** or paste code into the editor. Click any diagnostic to select the affected line. Press Ctrl+Enter or Cmd+Enter to check manually. The Save button saves a new UTF-8 copy. Export JSON saves a JSON report.

Try changing the example's level from "5" to 5. The type error disappears. Add --!strict on the first line of your own script for more type checking.

The line overview marks findings by position across the file. Results appear in batches of 60. Export includes all findings, regardless of the active filter. The elapsed time includes worker startup on the first analysis. Subsequent checks reuse the loaded engine unless interrupted.

## Scope

- Single UTF-8 files up to 300,000 characters. Analysis stops after 12 seconds.
- Standalone Luau syntax and type errors. Roblox globals, Studio types and dependencies in other files are unavailable and can trigger unknown-name errors.
- Optional review via severity filters. Unused local and print hints are approximate text checks. They skip scripts containing backticks or backslash-z escapes and can miss shadowed variables. Highlighting uses a Lua grammar with extra Luau tokens.
- The editor keeps changes in memory. Save before leaving. Files opened in one tab share undo history.

## Build and test

Use Node.js 24 with npm. The official Luau.Web.js is vendored as luau.js and verified by SHA-256 during the build. Keep its original line endings.

~~~sh
npm ci
npm run build
npx playwright-core install chromium --only-shell
npm test
~~~

The build creates the self-contained **Luau Code Analyzer.html** file. index.html is a template. Tests run in Chromium and regenerate preview.png.

## Contributing

For a checker bug, include the smallest reproducible script, expected result, browser version and observed message. Remove private code. Add a regression case to test.mjs with fixes.

MIT license for this project. Luau retains its own MIT notice in LUAU-LICENSE.txt. Third-party notices are embedded in the built HTML.


