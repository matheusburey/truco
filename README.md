# Truco Marreco

Jogo de Truco Paulista multiplayer em tempo real com suporte para Web, Mobile e Backend em Go.

## 🚀 Quick Start (5 minutos)

### Pré-requisitos
- **Go** 1.26+
- **Node.js** 20+ e **npm** 10+
- **PostgreSQL** 15+ (local ou Docker)
- **Expo CLI** (para mobile)

### 1. Clone e Instale Dependências

```bash
# Clone o repositório
git clone https://github.com/matheusburey/truco.git
cd truco

# Backend
cd backend
go mod download

# Web
cd ../web
npm install

# Mobile
cd ../mobile
npm install
cd ..
```

### 2. Inicie o PostgreSQL

**Opção A: Docker (recomendado)**
```bash
docker-compose up -d
```

**Opção B: PostgreSQL local**
```bash
# Crie um banco de dados
psql -U postgres -c "CREATE DATABASE truco_dev;"
```

### 3. Configure Variáveis de Ambiente

```bash
# Na raiz do projeto
cat > .env << 'EOF'
DATABASE_URL=postgres://postgres:postgres@localhost:5432/truco_dev
JWT_SECRET=$(head -c 32 /dev/urandom | base64)
ENVIRONMENT=development
LOG_LEVEL=info
WEB_PORT=5173
API_PORT=8080
EXPO_PORT=8081
EOF

# Exporte as variáveis
export $(cat .env | xargs)
```

### 4. Inicie os Servidores

Em três terminais diferentes:

```bash
# Terminal 1 - Backend
cd backend
go run ./cmd/server

# Terminal 2 - Web
cd web
npm run dev

# Terminal 3 - Mobile
cd mobile
npx expo start
```

Pronto! Acesse:
- **Web**: http://localhost:5173
- **Backend**: http://localhost:8080/health
- **Mobile**: Escanear QR code no Terminal 3

## 📚 Documentação Completa

- [**DEVELOPMENT.md**](./docs/DEVELOPMENT.md) — Setup detalhado para desenvolvadores
- [**DEPLOYMENT.md**](./docs/DEPLOYMENT.md) — Guia de produção e CI/CD
- [**API.md**](./docs/API.md) — Documentação de endpoints REST e WebSocket
- [**ARCHITECTURE.md**](./docs/ARCHITECTURE.md) — Design de sistema e arquitetura
- [**TROUBLESHOOTING.md**](./docs/TROUBLESHOOTING.md) — Soluções para problemas comuns
- [**DESIGN.md**](./docs/DESIGN.md) — Design system e componentes
- [**CLAUDE.md**](./CLAUDE.md) — Guia do projeto e convenções

## 🎮 Regras do Truco Paulista (referência rápida)

- **2 ou 4 jogadores** (duplas)
- **Baralho de 40 cartas** (sem 8, 9, 10)
- **Manilhas** (em ordem): Zap (paus), Copas, Espadilha (espadas), Espadão (ouros)
- **Rodada**: 3 mãos; vence quem ganhar 2 mãos
- **Pontuação**: 1pt → Truco (3pt) → Seis (6pt) → Nove (9pt) → Doze (12pt)
- **Partida**: primeiro a 12 pontos

## 🏗️ Stack e Versões

| Camada    | Tecnologia              | Porta  |
|-----------|-------------------------|--------|
| Backend   | Go 1.26                 | 8080   |
| Web       | Vue 3 + Vite + Pinia    | 5173   |
| Mobile    | Expo SDK 52 + Router    | —      |
| Database  | PostgreSQL 15           | 5432   |

## 🛠️ Comandos Comuns

Veja [**DEVELOPMENT.md**](./docs/DEVELOPMENT.md) para uma lista completa.

```bash
# Testes
make test                  # Tudo
make test-unit             # Unitários
make test-integration      # Integração
make test-e2e              # End-to-end

# Desenvolvimento
make dev                   # Inicia todos os servidores
make lint                  # Verifica estilo

# Database
make migrate-up            # Aplica migrações
make migrate-down          # Reverte migrações
```

## 🤝 Contribuindo

Consulte [**DEVELOPMENT.md**](./docs/DEVELOPMENT.md) para:
- Setup do ambiente de desenvolvimento
- Guia de commits e git workflow
- Padrões de código e convenções
- Procedimento de testes

## 📝 Licença

MIT
