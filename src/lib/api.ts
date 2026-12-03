import { createDemoApi } from './demoApi'
import { createLiveApi } from './liveApi'
import type { Api } from './types'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** Sans réglages Supabase, le site tourne en mode démo (fausses données). */
export const api: Api = url && key ? createLiveApi(url, key) : createDemoApi()
