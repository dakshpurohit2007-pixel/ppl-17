import { AlertTriangle } from 'lucide-react';
import { isSupabaseConfigured } from '../../lib/supabase';

export default function SetupBanner() {
  if (isSupabaseConfigured) return null;

  return (
    <div className="bg-amber-500/15 border-b border-amber-500/30 text-amber-200 px-4 py-2.5 text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center flex-wrap">
        <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
        <span>
          Supabase environment variables are not configured. Copy <code className="bg-black/40 px-1.5 py-0.5 rounded">.env.example</code> to{' '}
          <code className="bg-black/40 px-1.5 py-0.5 rounded">.env</code> and run the SQL migrations in{' '}
          <code className="bg-black/40 px-1.5 py-0.5 rounded">supabase/migrations/</code> to connect your database.
        </span>
      </div>
    </div>
  );
}
