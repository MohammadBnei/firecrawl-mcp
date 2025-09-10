import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
// Real API calls can take time. Adjust as needed.
jest.setTimeout(30000);

describe('Firecrawl MCP Common E2E Tests (Live API)', () => {
  let serverUrl: string;
  let mcpClient: Client;

  beforeAll(async () => {
    console.log("E2E Test: Starting MCP server and client...");

    // Start the MCP server
    const server = startServer();
    serverUrl = `http://localhost:${E2E_TEST_PORT}/`;
    console.log(`E2E Test: MCP server started at ${serverUrl}`);
    // Give the server a moment to fully start
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Initialize MCP Client
    mcpClient = new Client({
      name: "e2e-test-client",
      version: "1.0.0",
    });
    const transport = new StreamableHTTPClientTransport(new URL(`${serverUrl}mcp`));
    await mcpClient.connect(transport);
    console.log("E2E Test: MCP client connected.");
  });

  afterAll(async () => {
    // Stop the MCP server
    stopServer();
    console.log("E2E Test: MCP server stopped.");

    // Disconnect MCP client
    if (mcpClient) {
      await mcpClient.close();
      console.log("E2E Test: MCP client disconnected.");
    }
  });

  it('should return OK for health check endpoint', async () => {
    const response = await fetch(`${serverUrl}health`, {
      headers: {
        "Accept": "application/json, text/event-stream",
      }
    });
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('OK');
  });

  it('should list all available tools', async () => {
    const toolsResponse = await mcpClient.listTools();
    expect(toolsResponse.tools).toBeArrayOfSize(7);
    const toolNames = toolsResponse.tools.map(tool => tool.name).sort();
    expect(toolNames).toEqual([
      "batchScrape",
      "cancelCrawl",
      "checkCrawlStatus",
      "crawlUrl",
      "mapWebsite",
      "scrapeUrl",
      "startCrawl",
    ].sort());
  });
});
