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
  let scrapeUrlSpy: jest.SpyInstance; // Use SpyInstance for type safety

  beforeAll(async () => {
    // Spy on the scrapeUrl method of the FirecrawlService prototype
    // This allows us to mock its implementation and assert on its calls
    scrapeUrlSpy = jest.spyOn(FirecrawlService.prototype, "scrapeUrl").mockImplementation(async (url: string, options?: any) => {
      if (url === "https://www.firecrawl.dev/blog") {
        return [{ url, content: "Mocked blog content", ...options }];
      }
      if (url === "https://invalid.url") {
        // Simulate the error that FirecrawlService would catch and re-throw
        // The message will be wrapped by FirecrawlService's error handling
        throw new Error("Mocked scrape error: Invalid URL");
      }
      return [];
    });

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
    // Restore the original implementation of the method after all tests
    if (scrapeUrlSpy) {
      scrapeUrlSpy.mockRestore(); // Use mockRestore for jest.spyOn
    }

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
    expect(scrapeUrlSpy).toHaveBeenCalledWith(testUrl, {});
    expect(result.content[0].type).toBe("text");
    // The content is JSON stringified, so parse it back for assertions
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.length).toBeGreaterThan(0);
    expect(parsedContent[0].url).toBe(testUrl);
    expect(parsedContent[0].content).toBe("Mocked blog content");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for an invalid URL via the MCP client', async () => {
    const invalidUrl = "https://invalid.url";

    // Call the 'scrapeUrl' tool using the MCP client
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: invalidUrl },
    });

    // Assert that the mocked scrapeUrl method was called
    expect(scrapeUrlSpy).toHaveBeenCalledWith(invalidUrl, undefined); // options will be undefined if not passed
    expect(result.content[0].type).toBe("text");
    // The error message will be wrapped by FirecrawlService
    expect(result.content[0].text).toContain(`Failed to scrape URL: ${invalidUrl}. Details: Mocked scrape error: Invalid URL`);
    expect(result.isError).toBeTrue();
  });

  it('should list available tools', async () => {
    const toolsResponse = await mcpClient.listTools(); // This returns { tools: [...] }
    expect(toolsResponse.tools).toBeArrayOfSize(1); // Access the 'tools' property
    expect(toolsResponse.tools[0].name).toBe("scrapeUrl");
    expect(toolsResponse.tools[0].title).toBe("Scrape URL");
    expect(toolsResponse.tools[0].description).toBe("Scrapes content from a given URL using Firecrawl.");
  });
});
