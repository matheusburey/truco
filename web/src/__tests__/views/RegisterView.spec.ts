import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { createPinia } from 'pinia'
import RegisterView from '@/views/RegisterView.vue'
import LoginView from '@/views/LoginView.vue'

const createTestRouter = () => {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/register', component: RegisterView },
      { path: '/login', component: LoginView },
    ],
  })
}

describe('RegisterView', () => {
  it('should render registration form', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
      global: {
        plugins: [router, pinia],
      },
    })
    expect(wrapper.find('h1').text()).toContain('Create Account')
    expect(wrapper.find('form').exists()).toBe(true)
  })

  it('should have all required form fields', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
      global: {
        plugins: [router, pinia],
      },
    })
    const inputs = wrapper.findAll('input')

    const hasDisplayName = inputs.some((input) => input.attributes('id') === 'display-name')
    const hasEmail = inputs.some((input) => input.attributes('id') === 'email')
    const hasPassword = inputs.some((input) => input.attributes('id') === 'password')

    expect(hasDisplayName).toBe(true)
    expect(hasEmail).toBe(true)
    expect(hasPassword).toBe(true)
  })

  it('should show validation errors on invalid input', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const emailInput = wrapper.find('#email')
    const passwordInput = wrapper.find('#password')

    await emailInput.setValue('invalid-email')
    await emailInput.trigger('blur')
    await wrapper.vm.$nextTick()

    const errorMessages = wrapper.findAll('.error-message')
    expect(errorMessages.length).toBeGreaterThan(0)
  })

  it('should validate empty display name', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const displayNameInput = wrapper.find('#display-name')
    await displayNameInput.setValue('')
    await displayNameInput.trigger('blur')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Display name is required')
  })

  it('should validate email format', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const emailInput = wrapper.find('#email')
    await emailInput.setValue('not-an-email')
    await emailInput.trigger('blur')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('valid email')
  })

  it('should validate password length', async () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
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

  it('should have link to login view', () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/register', component: RegisterView },
        { path: '/login', component: LoginView },
      ],
    })
    const pinia = createPinia()

    const wrapper = mount(RegisterView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const link = wrapper.find('a[href="/login"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('Sign in')
  })

  it('should have submit button', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
      global: {
        plugins: [router, pinia],
      },
    })

    const submitButton = wrapper.find('button[type="submit"]')
    expect(submitButton.exists()).toBe(true)
  })

  it('should apply design tokens styling', () => {
    const router = createTestRouter()
    const pinia = createPinia()
    const wrapper = mount(RegisterView, {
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
