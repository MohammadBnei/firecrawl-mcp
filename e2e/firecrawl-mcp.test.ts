import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { startServer, stopServer } from "../index"; // Import server control functions

// Define the port for the e2e test server
const E2E_TEST_PORT = 8081; // Use a different port to avoid conflicts

// Set environment variables for the test server
process.env.PORT = E2E_TEST_PORT.toString();
// Ensure FIRECRAWL_BASE_URL is set in your test environment or .env file
// For example: FIRECRAWL_BASE_URL=http://localhost:3000
// For example: FIRECRAWL_API_KEY=fc-your-api-key (if required by your Firecrawl instance)

describe('Firecrawl MCP E2E Test', () => {
  let serverUrl: string;

  beforeAll(async () => {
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

  it('should successfully scrape a URL via the /mcp endpoint', async () => {
    // This URL should be accessible by your Firecrawl instance
    const testUrl = "https://www.firecrawl.dev/blog";

    const response = await fetch(`${serverUrl}mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ url: testUrl }),
    });

    const responseBody = await response.json();
    console.log("E2E Test: MCP /mcp response:", responseBody);

    expect(response.status).toBe(200);
    expect(responseBody.status).toBe('success');
    expect(responseBody.message).toContain(testUrl);
    expect(responseBody.data).toBeDefined();
    expect(responseBody.data.scrapedData).toBeDefined();
    expect(responseBody.data.scrapedData.length).toBeGreaterThan(0);
    expect(responseBody.data.scrapedData[0].url).toBe(testUrl);
    expect(responseBody.data.scrapedData[0].content).toBeDefined();
    expect(responseBody.data.scrapedData[0].content.length).toBeGreaterThan(0);
  }, 30000); // Increase timeout for e2e test as it involves network calls

  it('should return 400 if no URL is provided to /mcp endpoint', async () => {
    const response = await fetch(`${serverUrl}mcp`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}), // Empty body
    });

    const responseBody = await response.json();
    expect(response.status).toBe(400);
    expect(responseBody.error).toBe("Missing 'url' in MCP request body");
  });
});
