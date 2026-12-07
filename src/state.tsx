import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { DB } from './lib/types'
import { store } from './data'

interface Ctx {
  db: DB | null
  error: string | null
  mode: 'demo' | 'real'
  /** Ejecuta una acción del store, actualiza la pantalla y muestra un mensaje. */
  run: (fn: (s: typeof store) => Promise<DB | { db: DB }>, msg?: string) => Promise<void>
  toast: (msg: string) => void
  reload: () => Promise<void>
}
const C = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(C)

export function AppProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [t, setT] = useState<string | null>(null)

  const toast = useCallback((m: string) => {
    setT(m)
    window.clearTimeout((toast as unknown as { h?: number }).h)
    ;(toast as unknown as { h?: number }).h = window.setTimeout(() => setT(null), 2600)
  }, [])

  const reload = useCallback(async () => {
    try { setDb(await store.load()); setError(null) } catch (e) { setError((e as Error).message) }
  }, [])
  useEffect(() => { reload() }, [reload])

  const run: Ctx['run'] = async (fn, msg) => {
    try {
      const r = await fn(store)
      setDb('db' in r && !('artist' in r) ? r.db : (r as DB))
      if (msg) toast(msg)
    } catch (e) {
      toast('Ups: ' + (e as Error).message)
    }
  }

  return (
    <C.Provider value={{ db, error, mode: store.mode, run, toast, reload }}>
      {children}
      {t && <div className="toast" role="status">{t}</div>}
    </C.Provider>
  )
}
