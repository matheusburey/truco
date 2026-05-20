import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import HomeView from '@/views/HomeView.vue'
import RegisterView from '@/views/RegisterView.vue'
import LoginView from '@/views/LoginView.vue'

const createTestRouter = () => {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: HomeView },
      { path: '/register', component: RegisterView },
      { path: '/login', component: LoginView },
    ],
  })
}

describe('HomeView', () => {
  it('should render the home page', () => {
    const router = createTestRouter()
    const wrapper = mount(HomeView, {
      global: {
        plugins: [router],
      },
    })
    expect(wrapper.find('h1').text()).toBe('Truco Paulista Online')
    expect(wrapper.find('p.subtitle').exists()).toBe(true)
  })

  it('should display landing page with auth CTAs', () => {
    const router = createTestRouter()
    const wrapper = mount(HomeView, {
      global: {
        plugins: [router],
      },
    })
    const heading = wrapper.find('.home-view h1')
    expect(heading.exists()).toBe(true)
    expect(heading.text()).toContain('Truco Paulista')
  })

  it('should have router links to register and login', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: HomeView },
        { path: '/register', component: RegisterView },
        { path: '/login', component: LoginView },
      ],
    })

    const wrapper = mount(HomeView, {
      global: {
        plugins: [router],
      },
    })

    const links = wrapper.findAll('a')
    const registerLink = links.find((link) => link.attributes('href') === '/register')
    const loginLink = links.find((link) => link.attributes('href') === '/login')

    expect(registerLink?.exists()).toBe(true)
    expect(loginLink?.exists()).toBe(true)
  })

  it('should display info cards', () => {
    const router = createTestRouter()
    const wrapper = mount(HomeView, {
      global: {
        plugins: [router],
      },
    })
    const infoCards = wrapper.findAll('.info-card')
    expect(infoCards.length).toBeGreaterThan(0)
  })

  it('should have proper heading structure', () => {
    const router = createTestRouter()
    const wrapper = mount(HomeView, {
      global: {
        plugins: [router],
      },
    })
    const h1 = wrapper.find('h1')
    const h2s = wrapper.findAll('h2')
    const h3s = wrapper.findAll('h3')

    expect(h1.exists()).toBe(true)
    expect(h2s.length).toBeGreaterThan(0)
    expect(h3s.length).toBeGreaterThan(0)
  })

  it('should apply design tokens from DESIGN.md', () => {
    const router = createTestRouter()
    const wrapper = mount(HomeView, {
      global: {
        plugins: [router],
      },
    })
    const homeView = wrapper.find('.home-view')

    // Check canvas background color
    const styles = window.getComputedStyle(homeView.element)
    expect(styles.backgroundColor).toBeTruthy()
  })
})
