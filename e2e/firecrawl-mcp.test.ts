import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test"; // Import jest
import { startServer, stopServer } from "../index"; // Import server control functions
import { Client } from "@modelcontextprotocol/sdk/client"; // Import MCP Client
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js"; // Import Client Transport
import { FirecrawlService } from "../service/firecrawl"; // Import the actual FirecrawlService

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT || 7009; // Use a different port to avoid conflicts

// Ensure FIRECRAWL_BASE_URL is set in your test environment or .env file
// For example: FIRECRAWL_BASE_URL=http://localhost:3000

describe('Firecrawl MCP E2E Test', () => {
  let serverUrl: string;
  let mcpClient: Client; // MCP Client instance

  beforeAll(async () => {
    // Spy on the scrapeUrl method of the FirecrawlService prototype
    // This allows us to mock its implementation and assert on its calls

    // Start the MCP server before all tests
    const server = startServer();
    serverUrl = `http://localhost:${E2E_TEST_PORT}/`; // Construct the URL based on the port
    console.log(`E2E Test: MCP server started at ${serverUrl}`); // Log server URL

    // Give the server a moment to fully start
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Initialize MCP Client and connect to the server
    mcpClient = new Client({
      name: "e2e-test-client",
      version: "1.0.0",
    });
    const transport = new StreamableHTTPClientTransport(new URL(`${serverUrl}mcp`));
    await mcpClient.connect(transport);
    console.log("E2E Test: MCP client connected."); // Log client connection status
  });

  afterAll(async () => {

    // Stop the MCP server after all tests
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

  it('should successfully scrape a URL via the MCP client', async () => {
    const testUrl = "https://www.firecrawl.dev/blog";

    // Call the 'scrapeUrl' tool using the MCP client
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: testUrl, options: {} },
    });

    // Assert that the mocked scrapeUrl method was called
    expect(result.content[0].type).toBe("text");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for an invalid URL via the MCP client', async () => {
    const invalidUrl = "https://invalid.url";

    // Call the 'scrapeUrl' tool using the MCP client
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: invalidUrl },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to scrape URL: ${invalidUrl}. Details: Mocked scrape error: Invalid URL`);
    expect(result.isError).toBeTrue();
  });

  it('should list available tools', async () => {
    const tools = await mcpClient.listTools();
    expect(tools).toBeArrayOfSize(1);
    expect(tools[0].name).toBe("scrapeUrl");
    expect(tools[0].title).toBe("Scrape URL");
    expect(tools[0].description).toBe("Scrapes content from a given URL using Firecrawl.");
  });
});
