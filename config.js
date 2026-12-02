// Paste the two values from Supabase > Project Settings > API.
// The "anon" key is meant to be public. The database rules in supabase/schema.sql are what protect the data.
window.BYB_CONFIG = {
  url: "PASTE_YOUR_PROJECT_URL_HERE",      // looks like https://abcdefgh.supabase.co
  anonKey: "PASTE_YOUR_ANON_PUBLIC_KEY_HERE"
};
