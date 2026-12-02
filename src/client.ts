import {createClient} from '@supabase/supabase-js';
const url=import.meta.env.VITE_SUPABASE_URL;const key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const adminEmail=import.meta.env.VITE_ADMIN_EMAIL as string|undefined;
export const client=url&&key&&adminEmail?createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true}}):null;
