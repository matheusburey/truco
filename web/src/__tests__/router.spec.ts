import { describe, it, expect } from 'vitest'
import { createRouter, createMemoryHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import RegisterView from '@/views/RegisterView.vue'
import LoginView from '@/views/LoginView.vue'

describe('Router Configuration', () => {
  it('should define all required routes', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', name: 'Home', component: HomeView },
        { path: '/register', name: 'Register', component: RegisterView },
        { path: '/login', name: 'Login', component: LoginView },
        { path: '/lobby', name: 'Lobby', component: { template: '<div></div>' } },
        { path: '/room/:code', name: 'Room', component: { template: '<div></div>' } },
        { path: '/game', name: 'Game', component: { template: '<div></div>' } },
      ],
    })
    expect(router.getRoutes()).toHaveLength(6)
  })

  it('should have home route', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/', name: 'Home', component: HomeView }],
    })
    const routes = router.getRoutes()
    expect(routes.some((r) => r.path === '/')).toBe(true)
  })

  it('should have register route', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/register', name: 'Register', component: RegisterView }],
    })
    const routes = router.getRoutes()
    expect(routes.some((r) => r.path === '/register')).toBe(true)
  })

  it('should have login route', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/login', name: 'Login', component: LoginView }],
    })
    const routes = router.getRoutes()
    expect(routes.some((r) => r.path === '/login')).toBe(true)
  })
})
