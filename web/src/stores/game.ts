import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { useAuthStore } from './auth'

export interface Card {
  rank: string // "A","2","3","4","5","6","7","J","Q","K"
  suit: string // "paus","copas","espadas","ouros"
}

export interface BidState {
  by_team: number
  current_value: number
  next_value: number
}

export interface GameState {
  vira: Card | null
  myHand: Card[]
  playedCards: Card[][] // [4] seats
  activeSeat: number
  score: [number, number] // teams
  bidState: BidState | null
  round: number
  matchScore: [number, number] // teams
  seats: string[] // [4] player names or empty
  eloByPlayer: Record<string, number> // playerID -> elo
  connectedPlayers: Set<number> // which seats are connected
  selectedCardIndex: number | null
  gamePhase: 'waiting' | 'in_progress' | 'hand_ended' | 'match_ended'
  matchWinner: number | null // 0 or 1 (team)
  roundWinner: number | null // 0 or 1 (team)
  handWinner: number | null // 0 or 1 (team)
}

const initialGameState: GameState = {
  vira: null,
  myHand: [],
  playedCards: [[], [], [], []],
  activeSeat: 0,
  score: [0, 0],
  bidState: null,
  round: 0,
  matchScore: [0, 0],
  seats: ['', '', '', ''],
  eloByPlayer: {},
  connectedPlayers: new Set(),
  selectedCardIndex: null,
  gamePhase: 'waiting',
  matchWinner: null,
  roundWinner: null,
  handWinner: null,
}

export const useGameStore = defineStore('game', () => {
  const authStore = useAuthStore()

  // State
  const gameState = ref<GameState>({ ...initialGameState })
  const isLoading = ref(false)
  const error = ref<string | null>(null)

  // Getters
  const myPlayerID = computed(() => authStore.currentPlayer?.player_id || '')
  const mySeat = computed(() => {
    const idx = gameState.value.seats.indexOf(myPlayerID.value)
    return idx >= 0 ? idx : -1
  })
  const myTeam = computed(() => (mySeat.value >= 0 ? mySeat.value % 2 : -1))
  const isMyTurn = computed(() => gameState.value.activeSeat === mySeat.value)
  const canPlayCard = computed(() => isMyTurn.value && gameState.value.myHand.length > 0)
  const manilhaRank = computed(() => {
    if (!gameState.value.vira) return null
    const rankOrder = ['A', '2', '3', '4', '5', '6', '7', 'J', 'Q', 'K']
    const currentIdx = rankOrder.indexOf(gameState.value.vira.rank)
    return rankOrder[(currentIdx + 1) % rankOrder.length]
  })

  const isManilha = (card: Card): boolean => {
    if (!manilhaRank.value || !gameState.value.vira) return false
    return card.rank === manilhaRank.value && card.suit === gameState.value.vira.suit
  }

  // Game state actions
  const setGameStarted = (payload: any) => {
    if (payload.vira) {
      gameState.value.vira = payload.vira
    }
    if (payload.hand) {
      gameState.value.myHand = payload.hand.my_hand || []
      gameState.value.playedCards = payload.hand.played_cards || [[], [], [], []]
      gameState.value.activeSeat = payload.hand.active_seat || 0
      gameState.value.score = payload.hand.score || [0, 0]
      gameState.value.round = payload.hand.round || 0
      gameState.value.matchScore = payload.hand.match_score || [0, 0]
      gameState.value.seats = payload.hand.seats || ['', '', '', '']
      gameState.value.eloByPlayer = payload.hand.elo_by_player || {}
      gameState.value.connectedPlayers = new Set(payload.hand.connected_players || [])
    }
    gameState.value.gamePhase = 'in_progress'
    error.value = null
  }

  const updateCardPlayed = (payload: any) => {
    const seat = payload.seat || 0
    if (seat >= 0 && seat < 4 && payload.card) {
      // Remove from my hand if it's my card
      if (seat === mySeat.value) {
        gameState.value.myHand = gameState.value.myHand.filter(
          (c) => !(c.rank === payload.card.rank && c.suit === payload.card.suit)
        )
        gameState.value.selectedCardIndex = null
      }
      // Add to played cards
      gameState.value.playedCards[seat] = gameState.value.playedCards[seat] || []
      gameState.value.playedCards[seat].push(payload.card)
    }
  }

  const updateRoundEnded = (payload: any) => {
    gameState.value.roundWinner = payload.winner_team || 0
    gameState.value.round = (payload.round || 0) + 1
  }

  const updateHandEnded = (payload: any) => {
    gameState.value.handWinner = payload.winner_team || 0
    gameState.value.score = payload.score || [0, 0]
    gameState.value.gamePhase = 'hand_ended'
    // Reset for next hand
    gameState.value.vira = null
    gameState.value.myHand = []
    gameState.value.playedCards = [[], [], [], []]
    gameState.value.selectedCardIndex = null
    gameState.value.bidState = null
    gameState.value.round = 0
  }

  const updateMatchEnded = (payload: any) => {
    gameState.value.matchWinner = payload.winner_team || 0
    gameState.value.matchScore = payload.final_score || [0, 0]
    gameState.value.gamePhase = 'match_ended'
  }

  const updateTrucoRequested = (payload: any) => {
    gameState.value.bidState = {
      by_team: payload.by_team || 0,
      current_value: payload.current_value || 1,
      next_value: payload.next_value || 3,
    }
  }

  const updateTrucoResponded = (payload: any) => {
    if (gameState.value.bidState) {
      if (payload.action === 'accept' || payload.action === 'raise') {
        gameState.value.bidState.current_value = gameState.value.bidState.next_value
        if (payload.action === 'raise' && payload.new_value) {
          gameState.value.bidState.next_value = payload.new_value
        } else if (payload.action === 'accept') {
          gameState.value.bidState = null
        }
      } else if (payload.action === 'refuse') {
        gameState.value.bidState = null
      }
    }
  }

  const updatePlayerReconnecting = (payload: any) => {
    const seat = payload.seat || 0
    if (seat >= 0 && seat < 4) {
      gameState.value.connectedPlayers.delete(seat)
    }
  }

  const updatePlayerForfeited = (payload: any) => {
    const seat = payload.seat || 0
    if (seat >= 0 && seat < 4) {
      gameState.value.connectedPlayers.delete(seat)
    }
  }

  // Player actions
  const selectCard = (index: number) => {
    gameState.value.selectedCardIndex = index
  }

  const deselectCard = () => {
    gameState.value.selectedCardIndex = null
  }

  const getSelectedCard = (): Card | null => {
    if (gameState.value.selectedCardIndex === null) return null
    return gameState.value.myHand[gameState.value.selectedCardIndex] || null
  }

  const playCard = (cardIndex: number): Card | null => {
    if (cardIndex < 0 || cardIndex >= gameState.value.myHand.length) {
      error.value = 'Invalid card selection'
      return null
    }

    const card = gameState.value.myHand[cardIndex]
    gameState.value.selectedCardIndex = null
    return card
  }

  const reset = () => {
    gameState.value = { ...initialGameState }
    error.value = null
  }

  return {
    // State
    gameState,
    isLoading,
    error,
    // Computed
    myPlayerID,
    mySeat,
    myTeam,
    isMyTurn,
    canPlayCard,
    manilhaRank,
    isManilha,
    // Event handlers
    setGameStarted,
    updateCardPlayed,
    updateRoundEnded,
    updateHandEnded,
    updateMatchEnded,
    updateTrucoRequested,
    updateTrucoResponded,
    updatePlayerReconnecting,
    updatePlayerForfeited,
    // Actions
    selectCard,
    deselectCard,
    getSelectedCard,
    playCard,
    reset,
  }
})
