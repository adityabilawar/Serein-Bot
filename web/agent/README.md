# Background applier

Serein-Bot is a macOS 14+ personal assistant. Its computer-use path observes a page, fills fields, clicks, and captures the screen (`Sources/Serein/ComputerDriver.swift`, `Sources/Serein/PageKit.js`, `Sources/Serein/Browser.swift`).

This directory is the web-app adaptation of that loop:

- `../lib/applier.ts` runs the same observe → fill → review → submit sequence against the local practice form at `/practice/apply`.
- Employer URLs are refused. `ALLOW_REAL_APPLICATIONS` does not enable live submission in this build.
- The dashboard computer-use panel shows the latest practice screenshot and step log.
- Serein itself cannot run on this Linux host. A later Mac worker can reuse the same profile answers and the same refusal to submit when review is required.

See `serein-apply-map.md` for the mapping.
