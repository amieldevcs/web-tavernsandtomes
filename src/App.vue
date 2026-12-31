<script setup lang="ts">
import { ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import MainHeader from './components/base/MainHeader.vue'
import BottomNav from './components/base/BottomNav.vue'
import DashboardSidebar from './components/dashboard/DashboardSidebar.vue'
import ConfirmDialog from './components/common/ConfirmDialog.vue'
import ToastStack from './components/common/ToastStack.vue';
import { useHidingBars } from './composables/useHidingBars'
import { usePageMotion } from './composables/usePageMotion'
import { useUiStore } from './stores/ui';
import 'rpg-awesome/css/rpg-awesome.min.css';

const route = useRoute()
const ui = useUiStore()

const main = ref<HTMLElement | null>(null)
useHidingBars()
usePageMotion(() => main.value)
</script>

<template>
  
  <!-- Login/register pages: just the page, no sidebar or header. -->
  <RouterView v-if="route.meta.layout === 'auth'" />

  <div v-else class="min-h-screen pt-20">
    <DashboardSidebar />
    <MainHeader />
    <BottomNav />
    <!-- The left margin follows the sidebar's width (collapsed or not), animated with it. -->
    <main ref="main" class="px-3 pt-1 pb-[calc(var(--bottom-nav)+5rem)] transition-[margin] md:pb-24 xl:pb-8 duration-300 md:px-5 md:pt-6 xl:px-8 xl:pt-8" :class="ui.mainOffsetClass">

      <RouterView />

    </main>
  </div>

  <!-- CRUD responses (bottom right), on every layout. -->
  <ToastStack />
  <!-- "Are you sure?", on every layout too. -->
  <ConfirmDialog />
</template>

<style>
/* Reserve the scrollbar's space even when there is no scrollbar, so the layout doesn't
   shift sideways when a page grows past the screen height (e.g. a longer quick-log form). */
html {
  scrollbar-gutter: stable;
}

body {
  /* background: url('@/assets/app/background.jpg'); */
  /* background-size: cover; */
  /* background-position: center; */
  /* background-repeat: no-repeat; */
  /* min-height: 100vh; */
  background-color: var(--color-app-base);
  margin: 0;
}

</style>
