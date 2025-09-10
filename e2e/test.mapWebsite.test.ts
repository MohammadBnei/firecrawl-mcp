import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
jest.setTimeout(30000);

describe('Firecrawl MCP mapWebsite Tool E2E Test (Live API)', () => {
  let serverUrl: string;
  let mcpClient: Client;

  beforeAll(async () => {
    console.log("E2E Test: Starting MCP server and client for mapWebsite...");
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
    console.log("E2E Test: MCP server and client stopped for mapWebsite.");
  });

  it('should successfully map a website via the MCP client', async () => {
    const testUrl = "https://www.google.com";
    const result = await mcpClient.callTool({
      name: "mapWebsite",
      arguments: { url: testUrl, limit: 1 },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.links).toBeArray();
    expect(parsedContent.links.length).toBeGreaterThan(0);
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
    expect(parsedContent.links).toBeArrayOfSize(0);
    expect(result.isError).toBeUndefined();
  });
});
