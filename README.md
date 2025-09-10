# Firecrawl MCP

A Model Context Protocol (MCP) implementation designed to easily interact with a self-hosted Firecrawl instance. This project aims to provide a standardized way to access web scraping and content extraction capabilities offered by Firecrawl within the MCP ecosystem.

## Features

- Integrates with self-hosted Firecrawl instances.
- Provides a structured way to define and execute web scraping tasks.
- Designed for easy consumption by MCP-compatible applications.
- Docker and Kubernetes ready for scalable deployments.

## Configuration

The service can be configured using environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Port the MCP server listens on | `8080` |
| `FIRECRAWL_API_KEY` | API Key for your Firecrawl instance (if required) | `None` |
| `FIRECRAWL_BASE_URL` | Base URL of your self-hosted Firecrawl instance | `http://localhost:3000` |

## API Endpoints (MCP Specific)

This project will expose MCP-compliant endpoints. Details will be provided as the MCP implementation progresses.

### Health Check

```
GET /health
```

Response: `OK` with status code 200

## Running Locally

```bash
# Set required environment variables
export FIRECRAWL_BASE_URL=http://localhost:3000
# export FIRECRAWL_API_KEY=your_firecrawl_api_key # Uncomment if your Firecrawl instance requires an API key

# Run the service
bun run index.ts
```

## Docker

Build and run with Docker:

```bash
# Build the image
docker build -t firecrawl-mcp .

# Run the container
docker run -p 8080:8080 \
  -e FIRECRAWL_BASE_URL=http://localhost:3000 \
  -e FIRECRAWL_API_KEY=your_firecrawl_api_key \
  firecrawl-mcp
```

## Kubernetes Deployment

Kubernetes manifests are provided in the `k8s` directory. These will need to be updated to reflect the new service.

```bash
# Apply the Kubernetes resources
kubectl apply -k k8s/
```

## Development

### Prerequisites

- Bun (recommended for TypeScript development)

### Testing

```bash
bun test
```

## License

[WTFPL - Do What The Fuck You Want To Public License](http://www.wtfpl.net/)
