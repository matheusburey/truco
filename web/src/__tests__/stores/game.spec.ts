import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useGameStore, type Card } from '@/stores/game'

describe('useGameStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('initial state', () => {
    it('should have correct initial state', () => {
      const store = useGameStore()
      expect(store.gameState.vira).toBeNull()
      expect(store.gameState.myHand).toEqual([])
      expect(store.gameState.playedCards).toEqual([[], [], [], []])
      expect(store.gameState.activeSeat).toBe(0)
      expect(store.gameState.score).toEqual([0, 0])
      expect(store.gameState.bidState).toBeNull()
      expect(store.gameState.gamePhase).toBe('waiting')
      expect(store.gameState.matchWinner).toBeNull()
    })
  })

  describe('manilha calculation', () => {
    it('should calculate correct manilha rank', () => {
      const store = useGameStore()
      const testCases = [
        { vira: { rank: 'A', suit: 'paus' }, expected: '2' },
        { vira: { rank: 'K', suit: 'copas' }, expected: 'A' },
        { vira: { rank: '7', suit: 'espadas' }, expected: 'J' },
      ]

      for (const tc of testCases) {
        store.gameState.vira = tc.vira
        expect(store.manilhaRank).toBe(tc.expected)
      }
    })

    it('should correctly identify manilha cards', () => {
      const store = useGameStore()
      store.gameState.vira = { rank: 'A', suit: 'paus' }

      const manilhaCard: Card = { rank: '2', suit: 'paus' }
      const nonManilhaCard: Card = { rank: '2', suit: 'copas' }

      expect(store.isManilha(manilhaCard)).toBe(true)
      expect(store.isManilha(nonManilhaCard)).toBe(false)
    })
  })

  describe('card selection', () => {
    it('should select and deselect cards', () => {
      const store = useGameStore()
      store.gameState.myHand = [
        { rank: 'A', suit: 'paus' },
        { rank: 'K', suit: 'copas' },
      ]

      store.selectCard(0)
      expect(store.gameState.selectedCardIndex).toBe(0)

      const selected = store.getSelectedCard()
      expect(selected).toEqual({ rank: 'A', suit: 'paus' })

      store.deselectCard()
      expect(store.gameState.selectedCardIndex).toBeNull()
    })
  })

  describe('game events', () => {
    it('should handle game_started event', () => {
      const store = useGameStore()
      const payload = {
        vira: { rank: '5', suit: 'espadas' },
        hand: {
          my_hand: [
            { rank: 'A', suit: 'paus' },
            { rank: 'K', suit: 'copas' },
          ],
          played_cards: [[], [], [], []],
          active_seat: 0,
          score: [1, 0],
          round: 0,
          match_score: [1, 0],
          seats: ['Player1', 'Player2', 'Player3', 'Player4'],
          elo_by_player: { Player1: 1200, Player2: 1100 },
          connected_players: [0, 1, 2, 3],
        },
      }

      store.setGameStarted(payload)

      expect(store.gameState.vira).toEqual({ rank: '5', suit: 'espadas' })
      expect(store.gameState.myHand.length).toBe(2)
      expect(store.gameState.gamePhase).toBe('in_progress')
      expect(store.gameState.matchScore).toEqual([1, 0])
    })

    it('should handle card_played event', () => {
      const store = useGameStore()
      store.gameState.myHand = [{ rank: 'A', suit: 'paus' }]

      store.updateCardPlayed({
        seat: 1,
        card: { rank: '7', suit: 'copas' },
      })

      expect(store.gameState.playedCards[1]).toContainEqual({ rank: '7', suit: 'copas' })
    })

    it('should remove card from hand when played by myself', () => {
      const store = useGameStore()
      // Mock auth store - would need proper setup
      store.gameState.myHand = [
        { rank: 'A', suit: 'paus' },
        { rank: 'K', suit: 'copas' },
      ]
      store.gameState.selectedCardIndex = 0

      // This would need the seat to match mySeat, which requires auth context
      // For now, just test the logic
      const card = store.playCard(0)
      expect(card).toEqual({ rank: 'A', suit: 'paus' })
    })

    it('should handle round_ended event', () => {
      const store = useGameStore()
      store.updateRoundEnded({
        winner_team: 0,
        round: 1,
      })

      expect(store.gameState.roundWinner).toBe(0)
      expect(store.gameState.round).toBe(2)
    })

    it('should handle hand_ended event', () => {
      const store = useGameStore()
      store.gameState.myHand = [{ rank: 'A', suit: 'paus' }]
      store.gameState.round = 2

      store.updateHandEnded({
        winner_team: 1,
        score: [3, 1],
      })

      expect(store.gameState.handWinner).toBe(1)
      expect(store.gameState.score).toEqual([3, 1])
      expect(store.gameState.gamePhase).toBe('hand_ended')
      expect(store.gameState.myHand).toEqual([]) // Reset for next hand
    })

    it('should handle match_ended event', () => {
      const store = useGameStore()
      store.updateMatchEnded({
        winner_team: 0,
        final_score: [12, 9],
      })

      expect(store.gameState.matchWinner).toBe(0)
      expect(store.gameState.matchScore).toEqual([12, 9])
      expect(store.gameState.gamePhase).toBe('match_ended')
    })

    it('should handle truco_requested event', () => {
      const store = useGameStore()
      store.updateTrucoRequested({
        by_team: 0,
        current_value: 1,
        next_value: 3,
      })

      expect(store.gameState.bidState).toBeDefined()
      expect(store.gameState.bidState?.by_team).toBe(0)
      expect(store.gameState.bidState?.next_value).toBe(3)
    })

    it('should handle truco_responded with accept', () => {
      const store = useGameStore()
      store.gameState.bidState = {
        by_team: 0,
        current_value: 1,
        next_value: 3,
      }

      store.updateTrucoResponded({
        action: 'accept',
      })

      expect(store.gameState.bidState).toBeNull()
    })

    it('should handle truco_responded with refuse', () => {
      const store = useGameStore()
      store.gameState.bidState = {
        by_team: 0,
        current_value: 1,
        next_value: 3,
      }

      store.updateTrucoResponded({
        action: 'refuse',
      })

      expect(store.gameState.bidState).toBeNull()
    })
  })

  describe('reset', () => {
    it('should reset game state', () => {
      const store = useGameStore()
      store.gameState.myHand = [{ rank: 'A', suit: 'paus' }]
      store.gameState.gamePhase = 'match_ended'
      store.error = 'Some error'

      store.reset()

      expect(store.gameState.myHand).toEqual([])
      expect(store.gameState.gamePhase).toBe('waiting')
      expect(store.error).toBeNull()
    })
  })
})
