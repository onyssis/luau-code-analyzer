# Contributing

Build and test with the [README instructions](README.md#build-and-test). Open the generated HTML directly in Chromium and try the built-in quest example.

For bugs, share a minimal Luau snippet, expected and observed results, browser version and analyzer version. Remove private source and credentials. See [security reporting](SECURITY.md) for sensitive issues.

Keep a pull request focused on one change. For a diagnostic fix, add a failing example and a valid counterexample to `test.mjs`. For UI changes check desktop and narrow layouts. Avoid committing screenshots regenerated only because the timing changed.

The checker runs in `worker.js`. Keep it offline and never execute user scripts. The build checks the exact hash of the upstream engine. Do not reformat `luau.js`.
