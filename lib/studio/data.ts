import { createAnonServerClient } from '@/lib/supabase/server'

import { FALLBACK_COLORS, FALLBACK_TEMPLATES, type StudioColor, type StudioTemplate } from './shared'

/** Active palette and templates for the public studio, with bundled fallbacks. */
export async function getStudioData(): Promise<{ colors: StudioColor[]; templates: StudioTemplate[] }> {
  try {
    const supabase = createAnonServerClient()
    const [colors, templates] = await Promise.all([
      supabase.from('studio_colors').select('id, name, hex, c, m, y, k, yarn_code, sort_order').eq('is_active', true).order('sort_order'),
      supabase.from('studio_templates').select('id, name, description, svg_url, region_count, sort_order').eq('is_active', true).order('sort_order'),
    ])
    if (colors.error) console.warn('Studio colours unavailable, using defaults:', colors.error.message)
    if (templates.error) console.warn('Studio templates unavailable, using defaults:', templates.error.message)
    return {
      colors: colors.data?.length ? (colors.data as StudioColor[]) : FALLBACK_COLORS,
      templates: templates.data?.length ? (templates.data as StudioTemplate[]) : FALLBACK_TEMPLATES,
    }
  } catch (error) {
    console.error('getStudioData failed:', error)
    return { colors: FALLBACK_COLORS, templates: FALLBACK_TEMPLATES }
  }
}
