/**
 * Supabase configuration for the entire site.
 *
 * Setup steps:
 * 1. Register at https://supabase.com (free, no credit card required)
 * 2. Create a new project
 * 3. Create a Storage bucket named "site-data" (set to public)
 * 4. Copy Project URL and anon key from Settings → API
 * 5. Paste the values below
 *
 * Once configured, orders and catalog data will be persisted in Supabase
 * instead of (or in addition to) localStorage.
 */

const SUPABASE_CONFIG = {
  url: '',       // e.g. https://abcdefghij.supabase.co
  anonKey: ''    // e.g. eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
};

(function () {
  if (!SUPABASE_CONFIG.url || !SUPABASE_CONFIG.anonKey) {
    // Supabase not configured — site runs in localStorage-only mode
    return;
  }

  if (typeof window.supabase === 'undefined' || typeof window.supabase.createClient !== 'function') {
    console.warn('Supabase JS library not loaded. Include the CDN script before this file.');
    return;
  }

  try {
    const client = window.supabase.createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);
    window.supabaseClient = client;
    window.supabaseStorage = client.storage;
    console.info('Supabase initialized successfully.');
  } catch (e) {
    console.error('Supabase initialization error:', e);
  }
})();
