// Paste the two values from Supabase > Project Settings > API.
// Use the "publishable" key (it starts with sb_publishable_), or the older "anon" key. Either one is meant to be public. The database rules in supabase/schema.sql are what protect the data.
window.BYB_CONFIG = {
  url: "PASTE_YOUR_PROJECT_URL_HERE",      // looks like https://abcdefgh.supabase.co
  anonKey: "PASTE_YOUR_PUBLISHABLE_KEY_HERE"
};
