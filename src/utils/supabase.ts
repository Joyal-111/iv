import { createClient } from "@supabase/supabase-js";

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// Use syntactically valid fallback URL for Next.js module load/pre-render phases
const supabaseUrl = rawUrl && rawUrl !== "placeholder-supabase-url" 
  ? rawUrl 
  : "https://placeholder-project.supabase.co";

const supabaseAnonKey = rawKey && rawKey !== "placeholder-supabase-anon-key"
  ? rawKey
  : "placeholder-anon-key";

// Create and export the client instance
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export const isSupabaseConfigured = () => {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_URL !== "placeholder-supabase-url" &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== "placeholder-supabase-anon-key"
  );
};
