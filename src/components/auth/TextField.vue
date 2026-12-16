<script setup lang="ts">
defineProps<{
    id: string
    label: string
    type?: string
    autocomplete?: string
    errors?: string
    required?: boolean
}>()

const model = defineModel<string>({required: true})
</script>

<template>

<div class="mb-5 w-full">
    <div class="relative z-0 w-full group">
        <input 
            :type="type ?? 'text'" 
            :id="id"
            :name="id"
            v-model="model"
            :autocomplete="autocomplete"
            class="block w-full py-2.5 px-0 text-heading bg-transparent border-0 border-b-2 border-stone appearance-none focus:outline-none focus:ring-0 focus:border-gold peer text-white" 
            :class="errors ? 'border-red' : 'border-stone'"
            placeholder=""
            :required="required"
        />
        <label 
            :for="id"
            class="absolute text-body font-tavern font-bold text-stone duration-300 transform -translate-y-6 scale-75 top-3 left-0 -z-10 origin-[0] peer-focus:start-0 peer-focus:text-gold peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-6 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto">
                {{ label }}
        </label>
    </div>
    <p v-if="errors" class="text-red mt-1 text-sm font-playfair" role="alert">{{ errors }}</p>
</div>

</template>