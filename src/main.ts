import './assets/main.css'

import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome'
import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { setUnauthorizedHandler } from './api/client'
import { useAuthStore } from './stores/auth'


const app = createApp(App)
const pinia = createPinia()

app.component('font-awesome-icon', FontAwesomeIcon)
app.use(pinia)
app.use(router)


// If any API call returns 401 while we think we're logged in, the session
// expired. Clear the user and send them to login, remembering where they were.
// (If we weren't logged in, say the startup "who am I?" check, do nothing.)
setUnauthorizedHandler(() => {
  const auth = useAuthStore(pinia)
  if (!auth.user) return
  auth.clearUser()
  router.push({ name: 'login', query: { redirect: router.currentRoute.value.fullPath } })
})

// Scrolling with the mouse over a focused number box changes the number. Most of our boxes are text
// (NumberInput), this covers the ones that aren't: the box loses focus and the page just scrolls.
document.addEventListener('wheel', () => {
  const box = document.activeElement
  if (box instanceof HTMLInputElement && box.type === 'number') box.blur()
}, { passive: true })

app.mount('#app')
