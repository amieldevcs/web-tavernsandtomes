import { deleteItem } from '@/api/inventory'
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'
import type { OwnedItem } from '@/types/inventory'

// Remove an owned item, after asking. `done` reloads whatever shows it.
export function useItemRemoval(done: () => void) {
  const toast = useToastStore()
  const confirm = useConfirmStore()

  return async (item: OwnedItem) => {
    if (!(await confirm.ask({
      title: 'Remove item', confirmLabel: 'Remove', message: `Remove ${item.quantity > 1 ? `all ${item.quantity} × ` : ''}${item.name}?`,
    }))) return
    try {
      await deleteItem(item.id)
      toast.success('Removed', item.name)
      done()
    } catch (e) {
      toast.apiError(`Could not remove ${item.name}`, e)
    }
  }
}
