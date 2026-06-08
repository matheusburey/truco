import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import LoginView from '@/views/LoginView.vue'
import RegisterView from '@/views/RegisterView.vue'

const createTestRouter = () => {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/login', component: LoginView },
      { path: '/register', component: RegisterView },
    ],
  })
}

describe('LoginView', () => {
  it('should render login form', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    expect(wrapper.find('h1').text()).toContain('Sign In')
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('should have email and password fields', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    const inputs = wrapper.findAll('input')

    const hasEmail = inputs.some((input) => input.attributes('id') === 'email')
    const hasPassword = inputs.some((input) => input.attributes('id') === 'password')

    expect(hasEmail).toBe(true)
    expect(hasPassword).toBe(true)
  })

  it('should not have display name field', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    const inputs = wrapper.findAll('input')
    const hasDisplayName = inputs.some((input) => input.attributes('id') === 'display-name')

    expect(hasDisplayName).toBe(false)
  })

  it('should validate empty email', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const emailInput = wrapper.find('#email')
    await emailInput.setValue('')
    await emailInput.trigger('blur')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Email is required')
  })

  it('should validate email format', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const emailInput = wrapper.find('#email')
    await emailInput.setValue('invalid@')
    await emailInput.trigger('blur')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('valid email')
  })

  it('should validate empty password', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const passwordInput = wrapper.find('#password')
    await passwordInput.setValue('')
    await passwordInput.trigger('blur')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Password is required')
  })

  it('should validate password length', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const passwordInput = wrapper.find('#password')
    await passwordInput.setValue('short')
    await passwordInput.trigger('blur')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('at least 8 characters')
  })

  it('should have link to register view', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/login', component: LoginView },
        { path: '/register', component: RegisterView },
      ],
    })
    const pinia = createPinia()

    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const link = wrapper.find('a[href="/register"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('Create one')
  })

  it('should apply design tokens styling', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(LoginView, {
      global: {
        plugins: [router, pinia],
      },
    })
    const formContainer = wrapper.find('.form-container')

    expect(formContainer.exists()).toBe(true)
    const styles = window.getComputedStyle(formContainer.element)
    expect(styles.backgroundColor).toBeTruthy()
  })
})
