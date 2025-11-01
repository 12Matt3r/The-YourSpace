import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://yhzeqnnhywarixsovlsw.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InloemVxbm5oeXdhcml4c292bHN3Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE3NzA3NzEsImV4cCI6MjA3NzM0Njc3MX0.3NlOhjfuGgp-0y-X9WfYrldxQNDr162WBepRvcej7Bo';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});
