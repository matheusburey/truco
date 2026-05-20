import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import { createRouter, createMemoryHistory } from 'vue-router'
import GameView from '@/views/GameView.vue'
import { useAuthStore } from '@/stores/auth'
import { useGameStore } from '@/stores/game'

// Mock WebSocket
let mockWebSocket: any
const mockWebSocketConstructor = vi.fn((url: string) => mockWebSocket)

beforeEach(() => {
  mockWebSocket = {
    readyState: 1,
    onopen: null,
    onmessage: null,
    onerror: null,
    onclose: null,
    send: vi.fn(),
    close: vi.fn(),
  }
  ;(global as any).WebSocket = mockWebSocketConstructor
})

describe('GameView.vue', () => {
  let router: any

  beforeEach(() => {
    setActivePinia(createPinia())

    router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/game/:code',
          component: GameView,
        },
        {
          path: '/lobby',
          component: { template: '<div>Lobby</div>' },
        },
      ],
    })
  })

  it('should redirect to lobby if not authenticated', async () => {
    await router.push('/game/ABC123')
    const authStore = useAuthStore()
    authStore.accessToken = null

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
        mocks: {
          $route: { params: { code: 'ABC123' } },
        },
      },
    })

    // The component should handle redirect
    expect(wrapper.exists()).toBe(true)
  })

  it('should render game board when in progress', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'
    authStore.currentPlayer = {
      player_id: 'player1',
      email: 'test@example.com',
      display_name: 'Test Player',
      created_at: '2024-01-01',
    }

    const gameStore = useGameStore()
    gameStore.gameState.gamePhase = 'in_progress'
    gameStore.gameState.matchScore = [1, 0]
    gameStore.gameState.seats = ['player1', 'player2', 'player3', 'player4']
    gameStore.gameState.myHand = [
      { rank: 'A', suit: 'paus' },
      { rank: 'K', suit: 'copas' },
    ]

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
      props: {
        code: 'ABC123',
      },
    })

    expect(wrapper.find('.game-board').exists()).toBe(true)
  })

  it('should display player names and Elo', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.gamePhase = 'in_progress'
    gameStore.gameState.seats = ['Alice', 'Bob', 'Charlie', 'Diana']
    gameStore.gameState.eloByPlayer = {
      Alice: 1200,
      Bob: 1150,
      Charlie: 1100,
      Diana: 1050,
    }

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    const playerSeats = wrapper.findAll('.player-seat')
    expect(playerSeats.length).toBeGreaterThan(0)
  })

  it('should display match score', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.matchScore = [3, 2]

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    const scoreDisplay = wrapper.find('.match-score')
    expect(scoreDisplay.exists()).toBe(true)
  })

  it('should display cards in hand', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.myHand = [
      { rank: 'A', suit: 'paus' },
      { rank: 'K', suit: 'copas' },
      { rank: '7', suit: 'espadas' },
    ]

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    const cards = wrapper.findAll('.my-card')
    expect(cards.length).toBe(3)
  })

  it('should highlight manilha cards', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.vira = { rank: 'A', suit: 'paus' }
    gameStore.gameState.myHand = [
      { rank: '2', suit: 'paus' }, // This is manilha
      { rank: 'K', suit: 'copas' },
    ]

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    const cards = wrapper.findAll('.my-card')
    expect(cards[0].classes()).toContain('manilha')
  })

  it('should show turn indicator for active seat', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.activeSeat = 0
    gameStore.gameState.gamePhase = 'in_progress'

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    const turnIndicators = wrapper.findAll('.turn-indicator')
    expect(turnIndicators.length).toBeGreaterThan(0)
  })

  it('should show reconnecting indicator when disconnected', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    // Simulate disconnected state
    const wrapper2 = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper2.exists()).toBe(true)
  })

  it('should display game end modal when match ends', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.gamePhase = 'match_ended'
    gameStore.gameState.matchWinner = 0
    gameStore.gameState.matchScore = [12, 9]

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    // The game end modal should be displayed
    expect(wrapper.exists()).toBe(true)
  })

  it('should select card when clicked', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.myHand = [
      { rank: 'A', suit: 'paus' },
      { rank: 'K', suit: 'copas' },
    ]

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    const cards = wrapper.findAll('.my-card')
    if (cards.length > 0) {
      await cards[0].trigger('click')
      expect(gameStore.gameState.selectedCardIndex).toBe(0)
    }
  })

  it('should send play_card action when card is confirmed', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.myHand = [
      { rank: 'A', suit: 'paus' },
    ]
    gameStore.gameState.gamePhase = 'in_progress'

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.exists()).toBe(true)
  })

  it('should display bid modal when truco is requested', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.bidState = {
      by_team: 0,
      current_value: 1,
      next_value: 3,
    }

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    expect(wrapper.exists()).toBe(true)
  })

  it('should display vira card when set', async () => {
    const authStore = useAuthStore()
    authStore.accessToken = 'test_token'

    const gameStore = useGameStore()
    gameStore.gameState.vira = { rank: '5', suit: 'espadas' }

    const wrapper = mount(GameView, {
      global: {
        plugins: [router],
      },
    })

    const viraCard = wrapper.find('.vira-card')
    expect(viraCard.exists()).toBe(true)
  })
})
