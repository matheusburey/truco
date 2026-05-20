<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useGameStore, type Card } from '@/stores/game'
import { useWebSocket } from '@/composables/useWebSocket'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const gameStore = useGameStore()
const { connect, disconnect, send, on, state: wsState } = useWebSocket()

const roomCode = computed(() => route.params.code as string)
const showBidModal = ref(false)
const showGameEndModal = ref(false)
const confirmingCard = ref(false)
const cardToPlay = ref<{ index: number; card: Card } | null>(null)

// Computed properties for UI
const currentPlayerNames = computed(() => {
  const names = ['', '', '', '']
  for (let i = 0; i < 4; i++) {
    names[i] = gameStore.gameState.seats[i] || `Seat ${i + 1}`
  }
  return names
})

const playerElos = computed(() => {
  const elos: (number | string)[] = ['-', '-', '-', '-']
  for (let i = 0; i < 4; i++) {
    const playerID = gameStore.gameState.seats[i]
    if (playerID && gameStore.gameState.eloByPlayer[playerID]) {
      elos[i] = gameStore.gameState.eloByPlayer[playerID]
    }
  }
  return elos
})

const opponentCards = computed(() => {
  const opponent = [0, 0, 0, 0]
  gameStore.gameState.playedCards.forEach((cards, seat) => {
    opponent[seat] = cards.length
  })
  return opponent
})

const teamLabels = computed(() => ['Team A', 'Team B'])

// WebSocket event handlers
const setupWebSocketHandlers = () => {
  on('game_started', (payload) => {
    gameStore.setGameStarted(payload)
    showGameEndModal.value = false
  })

  on('card_played', (payload) => {
    gameStore.updateCardPlayed(payload)
  })

  on('round_ended', (payload) => {
    gameStore.updateRoundEnded(payload)
  })

  on('hand_ended', (payload) => {
    gameStore.updateHandEnded(payload)
  })

  on('match_ended', (payload) => {
    gameStore.updateMatchEnded(payload)
    showGameEndModal.value = true
  })

  on('truco_requested', (payload) => {
    gameStore.updateTrucoRequested(payload)
    showBidModal.value = true
  })

  on('truco_responded', (payload) => {
    gameStore.updateTrucoResponded(payload)
    showBidModal.value = false
  })

  on('player_reconnecting', (payload) => {
    gameStore.updatePlayerReconnecting(payload)
  })

  on('player_forfeited', (payload) => {
    gameStore.updatePlayerForfeited(payload)
  })

  on('error_response', (payload) => {
    gameStore.error = payload?.error || 'An error occurred'
  })
}

// Card play logic
const selectCard = (index: number) => {
  gameStore.selectCard(index)
}

const confirmPlayCard = () => {
  const selectedCard = gameStore.getSelectedCard()
  if (selectedCard) {
    cardToPlay.value = {
      index: gameStore.gameState.selectedCardIndex!,
      card: selectedCard,
    }
    confirmingCard.value = true
  }
}

const playCard = () => {
  if (!cardToPlay.value) return

  const action = {
    type: 'play_card',
    payload: {
      card: {
        rank: cardToPlay.value.card.rank,
        suit: cardToPlay.value.card.suit,
      },
    },
  }

  send(action)
  confirmingCard.value = false
  cardToPlay.value = null
}

const cancelPlayCard = () => {
  confirmingCard.value = false
  cardToPlay.value = null
  gameStore.deselectCard()
}

// Truco actions
const requestTruco = () => {
  if (gameStore.myTeam < 0) return
  const action = {
    type: 'request_truco',
    payload: {},
  }
  send(action)
}

const respondTruco = (action: 'accept' | 'refuse' | 'raise') => {
  const payload: any = { action }
  if (action === 'raise') {
    payload.new_value = gameStore.gameState.bidState?.next_value
  }
  send({
    type: 'respond_truco',
    payload,
  })
  showBidModal.value = false
}

const requestRematch = () => {
  send({
    type: 'rematch',
    payload: { accept: true },
  })
}

const leaveGame = () => {
  disconnect()
  gameStore.reset()
  router.push('/lobby')
}

// Lifecycle
onMounted(async () => {
  if (!roomCode.value || !authStore.isAuthenticated) {
    router.push('/lobby')
    return
  }

  setupWebSocketHandlers()
  connect(roomCode.value)
})

// Cleanup
const handleDisconnect = () => {
  if (wsState.value.reconnecting) {
    // Show reconnecting indicator
  }
}
</script>

<template>
  <div class="game-view">
    <!-- Game Board -->
    <div class="game-board" v-if="gameStore.gameState.gamePhase !== 'match_ended'">
      <!-- Header with score -->
      <div class="game-header">
        <div class="match-score">
          <div class="team-score" :class="{ winner: gameStore.gameState.matchScore[0] > gameStore.gameState.matchScore[1] }">
            <span class="team-label">Team A</span>
            <span class="score-value">{{ gameStore.gameState.matchScore[0] }}</span>
          </div>
          <div class="separator">-</div>
          <div class="team-score" :class="{ winner: gameStore.gameState.matchScore[1] > gameStore.gameState.matchScore[0] }">
            <span class="team-label">Team B</span>
            <span class="score-value">{{ gameStore.gameState.matchScore[1] }}</span>
          </div>
        </div>

        <!-- Hand score -->
        <div class="hand-score" v-if="gameStore.gameState.score[0] > 0 || gameStore.gameState.score[1] > 0">
          <span>This hand: {{ gameStore.gameState.score[0] }} - {{ gameStore.gameState.score[1] }}</span>
        </div>

        <!-- Connection status -->
        <div class="connection-status" v-if="!wsState.connected">
          <span v-if="wsState.reconnecting" class="reconnecting">Reconnecting...</span>
          <span v-else class="disconnected">Disconnected</span>
        </div>
      </div>

      <!-- Player positions -->
      <div class="player-positions">
        <div
          v-for="seat in [0, 1, 2, 3]"
          :key="seat"
          class="player-seat"
          :class="[
            `seat-${seat}`,
            { 'is-me': gameStore.mySeat === seat },
            { 'is-active': gameStore.gameState.activeSeat === seat },
            { 'is-disconnected': !gameStore.gameState.connectedPlayers.has(seat) },
          ]"
        >
          <div class="player-name">{{ currentPlayerNames[seat] }}</div>
          <div class="player-elo">{{ playerElos[seat] }}</div>
          <div v-if="gameStore.gameState.activeSeat === seat" class="turn-indicator">↻ Turn</div>
          <div v-if="!gameStore.gameState.connectedPlayers.has(seat)" class="disconnected-badge">
            Reconnecting...
          </div>
        </div>
      </div>

      <!-- Center area: vira, played cards, bid -->
      <div class="center-area">
        <div class="vira-area" v-if="gameStore.gameState.vira">
          <div class="vira-label">Vira</div>
          <div class="card vira-card">
            <div class="card-rank">{{ gameStore.gameState.vira.rank }}</div>
            <div class="card-suit" :class="gameStore.gameState.vira.suit">♠</div>
          </div>
        </div>

        <div class="played-cards-area">
          <div
            v-for="(seat, index) in [0, 1, 2, 3]"
            :key="index"
            class="played-card-pile"
            :class="`seat-${seat}`"
          >
            <div v-if="gameStore.gameState.playedCards[seat]?.length > 0" class="card-count">
              {{ gameStore.gameState.playedCards[seat].length }}
            </div>
            <div
              v-for="(card, cardIdx) in gameStore.gameState.playedCards[seat]"
              :key="cardIdx"
              class="card played-card"
              :style="{ transform: `rotate(${cardIdx * 5}deg) translateY(${cardIdx * 10}px)` }"
            >
              <div class="card-rank">{{ card.rank }}</div>
              <div class="card-suit" :class="card.suit">♠</div>
            </div>
          </div>
        </div>

        <!-- Bid state display -->
        <div class="bid-display" v-if="gameStore.gameState.bidState">
          <div class="bid-label">
            Team {{ gameStore.gameState.bidState.by_team }} requested
          </div>
          <div class="bid-values">
            <span class="current">{{ gameStore.gameState.bidState.current_value }}</span>
            <span class="arrow">→</span>
            <span class="next">{{ gameStore.gameState.bidState.next_value }}</span>
          </div>
        </div>
      </div>

      <!-- My hand -->
      <div class="my-hand">
        <div class="hand-label">My Hand</div>
        <div class="cards-spread">
          <div
            v-for="(card, index) in gameStore.gameState.myHand"
            :key="`${card.rank}-${card.suit}-${index}`"
            class="card my-card"
            :class="[
              { selected: gameStore.gameState.selectedCardIndex === index },
              { manilha: gameStore.isManilha(card) },
            ]"
            @click="selectCard(index)"
          >
            <div class="card-rank">{{ card.rank }}</div>
            <div class="card-suit" :class="card.suit">♠</div>
          </div>
        </div>
      </div>

      <!-- Action buttons -->
      <div class="action-buttons">
        <button
          v-if="gameStore.gameState.selectedCardIndex !== null && gameStore.isMyTurn"
          @click="confirmPlayCard"
          class="btn btn-primary"
        >
          Play Card
        </button>
        <button
          v-if="gameStore.isMyTurn && !gameStore.gameState.bidState && gameStore.myTeam >= 0"
          @click="requestTruco"
          class="btn btn-secondary"
        >
          Request Truco
        </button>
        <button @click="leaveGame" class="btn btn-danger">Leave Game</button>
      </div>
    </div>

    <!-- Card confirmation modal -->
    <div v-if="confirmingCard" class="modal-overlay" @click="cancelPlayCard">
      <div class="modal-content" @click.stop>
        <h2>Confirm Play</h2>
        <div v-if="cardToPlay" class="card-preview">
          <div class="card large">
            <div class="card-rank">{{ cardToPlay.card.rank }}</div>
            <div class="card-suit" :class="cardToPlay.card.suit">♠</div>
          </div>
        </div>
        <div class="modal-actions">
          <button @click="playCard" class="btn btn-primary">Confirm</button>
          <button @click="cancelPlayCard" class="btn btn-secondary">Cancel</button>
        </div>
      </div>
    </div>

    <!-- Bid ladder modal -->
    <div v-if="showBidModal && gameStore.gameState.bidState" class="modal-overlay" @click="() => {}">
      <div class="modal-content bid-modal">
        <h2>Truco Bid</h2>
        <div class="bid-info">
          <p>Team {{ gameStore.gameState.bidState.by_team }} requested a truco!</p>
          <div class="bid-ladder">
            <div class="bid-step current">
              <span class="label">Current</span>
              <span class="value">{{ gameStore.gameState.bidState.current_value }}</span>
            </div>
            <div class="arrow">→</div>
            <div class="bid-step next">
              <span class="label">If you raise</span>
              <span class="value">{{ gameStore.gameState.bidState.next_value }}</span>
            </div>
          </div>
        </div>
        <div class="modal-actions">
          <button
            @click="() => respondTruco('accept')"
            class="btn btn-success"
          >
            Accept
          </button>
          <button
            @click="() => respondTruco('raise')"
            class="btn btn-warning"
          >
            Raise
          </button>
          <button
            @click="() => respondTruco('refuse')"
            class="btn btn-danger"
          >
            Refuse
          </button>
        </div>
      </div>
    </div>

    <!-- Game end modal -->
    <div v-if="showGameEndModal && gameStore.gameState.gamePhase === 'match_ended'" class="modal-overlay">
      <div class="modal-content game-end-modal">
        <h2>Match Over!</h2>
        <div class="game-result">
          <p class="result-text">
            Team {{ gameStore.gameState.matchWinner }} wins!
          </p>
          <div class="final-score">
            <span>{{ gameStore.gameState.matchScore[0] }}</span>
            <span>-</span>
            <span>{{ gameStore.gameState.matchScore[1] }}</span>
          </div>
        </div>
        <div class="modal-actions">
          <button @click="requestRematch" class="btn btn-primary">Rematch</button>
          <button @click="leaveGame" class="btn btn-secondary">Leave Game</button>
        </div>
      </div>
    </div>

    <!-- Error display -->
    <div v-if="gameStore.error" class="error-banner">
      {{ gameStore.error }}
    </div>
  </div>
</template>

<style scoped>
.game-view {
  width: 100%;
  height: 100vh;
  background: linear-gradient(135deg, #1a472a 0%, #0f3d1f 100%);
  color: #ffffff;
  font-family: 'StyreneB, Inter, sans-serif';
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.game-board {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
}

/* Header */
.game-header {
  padding: 20px;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.match-score {
  display: flex;
  gap: 20px;
  align-items: center;
  font-size: 18px;
  font-weight: 600;
}

.team-score {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.team-score.winner {
  color: #5db872;
}

.team-label {
  font-size: 12px;
  opacity: 0.7;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.score-value {
  font-size: 28px;
}

.separator {
  opacity: 0.5;
}

.hand-score {
  font-size: 14px;
  opacity: 0.8;
}

.connection-status {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.connection-status .reconnecting {
  color: #e8a55a;
  animation: pulse 1s infinite;
}

.connection-status .disconnected {
  color: #c64545;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

/* Player positions */
.player-positions {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  grid-template-rows: 1fr 1fr;
  pointer-events: none;
  padding: 80px 40px 40px;
}

.player-seat {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 8px;
  position: relative;
}

.player-seat.seat-0 {
  align-items: flex-start;
}

.player-seat.seat-1 {
  align-items: flex-end;
}

.player-seat.seat-2 {
  align-items: flex-start;
}

.player-seat.seat-3 {
  align-items: flex-end;
}

.player-seat.is-me {
  font-weight: 600;
  color: #5db8a6;
}

.player-seat.is-active .player-name {
  animation: pulse 0.5s ease-in-out infinite;
}

.player-name {
  font-size: 14px;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.player-elo {
  font-size: 12px;
  opacity: 0.7;
}

.turn-indicator {
  margin-top: 4px;
  padding: 4px 8px;
  background: rgba(205, 149, 0, 0.3);
  border: 1px solid #d4a017;
  border-radius: 4px;
  font-size: 11px;
  font-weight: 600;
  color: #e8a55a;
}

.disconnected-badge {
  margin-top: 4px;
  padding: 4px 8px;
  background: rgba(198, 69, 69, 0.3);
  border: 1px solid #c64545;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 600;
  color: #ff8080;
}

/* Center area */
.center-area {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
  pointer-events: none;
}

.vira-area {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  animation: scaleIn 0.6s ease-out;
}

@keyframes scaleIn {
  from {
    transform: scale(0.3);
    opacity: 0;
  }
  to {
    transform: scale(1);
    opacity: 1;
  }
}

.vira-label {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
  opacity: 0.7;
}

.vira-card {
  width: 80px;
  height: 120px;
  border: 2px solid #5db8a6;
}

.played-cards-area {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 60px;
  width: 400px;
}

.played-card-pile {
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  height: 140px;
  perspective: 1000px;
}

.played-card-pile .card-count {
  position: absolute;
  bottom: -24px;
  font-size: 12px;
  opacity: 0.6;
}

.card {
  width: 60px;
  height: 90px;
  border: 1px solid rgba(255, 255, 255, 0.3);
  border-radius: 6px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), rgba(255, 255, 255, 0.05));
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  position: relative;
  cursor: pointer;
}

.card.my-card {
  transition: all 0.2s ease;
  cursor: pointer;
  pointer-events: auto;
  background: linear-gradient(135deg, rgba(205, 149, 0, 0.2), rgba(205, 149, 0, 0.05));
  border-color: rgba(232, 165, 90, 0.3);
}

.card.my-card:hover {
  transform: translateY(-12px);
  border-color: rgba(232, 165, 90, 0.6);
}

.card.my-card.selected {
  transform: translateY(-16px);
  border-color: #5db8a6;
  background: linear-gradient(135deg, rgba(93, 184, 166, 0.2), rgba(93, 184, 166, 0.05));
  box-shadow: 0 0 16px rgba(93, 184, 166, 0.3);
}

.card.my-card.manilha {
  border-color: rgba(93, 184, 166, 0.6);
  box-shadow: 0 0 8px rgba(93, 184, 166, 0.2);
}

.card.vira-card {
  border-color: rgba(93, 184, 166, 0.6);
  box-shadow: 0 0 16px rgba(93, 184, 166, 0.4);
}

.card.played-card {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.05));
}

.card-rank {
  font-weight: 700;
  font-size: 18px;
  line-height: 1;
}

.card-suit {
  font-size: 20px;
  margin-top: 4px;
}

.card-suit.paus::before {
  content: '♣';
}

.card-suit.copas::before {
  content: '♥';
}

.card-suit.espadas::before {
  content: '♠';
}

.card-suit.ouros::before {
  content: '♦';
}

.card-suit::before {
  content: '';
}

.bid-display {
  background: rgba(232, 165, 90, 0.2);
  border: 1px solid rgba(232, 165, 90, 0.5);
  border-radius: 8px;
  padding: 12px 20px;
  text-align: center;
}

.bid-label {
  font-size: 12px;
  opacity: 0.8;
  margin-bottom: 4px;
}

.bid-values {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  font-weight: 600;
}

.bid-values .current {
  color: #e8a55a;
}

.bid-values .next {
  color: #5db872;
}

/* My hand */
.my-hand {
  margin-top: auto;
  padding: 20px;
  background: rgba(0, 0, 0, 0.2);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.hand-label {
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 1px;
  opacity: 0.7;
  margin-bottom: 12px;
}

.cards-spread {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
}

/* Action buttons */
.action-buttons {
  display: flex;
  gap: 12px;
  justify-content: center;
  padding: 20px;
  background: rgba(0, 0, 0, 0.3);
  border-top: 1px solid rgba(255, 255, 255, 0.1);
}

.btn {
  padding: 12px 24px;
  border: none;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn-primary {
  background: #5db8a6;
  color: #ffffff;
}

.btn-primary:hover {
  background: #4ca693;
  transform: translateY(-2px);
}

.btn-secondary {
  background: rgba(232, 165, 90, 0.8);
  color: #ffffff;
}

.btn-secondary:hover {
  background: rgba(232, 165, 90, 1);
}

.btn-danger {
  background: #c64545;
  color: #ffffff;
}

.btn-danger:hover {
  background: #a93434;
}

.btn-success {
  background: #5db872;
  color: #ffffff;
}

.btn-success:hover {
  background: #4ca060;
}

.btn-warning {
  background: #e8a55a;
  color: #ffffff;
}

.btn-warning:hover {
  background: #d4933f;
}

/* Modals */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: linear-gradient(135deg, rgba(30, 30, 28, 0.95), rgba(18, 18, 16, 0.95));
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  padding: 32px;
  max-width: 400px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
}

.modal-content h2 {
  margin: 0 0 20px;
  font-size: 24px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.card-preview {
  display: flex;
  justify-content: center;
  margin: 20px 0;
}

.card.large {
  width: 120px;
  height: 180px;
  font-size: 32px;
}

.card.large .card-rank {
  font-size: 48px;
}

.card.large .card-suit {
  font-size: 36px;
}

.bid-modal .bid-info {
  text-align: left;
  margin: 20px 0;
}

.bid-info p {
  margin: 0 0 16px;
  font-size: 14px;
}

.bid-ladder {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 16px;
  background: rgba(0, 0, 0, 0.2);
  padding: 16px;
  border-radius: 6px;
}

.bid-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex: 1;
}

.bid-step .label {
  font-size: 11px;
  opacity: 0.7;
  margin-bottom: 4px;
}

.bid-step .value {
  font-size: 20px;
  font-weight: 600;
}

.bid-step.current .value {
  color: #e8a55a;
}

.bid-step.next .value {
  color: #5db872;
}

.bid-ladder .arrow {
  opacity: 0.5;
  font-size: 16px;
}

.game-end-modal {
  max-width: 500px;
}

.game-result {
  margin: 30px 0;
}

.result-text {
  font-size: 18px;
  margin-bottom: 20px;
}

.final-score {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 20px;
  font-size: 36px;
  font-weight: 700;
  margin: 20px 0;
}

.modal-actions {
  display: flex;
  gap: 12px;
  margin-top: 24px;
}

.modal-actions .btn {
  flex: 1;
}

/* Error banner */
.error-banner {
  position: fixed;
  top: 20px;
  right: 20px;
  background: #c64545;
  color: #ffffff;
  padding: 12px 20px;
  border-radius: 6px;
  font-size: 14px;
  z-index: 1100;
  animation: slideIn 0.3s ease;
}

@keyframes slideIn {
  from {
    transform: translateX(400px);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

/* Responsive */
@media (max-width: 768px) {
  .player-positions {
    padding: 60px 20px 20px;
  }

  .card {
    width: 48px;
    height: 72px;
    font-size: 12px;
  }

  .card-rank {
    font-size: 14px;
  }

  .card-suit {
    font-size: 14px;
  }

  .action-buttons {
    flex-wrap: wrap;
  }

  .btn {
    flex: 1 1 auto;
    padding: 10px 16px;
    font-size: 12px;
  }
}
</style>
