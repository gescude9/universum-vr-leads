import { supabase } from '../supabaseClient'

export async function getUpselling() {
  const { data, error } = await supabase
    .from('upselling')
    .select('*, vendedores(nombre)')
    .order('ano', { ascending: false })
    .order('mes', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createUpselling(payload) {
  const { data, error } = await supabase
    .from('upselling')
    .insert(payload)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateUpselling(id, patch) {
  const { data, error } = await supabase
    .from('upselling')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteUpselling(id) {
  const { error } = await supabase.from('upselling').delete().eq('id', id)
  if (error) throw error
}
