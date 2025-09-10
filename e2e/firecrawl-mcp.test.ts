import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
// Real API calls can take time. Adjust as needed.
jest.setTimeout(30000);

describe('Firecrawl MCP E2E Test (Live API)', () => {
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

  it('should successfully scrape a URL via the MCP client', async () => {
    // Use a real, stable URL for testing
    const testUrl = "https://www.google.com"; // Changed to google.com
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: testUrl, options: { formats: ["text"] } }, // Request text format for simpler assertion
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeArrayOfSize(1); // Expect an array of 1 result
    expect(parsedContent[0].url).toBe(testUrl);
    expect(parsedContent[0].content).toBeString(); // Content should be a string
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for an invalid URL via the MCP client (scrapeUrl)', async () => {
    const invalidUrl = "https://this-is-not-a-real-domain-12345.com"; // Use a URL that will definitely fail
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: invalidUrl },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to scrape URL: ${invalidUrl}. Details:`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully crawl a URL via the MCP client', async () => {
    // Use a real, small, and stable URL for crawling to avoid long test times and high costs
    const testUrl = "https://www.google.com"; // Changed to google.com
    const result = await mcpClient.callTool({
      name: "crawlUrl",
      arguments: { url: testUrl, options: { limit: 1, scrapeOptions: { formats: ["text"] } } }, // Limit to 1 page
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.length).toBeGreaterThan(0);
    expect(parsedContent[0].url).toBe(testUrl);
    expect(parsedContent[0].content).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a failed crawl via the MCP client (crawlUrl)', async () => {
    const invalidUrl = "https://this-is-not-a-real-domain-12345.com/crawl";
    const result = await mcpClient.callTool({
      name: "crawlUrl",
      arguments: { url: invalidUrl, options: { limit: 1 } },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to crawl URL: ${invalidUrl}. Details:`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully start a crawl job via the MCP client', async () => {
    const testUrl = "https://www.google.com"; // Changed to google.com
    const result = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: testUrl, options: { limit: 1 } },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.jobId).toBeString(); // Expect a job ID string
    expect(parsedContent.jobId.length).toBeGreaterThan(0);
    expect(result.isError).toBeUndefined();

    // Optionally, check the status of the started job
    const statusResult = await mcpClient.callTool({
      name: "checkCrawlStatus",
      arguments: { crawlId: parsedContent.jobId },
    });
    expect(statusResult.isError).toBeUndefined();
    const statusContent = JSON.parse(statusResult.content[0].text);
    expect(statusContent.status).toBeString();
  });

  it('should return an error for a failed startCrawl via the MCP client', async () => {
    // Use a URL that Firecrawl API will likely reject immediately
    const invalidUrl = "https://invalid-domain-for-start-crawl.xyz";
    const result = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: invalidUrl },
    });

    expect(result.content[0].type).toBe("text");
    // Expecting an error message, not a jobId
    expect(result.content[0].text).toContain(`Failed to start crawl for URL: ${invalidUrl}. Details:`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully check crawl status via the MCP client', async () => {
    // First, start a crawl to get a valid job ID
    const startResult = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: "https://www.google.com", options: { limit: 1 } }, // Changed to google.com
    });
    const { jobId } = JSON.parse(startResult.content[0].text);

    // Then, check its status
    const result = await mcpClient.callTool({
      name: "checkCrawlStatus",
      arguments: { crawlId: jobId },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.status).toBeString(); // Status should be a string (e.g., "pending", "completed")
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a non-existent crawl ID via checkCrawlStatus', async () => {
    const nonExistentCrawlId = "non-existent-job-id-12345";
    const result = await mcpClient.callTool({
      name: "checkCrawlStatus",
      arguments: { crawlId: nonExistentCrawlId },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to get crawl status for ID: ${nonExistentCrawlId}. Details:`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully cancel a crawl job via the MCP client', async () => {
    // First, start a crawl to get a valid job ID
    const startResult = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: "https://www.google.com", options: { limit: 1 } }, // Changed to google.com
    });
    const { jobId } = JSON.parse(startResult.content[0].text);

    // Then, attempt to cancel it
    const result = await mcpClient.callTool({
      name: "cancelCrawl",
      arguments: { crawlId: jobId },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    // Firecrawl API might return true even if already completed/cancelled, or false if not found/already done.
    // We'll check for the success property or a message indicating cancellation attempt.
    expect(parsedContent.success).toBeBoolean();
    expect(result.isError).toBeUndefined();
  });

  it('should return false for cancelling a non-existent crawl ID', async () => {
    const nonExistentCrawlId = "non-existent-job-id-to-cancel-12345";
    const result = await mcpClient.callTool({
      name: "cancelCrawl",
      arguments: { crawlId: nonExistentCrawlId },
    });

    expect(result.content[0].type).toBe("text");
    // The API might return success: false or an error message depending on its implementation
    const parsedContent = JSON.parse(result.content[0].text); // This should now parse correctly
    expect(parsedContent.success).toBeFalse(); // Expect false for non-existent ID
    expect(result.isError).toBeUndefined(); // cancelCrawl returns success:false, not an error
  });

  it('should successfully map a website via the MCP client', async () => {
    const testUrl = "https://www.google.com"; // Changed to google.com
    const result = await mcpClient.callTool({
      name: "mapWebsite",
      arguments: { url: testUrl, options: { limit: 1 } }, // Limit for faster test
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.links).toBeArray();
    expect(parsedContent.links.length).toBeGreaterThan(0); // Expect links to be found
    expect(result.isError).toBeUndefined();
  });

  it('should return an empty result for a failed mapWebsite via the MCP client', async () => {
    const invalidUrl = "https://this-is-not-a-real-domain-12345.com/map";
    const result = await mcpClient.callTool({
      name: "mapWebsite",
      arguments: { url: invalidUrl },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.links).toBeArrayOfSize(0); // Expect empty links array
    expect(result.isError).toBeUndefined(); // Not an error, just empty result
  });

  it('should successfully batch scrape URLs via the MCP client', async () => {
    const testUrls = ["https://www.google.com", "https://www.bing.com"]; // Use real, stable URLs
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: testUrls, options: { scrapeOptions: { formats: ["text"] } } },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeArrayOfSize(testUrls.length);
    expect(parsedContent[0].url).toBe(testUrls[0]);
    expect(parsedContent[0].content).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should return an empty result for a failed batchScrape via the MCP client', async () => {
    const invalidUrls = ["https://this-is-not-a-real-domain-12345.com/batch"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: invalidUrls },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeArrayOfSize(0); // Expect empty array
    expect(result.isError).toBeUndefined(); // Not an error, just empty result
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
