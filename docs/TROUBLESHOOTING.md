# Guia de Troubleshooting

Soluções para problemas comuns durante desenvolvimento e operação.

## 🔧 Setup & Configuração

### PostgreSQL não conecta

**Sintoma:** `failed to ping database` ou `connection refused`

**Causas comuns:**
1. PostgreSQL não está rodando
2. `DATABASE_URL` está incorreta
3. Banco de dados não existe

**Solução:**

```bash
# Verificar se está rodando
docker ps | grep postgres
# ou
pg_isready -h localhost -p 5432

# Se parou, reinicie
docker-compose up -d postgres

# Verificar DATABASE_URL
echo $DATABASE_URL
# Esperado: postgres://postgres:postgres@localhost:5432/truco_dev

# Criar banco se não existe (Docker)
docker-compose exec postgres psql -U postgres -c "CREATE DATABASE truco_dev;"

# Ou localmente
psql -U postgres -c "CREATE DATABASE truco_dev;"
```

---

### JWT_SECRET não configurado

**Sintoma:** `JWT_SECRET environment variable is required`

**Solução:**

```bash
# Gere uma chave segura
JWT_SECRET=$(head -c 32 /dev/urandom | base64)
echo $JWT_SECRET

# Adicione ao .env
echo "JWT_SECRET=$JWT_SECRET" >> .env

# Exporte
export JWT_SECRET

# Ou declare inline
export JWT_SECRET=$(head -c 32 /dev/urandom | base64) && go run ./cmd/server
```

**Requisito:** Mínimo 32 bytes (256 bits)

---

### Porta 8080 já em uso

**Sintoma:** `listen tcp :8080: bind: address already in use`

**Solução:**

```bash
# Encontrar processo na porta
lsof -i :8080
# ou
ss -tulpn | grep 8080

# Matar o processo (exemplo PID 12345)
kill -9 12345

# Ou mudar porta no código (cmd/server/main.go)
# :8080 → :8081
```

---

### Node modules corrompido

**Sintoma:** `MODULE_NOT_FOUND` ou `missing dependency`

**Solução:**

```bash
# Web
cd web
rm -rf node_modules package-lock.json
npm install

# Mobile
cd ../mobile
rm -rf node_modules package-lock.json
npm install
```

---

### Go modules desatualizado

**Sintoma:** `cannot find module` ou `version mismatch`

**Solução:**

```bash
cd backend
go mod tidy
go mod download
go mod verify
```

---

## 🚀 Desenvolvimento

### Backend não inicia

**Sintoma:** Processo encerra imediatamente, nenhuma mensagem clara

**Diagnóstico:**

```bash
cd backend
go run ./cmd/server 2>&1 | tee debug.log
# Adicionar output pode revelar panic

# Ou usar debugger
go install github.com/go-delve/delve/cmd/dlv@latest
dlv debug ./cmd/server
```

---

### Web não compila (TypeScript)

**Sintoma:** `npm run dev` falha com erro de tipo

**Solução:**

```bash
cd web
npm run type-check     # Ver todos os erros
npm run lint           # Checar estilo
npx tsc --noEmit       # Validar tipos sem emitir

# Corrigir tipos comuns
# - Missing return type annotations
# - Unused variables
# - Type mismatches
```

---

### Mobile não inicia no Expo

**Sintoma:** `Metro bundler failed to build` ou QR code não aparece

**Solução:**

```bash
cd mobile

# Limpar cache
npx expo start --clear

# Ou reset completo
rm -rf node_modules .expo
npm install
npx expo start

# Verificar se port 8081 está disponível
lsof -i :8081
```

**Se error persiste:**
```bash
# Verificar sintaxe JS/TS
npx eslint src/

# Verificar app.json
cat app.json | python3 -m json.tool
```

---

### WebSocket não conecta

**Sintoma:** WebSocket connection falha, stay in `connecting` state

**Causas:**
1. Backend não está rodando
2. Token inválido ou expirado
3. Room code não existe
4. CORS issue em produção

**Diagnóstico:**

```javascript
// No console do browser
const ws = new WebSocket('ws://localhost:8080/ws?token=...&room=ABC123');
ws.onerror = (event) => console.error('Error:', event);
ws.onclose = (event) => console.log('Closed:', event.code, event.reason);

// Checar network tab (DevTools) → WS request → response
// 101 Switching Protocols = sucesso
// 401 = token inválido
// 404 = room não encontrado
```

---

### Login falha com `401 Unauthorized`

**Sintoma:** Email/password correto mas login falha

**Causas:**
1. Banco de dados vazio (sem usuário)
2. Senha incorreta
3. JWT_SECRET mudou (token anterior inválido)

**Solução:**

```bash
# Verificar se usuário existe
psql $DATABASE_URL -c "SELECT id, email FROM players LIMIT 5;"

# Se vazio, registrar novo usuário via API
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "player_name": "Test User",
    "email": "test@example.com",
    "password": "test123456"
  }'

# Se JWT_SECRET mudou, todos os tokens antigos expiram
# Faça logout/login novamente
localStorage.removeItem('accessToken');
localStorage.removeItem('refreshToken');
```

---

## 🧪 Testes

### Testes falhando aleatoriamente

**Sintoma:** `flaky tests` — passam sometimes, falham outras

**Causas comuns:**
1. Ordem de execução (testes não isolados)
2. Race conditions (concorrência)
3. Timing issues (timeouts muito curtos)

**Solução:**

```bash
# Backend - executar testes isolados
cd backend
go test -run TestName ./internal/game   # Um teste
go test -v ./...                        # Todos, verbose

# Se falha aleatória:
# - Use sync.RWMutex corretamente
# - Evite goroutines sem wait
# - Use context.WithTimeout em testes

# Web - run testes múltiplas vezes
cd web
npm run test:unit -- --run
npm run test:unit -- --run
npm run test:unit -- --run

# Se falha aleatória: checar timing, mocks, async
```

---

### Test database connection fails

**Sintoma:** `database connection refused` no CI/CD

**Solução:**

```bash
# Verificar se PostgreSQL test database existe
docker-compose exec postgres psql -U postgres -c "CREATE DATABASE truco_test;"

# No CI (ex: GitHub Actions), usar service container:
services:
  postgres:
    image: postgres:15
    env:
      POSTGRES_DB: truco_test
      POSTGRES_PASSWORD: postgres
    options: >-
      --health-cmd pg_isready
      --health-interval 10s
```

---

### Coverage baixa

**Sintoma:** `coverage: 45%` (muito baixo)

**Solução:**

```bash
# Backend - ver qual código não testado
cd backend
go test -coverprofile=coverage.out ./...
go tool cover -html=coverage.out

# Targets: 80%+ para game/, 60%+ para api/

# Web
cd web
npm run test:unit -- --coverage
# Check coverage/ diretório
```

---

## 🎮 Gameplay

### Cartas não aparecem na tela

**Sintoma:** Tabuleiro vazio, nenhuma carta visível

**Causas:**
1. Backend não enviou `game_started`
2. Component não atualiza quando `gameStore.hand` muda
3. CSS esconde as cartas

**Diagnóstico:**

```javascript
// No console do browser
console.log('Game store:', this.gameStore.game);
console.log('Your hand:', this.gameStore.hand);
console.log('Current player:', this.gameStore.currentPlayer);

// Verificar se game_started chegou
ws.onmessage = (event) => {
  const envelope = JSON.parse(event.data);
  if (envelope.type === 'game_started') {
    console.log('Game started!', envelope.payload);
  }
};
```

---

### Cartas bloqueadas quando deveria jogar

**Sintoma:** Não consegue selecionar/jogar cartas (sempre disabled)

**Causas:**
1. `currentPlayer !== youPlayer`
2. `playableCards` está vazio
3. Component lógica incorreta

**Solução:**

```javascript
// Verificar no console
console.log('Is your turn?', gameStore.currentPlayer === authStore.playerId);
console.log('Playable cards:', gameStore.playableCards);

// Se não sua vez, aguarde play_required event para você
// Se playableCards vazio, verificar lógica do backend
```

---

### Placar não atualiza

**Sintoma:** Após `hand_result`, score continua mesmo

**Solução:**

```javascript
// Verificar se event chegou
if (envelope.type === 'hand_result') {
  console.log('Hand result:', envelope.payload);
  gameStore.updateScore(envelope.payload);
}

// Verificar no store se updated
console.log('Match score:', gameStore.matchScore);
```

---

## 🌐 Produção

### Aplicação lenta

**Sintoma:** Requisições lentas, alta latência

**Diagnóstico:**

```bash
# Verificar CPU/Memória
docker stats

# Verificar conexões BD
docker-compose exec postgres psql -U postgres -c "
  SELECT count(*) FROM pg_stat_activity;
"

# Verificar logs
docker-compose logs backend | tail -50

# Rodar profiling (se suportado)
curl http://localhost:8080/debug/pprof/profile > profile.out
go tool pprof profile.out
```

**Solução:**

1. Aumentar `MaxConns` em `main.go`
2. Adicionar Redis cache (Phase 2)
3. Otimizar queries (índices em PostgreSQL)
4. Scale horizontalmente

---

### Memory leak

**Sintoma:** Memória cresce continuamente, nunca cai

**Causas:**
1. Goroutines não limpas (sem defer)
2. Referências cíclicas
3. WebSocket clients não desregistrados

**Diagnóstico:**

```bash
# Verificar goroutines em execução
curl http://localhost:8080/debug/pprof/goroutine > goroutine.out

# Verificar allocs
curl http://localhost:8080/debug/pprof/allocs > allocs.out

# Analisar
go tool pprof allocs.out
```

---

### Database não responde

**Sintoma:** `i/o timeout` ou `connection refused`

**Solução:**

```bash
# Verificar se container está saudável
docker-compose ps postgres

# Reiniciar
docker-compose restart postgres

# Ou recrear
docker-compose down postgres
docker-compose up -d postgres

# Checar logs
docker-compose logs postgres | tail -50
```

---

### SSL certificate inválido

**Sintoma:** `CERTIFICATE_VERIFY_FAILED` ou navegador avisa certificado inválido

**Solução:**

```bash
# Renovar com Let's Encrypt
sudo certbot renew --force-renewal

# Ou gerar novo
sudo certbot --nginx -d truco.app

# Verificar validade
openssl s_client -connect truco.app:443 -servername truco.app | grep -A 1 "Not After"
```

---

## 🆘 Debug Advanced

### Ativar logs detalhados

```bash
# Backend
export LOG_LEVEL=debug
go run ./cmd/server

# Web (em vite.config.ts)
export VITE_DEBUG=true
npm run dev

# Mobile (Expo)
LOG_LEVEL=* npx expo start
```

---

### Inspecionar requisições HTTP

```bash
# Terminal 1 - proxy HTTP
nc -l 8888

# Terminal 2 - mandar requisição através do proxy
curl -x localhost:8888 http://localhost:8080/health

# Verá requisição/resposta raw
```

---

### Debugar WebSocket

```javascript
// Adicione ao seu código
const originalSend = WebSocket.prototype.send;
WebSocket.prototype.send = function(data) {
  console.log('[WS Send]', JSON.parse(data));
  return originalSend.call(this, data);
};

const originalOnMessage = WebSocket.prototype.onmessage;
Object.defineProperty(WebSocket.prototype, 'onmessage', {
  set(handler) {
    return Object.defineProperty(this, 'onmessage', {
      value: function(event) {
        console.log('[WS Receive]', JSON.parse(event.data));
        return handler.call(this, event);
      }
    });
  }
});
```

---

## 📞 Contactar Suporte / Reportar Bugs

1. Verificar [TROUBLESHOOTING.md](./TROUBLESHOOTING.md) (este arquivo)
2. Procurar em [issues GitHub](https://github.com/matheusburey/truco/issues)
3. Criar issue com:
   - Descrição clara do problema
   - Passos para reproduzir
   - Logs relevantes
   - Ambiente (OS, versões de software)
4. Usar [API.md](./API.md) e [ARCHITECTURE.md](./ARCHITECTURE.md) como referência

---

## 📚 Recursos Úteis

- [Docker Troubleshooting](https://docs.docker.com/config/containers/container-logs/)
- [PostgreSQL Troubleshooting](https://www.postgresql.org/docs/15/runtime-config.html)
- [Go Debugging](https://golang.org/doc/effective_go#debugging)
- [Vue DevTools](https://devtools.vuejs.org/)
- [Expo Troubleshooting](https://docs.expo.dev/troubleshooting/)
