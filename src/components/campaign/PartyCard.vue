<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import RpgIcon from '@/components/common/RpgIcon.vue'
import heroCrest from '@/assets/app/hero-crest.svg'
import { classBannerUrl } from '@/lib/classBanners'
import { needsCharacter, roleLabel } from '@/lib/characters'
import type { CampaignMember } from '@/types/campaign'

// One person at the table. With a character: their art fills the card and it links to the sheet.
// Without one: the same frame, empty, showing the player.
const props = defineProps<{ member: CampaignMember }>()

const hero = computed(() => props.member.character)
// The player's own art, or their class's banner until they upload one.
const image = computed(() => hero.value?.character_image_url ?? classBannerUrl(hero.value?.class_slug))

const hp = computed(() => {
    const h = hero.value
    if (h?.current_hit_points == null || !h.max_hit_points) return null
    return { current: h.current_hit_points, max: h.max_hit_points, percent: (h.current_hit_points / h.max_hit_points) * 100 }
})

const player = computed(() => {
    const m = props.member
    return [
        hero.value ? m.name : null, // without a character the name is already the card's title
        m.role === 'player' && hero.value ? null : roleLabel(m.role),
        m.is_admin ? 'Admin' : null,
        m.is_story_writer ? 'Story writer' : null,
    ].filter(Boolean).join(' · ')
})
</script>

<template>
    <component
        :is="hero ? RouterLink : 'div'"
        v-bind="hero ? { to: { name: 'party-characters', params: { characterId: hero.id } } } : {}"
        class="hero-card group"
        :class="{ 'is-link': hero }"
    >
        <div class="absolute inset-2 overflow-hidden bg-leather">
            <img
                v-if="image" :src="image" alt=""
                class="size-full object-cover object-top transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
            />
            <div v-else class="grid size-full content-start justify-items-center pt-[22%] text-timber">
                <RpgIcon :name="member.role === 'dm' ? 'crown' : 'helmet'" class="text-7xl leading-none" />
            </div>
        </div>

        <!-- The dark fade keeps the white text readable on bright art. -->
        <div class="absolute inset-x-2 bottom-2 fade px-7 pt-16 pb-8 text-center text-white">
            <h3 class="line-clamp-2 font-kings text-3xl leading-tight break-words">{{ hero?.character_name ?? member.name }}</h3>

            <template v-if="hero">
                <p class="font-tavern text-lg leading-snug font-bold">Level {{ hero.level }} {{ hero.class_name }}</p>
                <p v-if="hero.race_name" class="text-sm">{{ hero.race_name }}</p>

                <div v-if="hp" class="mt-2">
                    <p class="flex items-center justify-center gap-1.5 text-sm font-bold">
                        <RpgIcon name="hearts" class="leading-none text-red" />
                        <span>{{ hp.current }} / {{ hp.max }} HP</span>
                    </p>
                    <div aria-hidden="true" class="mx-auto mt-1 h-1.5 w-full max-w-44 border border-gold/70 bg-ink/70">
                        <div class="h-full bg-red" :style="{ width: `${hp.percent}%` }"></div>
                    </div>
                </div>
            </template>
            <p v-else-if="needsCharacter(member)" class="text-sm">No character yet</p>

            <p v-if="player" class="mt-2 truncate text-xs text-white/85">{{ player }}</p>
        </div>

        <span aria-hidden="true" class="frame"></span>
        <img :src="heroCrest" alt="" class="absolute -top-2.5 left-1/2 w-28 -translate-x-1/2" />
    </component>
</template>

<style scoped>
.hero-card {
    position: relative;
    display: block;
    aspect-ratio: 3 / 4;
    min-height: 23rem;
    width: 100%;
    background: var(--color-dark-brown);
    box-shadow: 0 10px 24px #0e090666;
    transition: transform 0.25s, box-shadow 0.25s;
}

.hero-card.is-link:hover,
.hero-card.is-link:focus-visible {
    transform: translateY(-4px);
    box-shadow: 0 16px 32px #0e090680, 0 0 22px #ca901188;
}
.hero-card.is-link:focus-visible {
    outline: 3px solid var(--color-gold);
    outline-offset: 4px;
}

/* Not a plain from/to gradient: it has to be dark already where the name starts. */
.fade {
    background: linear-gradient(to top, #0b0806f2 45%, #0b0806b3 75%, transparent);
    text-shadow: 0 1px 3px #000, 0 0 10px #000a;
}

/* 9-slice frame laid over the picture: see the comment in hero-frame.svg. */
.frame {
    position: absolute;
    inset: 0;
    border: 72px solid transparent;
    border-image: url('../../assets/app/hero-frame.svg') 90 / 72px stretch;
    pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
    .hero-card { transition: none; }
    .hero-card.is-link:hover { transform: none; }
}
</style>
