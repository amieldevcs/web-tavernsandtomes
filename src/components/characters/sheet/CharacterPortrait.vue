<script setup lang="ts">
import RpgIcon from '@/components/common/RpgIcon.vue'

// The character's picture as an old photo print: cream paper edge, warm faded colours,
// slightly crooked, held by four corner mounts, with the name written below.
defineProps<{ src: string | null; name: string }>()
</script>

<template>
    <figure class="photo">
        <div class="print">
            <img v-if="src" :src="src" :alt="`Portrait of ${name}`" class="size-full object-cover object-top" />
            <div v-else class="grid size-full place-content-center justify-items-center gap-3 bg-leather text-timber">
                <RpgIcon name="helmet" class="text-7xl leading-none" />
                <span class="text-sm text-parchment">No portrait yet</span>
            </div>
        </div>
        <figcaption class="px-2 pt-3 text-center font-cursive text-3xl leading-none break-words text-leather">{{ name }}</figcaption>
        <span v-for="corner in ['tl', 'tr', 'br', 'bl']" :key="corner" aria-hidden="true" class="mount" :class="corner"></span>
    </figure>
</template>

<style scoped>
.photo {
    position: relative;
    width: 100%;
    max-width: 330px;
    margin: 6px auto 0;
    padding: 14px 14px 16px;
    background: linear-gradient(135deg, #fffaf0, #f0e4c8);
    box-shadow: 0 1px 2px #3e271955, 0 10px 22px #3e271940;
    rotate: -1.6deg;
}

.print {
    position: relative;
    aspect-ratio: 3 / 4;
    overflow: hidden;
}

.print img {
    filter: sepia(0.28) contrast(1.05) saturate(0.88);
}

/* Faded edges, over the picture */
.print::after {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(ellipse at center, transparent 55%, #2a160a80);
    box-shadow: inset 0 0 0 1px #3e271966;
}

/* Corner mounts, as in a photo album */
.mount {
    position: absolute;
    width: 38px;
    height: 38px;
    background: linear-gradient(135deg, var(--color-cedar), var(--color-leather));
    clip-path: polygon(0 0, 100% 0, 0 100%);
}
.mount.tl { top: -5px; left: -5px; }
.mount.tr { top: -5px; right: -5px; rotate: 90deg; }
.mount.br { right: -5px; bottom: -5px; rotate: 180deg; }
.mount.bl { bottom: -5px; left: -5px; rotate: 270deg; }
</style>
