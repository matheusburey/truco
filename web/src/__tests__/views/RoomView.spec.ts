import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createRouter, createMemoryHistory } from 'vue-router'
import { setActivePinia, createPinia } from 'pinia'
import RoomView from '@/views/RoomView.vue'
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

// Mock clipboard API
Object.assign(navigator, {
  clipboard: {
    writeText: vi.fn(() => Promise.resolve()),
  },
})

const createTestRouter = () => {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/room/:code',
        component: RoomView,
      },
      {
        path: '/lobby',
        component: { template: '<div>Lobby</div>' },
      },
      {
        path: '/game/:code',
        component: { template: '<div>Game</div>' },
      },
    ],
  })
}

describe('RoomView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockLocalStorage.clear()
    vi.clearAllMocks()

    // Setup auth store
    const authStore = useAuthStore()
    authStore.currentPlayer = {
      player_id: 'player123',
      email: 'test@example.com',
      display_name: 'Test Player',
      created_at: new Date().toISOString(),
    }
    authStore.accessToken = 'mock_token'

    // Setup lobby store with room data
    const lobbyStore = useLobbyStore()
    lobbyStore.currentRoom = {
      room_code: 'ABC123',
      join_url: 'http://example.com/room/ABC123',
      mode: '1v1',
      creator_id: 'player123',
      players: [
        {
          seat: 0,
          player_id: 'player123',
          display_name: 'Test Player',
        },
      ],
      status: 'waiting',
    }
  })

  afterEach(() => {
    mockLocalStorage.clear()
    vi.clearAllMocks()
  })

  it('should render room view with room code', () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('ABC123')
    expect(wrapper.text()).toContain('1V1 Room')
  })

  it('should display player list', () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('Test Player')
    expect(wrapper.text()).toContain('Seat 1')
  })

  it('should show empty seat placeholders', () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('Waiting...')
  })

  it('should display host badge for room creator', () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('Host')
  })

  it('should show Start Game button for host', () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    const startButton = wrapper.findAll('button').find((btn) => {
      const text = btn.text()
      return text.includes('Start Game') || text.includes('Waiting for')
    })
    expect(startButton).toBeDefined()
  })

  it('should disable Start Game button when room not full', () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    const startButton = wrapper.findAll('button').find((btn) => {
      const text = btn.text()
      return text.includes('Start Game') || text.includes('Waiting for')
    })
    expect(startButton?.attributes('disabled')).toBeDefined()
  })

  it('should enable Start Game button when room is full', async () => {
    const lobbyStore = useLobbyStore()
    lobbyStore.currentRoom!.players.push({
      seat: 1,
      player_id: 'player456',
      display_name: 'Other Player',
    })

    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })
    await wrapper.vm.$nextTick()

    const startButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Start Game')
    )
    expect(startButton?.attributes('disabled')).toBeUndefined()
  })

  it('should handle copy code button', async () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    const copyCodeButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Copy Code')
    )
    await copyCodeButton?.trigger('click')
    await wrapper.vm.$nextTick()

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith('ABC123')
    expect(wrapper.text()).toContain('Copied!')
  })

  it('should handle copy link button', async () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    const copyLinkButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Copy Link')
    )
    await copyLinkButton?.trigger('click')
    await wrapper.vm.$nextTick()

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      'http://example.com/room/ABC123'
    )
    expect(wrapper.text()).toContain('Copied!')
  })

  it('should handle start game action', async () => {
    const lobbyStore = useLobbyStore()
    lobbyStore.currentRoom!.players.push({
      seat: 1,
      player_id: 'player456',
      display_name: 'Other Player',
    })

    ;(global.fetch as any).mockResolvedValueOnce({
      ok: true,
      json: async () => ({}),
    })

    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })
    await wrapper.vm.$nextTick()

    const startButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Start Game')
    )
    await startButton?.trigger('click')
    await wrapper.vm.$nextTick()

    expect(global.fetch).toHaveBeenCalledWith(
      '/api/rooms/ABC123/start',
      expect.objectContaining({
        method: 'POST',
      })
    )
  })

  it('should show waiting message for non-host players', async () => {
    const authStore = useAuthStore()
    authStore.currentPlayer = {
      player_id: 'player456',
      email: 'other@example.com',
      display_name: 'Other Player',
      created_at: new Date().toISOString(),
    }

    const lobbyStore = useLobbyStore()
    lobbyStore.currentRoom!.creator_id = 'player123'
    lobbyStore.currentRoom!.players = [
      {
        seat: 0,
        player_id: 'player123',
        display_name: 'Test Player',
      },
      {
        seat: 1,
        player_id: 'player456',
        display_name: 'Other Player',
      },
    ]

    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('Waiting for the host to start the game')
  })

  it('should hide Start Game button for non-host players', async () => {
    const authStore = useAuthStore()
    authStore.currentPlayer = {
      player_id: 'player456',
      email: 'other@example.com',
      display_name: 'Other Player',
      created_at: new Date().toISOString(),
    }

    const lobbyStore = useLobbyStore()
    lobbyStore.currentRoom!.creator_id = 'player123'
    lobbyStore.currentRoom!.players.push({
      seat: 1,
      player_id: 'player456',
      display_name: 'Other Player',
    })

    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    const startButton = wrapper.findAll('button').find((btn) =>
      btn.text().includes('Start Game')
    )
    expect(startButton).toBeUndefined()
  })

  it('should handle leave room action', async () => {
    const lobbyStore = useLobbyStore()
    const router = createTestRouter()

    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    const leaveButton = wrapper.find('.btn-back')
    await leaveButton.trigger('click')
    await wrapper.vm.$nextTick()

    expect(lobbyStore.currentRoom).toBeNull()
  })

  it('should display 2v2 room correctly', () => {
    const lobbyStore = useLobbyStore()
    lobbyStore.currentRoom!.mode = '2v2'
    lobbyStore.currentRoom!.players = Array.from({ length: 4 }, (_, i) => ({
      seat: i,
      player_id: `player${i}`,
      display_name: `Player ${i + 1}`,
    }))

    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.text()).toContain('2V2 Room')
    expect(wrapper.text()).toContain('4 players')
    expect(wrapper.findAll('.player-card')).toHaveLength(4)
  })

  it('should apply design token colors', () => {
    const router = createTestRouter()
    const wrapper = mount(RoomView, {
      global: {
        plugins: [router],
      },
    })

    const container = wrapper.find('.room-container')
    expect(container.exists()).toBe(true)

    const styles = window.getComputedStyle(container.element)
    expect(styles.backgroundColor).toBeTruthy()
  })
})
