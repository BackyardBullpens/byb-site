-- Run ONCE in Supabase > SQL Editor, after schema.sql.
-- Replace the email below with YOUR email, then run it. Do not save your email in GitHub.
-- Then open the website, choose "First time? Create your account", and use that same email.
insert into public.invites(email, role, slug) values ('YOUR_EMAIL_HERE', 'coach', null)
on conflict (email) do update set role = 'coach';
