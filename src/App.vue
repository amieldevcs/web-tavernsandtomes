<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import MainHeader from './components/base/MainHeader.vue'
import DashboardSidebar from './components/dashboard/DashboardSidebar.vue'
import StatusBar from './components/dashboard/StatusBar.vue';
import ToolBar from './components/elements/ToolBar.vue';
import 'rpg-awesome/css/rpg-awesome.min.css';

const route = useRoute()
</script>

<template>
  
  <!-- Login/register pages: just the page, no sidebar or header. -->
  <RouterView v-if="route.meta.layout === 'auth'" />

  <div v-else class="min-h-screen pt-16">
    <DashboardSidebar />
    <MainHeader />
    <main class="px-4 pt-20 pb-8 md:ml-[17vw] md:px-8 md:pt-8">

      <RouterView />
      <StatusBar />

    </main>
  </div>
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
