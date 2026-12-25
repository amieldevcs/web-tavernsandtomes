<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import TavernDialog from '@/components/common/TavernDialog.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import MoneyInput from './MoneyInput.vue'
import TagInput from './TagInput.vue'
import { fetchCompendiumItem, removeCompendiumItem, saveCompendiumItem, uploadItemImage } from '@/api/inventory'
import { parseApiError } from '@/lib/error'
import { CATEGORY_LABELS, RARITY_LABELS } from '@/lib/items'
import { useCampaignStore } from '@/stores/campaign'
import { useInventoryStore } from '@/stores/inventory'
import { useConfirmStore } from '@/stores/confirm'
import { useToastStore } from '@/stores/toast'
import { RARITIES, type CompendiumItem, type CompendiumPayload, type Rarity } from '@/types/inventory'

// What an item IS: name, rarity, picture, damage... Changes it for this campaign only.
// itemId null = make a homebrew item.
const open = defineModel<boolean>('open', { required: true })
const props = defineProps<{ itemId: number | null }>()
const emit = defineEmits<{ saved: [] }>()

const store = useInventoryStore()
const campaign = useCampaignStore()
const toast = useToastStore()

const item = ref<CompendiumItem | null>(null)
const image = ref<File | null>(null)
const loading = ref(false)
const saving = ref(false)
const error = ref('')

const blank = () => ({
  name: '', category: 'wondrous-item', rarity: 'unique' as Rarity | null, magical: true, attunement: false, attunementBy: '', description: '',
  cost: null as number | null, weight: '' as number | '', tags: [] as string[],
  weapon: { weapon_class: 'simple' as 'simple' | 'martial', range_type: 'melee' as 'melee' | 'ranged', damage_dice: '', two_handed_damage_dice: '', damage_type: '', range_normal: '' as number | '', range_long: '' as number | '' },
  armor: { base_ac: 10 as number | '', max_dex_bonus: '' as number | '', strength_required: '' as number | '', stealth_disadvantage: false },
})
const form = ref(blank())

// A magic type takes its numbers from the weapon or armor it's on, so it has none to edit.
const hasStats = computed(() => !item.value?.is_magic_type)
const isWeapon = computed(() => hasStats.value && form.value.category === 'weapon')
const isArmor = computed(() => hasStats.value && ['light-armor', 'medium-armor', 'heavy-armor', 'shield'].includes(form.value.category))

watch(open, async (isOpen) => {
  if (!isOpen) return
  form.value = blank()
  item.value = null
  image.value = null
  error.value = ''
  store.loadCompendium()
  if (props.itemId === null) return

  loading.value = true
  try {
    const i = (await fetchCompendiumItem(campaign.current!.campaign_id, props.itemId)).item
    item.value = i
    form.value = {
      name: i.name, category: i.category, rarity: i.rarity, magical: i.is_magical, attunement: i.requires_attunement,
      attunementBy: i.attunement_by ?? '', description: i.description ?? '', cost: i.cost_cp, weight: i.weight ?? '', tags: i.own_tags,
      weapon: {
        weapon_class: i.weapon?.weapon_class ?? 'simple', range_type: i.weapon?.range_type ?? 'melee', damage_dice: i.weapon?.damage_dice ?? '',
        two_handed_damage_dice: i.weapon?.two_handed_damage_dice ?? '', damage_type: i.weapon?.damage_type ?? '',
        range_normal: i.weapon?.range_normal ?? '', range_long: i.weapon?.range_long ?? '',
      },
      armor: {
        base_ac: i.armor?.base_ac ?? (i.category === 'shield' ? 2 : 10), max_dex_bonus: i.armor?.max_dex_bonus ?? '',
        strength_required: i.armor?.strength_required ?? '', stealth_disadvantage: i.armor?.stealth_disadvantage ?? false,
      },
    }
  } catch (e) {
    error.value = parseApiError(e).message
  } finally {
    loading.value = false
  }
})

const orNull = <T,>(value: T | ''): T | null => (value === '' ? null : value)

function payload(): CompendiumPayload {
  const f = form.value
  return {
    item_name: f.name.trim(), category: f.category, rarity: f.rarity, is_magical: f.magical || f.attunement, requires_attunement: f.attunement,
    attunement_by: f.attunement ? f.attunementBy.trim() || null : null, description: f.description.trim() || null, cost_cp: f.cost,
    weight: orNull(f.weight), tags: f.tags,
    ...(isWeapon.value && {
      weapon: {
        ...f.weapon, damage_dice: f.weapon.damage_dice.trim() || null, two_handed_damage_dice: f.weapon.two_handed_damage_dice.trim() || null,
        damage_type: f.weapon.damage_type || null, range_normal: orNull(f.weapon.range_normal), range_long: orNull(f.weapon.range_long),
      },
    }),
    ...(isArmor.value && {
      armor: {
        base_ac: Number(f.armor.base_ac), max_dex_bonus: orNull(f.armor.max_dex_bonus), strength_required: orNull(f.armor.strength_required),
        stealth_disadvantage: f.armor.stealth_disadvantage,
      },
    }),
  }
}

async function run(action: () => Promise<unknown>, message: string) {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    await action()
    toast.success(message, form.value.name)
    store.loadCompendium(true)
    open.value = false
    emit('saved')
  } catch (e) {
    const { message: text, fields } = parseApiError(e)
    error.value = Object.values(fields)[0]?.[0] ?? text
  } finally {
    saving.value = false
  }
}

function save() {
  if (!form.value.name.trim()) {
    error.value = 'Give the item a name.'
    return
  }
  const id = campaign.current!.campaign_id
  run(async () => {
    // Remembered, so trying again after a refused picture doesn't make the item twice.
    item.value = await saveCompendiumItem(id, item.value?.id ?? null, payload())
    if (image.value) item.value = await uploadItemImage(id, item.value.id, image.value)
  }, 'Item saved')
}

const confirm = useConfirmStore()
async function remove() {
  const current = item.value!
  const edited = current.origin === 'edited'
  if (!(await confirm.ask(edited
    ? { title: 'Restore original', confirmLabel: 'Restore', message: 'Go back to the version from the rules? Your changes are lost.' }
    : { title: 'Delete item', confirmLabel: 'Delete', message: `Delete ${current.name} from the compendium?` }))) return
  run(() => removeCompendiumItem(campaign.current!.campaign_id, current.id), edited ? 'Original restored' : 'Item deleted')
}
</script>

<template>
  <TavernDialog v-model:open="open" :title="itemId === null ? 'New homebrew item' : 'Edit item'" size="lg">
    <p v-if="loading" class="py-10 text-center" role="status">Leafing through the tome…</p>
    <p v-else-if="itemId !== null && !item" class="tome-error py-10 text-center" role="alert">{{ error }}</p>

    <form v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4" novalidate @submit.prevent="save">
      <p class="text-sm text-[#cdb994] sm:col-span-2 lg:col-span-4">
        {{ item?.is_magic_type ? 'This is the magic on the item. Its damage or Armor Class comes from the item underneath.' : '' }}
        Changes count for this campaign only, and for every copy of the item in it.
      </p>

      <div class="sm:col-span-2">
        <label for="info-name" class="tome-label">Name</label>
        <input id="info-name" v-model="form.name" type="text" maxlength="150" class="tome-input" />
      </div>
      <div>
        <label for="info-rarity" class="tome-label">Rarity</label>
        <select id="info-rarity" v-model="form.rarity" class="tome-input">
          <option :value="null">None (ordinary)</option>
          <option v-for="r in RARITIES" :key="r" :value="r">{{ RARITY_LABELS[r] }}</option>
        </select>
      </div>
      <div>
        <label for="info-category" class="tome-label">Type</label>
        <select id="info-category" v-model="form.category" :disabled="item?.is_magic_type" class="tome-input disabled:opacity-60">
          <option v-for="(label, key) in CATEGORY_LABELS" :key="key" :value="key">{{ label }}</option>
        </select>
      </div>

      <template v-if="isWeapon">
        <div>
          <label for="info-damage" class="tome-label">Damage</label>
          <input id="info-damage" v-model="form.weapon.damage_dice" type="text" maxlength="20" placeholder="1d8" class="tome-input" />
        </div>
        <div>
          <label for="info-damage2" class="tome-label">In two hands</label>
          <input id="info-damage2" v-model="form.weapon.two_handed_damage_dice" type="text" maxlength="20" placeholder="1d10" class="tome-input" />
        </div>
        <div>
          <label for="info-damage-type" class="tome-label">Damage type</label>
          <select id="info-damage-type" v-model="form.weapon.damage_type" class="tome-input">
            <option value="">None</option>
            <option v-for="t in store.damageTypes" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div>
          <label for="info-class" class="tome-label">Training</label>
          <select id="info-class" v-model="form.weapon.weapon_class" class="tome-input"><option value="simple">Simple</option><option value="martial">Martial</option></select>
        </div>
        <div>
          <label for="info-range-type" class="tome-label">Kind</label>
          <select id="info-range-type" v-model="form.weapon.range_type" class="tome-input"><option value="melee">Melee</option><option value="ranged">Ranged</option></select>
        </div>
        <div>
          <label for="info-range" class="tome-label">Range (ft)</label>
          <input id="info-range" v-model="form.weapon.range_normal" type="number" min="0" class="tome-input" />
        </div>
        <div>
          <label for="info-range-long" class="tome-label">Long range (ft)</label>
          <input id="info-range-long" v-model="form.weapon.range_long" type="number" min="0" class="tome-input" />
        </div>
      </template>

      <template v-if="isArmor">
        <div>
          <label for="info-ac" class="tome-label">{{ form.category === 'shield' ? 'Adds to AC' : 'Armor Class' }}</label>
          <input id="info-ac" v-model="form.armor.base_ac" type="number" min="0" max="30" class="tome-input" />
        </div>
        <div>
          <label for="info-dex" class="tome-label">DEX counts up to</label>
          <input id="info-dex" v-model="form.armor.max_dex_bonus" type="number" min="0" max="10" placeholder="No limit" class="tome-input" />
        </div>
        <div>
          <label for="info-str" class="tome-label">Strength needed</label>
          <input id="info-str" v-model="form.armor.strength_required" type="number" min="0" max="30" class="tome-input" />
        </div>
        <label class="flex items-end gap-2 pb-2 text-sm"><input v-model="form.armor.stealth_disadvantage" type="checkbox" class="accent-gold" /> Stealth disadvantage</label>
      </template>

      <MoneyInput v-model="form.cost" label="Price" />
      <div>
        <label for="info-weight" class="tome-label">Weight (lb)</label>
        <input id="info-weight" v-model="form.weight" type="number" min="0" step="any" class="tome-input" />
      </div>
      <div class="flex flex-wrap items-end gap-x-5 gap-y-2 pb-2 text-sm sm:col-span-2">
        <label class="flex items-center gap-2"><input v-model="form.magical" type="checkbox" class="accent-gold" /> Magical</label>
        <label class="flex items-center gap-2"><input v-model="form.attunement" type="checkbox" class="accent-gold" /> Requires attunement</label>
        <input v-if="form.attunement" v-model="form.attunementBy" type="text" maxlength="255" aria-label="Attunement by" placeholder="By anyone, or: a paladin" class="tome-input min-w-40 flex-1" />
      </div>

      <div class="sm:col-span-2 lg:col-span-4">
        <label for="info-description" class="tome-label">Description</label>
        <textarea id="info-description" v-model="form.description" rows="6" maxlength="20000" class="tome-input"></textarea>
      </div>
      <TagInput v-model="form.tags" :suggestions="store.data?.suggested_tags ?? []" class="sm:col-span-2" />
      <div class="sm:col-span-2">
        <label for="info-image" class="tome-label">Picture</label>
        <input
          id="info-image" type="file" accept="image/png,image/jpeg,image/webp" class="tome-input"
          @change="image = ($event.target as HTMLInputElement).files?.[0] ?? null"
        />
        <p class="mt-1 text-xs text-[#cdb994]">JPG, PNG or WebP, up to 5 MB. Without one it shows an icon.</p>
      </div>

      <p v-if="error" class="tome-error sm:col-span-2 lg:col-span-4" role="alert">{{ error }}</p>
      <div class="flex flex-wrap items-center justify-between gap-3 sm:col-span-2 lg:col-span-4">
        <ArcaneButton
          v-if="item && item.origin !== 'shared'" size="sm" intent="danger" :icon="item.origin === 'edited' ? 'recycle' : 'cancel'" :disabled="saving"
          :label="item.origin === 'edited' ? 'Back to the original' : 'Delete from compendium'" @click="remove"
        />
        <ArcaneButton type="submit" size="sm" icon="quill-ink" :label="saving ? 'Saving…' : 'Save Item'" :disabled="saving" class="ms-auto" />
      </div>
    </form>
  </TavernDialog>
</template>
