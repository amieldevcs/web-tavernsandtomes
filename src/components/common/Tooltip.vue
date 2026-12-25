<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { Tooltip, type TooltipInterface } from 'flowbite'

// Flowbite's tooltip, wrapped for Vue: Flowbite positions it (Popper) and toggles its
// visibility; the markup and classes are Flowbite's tooltip, coloured by our theme.
//
//   <Tooltip text="Game Sessions" placement="right"><button>...</button></Tooltip>
//
// #tip = more than a line of text: <Tooltip><button /><template #tip>...</template></Tooltip>
//
// `disabled` turns it off without unmounting the trigger (e.g. the sidebar only needs
// tooltips while it's collapsed and the labels are hidden).

// Two root nodes (trigger + teleported tip), so pass class/attrs to the trigger by hand.
defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  text?: string
  placement?: 'top' | 'right' | 'bottom' | 'left'
  disabled?: boolean
}>(), {
  text: '',
  placement: 'top',
  disabled: false,
})

const id = useId()
const trigger = ref<HTMLElement | null>(null)
const tip = ref<HTMLElement | null>(null)
let instance: TooltipInterface | null = null

function create() {
  if (instance || props.disabled || !trigger.value || !tip.value) return
  instance = new Tooltip(tip.value, trigger.value, { placement: props.placement, triggerType: 'hover' }, { id, override: true })
}

function destroy() {
  instance?.hide()
  instance?.destroy()
  instance = null
}

onMounted(create)
onBeforeUnmount(destroy)
watch(() => [props.disabled, props.placement], () => {
  destroy()
  create()
})
</script>

<template>
  <span ref="trigger" v-bind="$attrs" :aria-describedby="disabled ? undefined : id">
    <slot />
  </span>

  <Teleport to="body">
    <div
      :id="id"
      ref="tip"
      role="tooltip"
      class="tooltip invisible absolute z-70 inline-block rounded-sm border border-gold bg-leather px-3 py-1.5 font-tavern text-sm font-medium whitespace-nowrap text-cream opacity-0 shadow-[0_6px_16px_#0008] transition-opacity duration-200"
    >
      <slot name="tip">{{ text }}</slot>
      <div class="tooltip-arrow" data-popper-arrow></div>
    </div>
  </Teleport>
</template>
