import api from '@/api/client'
import type {
  AddItemPayload, CatalogItem, CompendiumItem, CompendiumPayload, CopyPayload, ExchangePayload, Inventory, LedgerEntry,
  LedgerPayload, OwnedItem, Slot, TransferPayload,
} from '@/types/inventory'

// ---- Owned items. Changes answer nothing: reload the list or sheet that is showing them. ----

export async function fetchInventory(campaignId: string): Promise<Inventory> {
  const { data } = await api.get<{ data: Inventory }>(`/campaigns/${campaignId}/inventory`)
  return data.data
}

export async function addItem(campaignId: string, payload: AddItemPayload): Promise<OwnedItem> {
  const { data } = await api.post<{ data: OwnedItem }>(`/campaigns/${campaignId}/inventory`, payload)
  return data.data
}

export const updateItem = (id: number, payload: Partial<CopyPayload>) => api.patch(`/inventory/${id}`, payload)
export const deleteItem = (id: number) => api.delete(`/inventory/${id}`)
// null = back in the bag, 'auto' = where it belongs.
export const setSlot = (id: number, slot: Slot | 'auto' | null) => api.put(`/inventory/${id}/slot`, { slot })
export const setAttuned = (id: number, is_attuned: boolean) => api.put(`/inventory/${id}/attunement`, { is_attuned })
export const useUp = (id: number, quantity = 1) => api.post(`/inventory/${id}/use`, { quantity })
export const moveItem = (id: number, character_id: number | null, quantity: number) =>
  api.post(`/inventory/${id}/move`, { character_id, quantity })

// ---- Compendium: the campaign's own view of all items ----------------------------------------

export async function fetchCompendium(campaignId: string): Promise<{ items: CatalogItem[]; damageTypes: string[] }> {
  const { data } = await api.get<{ data: CatalogItem[]; damage_types: string[] }>(`/campaigns/${campaignId}/compendium`)
  return { items: data.data, damageTypes: data.damage_types }
}

// bases: what a magic type can be put on.
export async function fetchCompendiumItem(campaignId: string, id: number): Promise<{ item: CompendiumItem; bases: { id: number; name: string }[] }> {
  const { data } = await api.get<{ data: CompendiumItem; bases: { id: number; name: string }[] }>(`/campaigns/${campaignId}/compendium/${id}`)
  return { item: data.data, bases: data.bases }
}

// id null = new homebrew. The answer can have a new id: see CompendiumController::update.
export async function saveCompendiumItem(campaignId: string, id: number | null, payload: Partial<CompendiumPayload>): Promise<CompendiumItem> {
  const url = `/campaigns/${campaignId}/compendium`
  const { data } = id === null
    ? await api.post<{ data: CompendiumItem }>(url, payload)
    : await api.patch<{ data: CompendiumItem }>(`${url}/${id}`, payload)
  return data.data
}

export async function uploadItemImage(campaignId: string, id: number, image: File): Promise<CompendiumItem> {
  const body = new FormData()
  body.append('image', image)
  const { data } = await api.post<{ data: CompendiumItem }>(`/campaigns/${campaignId}/compendium/${id}/image`, body)
  return data.data
}

// Back to the version from the rules, or delete homebrew nobody owns.
export const removeCompendiumItem = (campaignId: string, id: number) => api.delete(`/campaigns/${campaignId}/compendium/${id}`)

// ---- Money -----------------------------------------------------------------------------------

export async function fetchLedger(campaignId: string): Promise<LedgerEntry[]> {
  const { data } = await api.get<{ data: LedgerEntry[] }>(`/campaigns/${campaignId}/ledger`)
  return data.data
}

export const addLedgerEntry = (campaignId: string, payload: LedgerPayload) => api.post(`/campaigns/${campaignId}/ledger`, payload)
export const transferMoney = (campaignId: string, payload: TransferPayload) => api.post(`/campaigns/${campaignId}/ledger/transfer`, payload)
export const exchangeCoins = (campaignId: string, payload: ExchangePayload) => api.post(`/campaigns/${campaignId}/ledger/exchange`, payload)
export const deleteLedgerEntry = (campaignId: string, id: string) => api.delete(`/campaigns/${campaignId}/ledger/${id}`)
