# Arquitetura do Sistema

Visão de alto nível da arquitetura, componentes, fluxos de dados e decisões técnicas do Truco Online.

## 🏗️ Visão Geral

```
┌─────────────────────────────────────────────────────────────────┐
│                        Camada de Apresentação                   │
├────────────────────────────┬────────────────────────────────────┤
│      Web (Vue 3 SPA)       │    Mobile (Expo + React Native)    │
│  - Vue Router              │  - Expo Router                     │
│  - Pinia Stores            │  - React Context                   │
│  - TypeScript              │  - TypeScript                      │
└────────────┬───────────────┴────────────────┬───────────────────┘
             │                                │
             ├──── HTTP/REST ────────────────┤
             ├──── WebSocket ────────────────┤
             │                                │
┌────────────▼────────────────────────────────▼───────────────────┐
│                   Camada de API (Go 1.26)                       │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│  │ API Handler  │  │ WS Handler   │  │ Middleware   │      │
│  │ - auth       │  │ - Upgrade    │  │ - JWT Auth   │      │
│  │ - players    │  │ - Broadcast  │  │ - CORS       │      │
│  │ - rooms      │  │ - Actions    │  │              │      │
│  └──────────────┘  └──────────────┘  └──────────────┘      │
│         │                  │                                  │
└─────────┼──────────────────┼──────────────────────────────────┘
          │                  │
┌─────────▼──────────────────▼──────────────────────────────────┐
│              Camada de Lógica (internal/)                     │
├───────────────────────────────────────────────────────────────┤
│                                                               │
│  ┌────────────────┐  ┌──────────────┐  ┌──────────────────┐ │
│  │ Game Engine    │  │ Room Hub     │  │ Action Processor │ │
│  │ - Rules        │  │ - Registry   │  │ - Play Card      │ │
│  │ - State        │  │ - Lifecycle  │  │ - Bid/Response   │ │
│  │ - Scoring      │  │ - Reconnect  │  │ - Validation     │ │
│  └────────────────┘  └──────────────┘  └──────────────────┘ │
│                                                               │
└─────────────────────────────────────────────────────────────┘
          │
┌─────────▼───────────────────────────────────────────────────┐
│              Camada de Persistência                          │
├──────────────────────────────────────────────────────────┤
│                                                          │
│  ┌────────────────────┐                                │
│  │ PostgreSQL 15      │                                │
│  │ - players          │                                │
│  │ - refresh_tokens   │                                │
│  │ - matches          │                                │
│  │ - migrations       │                                │
│  └────────────────────┘                                │
│                                                        │
└────────────────────────────────────────────────────────┘
```

## 📦 Estrutura de Pacotes (Backend)

```
backend/
├── cmd/server/
│   └── main.go              # Entrypoint, setup de dependências
│
├── internal/
│   │
│   ├── game/                # Lógica pura do jogo (sem I/O)
│   │   ├── card.go          # Tipo Card, deck, manilha logic
│   │   ├── card_test.go
│   │   ├── hand.go          # Hand state machine, 3-hand round
│   │   ├── hand_test.go
│   │   ├── match.go         # Match state, 12-point scoring
│   │   ├── match_test.go
│   │   ├── bid.go           # Truco bid ladder (1→3→6→9→12)
│   │   ├── bid_test.go
│   │   ├── manilha.go       # Vira/manilha logic
│   │   ├── manilha_test.go
│   │   └── errors.go        # Game-specific errors
│   │
│   ├── room/                # In-memory room registry
│   │   ├── hub.go           # RoomHub: sync.RWMutex map[code]*Room
│   │   │                    # - Create (returns new Room)
│   │   │                    # - Join (add player to room)
│   │   │                    # - Remove (cleanup on disconnect)
│   │   │                    # - GetAllRooms (for graceful shutdown)
│   │   └── room.go          # Room state, seats, match, status
│   │
│   ├── ws/                  # WebSocket layer
│   │   ├── hub.go           # WSHub: broadcast to rooms/players
│   │   ├── events.go        # Event type constants + payloads
│   │   ├── client.go        # Client: playerID, send chan, read loop
│   │   ├── handler.go       # HTTP upgrade, token validation
│   │   ├── actions.go       # Envelope parse, action dispatch
│   │   └── errors.go        # WS-specific errors
│   │
│   ├── api/                 # HTTP REST handlers
│   │   ├── auth.go          # Register, Login, Refresh handlers
│   │   ├── auth_test.go
│   │   ├── players.go       # GET /api/players/me
│   │   ├── players_test.go
│   │   ├── rooms.go         # Create/Join room handlers
│   │   └── rooms_test.go
│   │
│   ├── store/               # Database layer
│   │   ├── players.go       # Player CRUD, password hash/verify
│   │   ├── matches.go       # Match result persistence
│   │   └── migrations.go    # RunMigrations(url, dir)
│   │
│   ├── middleware/          # HTTP middleware
│   │   └── auth.go          # JWT validation, context injection
│   │
│   └── migrations/          # SQL migration files
│       └── 001_schema.sql   # players, refresh_tokens, matches
│
├── go.mod                   # Module definition
├── go.sum                   # Checksums
└── Dockerfile              # Container image
```

## 🎮 Fluxo de Jogo

### 1. Autenticação & Sala

```
User                 Web/Mobile         Backend
 │
 ├─ Register ──────────────────→ /api/auth/register
 │  (email, password, name)      ├─ Hash password
 │                               ├─ Insert into players
 │                               ├─ Generate JWT tokens
 │ ←─────────────────────────────┤
 │ (tokens stored in localStorage)
 │
 ├─ Create Room ────────────────→ /api/rooms (protected)
 │  (mode: 1v1 or 2v2)          ├─ NewRoom()
 │                               ├─ roomHub.Create(code)
 │ ←─────────────────────────────┤
 │ (room_code: ABC123)            │
```

### 2. Conexão WebSocket

```
User                 Web/Mobile         Backend
 │
 ├─ WS connect ─────────────────→ /ws?token=...&room=ABC123
 │                               ├─ ValidateToken(token)
 │                               ├─ wsHub.Register(client)
 │                               ├─ roomHub.Join(room, player)
 │ ←─────────────────────────────┤
 │ (players_updated event)        │
```

### 3. Início do Jogo

```
User1                Web1              Backend               Web2
 │                    │                  │                     │
 ├─ (2nd player      │                  │ ←─ WS connected
 │   joins)          │                  │
 │                   │ ← players_updated (2 players ready)
 │                   │
 │                   ├─ Start Game ────→ actionProcessor.Start()
 │                   │                 ├─ Game.DealCards()
 │                   │                 ├─ Set currentPlayer
 │                   │                 └─ Broadcast game_started
 │                   │
 │                   │ ← game_started (your_hand, vira, etc.)
 │                   │ ← play_required (highlight playable cards)
 │                   │                 ──────────────→ game_started
 │                   │                              play_required
 │                   │
```

### 4. Jogada de Carta

```
User1                Web1              Backend               Web2
 │                    │                  │                     │
 ├─ Play Card ──────→ WS send ─────────→ actionProcessor
 │  (card_index: 0)   │   {type: 'play_card', payload: ...}
 │                    │                 ├─ Hand.PlayCard()
 │                    │                 ├─ Validate (is playable?)
 │                    │                 ├─ Update game state
 │                    │                 └─ Broadcast card_played
 │                    │
 │                    │ ← card_played (seat, card)
 │                    │                 ──────────────→ card_played
 │                    │
 │                    ├─ Play Card ──────────────────→ play_required
 │                    │                              card_played
 │                    │
```

### 5. Pedido de Truco

```
User1                Web1              Backend               Web2
 │                    │                  │                     │
 ├─ Ask Truco ──────→ WS send ─────────→ actionProcessor
 │                    │   {type: 'bid', payload: {bid_value: 3}}
 │                    │                 ├─ Match.Bid(3)
 │                    │                 ├─ Broadcast bid_made
 │                    │                 └─ play_required (opponent)
 │                    │
 │                    │ ← bid_made (player, bid_value)
 │                    │                 ──────────────→ bid_made
 │                    │                              play_required
 │                    │
 ├─ Opponent ─────────┼───────────────────────────────→ respond_bid
 │   responds         │                                  (accept/raise)
 │                    │ ← bid_response ────────────────
 │                    │
```

### 6. Conclusão da Mão

```
Backend:
 ├─ Hand.ResolveWinner()
 │  ├─ Compare last 3 cards
 │  ├─ Determine points based on bid
 │  ├─ Return HandResult
 │
 ├─ Broadcast hand_result
 │  ├─ hand_winner
 │  ├─ points_awarded
 │  ├─ team scores
 │
 ├─ Check if round is over (2 hands won)
 │  ├─ If yes: Broadcast round_result
 │  ├─ If no: Reset for next hand (play_required)
 │
 ├─ Check if match is over (first to 12)
 │  ├─ If yes: Broadcast match_finished
 │  │          SaveMatchResult() to DB
 │  ├─ If no: Continue with next round
```

## 🔄 Concorrência & Thread-Safety

### In-Memory State

```go
// RoomHub — protected by sync.RWMutex
type Hub struct {
    mu    sync.RWMutex
    rooms map[string]*Room  // Get = RLock, Modify = Lock
}

// Room — protected by sync.RWMutex
type Room struct {
    mu      sync.RWMutex
    Match   *game.Match      // Game state (no lock needed, Match is read-only once dealt)
    Seats   []string         // Players in room
    Status  string           // waiting | in-game | finished
}

// WSHub — protected by sync.RWMutex
type Hub struct {
    mu      sync.RWMutex
    clients map[playerID]*Client
}
```

### Thread-Safe Patterns

**Pattern 1: Read-Heavy, Occasional Writes**
```go
func (h *Hub) GetRoom(code string) *Room {
    h.mu.RLock()          // Multiple readers OK
    defer h.mu.RUnlock()
    return h.rooms[code]
}

func (h *Hub) UpdateRoom(code string, fn func(*Room)) {
    h.mu.Lock()           // Exclusive access
    defer h.mu.Unlock()
    if room, ok := h.rooms[code]; ok {
        fn(room)          // Caller applies mutation
    }
}
```

**Pattern 2: Broadcast to Room**
```go
func (h *WSHub) Broadcast(roomCode string, envelope Envelope) {
    h.mu.RLock()
    clients := h.roomClients[roomCode]  // Copy slice
    h.mu.RUnlock()
    
    for _, client := range clients {
        select {
        case client.send <- envelope:
        default:
            // Channel full, client slow
        }
    }
}
```

### Game State Immutability

Uma vez que `game.Match` é criado (cartas repartidas), ele é apenas lido:
- Não há mutação direta do Match
- Cada ação retorna um novo estado (funcional)
- Broadcasts enviam o novo estado para todos os clientes

```go
// Bad (não fazemos)
match.UpdateScore(points)  // Mutação direta

// Good (padrão do projeto)
newState := match.PlayCard(playerID, card)
// newState é uma cópia/novo Match, match original inalterado
```

## 💾 Persistência

### PostgreSQL Schema

```sql
-- Tabela players
CREATE TABLE players (
    id UUID PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Tabela refresh_tokens
CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY,
    player_id UUID NOT NULL REFERENCES players(id),
    token_hash VARCHAR(255) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Tabela matches
CREATE TABLE matches (
    id UUID PRIMARY KEY,
    room_code VARCHAR(6) NOT NULL,
    mode VARCHAR(10) NOT NULL,  -- 1v1 ou 2v2
    winner_team INT NOT NULL,    -- 0, 1, ou -1 (error)
    created_at TIMESTAMP DEFAULT NOW(),
    finished_at TIMESTAMP DEFAULT NOW()
);

-- Tabela match_players (associativa)
CREATE TABLE match_players (
    match_id UUID NOT NULL REFERENCES matches(id),
    player_id UUID NOT NULL REFERENCES players(id),
    team INT NOT NULL,
    seat INT NOT NULL,
    PRIMARY KEY (match_id, player_id)
);
```

### Operações Críticas

1. **Startup: RunMigrations()**
   - Lê arquivos em `migrations/`
   - Executa SQL se tabelas não existem
   - Idempotente (seguro rodar múltiplas vezes)

2. **Login: CreateTokens()**
   - Gera access token (15 min)
   - Hash do refresh token em DB
   - Retorna ambos para cliente

3. **Graceful Shutdown: SaveMatchResult()**
   - Persiste partidas em progresso
   - Time 0 ganha por padrão (error state)
   - Permite reanudar ou marcar como perdida

## 🔐 Segurança

### JWT Authentication

```
Fluxo:
1. Client faz login → Backend gera 2 tokens
2. Client armazena tokens no localStorage (web) ou secure storage (mobile)
3. Toda requisição REST include `Authorization: Bearer {token}`
4. WebSocket passa token como query param: ?token=...
5. Backend valida signature + expiry + user existe

Token Payload:
{
  "player_id": "uuid-123",
  "exp": 1234567890,          // 15 min para access
  "iat": 1234567800
}
```

### Password Security

```go
// Registration/Password Set
hashedPassword, _ := bcrypt.GenerateFromPassword(password, bcrypt.DefaultCost)
db.Insert(players, {id, email, password_hash: hashedPassword})

// Login/Verification
err := bcrypt.CompareHashAndPassword(storedHash, incomingPassword)
if err != nil {
    return Unauthorized
}
```

### CORS & HTTPS

- Em produção, CORS limita origem para `https://truco.app`
- WebSocket via `wss://` (TLS)
- Headers de segurança (HSTS, X-Frame-Options, etc.)

## 🚀 Performance

### Otimizações MVP

1. **In-Memory Rooms** — Sem I/O na hot path
2. **Connection Pool** — Min 5, Max 25 connections
3. **JWT over Sessions** — Não precisa estado no servidor
4. **WebSocket** — Real-time sem polling
5. **Batch Updates** — Broadcast um evento, não 4 separados

### Escalabilidade (Phase 2)

Atualmente single-instance é um SPOF (single point of failure):
- Game em progresso = dados em memória
- Server crash = partida perdida

Phase 2 mitigações:
- Redis para game state replication
- Sticky sessions para room affinity
- Load balancer com failover

## 🏛️ Decisões Arquiteturais

Veja [`.compozy/tasks/truco-paulista/adrs/`](./adrs/) para ADRs completos.

- **ADR-001**: MVP Rollout Strategy — Game Engine First
- **ADR-002**: In-Memory Rooms vs Database
- **ADR-003**: WebSocket Protocol Design
- **ADR-004**: JWT + Refresh Tokens
- **ADR-005**: Graceful Shutdown & Match Persistence
- **ADR-006**: Event Envelope Protocol

---

## 📊 Diagrama de Fluxo de Dados Simplificado

```
User Input
    │
    ├─ REST Request ─→ [HTTP Handler] ─→ [API Layer] ─→ [Store] ─→ [PostgreSQL]
    │                                                         ↑
    │                                                     (fetch/persist)
    │
    └─ WebSocket ───→ [WS Handler] ─→ [Action Processor] ─→ [Game Engine]
                                               ↑                    │
                                               │            (state mutation)
                                               │                    │
                                        [RoomHub] ←─────────────────┤
                                               │
                                               └──→ [WS Broadcast] ─→ Other Users
```

---

## 📚 Referências

- [ADRs](./adrs/) — Architectural Decision Records
- [API.md](./API.md) — Documentação de endpoints
- [DEVELOPMENT.md](./DEVELOPMENT.md) — Setup e desenvolvimento
