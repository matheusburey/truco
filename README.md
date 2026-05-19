# Truco Online

## Visão Geral

Jogo de Truco online multiplayer com três plataformas:
- **Web**: Vue 3 + TypeScript + Vite (`/web`)
- **Backend**: Go (`/backend`)
- **Mobile**: Expo (React Native) (`/mobile`)

Variante inicial: **Truco Paulista** (pontuação 1/3/6/9/12).

## Estrutura

```
truco/
├── backend/
│   ├── cmd/server/main.go       # entrypoint
│   └── internal/
│       ├── game/                # lógica do jogo (regras, estado, cartas)
│       ├── ws/                  # WebSocket hub e conexões
│       └── api/                 # handlers HTTP REST
├── web/
│   └── src/                     # Vue 3 SPA
└── mobile/
    └── app/                     # Expo Router screens
```

## Stack

| Camada    | Tecnologia              | Porta  |
|-----------|-------------------------|--------|
| Backend   | Go 1.26                 | 8080   |
| Web       | Vue 3 + Vite + Pinia    | 5173   |
| Mobile    | Expo SDK 52 + Router    | —      |


## Regras do Truco Paulista (referência rápida)

- 2 ou 4 jogadores (duplas)
- Baralho de 40 cartas (sem 8, 9, 10)
- **Manilhas** (em ordem): Zap (paus), Copas, Espadilha (espadas), Espadão (ouros)
- Rodada: 3 mãos; vence quem ganhar 2 mãos
- Pontuação: 1pt → Truco (3pt) → Seis (6pt) → Nove (9pt) → Doze (12pt)
- Partida: primeiro a 12 pontos

## Comandos de Desenvolvimento

```bash
# Backend
cd backend && go run ./cmd/server

# Web
cd web && npm run dev

# Mobile
cd mobile && npx expo start
```
