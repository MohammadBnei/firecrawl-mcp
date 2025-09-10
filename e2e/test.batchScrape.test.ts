import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
jest.setTimeout(30000);

describe('Firecrawl MCP batchScrape Tool E2E Test (Live API)', () => {
  let serverUrl: string;
  let mcpClient: Client;

  beforeAll(async () => {
    console.log("E2E Test: Starting MCP server and client for batchScrape...");
    const server = startServer();
    serverUrl = `http://localhost:${E2E_TEST_PORT}/`;
    await new Promise(resolve => setTimeout(resolve, 1000)); // Give server time to start
    mcpClient = new Client({ name: "e2e-test-client", version: "1.0.0" });
    const transport = new StreamableHTTPClientTransport(new URL(`${serverUrl}mcp`));
    await mcpClient.connect(transport);
  });

  afterAll(async () => {
    stopServer();
    if (mcpClient) {
      await mcpClient.close();
    }
    console.log("E2E Test: MCP server and client stopped for batchScrape.");
  });

  it('should successfully batch scrape URLs via the MCP client', async () => {
    const testUrls = ["https://www.google.com", "https://www.bing.com"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: testUrls, scrapeOptions: { formats: [{ type: "markdown" }] } }, // Use object format for formats
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeArrayOfSize(testUrls.length);
    // Corrected assertion: Access url from metadata
    expect(parsedContent[0].metadata.url).toBeString();
    expect(parsedContent[0].markdown).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should return an empty result for a failed batchScrape via the MCP client', async () => {
    const invalidUrls = ["https://this-is-not-a-real-domain-12345.com/batch"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: invalidUrls },
    });

    expect(result.content[0].type).toBe("text");
    // The error message is now in the text field, not an empty array
    expect(result.content[0].text).toContain(`Failed to perform batch scrape. Details:`);
    expect(result.isError).toBeTrue(); // Expect isError to be true for a failed call
  });

  it('should successfully batch scrape URLs with onlyMainContent option', async () => {
    const testUrls = ["https://www.google.com"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: testUrls, scrapeOptions: { onlyMainContent: true, formats: [{ type: "markdown" }] } },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeArrayOfSize(testUrls.length);
    expect(parsedContent[0].metadata.url).toBeString();
    expect(parsedContent[0].markdown).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully batch scrape URLs with webhook option', async () => {
    const testUrls = ["https://www.bing.com"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: {
        urls: testUrls,
        scrapeOptions: { formats: [{ type: "markdown" }] },
        webhook: {
          url: "https://example.com/webhook",
          events: ["completed"],
          metadata: { test: "value" },
        },
      },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeArrayOfSize(testUrls.length);
    expect(parsedContent[0].metadata.url).toBeString();
    expect(parsedContent[0].markdown).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully batch scrape URLs with maxConcurrency option', async () => {
    const testUrls = ["https://www.google.com", "https://www.bing.com"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: testUrls, scrapeOptions: { formats: [{ type: "markdown" }] }, maxConcurrency: 1 },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeArrayOfSize(testUrls.length);
    expect(parsedContent[0].metadata.url).toBeString();
    expect(parsedContent[0].markdown).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully batch scrape URLs with ignoreInvalidURLs option', async () => {
    // All URLs must be valid for Zod schema validation to pass.
    // The ignoreInvalidURLs option handles invalid URLs that might be returned by the Firecrawl API,
    // not invalid URLs in the initial input to the tool.
    const testUrls = ["https://www.google.com", "https://www.bing.com"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: testUrls, scrapeOptions: { formats: [{ type: "markdown" }] }, ignoreInvalidURLs: true },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    // Expect 2 valid URLs to be scraped
    expect(parsedContent.length).toBeGreaterThanOrEqual(2);
    expect(parsedContent[0].metadata.url).toBeString();
    expect(parsedContent[0].markdown).toBeString();
    expect(result.isError).toBeUndefined();
  });
});
