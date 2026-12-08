import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** null = no hay Supabase configurado → la app usa el modo demo. */
export const supabase: SupabaseClient | null = url && key ? createClient(url, key) : null
export const PUBLIC_URL = (import.meta.env.VITE_PUBLIC_URL as string | undefined) || (typeof location !== 'undefined' ? location.origin + import.meta.env.BASE_URL.replace(/\/$/, '') : '')
