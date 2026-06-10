/** Map Supabase PostgREST errors to actionable setup hints. */
export function formatAutopilotDbError(message: string, table: string): string {
  if (
    message.includes("Could not find the table") ||
    message.includes("schema cache") ||
    message.includes("PGRST205")
  ) {
    return (
      `Database table "${table}" is missing. ` +
      `Open Supabase Dashboard → SQL Editor, paste and run ` +
      `supabase/setup-new-project.sql from this repo, then refresh this page.`
    );
  }
  return message;
}

export const SUPABASE_SQL_EDITOR = "https://supabase.com/dashboard/project/_/sql/new";
