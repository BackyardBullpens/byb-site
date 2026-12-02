[SETUP.md](https://github.com/user-attachments/files/35728743/SETUP.md)
# Backyard Bullpens website: setup (about 15 minutes)

You do this once. After that, new athletes are added from the site.

## 1. Make the GitHub repository
1. Sign in at github.com, then **New repository**.
2. Name it something like `byb-site`. Choose **Public** (free GitHub Pages needs this) or **Private** if you pay for GitHub Pro.
3. **Important:** no athlete data and no emails ever go in this repository. It only holds the website's code.
4. Upload everything in this folder (`index.html`, `app.html`, `byb-shim.js`, `config.js`, `supabase/`, the `.md` files) with **Add file > Upload files**.

## 2. Make the database (Supabase, free)
1. Go to supabase.com, sign in with GitHub, **New project**. Pick any name, set a database password (save it somewhere safe), choose the region nearest you.
2. When it finishes starting, open **SQL Editor > New query**, paste all of `supabase/schema.sql`, press **Run**. You should see "Success".
3. Click the **Connect** button at the top of your project. It shows the **Project URL** and the **publishable key** (starts with `sb_publishable_`). Copy both. If you only see a URL in your browser's address bar like `supabase.com/dashboard/project/abcdefgh`, your Project URL is `https://abcdefgh.supabase.co`.
4. **Never** copy the secret key (or the old `service_role` key) into the website. It bypasses every rule.

## 3. Connect the website
1. In GitHub, open `config.js`, press the pencil icon, paste the two values in place of the placeholders, and commit.
2. In the repository go to **Settings > Pages**, set **Source: Deploy from a branch**, branch `main`, folder `/ (root)`, Save. After a minute GitHub shows your site address.

## 4. Allow your site address to send login emails
In Supabase: **Authentication > URL Configuration**. Set **Site URL** to your GitHub Pages address and add the same address under **Redirect URLs**. This makes the confirm-email and reset-password links come back to your site.

## 5. Make yourself the first coach
1. In **SQL Editor**, open `supabase/first_coach.sql`, put your own email in, and run it.
2. Open your site, tap **First time? Create your account**, use that same email, confirm the email, sign in.

## 6. Move in your athletes and data
See **UPGRADE.md** (steps 3 and 4): the coach page has a **Move your data in** button, and invites for each athlete are made on the same page.

## What the rules guarantee (tested, 44 checks in `supabase/tests`)
- Only invited emails get any access. Everyone else sees nothing.
- Athletes can see every athlete's card, history, leaderboards, protocols and eye-training setup.
- An athlete can add, change or delete only the velocity, speed, power, jump and arm care numbers on their own card.
- Reports, onboarding tests (including injury history), power boosts, accolades and the protocol library can only be changed by coaches. Reports and onboarding are not even readable by athletes.
- An athlete cannot make themselves a coach.

If you ever change `schema.sql`, rerun the tests in `supabase/tests` first.
