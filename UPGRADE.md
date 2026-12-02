# Upgrade the site to the full Backyard Bullpens app

You already have the site, Supabase and a coach login working. These steps put the whole app on it
(reports, history, leaderboards, protocols, eye training, power) and move your data in.
About 10 minutes. Keep `byb-data.json` OFF GitHub: it holds athlete names and injury notes.

## 1. Update the database rules (Supabase)
1. Supabase > **SQL Editor > New query**.
2. Open `supabase/schema.sql` from this folder, copy all of it, paste, press **Run**. You should see "Success".
   (It replaces the first version's small test tables. Your logins and invites stay.)

## 2. Update the website files (GitHub)
1. Open your repository on github.com. Choose **Add file > Upload files**.
2. Drag in these three files from the unzipped folder, replacing the old ones: `index.html`, `app.html`, `byb-shim.js`.
3. Do **not** replace `config.js` (it has your Supabase values). Press **Commit changes**.
4. Wait about a minute, then reload your site (on a phone, close the tab and reopen it).

## 3. Move your data in
1. Sign in as coach. You land on a welcome card with an **Open Backyard Bullpens** button and, below it, **Coach tools**.
2. Under **Move your data in**, choose `byb-data.json` and press **Import data**.
3. It says "Done. 452 items imported". If it stops partway, press it again. It is safe to repeat.
4. Press **Open Backyard Bullpens**. Open History: all 72 athletes should be there.

## 4. Invite your athletes
In **Coach tools > Invite a login**, pick the athlete, type their email, **Save invite**. They open the site,
choose **First time? Create your account** with that exact email, confirm it, and sign in. The app already knows
who they are. They see everyone, and the **My numbers** tab lets them add, edit and delete their own velocity, speed, power, jump and arm care.

## What is different from the artifact
- The Claude-powered buttons do not work on the website (onboarding summary writer, reading a screenshot of Uplift
  numbers, protocol paste auto-fill, "where it hurts" AI ranking). The app shows a plain message and everything
  else works. The ranking has a built-in fallback. Typing in numbers by hand works as before.
- The clips and chat area was never in use and is not moved. Photos upload is off for now (no photos had been saved).
- Eye-training levels are still saved on each device, not in your account.
- Report-generator drafts you save in your browser are separate from the site: the saved reports library was moved.

## Backups
**Coach tools > Backup > Download backup** saves everything as one file. Do it now and then, and keep it private.
