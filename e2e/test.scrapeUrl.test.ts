import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
jest.setTimeout(30000);

describe('Firecrawl MCP scrapeUrl Tool E2E Test (Live API)', () => {
  let serverUrl: string;
  let mcpClient: Client;

  beforeAll(async () => {
    console.log("E2E Test: Starting MCP server and client for scrapeUrl...");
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
    console.log("E2E Test: MCP server and client stopped for scrapeUrl.");
  });

  it('should successfully scrape a URL via the MCP client with markdown format', async () => {
    const testUrl = "https://www.google.com";
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: testUrl, formats: ["markdown"] },
    });

    console.log({result: JSON.stringify(result, null, 2)});

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text); // Parse the outer text field
    expect(parsedContent).toBeObject(); // Expect the parsed content to be an object
    expect(parsedContent.markdown).toBeString(); // Check for the markdown property
    expect(parsedContent.metadata).toBeObject(); // Check for the metadata property
    expect(parsedContent.metadata.sourceURL).toBe(testUrl); // Check sourceURL within metadata
    expect(result.isError).toBeUndefined();
  });

  it('should successfully scrape a URL via the MCP client with html format', async () => {
    const testUrl = "https://www.google.com";
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: testUrl, formats: ["html"] },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeObject();
    expect(parsedContent.html).toBeString(); // Check for the html property
    expect(parsedContent.metadata).toBeObject();
    expect(parsedContent.metadata.sourceURL).toBe(testUrl);
    expect(result.isError).toBeUndefined();
  });

  it('should successfully scrape a URL via the MCP client with rawHtml format', async () => {
    const testUrl = "https://www.google.com";
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: testUrl, formats: ["rawHtml"] },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeObject();
    expect(parsedContent.rawHtml).toBeString(); // Check for the rawHtml property
    expect(parsedContent.metadata).toBeObject();
    expect(parsedContent.metadata.sourceURL).toBe(testUrl);
    expect(result.isError).toBeUndefined();
  });

  it('should successfully scrape a URL via the MCP client with markdown and html formats', async () => {
    const testUrl = "https://www.google.com";
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: testUrl, formats: ["markdown", "html"] },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toBeObject();
    expect(parsedContent.markdown).toBeString(); // Check for markdown
    expect(parsedContent.html).toBeString();     // Check for html
    expect(parsedContent.metadata).toBeObject();
    expect(parsedContent.metadata.sourceURL).toBe(testUrl);
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for an invalid URL via the MCP client (scrapeUrl)', async () => {
    const invalidUrl = "https://this-is-not-a-real-domain-12345.com";
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: invalidUrl },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to scrape URL: ${invalidUrl}. Details:`);
    expect(result.isError).toBeTrue();
  });
});
