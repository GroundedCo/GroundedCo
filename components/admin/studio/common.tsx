'use client'

import { Notice } from '@/components/admin/ui'

/** Small shared bits for the admin studio panels. */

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
  return <Notice>{message && friendlyError(message)}</Notice>
}
