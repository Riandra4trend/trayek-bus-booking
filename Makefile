# Every target delegates to an npm script of the same purpose, so machines without make run the
# npm script directly (for example, "make ci" is "npm run ci").

.PHONY: help setup keys migrate reset dev-api dev-web preview seed lint format typecheck test test-api test-web test-e2e screenshots build ci

help:
	@echo "setup        install dependencies and write local secrets (npm run setup)"
	@echo "keys         write api/.dev.vars with fresh local secrets (npm run dev:keys)"
	@echo "migrate      apply D1 migrations locally (npm run db:migrate)"
	@echo "reset        wipe local D1 and Durable Object state, then migrate (npm run db:reset)"
	@echo "dev-api      run the Worker with wrangler dev on :8787 (npm run dev:api)"
	@echo "dev-web      run Vite on :5173, proxying /api to :8787 (npm run dev:web)"
	@echo "preview      build the web app and serve everything from wrangler dev (npm run preview)"
	@echo "seed         load the synthetic network into a running server (npm run seed)"
	@echo "lint         Biome plus the em and en dash check (npm run lint)"
	@echo "format       Biome formatter (npm run format)"
	@echo "typecheck    tsc for every workspace (npm run typecheck)"
	@echo "test         API (Workers runtime) and web unit tests (npm test)"
	@echo "test-e2e     Playwright booking run against wrangler dev (npm run test:e2e)"
	@echo "screenshots  recapture docs/screenshots (npm run screenshots)"
	@echo "build        production build of the web app and a Worker dry-run bundle (npm run build)"
	@echo "ci           lint, typecheck, test and build (npm run ci)"

setup:
	npm run setup
keys:
	npm run dev:keys
migrate:
	npm run db:migrate
reset:
	npm run db:reset
dev-api:
	npm run dev:api
dev-web:
	npm run dev:web
preview:
	npm run preview
seed:
	npm run seed
lint:
	npm run lint
format:
	npm run format
typecheck:
	npm run typecheck
test:
	npm test
test-api:
	npm run test:api
test-web:
	npm run test:web
test-e2e:
	npm run test:e2e
screenshots:
	npm run screenshots
build:
	npm run build
ci:
	npm run ci
