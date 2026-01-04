
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

if (!supabaseUrl || !supabaseKey) {
    // Warn but don't crash during build time checks if env vars are missing
    if (typeof window !== 'undefined') {
        console.warn('Missing Supabase environment variables');
    }
}

export const supabase = createClient(supabaseUrl, supabaseKey);
