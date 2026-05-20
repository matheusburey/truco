# Truco Online — Guia do Projeto

## 📚 Documentação Completa

- **[README.md](./README.md)** — Visão geral do projeto e quick start
- **[DEVELOPMENT.md](./docs/DEVELOPMENT.md)** — Setup detalhado para desenvolvedores
- **[DEPLOYMENT.md](./docs/DEPLOYMENT.md)** — Guia de produção e CI/CD
- **[API.md](./docs/API.md)** — Referência completa de endpoints REST e WebSocket
- **[ARCHITECTURE.md](./docs/ARCHITECTURE.md)** — Design de sistema e arquitetura
- **[TROUBLESHOOTING.md](./docs/TROUBLESHOOTING.md)** — Soluções para problemas comuns
- **[DESIGN.md](./docs/DESIGN.md)** — Design system, cores, tipografia e componentes

## Visão Geral

Jogo de Truco online multiplayer com três plataformas:
- **Web**: Vue 3 + TypeScript + Vite (`/web`)
- **Backend**: Go (`/backend`)
- **Mobile**: Expo bare (`/mobile`)

Variante inicial: **Truco Paulista** (pontuação 1/3/6/9/12).

## Web — Detalhes

- Scaffolding: `npm create vue@latest` (inclui router, pinia, vitest, playwright, devtools)
- Alias `@` → `src/`
- Testes unitários: `vitest` (`src/__tests__/`)
- Testes e2e: `playwright` (`e2e/`)
- **Proxy para o backend ainda não configurado** — ao adicionar chamadas à API, incluir em `vite.config.ts`:
  ```ts
  server: {
    proxy: {
      '/api': 'http://localhost:8080',
      '/ws': { target: 'ws://localhost:8080', ws: true },
    },
  }
  ```

## Mobile — Detalhes

- Scaffolding: `create-expo-app` (Expo bare, sem expo-router)
- Entrypoint: `index.ts` → `registerRootComponent(App)`
- Componente raiz: `App.tsx`
- `app.json`: name/slug `"mobile"` (renomear para `"truco"` antes de publicar)

## Módulo Go

```
github.com/matheusburey/truco
```

## Comunicação (planejada)

- REST (`/api/...`) para autenticação e lobby
- WebSocket (`/ws`) para estado da partida em tempo real

## Regras do Truco Paulista (referência rápida)

- 2 ou 4 jogadores (duplas)
- Baralho de 40 cartas (sem 8, 9, 10)
- **Manilhas** (em ordem): Zap (paus), Copas, Espadilha (espadas), Espadão (ouros)
- Rodada: 3 mãos; vence quem ganhar 2 mãos
- Pedido de truco: 1pt → Truco (3pt) → Seis (6pt) → Nove (9pt) → Doze (12pt)
- Partida: primeiro a 12 pontos

## Regras e Padrões

- **Nunca commitar** automaticamente — o usuário decide quando e o que commitar
- **Idioma**: toda documentação, specs, comentários e testes em **pt-BR**

## Convenções de Código

- **Go**: pacotes em `internal/`, sem exportar tipos desnecessariamente
- **Go — JSON**: todos os campos de request/response em **`snake_case`** — ex.: `{ "player_name": "João", "card_suit": "paus" }`
- **Vue**: Composition API com `<script setup lang="ts">`, estado global via Pinia
- **React Native**: TypeScript obrigatório, StyleSheet para estilos


## Skills Disponíveis

| Skill | Descrição |
|-------|-----------|
| `/compozy` | Referência do fluxo e CLI Compozy |
| `/cy-create-prd` | Cria PRD via brainstorming interativo |
| `/cy-create-techspec` | Traduz PRD em especificação técnica |
| `/cy-create-tasks` | Decompõe TechSpec em tarefas executáveis |
| `/cy-execute-task` | Implementa uma tarefa do PRD |
| `/cy-final-verify` | Verifica antes de concluir ou commitar |
| `/cy-review-round` | Revisão de código da implementação |
| `/cy-fix-reviews` | Corrige issues levantados na revisão |
| `/cy-workflow-memory` | Memória de contexto entre execuções |
| `/Context7` | consultar ao trabalhar com bibliotecas ou frameworks |
| `/tlc-spec-driven` | Project and feature planning with 4 adaptive phases |

**Fluxo padrão para features**: `cy-create-prd` → `cy-create-techspec` → `cy-create-tasks` → `cy-execute-task` → `cy-final-verify` → `cy-review-round` → `cy-fix-reviews`

## Comandos de Desenvolvimento

```bash
# Backend
cd backend && go run ./cmd/server

# Web
cd web && npm run dev

# Mobile
cd mobile && npx expo start
```

## Comandos de Teste

Se o projeto não tiver testes configurados, configure o framework **antes** de implementar qualquer feature.

```bash
# Backend (Go)
cd backend && go test ./...

# Web — unitários (Vitest)
cd web && npm run test:unit

# Web — e2e (Playwright)
cd web && npm run test:e2e

# Mobile (Jest via Expo)
cd mobile && npx expo test
```
