# Guia de Desenvolvimento

Instruções completas para configurar o ambiente de desenvolvimento e executar o projeto em todas as plataformas.

## 📋 Pré-requisitos

### Obrigatório
- **Go** 1.26+ — [Download](https://go.dev/dl/)
- **Node.js** 20+ com **npm** 10+ — [Download](https://nodejs.org/)
- **PostgreSQL** 15+ — [Download](https://www.postgresql.org/download/)
- **Git** 2.0+

### Opcional (mas recomendado)
- **Docker** & **Docker Compose** — para isolar PostgreSQL
- **Redis** — para Phase 2 (não necessário para MVP)

## 🔧 Setup do Ambiente

### 1. Clone o Repositório

```bash
git clone https://github.com/matheusburey/truco.git
cd truco
```

### 2. Configure o PostgreSQL

#### Opção A: Docker Compose (Recomendado)

```bash
# Inicia PostgreSQL
docker-compose up -d
```

**Serviços disponíveis:**
- PostgreSQL: `localhost:5432`
- Banco: `truco_dev`
- Senha: `postgres`
- Usuario: `postgres`

#### Opção B: PostgreSQL Local

```bash
# Crie um banco de dados de desenvolvimento
psql -U postgres -c "CREATE DATABASE truco_dev;"

# (Opcional) Crie um usuário dedicado
psql -U postgres << EOF
CREATE USER truco_dev WITH PASSWORD 'truco_dev_password';
ALTER ROLE truco_dev CREATEDB;
GRANT ALL PRIVILEGES ON DATABASE truco_dev TO truco_dev;
EOF
```

### 3. Configure Variáveis de Ambiente

Crie um arquivo `.env` na raiz do projeto:

```bash
cat > .env << 'EOF'
# Database
DATABASE_URL=postgres://postgres:postgres@localhost:5432/truco_dev

# JWT (gere uma chave segura com: head -c 32 /dev/urandom | base64)
JWT_SECRET=your-32-byte-random-secret-here-change-me

# Environment
ENVIRONMENT=development
LOG_LEVEL=info

# Ports
WEB_PORT=5173
API_PORT=8080
EXPO_PORT=8081
EOF

# Exporte as variáveis no shell atual
export $(cat .env | xargs)
```

**Importante:** Nunca commite o arquivo `.env` — use `.env.example` como referência.

### 4. Instale Dependências

```bash
# Backend
cd backend && go mod download && cd ..

# Web
cd web && npm install && cd ..

# Mobile
cd mobile && npm install && cd ..
```

## 🚀 Executando o Projeto

### Iniciar Todos os Servidores

Você pode usar o Makefile (recomendado) ou iniciar manualmente em 3 terminais.

#### Usando Makefile

```bash
make dev
```

Isso inicia:
- Backend em `localhost:8080`
- Web em `localhost:5173`
- Mobile com Expo (check Terminal 3 for QR code)

#### Manualmente (3 terminais)

**Terminal 1 - Backend**
```bash
cd backend
go run ./cmd/server
# Output esperado: "server listening on :8080"
```

**Terminal 2 - Web**
```bash
cd web
npm run dev
# Output esperado: "Local: http://localhost:5173"
```

**Terminal 3 - Mobile**
```bash
cd mobile
npx expo start
# Escanear QR code com Expo Go (iOS/Android)
```

## 🧪 Executando Testes

### Backend (Go)

```bash
# Todos os testes
cd backend && go test ./...

# Testes com coverage
cd backend && go test -cover ./...

# Testes específicos
cd backend && go test ./internal/game -v
```

### Web (Vue 3 + Vitest)

```bash
# Testes unitários
cd web && npm run test:unit

# Testes com watch mode
cd web && npm run test:unit -- --watch

# Coverage
cd web && npm run test:unit -- --coverage
```

### Web (E2E com Playwright)

```bash
# Executar testes E2E
cd web && npm run test:e2e

# Modo UI interativo (recomendado)
cd web && npm run test:e2e -- --ui
```

### Mobile (Jest via Expo)

```bash
cd mobile && npx expo test

# Com watch mode
cd mobile && npx expo test --watch
```

### Executar Todos os Testes

```bash
make test           # Tudo
make test-unit      # Apenas unitários
make test-integration # Apenas integração
make test-e2e       # Apenas E2E
```

## 🗄️ Migrações de Banco de Dados

As migrações são executadas automaticamente na inicialização do backend.

```bash
# Aplicar migrações (automático na startup)
# Não precisa executar manualmente

# Para reverter manualmente (para desenvolvimento):
cd backend
go run ./cmd/server &
# (no outro terminal)
cd backend && psql $DATABASE_URL < migrations/001_schema.sql
```

Arquivos de migração estão em `backend/migrations/`:
- `001_schema.sql` — Tabelas iniciais (players, refresh_tokens, matches)

## 🐛 Debugging

### Backend (Go)

```bash
# Com logs detalhados
LOG_LEVEL=debug go run ./cmd/server

# Com Delve (debugger)
go install github.com/go-delve/delve/cmd/dlv@latest
dlv debug ./cmd/server

# Breakpoints:
(dlv) break main.main
(dlv) continue
(dlv) next
```

### Web (Vue 3)

```bash
# DevTools (incluso no scaffolding)
# Acesse http://localhost:5173/__devtools/
```

### Mobile (Expo)

```bash
# Console logs aparecem no terminal onde `npx expo start` está rodando
# Pressionar `i` = iOS simulator
# Pressionar `a` = Android emulator
```

## 🔐 Gerenciamento de Secrets

### JWT_SECRET

Gere uma nova chave:

```bash
# Linux/Mac
head -c 32 /dev/urandom | base64

# Windows (PowerShell)
[Convert]::ToBase64String((1..32 | ForEach-Object {[byte]$_}))
```

**Requisitos:**
- Mínimo **32 bytes** (256 bits)
- Armazenar em `.env` (não versionar)

## 📡 Testando a API

### Com cURL

```bash
# Health check
curl http://localhost:8080/health
```

Veja [**API.md**](./API.md) para documentação completa.

### Com Postman / Insomnia

Importe a collection em `api/postman_collection.json` (se disponível).

## 🛠️ Ferramentas Úteis

```bash
# Linting Go
cd backend && go fmt ./...

# Linting Web
cd web && npm run lint

# Verificar tipos TypeScript
cd web && npm run type-check

# Build para produção
cd web && npm run build

# Build do app mobile (Android APK)
cd mobile && eas build -p android
```

## 🚨 Troubleshooting

Veja [**TROUBLESHOOTING.md**](./TROUBLESHOOTING.md) para soluções de problemas comuns.

Problemas rápidos:
- **Porta 8080 já em uso**: `lsof -i :8080` e kill o processo
- **PostgreSQL não conecta**: Verifique `DATABASE_URL` e se o serviço está rodando
- **Node modules corrompido**: `rm -rf node_modules package-lock.json && npm install`
- **Go modules outdated**: `go mod tidy && go mod download`

## 📝 Convenções de Código

Veja [**CLAUDE.md**](../CLAUDE.md) para:
- Padrões Go (estrutura de pacotes, nomes de tipos)
- Padrões Vue 3 (Composition API, Pinia stores)
- Padrões React Native (TypeScript, StyleSheet)
- Convenções de naming (snake_case em JSON, camelCase em código)

## 🔄 Git Workflow

```bash
# Criar feature branch
git checkout -b feature/nome-da-feature

# Fazer commits com mensagens claras
git commit -m "feat: descrição clara da mudança"

# Push para origin (nunca push direto para main)
git push origin feature/nome-da-feature

# Criar pull request no GitHub
# - Preencher descrição
# - Aguardar CI/CD passar
# - Request code review
```

## 📚 Recursos Adicionais

- [Go Documentation](https://pkg.go.dev/)
- [Vue 3 Guide](https://vuejs.org/guide/)
- [React Native Docs](https://reactnative.dev/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)
- [Expo Documentation](https://docs.expo.dev/)
