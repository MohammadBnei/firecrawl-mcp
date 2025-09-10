# Bun parameters
BUNCMD=bun
BUNRUN=$(BUNCMD) run
BUNTEST=$(BUNCMD) test
BUNINSTALL=$(BUNCMD) install
BUNX=$(BUNCMD) x

# Project specific
BINARY_NAME=firecrawl-mcp # Name for the Docker image/container

ifneq (,$(wildcard ./.env))
	include .env
	export $(shell sed 's/=.*//' .env)
endif

.PHONY: all build test clean tidy lint dev docker-build docker-run e2e-test

all: tidy lint build test

build:
	$(BUNINSTALL) # Ensure dependencies are installed
	# For TypeScript, 'bun run' typically handles compilation on the fly.
	# If a separate build step for distribution is needed, add 'bun build' here.

test:
	$(BUNRUN) test # Use the npm script for testing

test-ci:
	$(BUNRUN) test --coverage # Assuming Bun test has coverage option and npm script passes args

e2e-test:
	@echo "Running E2E tests. Ensure a Firecrawl instance is running and accessible via FIRECRAWL_BASE_URL."
	@echo "Example: FIRECRAWL_BASE_URL=http://localhost:3000 bun test e2e/firecrawl-mcp.test.ts"
	$(BUNTEST) e2e/firecrawl-mcp.test.ts --timeout 60000 # Increased timeout for E2E tests

clean:
	rm -rf node_modules # Clean Bun/Node modules
	rm -rf dist # Remove any potential build output directory

tidy:
	$(BUNINSTALL) # Ensure dependencies are tidy

lint:
	$(BUNX) eslint . # Assuming ESLint is used for TypeScript linting

lint-fix:
	$(BUNX) eslint . --fix # Fix linting issues

run:
	$(BUNRUN) index.ts # Run the TypeScript application with Bun

# Docker commands
docker-build:
	docker build -t $(BINARY_NAME):latest .

docker-run:
	docker run -p 8080:8080 \
	  -e FIRECRAWL_BASE_URL=$(FIRECRAWL_BASE_URL) \
	  -e FIRECRAWL_API_KEY=$(FIRECRAWL_API_KEY) \
	  $(BINARY_NAME):latest

dev:
	$(BUNRUN) --watch index.ts # Run with watch mode for development
