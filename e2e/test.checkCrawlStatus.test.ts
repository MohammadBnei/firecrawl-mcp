import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
jest.setTimeout(30000);

describe('Firecrawl MCP checkCrawlStatus Tool E2E Test (Live API)', () => {
  let serverUrl: string;
  let mcpClient: Client;

  beforeAll(async () => {
    console.log("E2E Test: Starting MCP server and client for checkCrawlStatus...");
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
    console.log("E2E Test: MCP server and client stopped for checkCrawlStatus.");
  });

  it('should successfully check crawl status via the MCP client', async () => {
    // First, start a crawl to get a valid job ID
    const startResult = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: "https://www.google.com", limit: 1 },
    });
    const { jobId } = JSON.parse(startResult.content[0].text);

    // Then, check its status
    const result = await mcpClient.callTool({
      name: "checkCrawlStatus",
      arguments: { crawlId: jobId },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.status).toBeString();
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
});
