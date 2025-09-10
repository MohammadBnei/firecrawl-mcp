import { serve, type Server } from "bun";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"; // Import McpServer
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js"; // Import StreamableHTTPServerTransport
import { FirecrawlService } from "./service/firecrawl"; // Import FirecrawlService
import { z } from "zod"; // Import z for schema definition
import pkg from "./package.json"; // Import package.json
import { registerScrapeUrlTool } from "./tools/scrapeUrl"; // Import the new tool registration function

// Environment variables
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;
const FIRECRAWL_BASE_URL = process.env.FIRECRAWL_BASE_URL || "http://localhost:3000";
const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY; // Optional, set to undefined if not provided

// Initialize FirecrawlService
const firecrawlService = new FirecrawlService({
  baseUrl: FIRECRAWL_BASE_URL,
  apiKey: FIRECRAWL_API_KEY,
});

// Initialize MCP Server
const mcpServer = new McpServer({
  name: pkg.name, // Use name from package.json
  version: pkg.version, // Use version from package.json
  // Add capabilities if needed, e.g., tools, resources, prompts
  capabilities: {
    tools: {},
  },
});

// Register MCP Tools
registerScrapeUrlTool(mcpServer, firecrawlService);

// Basic health check endpoint
const handleHealthCheck = () => {
  return new Response("OK", { status: 200 });
};

// Main MCP endpoint handler using StreamableHTTPServerTransport
const handleMCPRequest = async (request: Request) => {
  let responseBody: string = "";
  let responseStatus: number = 200;
  const responseHeaders: Record<string, string> = {};

  // Create a mock response object that StreamableHTTPServerTransport can interact with
  const mockResponse: any = {
    writeHead: (statusCode: number, headers?: Record<string, string>) => {
      responseStatus = statusCode;
      if (headers) {
        Object.assign(responseHeaders, headers);
      }
      return mockResponse; // Return itself for chaining
    },
    end: (data: string) => {
      responseBody = data;
    },
    setHeader: (name: string, value: string) => {
      responseHeaders[name.toLowerCase()] = value;
    },
    getHeader: (name: string) => responseHeaders[name.toLowerCase()],
    headersSent: false, // Simulate headers not sent initially
  };

  // Create a new transport for each request in a stateless manner
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined, // Stateless mode
  });

  // Connect the MCP server to this transport for the duration of this request
  await mcpServer.connect(transport);

  // Handle the request using the transport, passing the mock response object
  await transport.handleRequest(request, mockResponse, await request.json());

  // Construct a Bun.Response from the captured data
  return new Response(responseBody, {
    status: responseStatus,
    headers: responseHeaders,
  });
};

// Server configuration
const serverConfig = {
  port: PORT,
  fetch(request: Request) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return handleHealthCheck();
    }

    // All MCP communication goes through the /mcp endpoint
    if (url.pathname === "/mcp") {
      return handleMCPRequest(request);
    }

    return new Response("Not Found", { status: 404 });
  },
  error(error: Error) {
    console.error("Server error:", error);
    return new Response("Internal Server Error", { status: 500 });
  },
};

let server: Server | null = null;

// Function to start the server
export const startServer = (): Server => {
  if (!server) {
    server = serve(serverConfig);
    console.log(`Firecrawl MCP server listening on ${server.url}`);
  }
  return server;
};

// Function to stop the server
export const stopServer = () => {
  if (server) {
    server.stop();
    server = null;
    console.log("Firecrawl MCP server stopped.");
  }
};

// Start the server only if this file is run directly (not imported)
if (import.meta.main) {
  startServer();
}
