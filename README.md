# Backyard Bullpens website
Static site for GitHub Pages plus a Supabase database.
- `index.html` login, invites, data import, backup
- `app.html` the full BYB app (report generator, history, leaderboards, protocols, eye training, power)
- `byb-shim.js` connects the app to Supabase
- `config.js` your Supabase URL and publishable key
- `supabase/schema.sql` database and access rules; `supabase/tests` the rule tests
Start with UPGRADE.md if the first version is already running, otherwise SETUP.md.
