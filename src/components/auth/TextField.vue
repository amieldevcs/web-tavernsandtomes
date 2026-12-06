<script setup lang="ts">
defineProps<{
    id: string
    label: string
    type?: string
    autocomplete?: string
    error?: string
    required?: boolean
}>()

const model = defineModel<string>({required: true})
</script>

<template>

<div class="mb-5">
    <div class="group relative z-0 w-full">
        <input 
            :type="type ?? 'text'"
            :id="id"
            :name="id"
            v-model="model"
            :autocomplete="autocomplete"
            :required="required"
            placeholder=""
            class=""
            :class="error ? 'border-red' : 'border-stone'"
        />

        <label 
        for="id"
        class="font-tavern text-red absolute top-3 -z-10 origin-[0] -translate-y-6 scale-75 transform font-bold duration-300 peer-placeholder-shown:translate-y-0 peer-placeholder-shown:scale-100 peer-focus:start-0 peer-focus:-translate-y-6 peer-focus:scale-75">
            {{ label }}
        </label>
    </div>
    <p v-if="error" cclass="text-red mt-1 text-sm font-jim" role="alert">{{ error }}</p>
</div>

</template>

<style scoped>

</style>