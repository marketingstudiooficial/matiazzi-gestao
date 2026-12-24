// CONEXÃO COM O SUPABASE

const SUPABASE_URL = "https://gqalrbfzywzdxxbjhgso.supabase.co";

const SUPABASE_KEY = "sb_publishable_r5DkZVypHAy-CzgAnEi_Gg_NhkOJdNi";

window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);