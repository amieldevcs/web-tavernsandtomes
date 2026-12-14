
<script setup>
import { ref, computed } from 'vue'

// Email input
const emailInput = ref('')

// List of email addresses
const emails = ref([])

// Error message
const errorMessage = ref('')

// Email validation
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Add email
const addEmail = () => {
    const email = emailInput.value.trim().toLowerCase()

    if (!email) {
        errorMessage.value = 'Please enter an email address.'
        return
    }

    if (!emailRegex.test(email)) {
        errorMessage.value = 'Please enter a valid email address.'
        return
    }

    if (emails.value.includes(email)) {
        errorMessage.value = 'This email has already been added.'
        return
    }

    emails.value.push(email)

    // Reset input
    emailInput.value = ''
    errorMessage.value = ''
}

// Remove email
const removeEmail = (index) => {
    emails.value.splice(index, 1)
}

// Email count
const emailCount = computed(() => emails.value.length)

// Expose emails to parent components
defineExpose({
    emails
})
</script>

<template>
    <div class="w-full max-w-xl rounded-xl border border-[#66513A] bg-[#30271F] p-6">

        <!-- Header -->
        <div class="mb-5">
            <h2 class="text-xl font-semibold text-[#F5EBDD]">
                Invite Adventurers
            </h2>

            <p class="mt-2 text-sm text-[#B7A99A]">
                Invite your fellow adventurers to join your campaign.
            </p>
        </div>

        <!-- Email Input -->
        <div class="mb-3 flex gap-2">

            <input
                v-model="emailInput"
                type="email"
                placeholder="Enter an email address..."
                @keyup.enter="addEmail"
                @input="errorMessage = ''"
                class="min-w-0 flex-1 rounded-lg border border-[#66513A] bg-[#211B17] px-4 py-3 text-sm text-[#F5EBDD] outline-none transition placeholder:text-[#8D8175] focus:border-[#51D8FE] focus:ring-2 focus:ring-[#51D8FE]/20"
            />

            <button
                type="button"
                @click="addEmail"
                aria-label="Add email"
                class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#51D8FE] text-2xl text-[#211B17] transition hover:bg-[#8BE8FF] hover:shadow-[0_0_12px_rgba(81,216,254,0.4)]"
            >
                +
            </button>

        </div>

        <!-- Error Message -->
        <p
            v-if="errorMessage"
            class="mb-4 text-xs text-[#FF9C61]"
        >
            {{ errorMessage }}
        </p>

        <!-- Email List Header -->
        <div class="mb-3 flex items-center justify-between">

            <h3 class="text-sm font-semibold text-[#F5EBDD]">
                Adventurers to invite
            </h3>

            <span class="rounded-full bg-[#51D8FE]/10 px-3 py-1 text-xs text-[#51D8FE]">
                {{ emailCount }} added
            </span>

        </div>

        <!-- Email Container -->
        <div class="flex flex-col gap-2">

            <!-- Empty State -->
            <div
                v-if="emails.length === 0"
                class="rounded-lg border border-dashed border-[#554331] p-5 text-center text-sm text-[#8D8175]"
            >
                No adventurers added yet.
            </div>

            <!-- Email Items -->
            <TransitionGroup name="email-list" tag="div" class="flex flex-col gap-2">

                <div
                    v-for="(email, index) in emails"
                    :key="email"
                    class="flex items-center justify-between gap-3 rounded-lg border border-[#554331] bg-[#211B17] px-3 py-2.5"
                >

                    <div class="flex min-w-0 items-center gap-3">

                        <!-- User Icon -->
                        <div class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#493A2D] text-[#E2A8FF]">
                            <svg
                                xmlns="http://www.w3.org/2000/svg"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="1.8"
                                class="h-4 w-4"
                            >
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                                <circle cx="12" cy="7" r="4"/>
                            </svg>
                        </div>

                        <span class="truncate text-sm text-[#E8DED1]">
                            {{ email }}
                        </span>

                    </div>

                    <!-- Remove Button -->
                    <button
                        type="button"
                        @click="removeEmail(index)"
                        :aria-label="`Remove ${email}`"
                        class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-xl text-[#FF9C61] transition hover:bg-[#FF9C61]/15 hover:text-[#FFB88D]"
                    >
                        ×
                    </button>

                </div>

            </TransitionGroup>

        </div>

        <p class="mt-4 text-xs text-[#A99A89]">
            These adventurers will receive an invitation to your campaign.
        </p>

    </div>
</template>

<style scoped>
.email-list-enter-active,
.email-list-leave-active {
    transition: all 0.2s ease;
}

.email-list-enter-from {
    opacity: 0;
    transform: translateY(5px);
}

.email-list-leave-to {
    opacity: 0;
    transform: translateX(10px);
}

.email-list-leave-active {
    position: absolute;
}
</style>
