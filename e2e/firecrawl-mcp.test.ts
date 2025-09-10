import { describe, it, expect, beforeAll, afterAll, mock } from "bun:test";
import { startServer, stopServer } from "../index"; // Import server control functions
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { FirecrawlService } from "../service/firecrawl";

// Define the port for the e2e test server
const E2E_TEST_PORT = 8081; // Use a different port to avoid conflicts

// Set environment variables for the test server
process.env.PORT = E2E_TEST_PORT.toString();
// Ensure FIRECRAWL_BASE_URL is set in your test environment or .env file
// For example: FIRECRAWL_BASE_URL=http://localhost:3000

// Mock FirecrawlService for E2E tests to avoid actual external calls
const mockFirecrawlService = {
  scrapeUrl: mock(async (url: string, options?: any) => {
    if (url === "https://www.firecrawl.dev/blog") {
      return [{ url, content: "Mocked blog content", ...options }];
    }
    if (url === "https://invalid.url") {
      throw new Error("Mocked scrape error: Invalid URL");
    }
    return [];
  }),
};

// Re-initialize McpServer with the mocked FirecrawlService for testing tool logic
// This requires exposing the mcpServer instance or its tool handlers from index.ts
// For simplicity in E2E, we'll directly test the tool's handler if possible,
// or ensure the main server uses the mocked service.
// For now, we'll assume the `index.ts` setup will use the mocked service
// if `FirecrawlService` is mocked globally or passed in.
// A more robust solution would involve dependency injection for `FirecrawlService` into `index.ts`.

describe('Firecrawl MCP E2E Test', () => {
  let serverUrl: string;
  let mcpServerInstance: McpServer; // To hold the MCP server instance from index.ts

  beforeAll(async () => {
    // Temporarily override the FirecrawlService import for testing
    // This is a hacky way for E2E. A proper DI would be better.
    // For now, we'll just ensure the mock is available if the service is instantiated.
    // In a real scenario, you'd pass the mock service to the server constructor.
    // Since `index.ts` directly imports and instantiates, we'll rely on `bun:test`'s module mocking.
    mock.module("../service/firecrawl", () => ({
      FirecrawlService: mock(() => mockFirecrawlService), // Corrected: use mock() directly
    }));

    const { mcpServer } = await import("../index"); // Import the mcpServer instance
    mcpServerInstance = mcpServer;

    // Start the MCP server before all tests
    const server = startServer();
    serverUrl = server.url.toString();
    console.log(`E2E Test: MCP server started at ${serverUrl}`);

    // Give the server a moment to fully start
    await new Promise(resolve => setTimeout(resolve, 1000));
  });

  afterAll(() => {
    // Stop the MCP server after all tests
    stopServer();
    console.log("E2E Test: MCP server stopped.");
  });

  it('should return OK for health check endpoint', async () => {
    const response = await fetch(`${serverUrl}health`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('OK');
  });

  it('should successfully scrape a URL via the scrapeUrl tool handler', async () => {
    const testUrl = "https://www.firecrawl.dev/blog";

    // Directly call the tool's handler function
    // This requires accessing the internal tool handler, which might not be directly exposed.
    // A better way is to use the MCP client SDK to interact with the server.
    // For E2E, we'll simulate the tool call directly.
    const toolHandler = mcpServerInstance['tools'].get('scrapeUrl')?.handler;

    expect(toolHandler).toBeDefined();

    const result = await toolHandler({ url: testUrl, options: {} });

    expect(mockFirecrawlService.scrapeUrl).toHaveBeenCalledWith(testUrl, {});
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.length).toBeGreaterThan(0);
    expect(parsedContent[0].url).toBe(testUrl);
    expect(parsedContent[0].content).toBe("Mocked blog content");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for an invalid URL via the scrapeUrl tool handler', async () => {
    const invalidUrl = "https://invalid.url";

    const toolHandler = mcpServerInstance['tools'].get('scrapeUrl')?.handler;
    expect(toolHandler).toBeDefined();

    const result = await toolHandler({ url: invalidUrl });

    expect(mockFirecrawlService.scrapeUrl).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to scrape URL: ${invalidUrl}. Details: Mocked scrape error: Invalid URL`);
    expect(result.isError).toBeTrue();
  });
});
