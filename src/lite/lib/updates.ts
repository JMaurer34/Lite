import { getAttribution } from './attribution';
import { IS_PREVIEW } from '../lite.config';

export const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/**
 * Saves an email someone chose to leave after connecting (see supabase/migrations).
 * Never asked for before that. Throws when it was not saved, so the form can say so.
 */
export async function saveEmail(email: string, agent: string, verdict: string): Promise<void> {
  if (IS_PREVIEW) {
    await new Promise((r) => setTimeout(r, 500));
    return;
  }
  const { supabase } = await import('@/lib/supabase'); // loaded only when used
  const { error } = await supabase
    .from('lite_contacts')
    .insert({ email: email.trim().toLowerCase(), agent, verdict, ...getAttribution() });
  if (error) throw new Error(error.message);
}
