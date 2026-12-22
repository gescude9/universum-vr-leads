import { supabase } from '../supabaseClient'

export async function getCrossSelling() {
  const { data, error } = await supabase
    .from('cross_selling')
    .select('*, vendedores(nombre)')
    .order('ano', { ascending: false })
    .order('mes', { ascending: false })
  if (error) throw error
  return data || []
}

export async function createCrossSelling(payload) {
  const { data, error } = await supabase
    .from('cross_selling')
    .insert(payload)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function updateCrossSelling(id, patch) {
  const { data, error } = await supabase
    .from('cross_selling')
    .update(patch)
    .eq('id', id)
    .select()
    .single()
  if (error) throw error
  return data
}

export async function deleteCrossSelling(id) {
  const { error } = await supabase.from('cross_selling').delete().eq('id', id)
  if (error) throw error
}
