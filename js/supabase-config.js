// Replace these with the actual keys you have
const SUPABASE_URL = "https://kqizpoebicziqnlxxwno.supabase.co";
const SUPABASE_ANON_KEY = 'sb_publishable_Jr25u52NDANAOTsmnRz0og_OIVZyzWW';

// Initialize the Supabase Client
const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// Export it for use in other scripts
window.supabaseClient = _supabase;

console.log("DreamChase Backend: Supabase Connection Initialized 🚀");