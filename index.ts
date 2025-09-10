import express from "express";
import cors from "cors";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { FirecrawlService } from "./service/firecrawl";
import pkg from "./package.json";
import { registerTools } from "./tools";
import { Server } from "http"; // Import Node.js http Server type

// Environment variables are automatically loaded by Bun from .env files
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;
const FIRECRAWL_BASE_URL = process.env.FIRECRAWL_BASE_URL || "https://api.firecrawl.dev";
const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY; // Optional, set to undefined if not provided

// Initialize FirecrawlService
const firecrawlService = new FirecrawlService({
  baseUrl: FIRECRAWL_BASE_URL,
  apiKey: FIRECRAWL_API_KEY,
});

// Initialize MCP Server
const mcpServer = new McpServer({
  name: pkg.name,
  version: pkg.version,
  capabilities: {
    tools: {},
  },
});

// Register MCP Tools
registerTools(mcpServer, firecrawlService);

// Initialize Express app
const app = express();

// Enable CORS for all origins (configure as needed for production)
app.use(cors({
  origin: '*', // Allow all origins for development. Restrict in production!
  exposedHeaders: ['Mcp-Session-Id'], // Expose this header for MCP clients
  allowedHeaders: ['Content-Type', 'mcp-session-id'], // Allow these headers
}));

// Middleware to parse JSON request bodies
app.use(express.json());

// Basic health check endpoint
app.get("/health", (req, res) => {
  res.status(200).send("OK");
});

// MCP communication endpoint
app.post("/mcp", async (req, res) => {
  try {
    // Create a new transport for each request in a stateless manner
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // Stateless mode
    });

    // Connect the MCP server to this transport for the duration of this request
    await mcpServer.connect(transport);

    // Handle the request using the transport
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("Error handling MCP POST request:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Internal server error",
        },
        id: null,
      });
    }
  }
});

// For stateless mode, GET and DELETE /mcp are not typically used for communication
// but might be requested by some clients. Return 405 Method Not Allowed.
app.get("/mcp", (req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed for stateless MCP.",
    },
    id: null,
  });
});

app.delete("/mcp", (req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Method not allowed for stateless MCP.",
    },
    id: null,
  });
});

let serverInstance: Server | null = null;

// Function to start the server
export const startServer = (): Server => {
  if (!serverInstance) {
    serverInstance = app.listen(PORT, () => {
      console.log(`Firecrawl MCP server listening on http://localhost:${PORT}`);
    });
  }
  return serverInstance;
};

// Function to stop the server
export const stopServer = () => {
  if (serverInstance) {
    serverInstance.close(() => {
      console.log("Firecrawl MCP server stopped.");
    });
    serverInstance = null;
  }
};

// Start the server only if this file is run directly (not imported)
if (import.meta.main) {
  startServer();
}
