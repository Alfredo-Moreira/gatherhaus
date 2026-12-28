# Every command runs in Docker (ADR-0010). The host needs Docker and make, nothing else.
COMPOSE := docker compose
# One-off command in a fresh app container (works whether or not the stack is up).
run = $(COMPOSE) run --rm --no-deps app sh -c 'pnpm install --frozen-lockfile --reporter=silent && $(1)'

.DEFAULT_GOAL := help
.PHONY: help up down restart logs ps shell seed reset deps test lint typecheck format format-check theme-shots \
	check build db-generate screenshots image image-check clean

help: ## List the targets
	@grep -E '^[a-z-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "} {printf "  \033[36m%-13s\033[0m %s\n", $$1, $$2}'

# --- Stack ------------------------------------------------------------------------------------

up: ## Start app (:3000), Postgres (:5434) and ntfy (:8090); seeds mock data on first run
	$(COMPOSE) up -d --build --wait --wait-timeout 600
	@echo ""
	@echo "  Host dashboard (auto sign-in):  http://localhost:3000/host"
	@echo "  Dev tools and invite links:     http://localhost:3000/dev"

down: ## Stop the stack (keeps the database)
	$(COMPOSE) down

restart: ## Restart the app container
	$(COMPOSE) restart app

logs: ## Follow the app logs
	$(COMPOSE) logs -f app

ps: ## Show the stack
	$(COMPOSE) ps

shell: ## Shell inside the running app container
	$(COMPOSE) exec app sh

seed: ## Seed mock data if the database is empty
	$(COMPOSE) exec app pnpm db:seed --if-empty

reset: ## Wipe the dev database, migrate and reseed mock data
	$(COMPOSE) exec app pnpm db:reset

clean: ## Remove containers and volumes (wipes the dev database and node_modules)
	$(COMPOSE) down -v

# --- Checks (the same commands CI runs) -------------------------------------------------------

deps: ## Install dependencies into the node_modules volume
	$(call run,true)

test: ## Unit tests
	$(call run,pnpm test)

lint: ## ESLint
	$(call run,pnpm lint)

typecheck: ## TypeScript
	$(call run,pnpm typecheck)

format: ## Prettier, writing changes
	$(call run,pnpm format)

format-check: ## Prettier, check only
	$(call run,pnpm format:check)

build: ## Production build (no .env, like the image)
	$(call run,pnpm build)

check: ## format-check, lint, typecheck, test
	$(call run,pnpm format:check && pnpm lint && pnpm typecheck && pnpm test)

db-generate: ## New migration from the schema: make db-generate name=add_thing
	@test -n "$(name)" || (echo "usage: make db-generate name=<change>" && exit 1)
	$(call run,pnpm db:generate --name $(name))

screenshots: ## Phone-size screenshots of key pages into test-results/screenshots (needs make up)
	$(COMPOSE) run --rm playwright node scripts/screenshots.mjs

theme-shots: ## Theme preview states into test-results/themes/<slug>: make theme-shots theme=<slug> [states=a,b] [motion=1]
	@test -n "$(theme)" || (echo "usage: make theme-shots theme=<slug> [states=fresh,over] [motion=1]" && exit 1)
	$(COMPOSE) run --rm playwright node scripts/theme-shots.mjs $(theme) $(states) $(if $(motion),--motion)

# --- Image ------------------------------------------------------------------------------------

image: ## Build the production image as gatherhaus:local
	docker build --build-arg APP_VERSION=local -t gatherhaus:local .

image-check: image ## Boot the image read-only/non-root against the dev database (needs make up)
	scripts/docker-check.sh gatherhaus:local
