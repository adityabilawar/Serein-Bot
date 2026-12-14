# Background applier

Serein-Bot is a macOS 14+ personal assistant. Its computer-use path observes a page, fills fields, clicks, and captures the screen (`Sources/Serein/ComputerDriver.swift`, `Sources/Serein/PageKit.js`, `Sources/Serein/Browser.swift`).

This directory is the web-app adaptation of that loop:

- `../lib/applier.ts` opens the job `apply_url`, observes the form, fills only confirmed onboarding answers, and submits when automatic mode or an approval allows it.
- A login, captcha, or unconfirmed required answer stops the run and marks the job needs attention.
- Submitted is recorded only after a confirmation is seen.
- Local practice and fixture pages can be submitted. Real employer hosts are filled, then held, unless `ALLOW_REAL_APPLICATIONS=true`.
- The dashboard computer-use panel shows the latest screenshot and step log.

See `serein-apply-map.md` for the mapping.
