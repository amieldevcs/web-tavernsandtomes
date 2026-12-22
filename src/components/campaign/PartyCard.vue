<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import RpgIcon from '@/components/common/RpgIcon.vue'
import { classBanner } from '@/lib/classBanners'
import { needsCharacter, roleLabel } from '@/lib/characters'
import type { CampaignMember } from '@/types/campaign'

// One person at the table. With a character: their art fills the card and it links to the sheet.
// Without one: the same frame, empty, showing the player.
const props = defineProps<{ member: CampaignMember }>()

const hero = computed(() => props.member.character)
// The player's own art, or their class's banner until they upload one.
const image = computed(() => hero.value?.character_image_url ?? classBanner(hero.value?.class_slug ?? ''))

const player = computed(() => {
    const m = props.member
    return [
        hero.value ? m.name : null, // without a character the name is already the card's title
        m.role === 'player' && hero.value ? null : roleLabel(m.role),
        m.is_admin ? 'Admin' : null,
        m.is_story_writer ? 'Story writer' : null,
    ].filter(Boolean).join('\u00A0· ') // no-break space: a wrapped line never starts with the dot
})
</script>

<template>
    <component
        :is="hero ? RouterLink : 'div'"
        v-bind="hero ? { to: { name: 'party-characters', params: { characterId: hero.id } } } : {}"
        class="hero-card group"
        :class="{ 'is-link': hero }"
    >
        <div class="art absolute inset-0 overflow-hidden bg-leather">
            <img
                v-if="image" :src="image" alt=""
                class="size-full object-cover object-top transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none"
            />
            <div v-else class="grid size-full content-start justify-items-center pt-[22%] text-timber">
                <RpgIcon :name="member.role === 'dm' ? 'crown' : 'helmet'" class="text-7xl leading-none" />
            </div>
        </div>

        <!-- The dark fade keeps the white text readable on bright art. -->
        <div class="absolute inset-x-0 bottom-0 fade px-9 pt-16 pb-11 text-center text-white">
            <h3 class="line-clamp-2 font-kings text-3xl leading-tight break-words">{{ hero?.character_name ?? member.name }}</h3>

            <template v-if="hero">
                <p class="font-tavern text-lg leading-snug font-bold">Level {{ hero.level }} {{ hero.class_name }}</p>
                <p v-if="hero.race_name" class="text-sm">{{ hero.race_name }}</p>
            </template>
            <p v-else-if="needsCharacter(member)" class="text-sm">No character yet</p>

            <template v-if="player">
                <div aria-hidden="true" class="divider"><span></span></div>
                <p class="line-clamp-2 px-7 text-xs text-balance break-words text-white/85">{{ player }}</p>
            </template>
        </div>

        <span aria-hidden="true" class="frame"></span>
    </component>
</template>

<style scoped>
.hero-card {
    position: relative;
    display: block;
    aspect-ratio: 3 / 4;
    min-height: 23rem;
    width: 100%;
    overflow: hidden;
    border-radius: 6px;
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

/* Darkens the art's edges, so the gold lines stand out on bright pictures too. */
.art::after {
    content: '';
    position: absolute;
    inset: 0;
    box-shadow: inset 0 0 26px 26px #0b0806cc;
}

/* Not a plain from/to gradient: it has to be dark already where the name starts. */
.fade {
    background: linear-gradient(to top, #0b0806f2 45%, #0b0806b3 75%, transparent);
    text-shadow: 0 1px 3px #000, 0 0 10px #000a;
}

/* Double gold lines on both sides of a diamond, fading out towards the card's edges. */
.divider {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 13rem;
    margin: 10px auto 8px;
}
.divider::before,
.divider::after {
    content: '';
    flex: 1;
    height: 4px;
    border-block: 1px solid #e3b65c; /* the frame's gold */
    mask-image: linear-gradient(to left, #000 40%, transparent);
}
.divider::after {
    mask-image: linear-gradient(to right, #000 40%, transparent);
}
.divider span {
    width: 8px;
    height: 8px;
    rotate: 45deg;
    background: #e3b65c;
}

/* 9-slice frame laid over the picture: see the comment in hero-frame.svg. */
.frame {
    position: absolute;
    inset: 0;
    border: 92px solid transparent;
    border-image: url('../../assets/app/hero-frame.svg') 120 / 92px stretch;
    pointer-events: none;
}

@media (prefers-reduced-motion: reduce) {
    .hero-card { transition: none; }
    .hero-card.is-link:hover { transform: none; }
}
</style>
