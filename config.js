// Supabase settings. The anon key is SAFE to publish: the database rules
// (see supabase/schema.sql) only allow it to INSERT votes, never read them.
// Leave these blank to run in demo mode (votes are logged to the console only).
window.TREE_CONFIG = {
  SUPABASE_URL: "https://jhxkorwghbcjrcmcmdxa.supabase.co",       // e.g. "https://abcdxyz.supabase.co"
  SUPABASE_ANON_KEY: "sb_publishable_raaQqCNQ1CKoYCTGf3TfYA_4YoyU77L"   // the "anon" / "publishable" key from Project Settings > API
};
