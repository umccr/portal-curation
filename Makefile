.PHONY: *

# Local development helpers. There is no deploy target: pushing to `main` triggers the
# `PortalCurationApp` CodePipeline in umccr/frontend-unimelb, which builds this repo and publishes
# `build/` to https://portal.ccgcm.dev/curation/.

# Dev server port (Vite). Sign-in only works on 3000 (the port registered on the Cognito app client),
# and every page needs it: another port (`make start PORT=3001`) serves only the sign-in page.
PORT ?= 3000
export PORT

# Reads Cognito settings from SSM with your AWS_PROFILE and starts Vite (see start.sh).
start:
	@pnpm run start

# Convenience: `make start-3001` is equivalent to `make start PORT=3001`.
start-%:
	@$(MAKE) start PORT=$*

install:
	@pnpm install
	@pre-commit install

lint:
	@pnpm lint

lint-fix:
	@pnpm lint:fix

format:
	@pnpm format

format-check:
	@pnpm format:check

type-check:
	@pnpm type-check

check: lint format-check type-check
	@pnpm audit
	@if command -v pre-commit >/dev/null 2>&1; then pre-commit run --all-files; else echo "pre-commit not installed; skipping pre-commit hooks"; fi

test:
	@pnpm test

build:
	@pnpm build

fix: lint-fix format

audit-fix:
	@pnpm audit --fix=override
