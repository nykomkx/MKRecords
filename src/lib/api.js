import { createDemoApi } from './demoApi';
import { createLiveApi } from './liveApi';
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
/** Sans réglages Supabase, le site tourne en mode démo (fausses données). */
export const api = url && key ? createLiveApi(url, key) : createDemoApi();
