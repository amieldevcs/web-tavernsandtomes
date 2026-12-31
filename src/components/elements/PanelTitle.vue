<script setup lang="ts">

import { computed } from 'vue'
import { useRoute, useRouter, type RouteLocationRaw } from 'vue-router'
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { faArrowLeft } from '@fortawesome/free-solid-svg-icons'
import Tooltip from '@/components/common/Tooltip.vue'
import Separator from '@/components/elements/Separator.vue'
import GlyphButton from '@/components/common/GlyphButton.vue'
import ArcaneButton from '@/components/common/ArcaneButton.vue'
import Buttons from '@/components/common/Buttons.vue'
import { useCampaignRoles } from '@/composables/useCampaignRoles'
import type { PanelTitleButton, PanelTitleSettings } from '@/types/panelTitle'

defineOptions({ name: 'PanelTitle' });

const props = withDefaults(defineProps<{
    imgSrc?: string,
    title: string,
    subTitle?: string,
    // Description, action buttons and who may see them. See src/types/panelTitle.ts.
    settings?: PanelTitleSettings
    // Back button next to the eyebrow. Default: shown whenever there is a page to go back to
    // (browser history), except on the home page. Pass a route to always go to that page
    // instead, or false to hide it.
    back?: RouteLocationRaw | false
}>(), {
    title: 'Panel Title',
    back: undefined,
})

const router = useRouter()
const route = useRoute()

// vue-router stores the previous in-app path in history.state.back (null on the first page).
const showBack = computed(() => {
    if (props.back === false) return false
    if (props.back) return true
    return route.name !== 'home' && !!window.history.state?.back
})

function goBack() {
    if (props.back) router.push(props.back)
    else router.back()
}
const { canSee } = useCampaignRoles()

// The whole settings block is hidden when the viewer lacks the block-level role.
const showSettings = computed(() => !!props.settings && canSee(props.settings.roles))

// Then each button is filtered by its own roles.
const visibleButtons = computed(() =>
    showSettings.value ? (props.settings?.buttons ?? []).filter((b) => canSee(b.roles)) : [],
)

// String icons are rpg-awesome names; components are unplugin-icons (material).
function iconTypeOf(b: PanelTitleButton) {
    return b.iconType ?? (typeof b.icon === 'string' ? 'rpg' : 'material')
}

// Buttons.vue is a plain <button> (no `to` prop), so links are navigated by hand.
function onPlainClick(b: PanelTitleButton, event: MouseEvent) {
    if (b.onClick) b.onClick(event)
    else if (b.to) router.push(b.to)
}

</script>

<template>

    <section aria-label="Welcome" class="relative isolate flex items-center md:min-h-[210px] xl:min-h-[270px] overflow-hidden rounded-2xl border border-timber bg-dark-brown shadow-[0_12px_32px_#09060463]">
        <img src="@/assets/app/background.jpg" alt="" class="absolute inset-0 -z-20 size-full object-cover object-[62%_49%]">
        <div aria-hidden="true" class="absolute inset-0 -z-10 bg-[linear-gradient(90deg,#110d0cf5_0%,#170f0be8_25%,#1b110cc2_46%,#1d130c25_78%),linear-gradient(0deg,#140d0cbb,transparent_58%)]"></div>
        <div aria-hidden="true" class="pointer-events-none absolute inset-2.5 rounded-xl border border-[#d0a37045]"></div>

        <div class="w-full px-5 py-5 md:px-8 md:py-7 xl:px-12 xl:py-9">
            <div class="flex flex-row flex-wrap md:max-xl:flex-nowrap md:max-xl:gap-6">
                <!-- Phones: the whole width, without the picture. -->
                <div class="min-w-0 basis-full xl:basis-2/3">
                    <!-- Eyebrow row: back button + subtitle -->
                    <div class="flex items-center gap-3">
                        <Tooltip v-if="showBack" text="Go back" placement="top" class="inline-block">
                            <button
                                type="button"
                                class="grid place-items-center p-1 text-yellow transition hover:-translate-x-0.5 hover:text-shine hover:drop-shadow-[0_0_6px_var(--color-gold)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold"
                                aria-label="Go back"
                                @click="goBack"
                            >
                                <FontAwesomeIcon :icon="faArrowLeft" class="size-4" />
                            </button>
                        </Tooltip>
                        <small class="text-sm md:text-lg font-playfair uppercase text-yellow">{{ props.subTitle }}</small>
                    </div>
                    <h1 class="text-[26px] leading-tight md:text-[35px] md:leading-normal font-tavern text-cream font-bold">{{ props.title }}</h1>
                    <!-- Something right below the title, e.g. the locations of a session. -->
                    <slot name="below-title" />

                    <Separator />

                    <template v-if="showSettings">
                        <p v-if="props.settings?.description" class="mt-3 max-w-prose text-parchment font-playfair">
                            {{ props.settings.description }}
                        </p>

                        <div v-if="visibleButtons.length" class="mt-4 flex flex-row flex-wrap gap-2">
                            <template v-for="b in visibleButtons" :key="b.label">
                                <ArcaneButton
                                    v-if="b.variant === 'arcane'"
                                    :label="b.label"
                                    :to="b.to"
                                    :icon="b.icon"
                                    :iconType="iconTypeOf(b)"
                                    :intent="b.intent ?? 'secondary'"
                                    :tone="b.tone"
                                    :arcaneColor="b.color"
                                    :loading="b.loading"
                                    :disabled="b.loading || undefined"
                                    phoneIcon
                                    @click="b.onClick?.($event)"
                                />

                                <Buttons
                                    v-else-if="b.variant === 'button'"
                                    :intent="b.intent ?? 'secondary'"
                                    :tone="b.tone"
                                    :color="b.color"
                                    @click="onPlainClick(b, $event)"
                                >
                                    <component v-if="b.icon && typeof b.icon !== 'string'" :is="b.icon" class="text-xl" />
                                    <span :class="{ 'max-md:sr-only': b.icon && typeof b.icon !== 'string' }">{{ b.label }}</span>
                                </Buttons>

                                <GlyphButton
                                    v-else
                                    :label="b.label"
                                    :to="b.to"
                                    :icon="b.icon"
                                    :iconType="iconTypeOf(b)"
                                    :intent="b.intent ?? 'secondary'"
                                    :tone="b.tone"
                                    :arcaneColor="b.color"
                                    :loading="b.loading"
                                    :disabled="b.loading || undefined"
                                    phoneIcon
                                    @click="b.onClick?.($event)"
                                />
                            </template>
                        </div>
                    </template>
                </div>
                <!-- end basis -->

                <div v-if="props.imgSrc" class="hidden shrink-0 items-start justify-end md:flex xl:basis-1/3">
                    <img :src="props.imgSrc" :alt="props.title" class="rounded-full border-3 border-gold w-[120px] p-3 xl:w-[150px] you-got-the-glow">
                </div>
                <!-- end basis -->
            </div>
        <!-- end flex -->
        </div>
        <!-- end w-full -->

    </section>

</template>

<style scoped>
.you-got-the-glow {
    -webkit-box-shadow:0px 0px 100px 200px rgba(202,143,17,0.3);
    -moz-box-shadow: 0px 0px 100px 200px rgba(202,143,17,0.3);
    box-shadow: 0px 0px 100px 200px rgba(202,143,17,0.3);
}
</style>
