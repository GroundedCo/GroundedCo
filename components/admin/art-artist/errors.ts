/** Turns a database error into something the Grounded team can act on. */
export function artArtistError(error: { code?: string; message: string }) {
  switch (error.code) {
    case 'PGRST205': // table not known to the API
    case 'PGRST202': // function not known to the API
    case 'PGRST200': // relationship not known to the API
    case '42P01':
      return 'This section needs a one-time database update. Run supabase/art-artist.sql in the Supabase SQL editor, then refresh.'
    case '23503':
    case '23001': // the same refusal, as newer Postgres versions report it
      return 'This is part of a pairing. Delete that pairing under "On display" first.'
    case '23505':
      return 'That carpet and artisan are already paired. Find them in the list below.'
    case '42501':
      return 'Your account is not allowed to change this. Sign in again as an admin.'
    default:
      return error.message
  }
}
