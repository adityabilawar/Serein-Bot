# Serein computer-use mapping

| Serein behavior | Job-apply adaptation |
| --- | --- |
| Observe the page and keep element refs (`PageKit.js`) | Load the practice form and read labeled fields by `name`. |
| Fill a field only after the target is judged (`ComputerDriver.fill`) | Fill only fields that have a saved onboarding answer. Missing answers stop the run. |
| Ask before risky steps (`docs/permissions-and-safety.md`) | Review mode, captcha policy, arbitration, and "no AI used" answers hold the application. |
| Screenshot the computer for the person watching | Save a PNG of the practice form and show it on the dashboard. |
| Click and type stay off until granted | Real employer clicks stay off. Only the practice form can be submitted. |
| History stays on the machine | Applicant answers stay in Supabase when configured, otherwise in the local `.data` store. |
