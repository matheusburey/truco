# API Reference

Documentação completa de todos os endpoints REST e WebSocket da API Truco Online.

## 🔐 Autenticação

Todos os endpoints protegidos requerem um Bearer token no header `Authorization`:

```
Authorization: Bearer {access_token}
```

**Duração dos tokens:**
- Access Token: 15 minutos
- Refresh Token: 7 dias

**Algoritmo:** HS256 (HMAC-SHA256)

## 📡 Base URL

```
https://truco.app/api      # Produção REST
https://truco.app/ws       # Produção WebSocket

http://localhost:8080/api  # Desenvolvimento
```

## 🔌 REST Endpoints

### 1. Registrar Novo Jogador

**POST** `/api/auth/register`

Cria uma nova conta de jogador.

**Request:**
```json
{
  "player_name": "João Silva",
  "email": "joao@example.com",
  "password": "senha-segura-123"
}
```

**Response (201):**
```json
{
  "player_id": "uuid-123",
  "player_name": "João Silva",
  "email": "joao@example.com",
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
- `400` — Email já registrado
- `400` — Senha fraca (<8 caracteres)
- `500` — Erro interno

**cURL:**
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "player_name": "João",
    "email": "joao@test.com",
    "password": "senha123456"
  }'
```

---

### 2. Login

**POST** `/api/auth/login`

Autentica um jogador existente.

**Request:**
```json
{
  "email": "joao@example.com",
  "password": "senha-segura-123"
}
```

**Response (200):**
```json
{
  "player_id": "uuid-123",
  "player_name": "João Silva",
  "email": "joao@example.com",
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
- `401` — Email ou senha inválida
- `404` — Jogador não encontrado
- `500` — Erro interno

**cURL:**
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "joao@test.com",
    "password": "senha123456"
  }'
```

---

### 3. Renovar Token

**POST** `/api/auth/refresh`

Obtém um novo access token usando o refresh token.

**Request:**
```json
{
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIs...",
  "refresh_token": "eyJhbGciOiJIUzI1NiIs..."
}
```

**Errors:**
- `401` — Token inválido ou expirado
- `500` — Erro interno

**cURL:**
```bash
curl -X POST http://localhost:8080/api/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token": "your-refresh-token"}'
```

---

### 4. Obter Perfil do Jogador

**GET** `/api/players/me` ⚠️ **Requer autenticação**

Retorna informações do jogador autenticado.

**Response (200):**
```json
{
  "player_id": "uuid-123",
  "player_name": "João Silva",
  "email": "joao@example.com",
  "created_at": "2026-05-20T10:30:00Z",
  "total_matches_played": 15,
  "total_matches_won": 10
}
```

**Errors:**
- `401` — Token ausente ou inválido
- `404` — Jogador não encontrado
- `500` — Erro interno

**cURL:**
```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  http://localhost:8080/api/players/me
```

---

### 5. Criar Sala

**POST** `/api/rooms` ⚠️ **Requer autenticação**

Cria uma nova sala de jogo privada.

**Request:**
```json
{
  "mode": "1v1"
}
```

**Mode options:**
- `"1v1"` — 2 jogadores
- `"2v2"` — 4 jogadores

**Response (201):**
```json
{
  "room_code": "ABC123",
  "host_id": "uuid-123",
  "mode": "1v1",
  "status": "waiting",
  "created_at": "2026-05-20T10:30:00Z",
  "invite_url": "https://truco.app/room/ABC123"
}
```

**Errors:**
- `400` — Mode inválido
- `401` — Token ausente ou inválido
- `500` — Erro interno

**cURL:**
```bash
curl -X POST http://localhost:8080/api/rooms \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"mode": "1v1"}'
```

---

### 6. Entrar em Sala

**GET** `/api/rooms/{room_code}` ⚠️ **Requer autenticação**

Entra em uma sala existente pelo código.

**Response (200):**
```json
{
  "room_code": "ABC123",
  "mode": "1v1",
  "status": "waiting",
  "seats": [
    {
      "seat": 0,
      "player_id": "uuid-host",
      "player_name": "João"
    },
    {
      "seat": 1,
      "player_id": "uuid-you",
      "player_name": "Maria"
    }
  ],
  "players_needed": 0
}
```

**Errors:**
- `404` — Sala não encontrada
- `400` — Sala cheia ou já em jogo
- `401` — Token ausente ou inválido
- `500` — Erro interno

**cURL:**
```bash
curl -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  http://localhost:8080/api/rooms/ABC123
```

---

## 🔗 WebSocket Protocol

### Conexão

**Endpoint:**
```
ws://localhost:8080/ws?token={access_token}&room={room_code}
```

**Parâmetros:**
- `token` (required) — Access token (sem "Bearer " prefix)
- `room` (required) — Room code

**Exemplo em JavaScript:**
```javascript
const token = localStorage.getItem('accessToken');
const roomCode = 'ABC123';
const ws = new WebSocket(
  `ws://localhost:8080/ws?token=${token}&room=${roomCode}`
);

ws.onopen = () => console.log('Conectado');
ws.onmessage = (event) => {
  const envelope = JSON.parse(event.data);
  console.log(`Evento: ${envelope.type}`, envelope.payload);
};
ws.onerror = (error) => console.error('Erro:', error);
ws.onclose = () => console.log('Desconectado');
```

### Envelope Protocol

Todas as mensagens seguem este formato:

```json
{
  "type": "event_type",
  "payload": {
    "field1": "value1",
    "field2": 123
  }
}
```

### Eventos Recebidos (Server → Client)

#### `players_updated`
Um jogador entrou ou saiu da sala.

```json
{
  "type": "players_updated",
  "payload": {
    "seats": [
      {
        "seat": 0,
        "player_id": "uuid-1",
        "player_name": "João"
      },
      {
        "seat": 1,
        "player_id": "uuid-2",
        "player_name": "Maria"
      }
    ]
  }
}
```

#### `game_started`
O jogo começou.

```json
{
  "type": "game_started",
  "payload": {
    "match_id": "match-uuid-123",
    "vira": {
      "suit": "paus",
      "rank": "4"
    },
    "your_hand": [
      {"suit": "paus", "rank": "A"},
      {"suit": "copas", "rank": "3"},
      {"suit": "espadas", "rank": "7"}
    ],
    "current_player": "uuid-1"
  }
}
```

#### `hand_started`
Uma nova mão começou dentro da rodada.

```json
{
  "type": "hand_started",
  "payload": {
    "hand_number": 1,
    "current_player": "uuid-1",
    "cards_in_hand": 3
  }
}
```

#### `play_required`
Aguardando ação do jogador.

```json
{
  "type": "play_required",
  "payload": {
    "current_player": "uuid-you",
    "action_type": "play_or_fold",
    "playable_cards": [0, 1, 2],
    "time_limit_seconds": 30
  }
}
```

#### `card_played`
Um jogador jogou uma carta.

```json
{
  "type": "card_played",
  "payload": {
    "player_id": "uuid-1",
    "card": {
      "suit": "paus",
      "rank": "A"
    },
    "position": "seat-0"
  }
}
```

#### `bid_made`
Um jogador pediu truco.

```json
{
  "type": "bid_made",
  "payload": {
    "player_id": "uuid-1",
    "bid_value": 3,
    "bid_name": "Truco"
  }
}
```

#### `bid_response`
Um jogador respondeu ao truco.

```json
{
  "type": "bid_response",
  "payload": {
    "player_id": "uuid-2",
    "response": "accept",
    "response_bid": 6
  }
}
```

#### `hand_result`
Uma mão foi resolvida.

```json
{
  "type": "hand_result",
  "payload": {
    "hand_winner": "uuid-1",
    "points_awarded": 1,
    "hand_score": {
      "team_0": 1,
      "team_1": 0
    }
  }
}
```

#### `round_result`
Uma rodada foi resolvida.

```json
{
  "type": "round_result",
  "payload": {
    "round_winner": "uuid-1",
    "points_awarded": 1,
    "match_score": {
      "team_0": 1,
      "team_1": 0
    }
  }
}
```

#### `match_finished`
O jogo terminou.

```json
{
  "type": "match_finished",
  "payload": {
    "winner": "uuid-1",
    "final_score": {
      "team_0": 12,
      "team_1": 9
    },
    "match_id": "match-uuid-123"
  }
}
```

#### `player_reconnecting`
Um jogador se reconectou.

```json
{
  "type": "player_reconnecting",
  "payload": {
    "player_id": "uuid-1",
    "player_name": "João"
  }
}
```

#### `error`
Erro na ação anterior.

```json
{
  "type": "error",
  "payload": {
    "code": "invalid_action",
    "message": "Ação não permitida no estado atual"
  }
}
```

### Ações Enviadas (Client → Server)

#### `play_card`
Jogar uma carta.

```json
{
  "type": "play_card",
  "payload": {
    "card_index": 0
  }
}
```

#### `bid`
Pedir truco (aumento de aposta).

```json
{
  "type": "bid",
  "payload": {
    "bid_value": 3
  }
}
```

**bid_value options:**
- `3` — Truco (1 pt → 3 pts)
- `6` — Seis (3 pts → 6 pts)
- `9` — Nove (6 pts → 9 pts)
- `12` — Doze (9 pts → 12 pts)

#### `respond_bid`
Responder a um pedido de truco.

```json
{
  "type": "respond_bid",
  "payload": {
    "response": "accept"
  }
}
```

**response options:**
- `"accept"` — Aceita o truco
- `"raise"` — Aumenta (truco → seis, etc.)
- `"decline"` — Recusa o truco (fold)

#### `fold`
Desistir da mão.

```json
{
  "type": "fold",
  "payload": {}
}
```

---

## 🧪 Exemplos Completos

### Fluxo: Registrar, Entrar em Sala, Jogar

```javascript
// 1. Registrar
async function register() {
  const res = await fetch('http://localhost:8080/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      player_name: 'João',
      email: 'joao@test.com',
      password: 'senha123456'
    })
  });
  const data = await res.json();
  localStorage.setItem('accessToken', data.access_token);
  localStorage.setItem('refreshToken', data.refresh_token);
  return data;
}

// 2. Criar sala
async function createRoom() {
  const token = localStorage.getItem('accessToken');
  const res = await fetch('http://localhost:8080/api/rooms', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ mode: '1v1' })
  });
  return await res.json();
}

// 3. Conectar WebSocket
function connectWebSocket(token, roomCode) {
  return new WebSocket(
    `ws://localhost:8080/ws?token=${token}&room=${roomCode}`
  );
}

// 4. Jogar uma carta
function playCard(ws, cardIndex) {
  ws.send(JSON.stringify({
    type: 'play_card',
    payload: { card_index: cardIndex }
  }));
}

// 5. Pedir truco
function requestTruco(ws) {
  ws.send(JSON.stringify({
    type: 'bid',
    payload: { bid_value: 3 }
  }));
}
```

---

## ⚠️ Tratamento de Erros

Respostas de erro seguem este formato:

```json
{
  "error": "unauthorized",
  "message": "Token inválido ou expirado"
}
```

**Códigos HTTP padrão:**
- `200` — Sucesso
- `201` — Criado
- `400` — Bad Request (validação)
- `401` — Unauthorized (autenticação)
- `404` — Not Found
- `500` — Server Error

---

## 🔄 Renovação Automática de Token

Em produção, implemente renovação automática:

```javascript
async function apiCall(endpoint, options = {}) {
  let token = localStorage.getItem('accessToken');
  
  const res = await fetch(endpoint, {
    ...options,
    headers: {
      ...options.headers,
      'Authorization': `Bearer ${token}`
    }
  });

  if (res.status === 401) {
    // Token expirou, renove
    const refreshRes = await fetch(
      'http://localhost:8080/api/auth/refresh',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          refresh_token: localStorage.getItem('refreshToken')
        })
      }
    );
    
    const data = await refreshRes.json();
    localStorage.setItem('accessToken', data.access_token);
    
    // Retry com novo token
    return apiCall(endpoint, options);
  }

  return res;
}
```

---

## 📊 Rate Limiting

Atualmente não há rate limiting. Em Phase 2, será implementado:
- 100 requests/minuto por IP
- 1000 requests/hora por Player ID

---

## 🔒 CORS

Em produção, CORS está configurado para:
```
Access-Control-Allow-Origin: https://truco.app
Access-Control-Allow-Methods: GET, POST, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

---

## 📚 Referências Adicionais

- [Truco Paulista Rules](./CLAUDE.md#regras-do-truco-paulista)
- [WebSocket Protocol (RFC 6455)](https://tools.ietf.org/html/rfc6455)
- [JWT (RFC 7519)](https://tools.ietf.org/html/rfc7519)
