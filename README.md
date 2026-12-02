# Backyard Bullpens website

Static site for GitHub Pages plus a Supabase database. See SETUP.md to get it running.

- `index.html` is the whole site (login, athletes, profiles, add your numbers).
- `config.js` holds the Supabase project URL and public anon key.
- `supabase/schema.sql` creates the tables and the access rules.
- `supabase/tests/` proves the access rules (`rls_test.py`, against Postgres) and the pages (`ui_test.js`, Playwright).
