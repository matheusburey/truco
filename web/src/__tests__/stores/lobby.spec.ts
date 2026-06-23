import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useLobbyStore } from '@/stores/lobby'
import { useAuthStore } from '@/stores/auth'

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

describe('useLobbyStore', () => {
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
  })

  afterEach(() => {
    mockLocalStorage.clear()
    vi.clearAllMocks()
  })

  describe('createRoom', () => {
    it('should create a room with 1v1 mode', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          room_code: 'ABC123',
          join_url: 'http://example.com/room/ABC123',
          mode: '1v1',
          creator_id: 'player123',
          players: [
            { seat: 0, player_id: 'player123', display_name: 'Test Player' }
          ],
          status: 'waiting',
        }),
      })

      await store.createRoom('1v1')

      expect(store.currentRoom).toBeDefined()
      expect(store.currentRoom?.room_code).toBe('ABC123')
      expect(store.currentRoom?.mode).toBe('1v1')
      expect(store.currentRoom?.creator_id).toBe('player123')
    })

    it('should create a room with 2v2 mode', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          room_code: 'XYZ789',
          join_url: 'http://example.com/room/XYZ789',
          mode: '2v2',
          creator_id: 'player123',
          players: [
            { seat: 0, player_id: 'player123', display_name: 'Test Player' }
          ],
          status: 'waiting',
        }),
      })

      await store.createRoom('2v2')

      expect(store.currentRoom?.mode).toBe('2v2')
    })

    it('should add creator to players list', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          room_code: 'ABC123',
          join_url: 'http://example.com/room/ABC123',
          mode: '1v1',
          creator_id: 'player123',
          players: [
            { seat: 0, player_id: 'player123', display_name: 'Test Player' }
          ],
          status: 'waiting',
        }),
      })

      await store.createRoom('1v1')

      expect(store.currentRoom?.players).toHaveLength(1)
      expect(store.currentRoom?.players[0].player_id).toBe('player123')
      expect(store.currentRoom?.players[0].display_name).toBe('Test Player')
    })

    it('should set isCreatingRoom flag', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(() => {
              resolve({
                ok: true,
                json: async () => ({
                  room_code: 'ABC123',
                  join_url: 'http://example.com/room/ABC123',
                  mode: '1v1',
                  creator_id: 'player123',
                  players: [],
                  status: 'waiting',
                }),
              })
            }, 100)
          })
      )

      const promise = store.createRoom('1v1')
      expect(store.isCreatingRoom).toBe(true)

      await promise
      expect(store.isCreatingRoom).toBe(false)
    })

    it('should handle create room error', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'Failed to create room' }),
      })

      await expect(store.createRoom('1v1')).rejects.toThrow()
      expect(store.error).toContain('Failed to create room')
    })
  })

  describe('joinRoom', () => {
    it('should join an existing room', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          room_code: 'ABC123',
          join_url: 'http://example.com/room/ABC123',
          mode: '1v1',
          creator_id: 'other_player',
          players: [
            { seat: 0, player_id: 'other_player', display_name: 'Other Player' },
            { seat: 1, player_id: 'player123', display_name: 'Test Player' },
          ],
          status: 'waiting',
        }),
      })

      await store.joinRoom('ABC123')

      expect(store.currentRoom?.room_code).toBe('ABC123')
      expect(store.currentRoom?.players).toHaveLength(2)
    })

    it('should set isJoiningRoom flag', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            setTimeout(() => {
              resolve({
                ok: true,
                json: async () => ({
                  room_code: 'ABC123',
                  join_url: 'http://example.com/room/ABC123',
                  mode: '1v1',
                  creator_id: 'other_player',
                  players: [],
                  status: 'waiting',
                }),
              })
            }, 100)
          })
      )

      const promise = store.joinRoom('ABC123')
      expect(store.isJoiningRoom).toBe(true)

      await promise
      expect(store.isJoiningRoom).toBe(false)
    })

    it('should handle join room error', async () => {
      const store = useLobbyStore()

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'Room not found' }),
      })

      await expect(store.joinRoom('INVALID')).rejects.toThrow()
      expect(store.error).toContain('Room not found')
    })
  })

  describe('startGame', () => {
    it('should call start game API', async () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'player123',
        players: [
          { seat: 0, player_id: 'player123', display_name: 'Test Player' },
          { seat: 1, player_id: 'player456', display_name: 'Other Player' },
        ],
        status: 'waiting',
      }

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: true,
        json: async () => ({}),
      })

      await store.startGame()

      expect(global.fetch).toHaveBeenCalledWith(
        '/api/rooms/ABC123/start',
        expect.objectContaining({ method: 'POST' })
      )
    })

    it('should handle start game error', async () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'player123',
        players: [{ seat: 0, player_id: 'player123', display_name: 'Test Player' }],
        status: 'waiting',
      }

      ;(global.fetch as any).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'Failed to start game' }),
      })

      await expect(store.startGame()).rejects.toThrow()
      expect(store.error).toContain('Failed to start game')
    })
  })

  describe('isHost', () => {
    it('should return true if current player is room host', () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'player123',
        players: [{ seat: 0, player_id: 'player123', display_name: 'Test Player' }],
        status: 'waiting',
      }

      expect(store.isHost).toBe(true)
    })

    it('should return false if current player is not room host', () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'other_player',
        players: [{ seat: 0, player_id: 'player123', display_name: 'Test Player' }],
        status: 'waiting',
      }

      expect(store.isHost).toBe(false)
    })
  })

  describe('roomFull', () => {
    it('should return true when 1v1 room has 2 players', () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'player123',
        players: [
          { seat: 0, player_id: 'player123', display_name: 'Player 1' },
          { seat: 1, player_id: 'player456', display_name: 'Player 2' },
        ],
        status: 'waiting',
      }

      expect(store.roomFull).toBe(true)
    })

    it('should return true when 2v2 room has 4 players', () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '2v2',
        creator_id: 'player123',
        players: Array.from({ length: 4 }, (_, i) => ({
          seat: i,
          player_id: `player${i}`,
          display_name: `Player ${i}`,
        })),
        status: 'waiting',
      }

      expect(store.roomFull).toBe(true)
    })

    it('should return false when room is not full', () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'player123',
        players: [{ seat: 0, player_id: 'player123', display_name: 'Player 1' }],
        status: 'waiting',
      }

      expect(store.roomFull).toBe(false)
    })
  })

  describe('clearRoom', () => {
    it('should clear room state', () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'player123',
        players: [{ seat: 0, player_id: 'player123', display_name: 'Test Player' }],
        status: 'waiting',
      }
      store.error = 'Some error'

      store.clearRoom()

      expect(store.currentRoom).toBeNull()
      expect(store.error).toBeNull()
    })
  })

  describe('polling', () => {
    it('should start and stop polling without errors', async () => {
      const store = useLobbyStore()
      store.currentRoom = {
        room_code: 'ABC123',
        join_url: 'http://example.com/room/ABC123',
        mode: '1v1',
        creator_id: 'player123',
        players: [{ seat: 0, player_id: 'player123', display_name: 'Test Player' }],
        status: 'waiting',
      }

      ;(global.fetch as any).mockResolvedValue({
        ok: true,
        json: async () => ({
          room_code: 'ABC123',
          join_url: 'http://example.com/room/ABC123',
          mode: '1v1',
          creator_id: 'player123',
          players: [
            { seat: 0, player_id: 'player123', display_name: 'Test Player' },
            { seat: 1, player_id: 'player456', display_name: 'Other Player' },
          ],
          status: 'waiting',
        }),
      })

      // Should not throw
      store.startPolling()
      await new Promise((resolve) => setTimeout(resolve, 100))
      store.stopPolling()

      expect(true).toBe(true)
    })
  })
})
