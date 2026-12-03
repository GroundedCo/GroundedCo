/** Small shared bits for the admin studio panels. */

export const inputClass =
  'w-full rounded-xl border border-forest/20 bg-cream px-4 py-2.5 font-sans text-sm text-deep-obsidian placeholder:text-deep-obsidian/30 focus:border-forest focus:outline-none'
export const labelClass = 'mb-1.5 block font-sans text-xs font-bold uppercase tracking-[0.15em] text-deep-obsidian/40'
export const buttonClass =
  'rounded-lg border border-forest/20 px-4 py-2 font-sans text-xs font-bold uppercase tracking-[0.15em] text-forest transition-colors hover:bg-forest hover:text-cream disabled:cursor-not-allowed disabled:opacity-40'
export const primaryClass =
  'rounded-lg bg-forest px-5 py-2.5 font-sans text-xs font-bold uppercase tracking-[0.15em] text-cream transition-colors hover:bg-sage hover:text-forest disabled:cursor-not-allowed disabled:opacity-40'

export function friendlyError(message: string) {
  if (/schema cache|does not exist|relation .* not/i.test(message)) {
    return 'The Studio tables are not set up yet. Run supabase/studio.sql in the Supabase SQL editor, then refresh.'
  }
  if (/bucket not found/i.test(message)) {
    return 'The Studio storage buckets are missing. Run supabase/studio.sql in the Supabase SQL editor.'
  }
  return message
}

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-sans text-sm text-red-700">
      {friendlyError(message)}
    </p>
  )
}
