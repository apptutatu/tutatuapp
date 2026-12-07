import { supabase } from '../lib/supabase'
import { demoStore } from './demoStore'
import { supabaseStore } from './supabaseStore'
export const store = supabase ? supabaseStore : demoStore
export type { Store } from './store'
