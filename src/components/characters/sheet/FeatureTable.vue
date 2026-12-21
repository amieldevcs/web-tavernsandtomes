<script setup lang="ts">
// Feature on the left, what it does on the right.
defineProps<{ rows: { name: string; note?: string; description: string }[]; caption: string }>()
</script>

<template>
    <table class="block w-full text-left sm:table">
        <caption class="sr-only">{{ caption }}</caption>
        <thead class="sr-only">
            <tr><th scope="col">Feature</th><th scope="col">Description</th></tr>
        </thead>
        <tbody class="block sm:table-row-group">
            <tr v-for="r in rows" :key="`${r.name}-${r.note}`" class="block border-b border-paper-edge/60 last:border-0 sm:table-row">
                <th scope="row" class="block pt-3 align-top sm:table-cell sm:w-56 sm:py-3 sm:pe-5">
                    <span class="font-playfair text-lg leading-snug font-bold text-maroon">{{ r.name }}</span>
                    <span v-if="r.note" class="block text-xs text-almond">{{ r.note }}</span>
                </th>
                <td class="block pb-3 text-sm leading-6 whitespace-pre-line text-ink sm:table-cell sm:border-s sm:border-paper-edge/60 sm:py-3 sm:ps-5">{{ r.description }}</td>
            </tr>
        </tbody>
    </table>
</template>
