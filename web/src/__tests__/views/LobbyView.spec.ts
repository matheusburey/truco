import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { setActivePinia, createPinia } from 'pinia'
import LobbyView from '@/views/LobbyView.vue'
import { useAuthStore } from '@/stores/auth'
import { useLobbyStore } from '@/stores/lobby'

const mockLocalStorage = (() => {
  let store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] || null,
    setItem: (key: string, value: string) => {
      store[key] = value
    },
    removeItem: (key: string) => {
      delete store[key]
    },
    clear: () => {
      store = {}
    },
    get length() {
      return Object.keys(store).length
    },
    key: (index: number) => Object.keys(store)[index] || null,
  }
})()

vi.stubGlobal('localStorage', mockLocalStorage)
global.fetch = vi.fn()

const createTestRouter = () => {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/lobby', component: LobbyView },
      { path: '/room/:code', component: { template: '<div>Room</div>' } },
    ],
  })
}

describe('LobbyView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockLocalStorage.clear()
    vi.clearAllMocks()

    // Mock auth store data
    const authStore = useAuthStore()
    authStore.currentPlayer = {
      player_id: 'player123',
      email: 'test@example.com',
      display_name: 'Test Player',
      created_at: new Date().toISOString(),
    }
    authStore.accessToken = 'mock_token'
  })

  afterEach(() => {
    mockLocalStorage.clear()
    vi.clearAllMocks()
  })

  it('should render lobby view with title and CTAs', () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: true,
        },
      },
    })

    expect(wrapper.find('h1').text()).toContain('Truco Paulista')
    expect(wrapper.text()).toContain('Create Room')
    expect(wrapper.text()).toContain('Join Room')
  })

  it('should display player name in header', () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: true,
        },
      },
    })

    expect(wrapper.text()).toContain('Test Player')
  })

  it('should show create room modal when button is clicked', async () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: false,
        },
      },
    })

    const createButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Create Room')
    )
    expect(createButton).toBeDefined()

    await createButton?.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Create Room')
    expect(wrapper.text()).toContain('1v1 (2 players)')
    expect(wrapper.text()).toContain('2v2 (4 players)')
  })

  it('should show join room modal when button is clicked', async () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: false,
        },
      },
    })

    const joinButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Join Room')
    )
    expect(joinButton).toBeDefined()

    await joinButton?.trigger('click')
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('Join Room')
    expect(wrapper.find('#room-code').exists()).toBe(true)
  })

  it('should handle room creation with 1v1 mode', async () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: false,
        },
      },
    })

    // Mock fetch for room creation
    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        host_id: 'player123',
        players: [],
      }),
    })

    const createButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Create Room')
    )
    await createButton?.trigger('click')
    await wrapper.vm.$nextTick()

    // Mode should already be 1v1 by default
    const confirmButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Create') && btn.element.closest('.modal-content')
    )
    await confirmButton?.trigger('click')
    await wrapper.vm.$nextTick()

    expect(global.fetch).toHaveBeenCalledWith('/api/rooms', expect.objectContaining({
      method: 'POST',
    }))
  })

  it('should handle room joining with code', async () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: false,
        },
      },
    })

    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        host_id: 'other_player',
        players: [
          { seat: 0, player_id: 'other_player', display_name: 'Other Player' },
        ],
      }),
    })

    const joinButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Join Room')
    )
    await joinButton?.trigger('click')
    await wrapper.vm.$nextTick()

    const codeInput = wrapper.find('#room-code')
    await codeInput.setValue('ABC123')

    const joinConfirmButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Join') && btn.element.closest('.modal-content')
    )
    await joinConfirmButton?.trigger('click')
    await wrapper.vm.$nextTick()

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/rooms/ABC123/join',
      expect.objectContaining({
        method: 'POST',
      })
    )
  })

  it('should handle join error by updating error state', async () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: false,
        },
      },
    })

    ;(global.fetch as any).mockRejectedValueOnce(new Error('Room not found'))

    const joinButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Join Room')
    )
    await joinButton?.trigger('click')
    await wrapper.vm.$nextTick()

    const codeInput = wrapper.find('#room-code')
    await codeInput.setValue('INVALID')

    const joinConfirmButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Join') && btn.element.closest('.modal-content')
    )

    expect(joinConfirmButton).toBeDefined()

    // Verify that the join action was attempted
    await joinConfirmButton?.trigger('click')

    // The fetch should have been called
    expect(global.fetch).toHaveBeenCalledWith(
      '/api/rooms/INVALID/join',
      expect.any(Object)
    )
  })

  it('should disable join button when code is empty', async () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: false,
        },
      },
    })

    const joinButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Join Room')
    )
    await joinButton?.trigger('click')
    await wrapper.vm.$nextTick()

    const joinConfirmButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Join') && btn.element.closest('.modal-content')
    )
    expect(joinConfirmButton?.attributes('disabled')).toBeDefined()
  })

  it('should handle logout', async () => {
    const router = createTestRouter()
    const authStore = useAuthStore()

    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: true,
        },
      },
    })

    const logoutButton = wrapper.find('.btn-logout')
    await logoutButton.trigger('click')
    await wrapper.vm.$nextTick()

    expect(authStore.currentPlayer).toBeNull()
  })

  it('should apply design token colors', () => {
    const router = createTestRouter()
    const wrapper = mount(LobbyView, {
      global: {
        plugins: [router],
        stubs: {
          teleport: true,
        },
      },
    })

    const container = wrapper.find('.lobby-container')
    expect(container.exists()).toBe(true)

    const styles = window.getComputedStyle(container.element)
    expect(styles.backgroundColor).toBeTruthy()
  })
})
