.PHONY: help dev test test-unit test-integration test-e2e \
		lint lint-backend lint-web build docker-up docker-down \
		migrate-up migrate-down db-reset clean

SHELL := /bin/bash

include .env
export

# Color codes for output
BLUE := \033[0;34m
GREEN := \033[0;32m
RED := \033[0;31m
NC := \033[0m # No Color

# Default target
help:
	@printf "$(BLUE)Truco Online — Makefile$(NC)\n"
	@printf "\n"
	@printf "$(GREEN)Development:$(NC)\n"
	@printf "  make dev                # Start all dev servers (backend + web + mobile)\n"
	@printf "  make dev-backend        # Start backend only\n"
	@printf "  make dev-web            # Start web only\n"
	@printf "  make dev-mobile         # Start mobile only\n"
	@printf "\n"
	@printf "$(GREEN)Testing:$(NC)\n"
	@printf "  make test               # Run all tests\n"
	@printf "  make test-unit          # Run unit tests only\n"
	@printf "  make test-integration   # Run integration tests\n"
	@printf "  make test-e2e           # Run E2E tests\n"
	@printf "  make test-backend       # Run backend tests only\n"
	@printf "  make test-web           # Run web tests only\n"
	@printf "  make test-mobile        # Run mobile tests only\n"
	@printf "\n"
	@printf "$(GREEN)Code Quality:$(NC)\n"
	@printf "  make lint               # Lint all code\n"
	@printf "  make lint-backend       # Lint backend (Go)\n"
	@printf "  make lint-web           # Lint web (TypeScript/Vue)\n"
	@printf "  make type-check         # Type check web\n"
	@printf "\n"
	@printf "$(GREEN)Database:$(NC)\n"
	@printf "  make db-up              # Start PostgreSQL (Docker)\n"
	@printf "  make db-down            # Stop PostgreSQL\n"
	@printf "  make db-reset           # Reset database (drop & recreate)\n"
	@printf "  make migrate-up         # Apply migrations\n"
	@printf "  make migrate-down       # Rollback migrations\n"
	@printf "\n"
	@printf "$(GREEN)Build:$(NC)\n"
	@printf "  make build              # Build all (backend + web)\n"
	@printf "  make build-backend      # Build Go backend binary\n"
	@printf "  make build-web          # Build Vue SPA\n"
	@printf "  make docker-build       # Build Docker image\n"
	@printf "\n"
	@printf "$(GREEN)Docker:$(NC)\n"
	@printf "  make docker-up          # Start all services (docker-compose)\n"
	@printf "  make docker-down        # Stop all services\n"
	@printf "  make docker-logs        # Tail logs\n"
	@printf "\n"
	@printf "$(GREEN)Cleanup:$(NC)\n"
	@printf "  make clean              # Clean build artifacts & cache\n"
	@printf "  make clean-backend      # Clean Go build cache\n"
	@printf "  make clean-web          # Clean web build & dependencies\n"
	@printf "\n"

# ============================================================================
# DEVELOPMENT TARGETS
# ============================================================================

dev:
	@printf "$(BLUE)Starting all dev servers...$(NC)\n"
	@printf "Backend: http://localhost:8080\n"
	@printf "Web:     http://localhost:5173\n"
	@printf "Mobile:  Check Terminal 3 for Expo QR\n"
	@printf "\n"
	@make -j3 dev-backend dev-web dev-mobile

dev-backend:
	@cd backend && go run ./cmd/server

dev-web:
	@cd web && npm run dev

dev-mobile:
	@cd mobile && npx expo start

# ============================================================================
# TESTING TARGETS
# ============================================================================

test: test-backend test-web
	@printf "$(GREEN)All tests passed!$(NC)\n"

test-unit: test-backend test-web
	@printf "$(GREEN)All unit tests passed!$(NC)\n"

test-integration: test-backend
	@printf "$(GREEN)Integration tests passed!$(NC)\n"

test-backend:
	@printf "$(BLUE)Running Go tests...$(NC)\n"
	@cd backend && go test -v -race ./...

test-web:
	@printf "$(BLUE)Running Vue tests...$(NC)\n"
	@cd web && npm run test:unit

test-mobile:
	@printf "$(BLUE)Running mobile tests...$(NC)\n"
	@cd mobile && npx expo test

test-e2e:
	@printf "$(BLUE)Running E2E tests...$(NC)\n"
	@cd web && npm run test:e2e

test-coverage:
	@printf "$(BLUE)Generating coverage reports...$(NC)\n"
	@cd backend && go test -coverprofile=coverage.out ./... && go tool cover -html=coverage.out
	@cd web && npm run test:unit -- --coverage

# ============================================================================
# CODE QUALITY TARGETS
# ============================================================================

lint: lint-backend lint-web
	@printf "$(GREEN)Linting passed!$(NC)\n"

lint-backend:
	@printf "$(BLUE)Linting Go code...$(NC)\n"
	@cd backend && go fmt ./...
	@cd backend && go vet ./...

lint-web:
	@printf "$(BLUE)Linting Vue/TypeScript code...$(NC)\n"
	@cd web && npm run lint

type-check:
	@printf "$(BLUE)Type checking TypeScript...$(NC)\n"
	@cd web && npm run type-check
	@cd mobile && npm run type-check 2>/dev/null || echo "Mobile type-check not configured"

# ============================================================================
# DATABASE TARGETS
# ============================================================================

db-up:
	@printf "$(BLUE)Starting PostgreSQL...$(NC)\n"
	@docker-compose up -d postgres
	@printf "$(GREEN)PostgreSQL started!$(NC)\n"
	@printf "  psql:   localhost:5432\n"

db-down:
	@printf "$(BLUE)Stopping PostgreSQL...$(NC)\n"
	@docker-compose down postgres

db-reset: db-down db-up
	@printf "$(BLUE)Resetting database...$(NC)\n"
	@sleep 3
	@docker-compose exec postgres psql -U postgres -c "DROP DATABASE IF EXISTS truco_dev;"
	@docker-compose exec postgres psql -U postgres -c "CREATE DATABASE truco_dev;"
	@printf "$(GREEN)Database reset!$(NC)\n"

migrate-up:
	@printf "$(BLUE)Applying migrations...$(NC)\n"
	@cd backend && go run ./cmd/server
	@printf "$(GREEN)Migrations applied!$(NC)\n"

migrate-down:
	@printf "$(BLUE)Reverting migrations (manual step required)...$(NC)\n"
	@printf "Run: psql \$$DATABASE_URL < backend/migrations/001_schema.sql\n"

# ============================================================================
# BUILD TARGETS
# ============================================================================

build: build-backend build-web
	@printf "$(GREEN)Build complete!$(NC)\n"

build-backend:
	@printf "$(BLUE)Building Go backend...$(NC)\n"
	@cd backend && go build -o server ./cmd/server
	@printf "$(GREEN)Backend built: backend/server$(NC)\n"

build-web:
	@printf "$(BLUE)Building Vue SPA...$(NC)\n"
	@cd web && npm run build
	@printf "$(GREEN)Web built: web/dist/$(NC)\n"

docker-build:
	@printf "$(BLUE)Building Docker image...$(NC)\n"
	@docker build -f backend/Dockerfile -t truco-backend:latest ./backend
	@printf "$(GREEN)Docker image built: truco-backend:latest$(NC)\n"

# ============================================================================
# DOCKER TARGETS
# ============================================================================

docker-up:
	@printf "$(BLUE)Starting all Docker services...$(NC)\n"
	@docker-compose up -d
	@printf "$(GREEN)Services started!$(NC)\n"
	@printf "  PostgreSQL: localhost:5432\n"
	@printf "  Redis: localhost:6379\n"

docker-down:
	@printf "$(BLUE)Stopping all Docker services...$(NC)\n"
	@docker-compose down

docker-logs:
	@docker-compose logs -f

# ============================================================================
# CLEANUP TARGETS
# ============================================================================

clean: clean-backend clean-web clean-mobile
	@printf "$(GREEN)Cleanup complete!$(NC)\n"

clean-backend:
	@printf "$(BLUE)Cleaning Go build cache...$(NC)\n"
	@cd backend && go clean -cache
	@rm -f backend/server

clean-web:
	@printf "$(BLUE)Cleaning web build...$(NC)\n"
	@cd web && rm -rf dist node_modules .nuxt

clean-mobile:
	@printf "$(BLUE)Cleaning mobile cache...$(NC)\n"
	@cd mobile && rm -rf .expo node_modules dist

# ============================================================================
# UTILITY TARGETS
# ============================================================================

.PHONY: version deps fmt

version:
	@printf "$(BLUE)Project Versions:$(NC)\n"
	@printf "Go:     $$(go version | cut -d' ' -f3)\n"
	@printf "Node:   $$(node --version)\n"
	@printf "npm:    $$(npm --version)\n"
	@printf "Docker: $$(docker --version | cut -d' ' -f3)\n"

deps:
	@printf "$(BLUE)Installing/updating dependencies...$(NC)\n"
	@cd backend && go mod tidy && go mod download
	@cd web && npm install
	@cd mobile && npm install

fmt:
	@printf "$(BLUE)Formatting code...$(NC)\n"
	@cd backend && go fmt ./...
	@cd web && npm run format 2>/dev/null || echo "  (web formatter not configured)"
