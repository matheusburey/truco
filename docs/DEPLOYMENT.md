# Guia de Deployment e Produção

Instruções para deployar Truco Online em produção, configurar CI/CD e escalar.

## 📋 Requisitos de Produção

### Servidor
- **CPU**: 2+ cores
- **RAM**: 4GB+
- **Storage**: 20GB+ SSD
- **OS**: Linux (Ubuntu 20.04+ recomendado)

### Serviços Externos
- **PostgreSQL 15+** (managed service ou instalação dedicated)
- **Redis** (opcional, para Phase 2)
- **Domain/DNS**: Seu domínio DNS configurado
- **SSL Certificate**: Let's Encrypt (free) ou seu CA

### Requisitos de Software
- Go 1.26+
- Docker & Docker Compose (recomendado)
- Nginx ou similar (reverse proxy)

## 🚀 Deployment com Docker

### 1. Prepare a Imagem Docker

Crie um `Dockerfile` na raiz do backend:

```dockerfile
# backend/Dockerfile
FROM golang:1.26-alpine AS builder
WORKDIR /app
COPY . .
RUN go mod download
RUN CGO_ENABLED=0 GOOS=linux go build -a -installsuffix cgo -o server ./cmd/server

FROM alpine:latest
RUN apk --no-cache add ca-certificates
WORKDIR /root/
COPY --from=builder /app/server .
COPY --from=builder /app/migrations ./migrations
EXPOSE 8080
CMD ["./server"]
```

### 2. Build e Push para Registry

```bash
# Build
docker build -f backend/Dockerfile -t truco-backend:latest ./backend

# Tag para registry (ex: Docker Hub)
docker tag truco-backend:latest your-registry/truco-backend:latest

# Push
docker login
docker push your-registry/truco-backend:latest
```

### 3. Deployment com Docker Compose

Crie um `docker-compose.prod.yml`:

```yaml
version: '3.9'
services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: truco_prod
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    image: your-registry/truco-backend:latest
    depends_on:
      postgres:
        condition: service_healthy
    environment:
      DATABASE_URL: postgres://postgres:${POSTGRES_PASSWORD}@postgres:5432/truco_prod
      JWT_SECRET: ${JWT_SECRET}
      ENVIRONMENT: production
      LOG_LEVEL: warn
    ports:
      - "8080:8080"
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "wget", "--quiet", "--tries=1", "--spider", "http://localhost:8080/health"]
      interval: 10s
      timeout: 5s
      retries: 3

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 3

volumes:
  postgres_data:
```

Deploy:

```bash
# Copie para servidor
scp docker-compose.prod.yml user@server:/opt/truco/

# SSH para servidor
ssh user@server
cd /opt/truco

# Crie arquivo .env.prod
cat > .env.prod << 'EOF'
POSTGRES_PASSWORD=your-secure-password
JWT_SECRET=your-32-byte-secret
ENVIRONMENT=production
LOG_LEVEL=warn
EOF

# Inicie os containers
docker-compose -f docker-compose.prod.yml pull
docker-compose -f docker-compose.prod.yml up -d

# Verifique logs
docker-compose -f docker-compose.prod.yml logs -f backend
```

## 🌐 Configuração do Nginx (Reverse Proxy)

Crie `/etc/nginx/sites-available/truco.conf`:

```nginx
upstream truco_backend {
    server localhost:8080;
}

server {
    listen 80;
    server_name truco.app www.truco.app;
    
    # Redirecionar HTTP para HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name truco.app www.truco.app;

    # SSL Certificate (Let's Encrypt)
    ssl_certificate /etc/letsencrypt/live/truco.app/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/truco.app/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;
    ssl_prefer_server_ciphers on;

    # Security headers
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # WebSocket
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";

    # Proxy settings
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # Backend routing
    location /api {
        proxy_pass http://truco_backend;
    }

    location /ws {
        proxy_pass http://truco_backend;
    }

    location /health {
        proxy_pass http://truco_backend;
    }

    # Web frontend (SPA)
    location / {
        proxy_pass http://localhost:3000;  # Vue build server ou static
    }
}
```

Ative o site:

```bash
sudo ln -s /etc/nginx/sites-available/truco.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

## 🔐 SSL com Let's Encrypt

```bash
sudo apt-get install certbot python3-certbot-nginx

# Gere certificado (automático com Nginx)
sudo certbot --nginx -d truco.app -d www.truco.app

# Renovação automática (cron)
sudo certbot renew --quiet
```

## 🌍 Variáveis de Ambiente em Produção

Crie `.env.prod` no servidor:

```bash
# Database
DATABASE_URL=postgres://postgres:PASSWORD@db.example.com:5432/truco_prod

# JWT (NUNCA usar dev secret em produção!)
JWT_SECRET=your-production-32-byte-secret-here

# Environment
ENVIRONMENT=production
LOG_LEVEL=warn

# Web
WEB_PORT=3000  # Nginx serve a build estática
API_PORT=8080
API_URL=https://truco.app

# Redis (Phase 2)
REDIS_URL=redis://localhost:6379

# Monitoring
SENTRY_DSN=https://your-sentry-key@sentry.io/project-id
```

## 📊 CI/CD com GitHub Actions

Crie `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Production

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_DB: truco_test
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Go
        uses: actions/setup-go@v4
        with:
          go-version: 1.26
      
      - name: Run Go tests
        env:
          DATABASE_URL: postgres://postgres:postgres@localhost:5432/truco_test
          JWT_SECRET: test-secret-at-least-32-bytes-long
        run: cd backend && go test ./...

      - name: Set up Node
        uses: actions/setup-node@v3
        with:
          node-version: 20

      - name: Run Web tests
        run: cd web && npm install && npm run test:unit

  build-and-push:
    needs: test
    runs-on: ubuntu-latest
    if: success()
    steps:
      - uses: actions/checkout@v3
      
      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v2
      
      - name: Login to Registry
        uses: docker/login-action@v2
        with:
          registry: docker.io
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}
      
      - name: Build and Push
        uses: docker/build-push-action@v4
        with:
          context: ./backend
          file: ./backend/Dockerfile
          push: true
          tags: |
            ${{ secrets.DOCKER_USERNAME }}/truco-backend:latest
            ${{ secrets.DOCKER_USERNAME }}/truco-backend:${{ github.sha }}

  deploy:
    needs: build-and-push
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to server
        uses: appleboy/ssh-action@master
        with:
          host: ${{ secrets.DEPLOY_HOST }}
          username: ${{ secrets.DEPLOY_USER }}
          key: ${{ secrets.DEPLOY_KEY }}
          script: |
            cd /opt/truco
            docker-compose -f docker-compose.prod.yml pull
            docker-compose -f docker-compose.prod.yml up -d
            docker-compose -f docker-compose.prod.yml logs backend
```

## 🔄 Zero-Downtime Deployments

```bash
# 1. Build nova imagem
docker build -t truco-backend:new ./backend

# 2. Start container novo
docker run -d --name truco-backend-new \
  -e DATABASE_URL=$DATABASE_URL \
  -e JWT_SECRET=$JWT_SECRET \
  -p 8081:8080 \
  truco-backend:new

# 3. Aguarde health check passar
sleep 10

# 4. Redirecione Nginx para novo container
nginx -s reload

# 5. Remova container antigo
docker stop truco-backend-old
docker rm truco-backend-old

# 6. Rename novo container
docker rename truco-backend-new truco-backend-old
```

## 📈 Monitoramento em Produção

### Health Checks

```bash
# Teste regularmente
curl -f https://truco.app/health || alert

# Configure em monitoramento (DataDog, New Relic, etc.)
```

### Logs

```bash
# Visualizar logs em tempo real
docker-compose -f docker-compose.prod.yml logs -f backend

# Salvar logs
docker-compose -f docker-compose.prod.yml logs backend > logs.txt
```

### Database

```bash
# Backup diário
pg_dump -h db.example.com -U postgres truco_prod | gzip > backup-$(date +%Y%m%d).sql.gz

# Restaurar
gunzip < backup-20260520.sql.gz | psql -h db.example.com -U postgres truco_prod
```

## 🚨 Checklist de Produção

- [ ] Certificado SSL válido (Let's Encrypt)
- [ ] DATABASE_URL aponta para produção
- [ ] JWT_SECRET é seguro (≥32 bytes) e diferente do dev
- [ ] ENVIRONMENT=production
- [ ] LOG_LEVEL=warn (não debug)
- [ ] Backup automático do PostgreSQL configurado
- [ ] CI/CD pipeline testando antes de deploy
- [ ] Nginx com security headers configurado
- [ ] Rate limiting habilitado (se necessário)
- [ ] Monitoramento de health checks
- [ ] Rollback plan documentado
- [ ] Database connection pool configurado
- [ ] Graceful shutdown implementado

## 🔧 Troubleshooting Produção

Veja [**TROUBLESHOOTING.md**](./TROUBLESHOOTING.md) para problemas comuns.

## 📚 Referências

- [Docker Docs](https://docs.docker.com/)
- [Nginx Docs](https://nginx.org/en/docs/)
- [Let's Encrypt](https://letsencrypt.org/)
- [PostgreSQL Production](https://www.postgresql.org/docs/15/runtime-config.html)
