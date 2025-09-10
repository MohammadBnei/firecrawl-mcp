import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
jest.setTimeout(30000);

describe('Firecrawl MCP Search Tool E2E Test (Live API)', () => {
  let serverUrl: string;
  let mcpClient: Client;

  beforeAll(async () => {
    console.log("E2E Test: Starting MCP server and client for search...");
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
    console.log("E2E Test: MCP server and client stopped for search.");
  });

  it('should successfully perform a basic web search', async () => {
    const query = "Firecrawl API";
    const result = await mcpClient.callTool({
      name: "search",
      arguments: { query: query, limit: 1, sources: [{ type: "web" }] },
    });

    console.log({ result: JSON.stringify(result) });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toHaveProperty("web");
    expect(parsedContent.web).toBeArrayOfSize(1);
    expect(parsedContent.web[0].title).toBeString();
    expect(parsedContent.web[0].url).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully perform a search and scrape content', async () => {
    const query = "Firecrawl documentation";
    const result = await mcpClient.callTool({
      name: "search",
      arguments: {
        query: query,
        limit: 1,
        scrapeOptions: { formats: [{ type: "markdown" }] },
      },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toHaveProperty("web");
    expect(parsedContent.web).toBeArrayOfSize(1);
    expect(parsedContent.web[0].title).toBeString();
    expect(parsedContent.web[0].url).toBeString();
    expect(parsedContent.web[0].markdown).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully perform an image search', async () => {
    const query = "Bun logo";
    const result = await mcpClient.callTool({
      name: "search",
      arguments: { query: query, limit: 1, sources: [{ type: "images" }] },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toHaveProperty("images");
    expect(parsedContent.images).toBeArrayOfSize(1);
    expect(parsedContent.images[0].title).toBeString();
    expect(parsedContent.images[0].imageUrl).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully perform a news search', async () => {
    const query = "AI news";
    const result = await mcpClient.callTool({
      name: "search",
      arguments: { query: query, limit: 1, sources: [{ type: "news" }] },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toHaveProperty("news");
    expect(parsedContent.news).toBeArrayOfSize(1);
    expect(parsedContent.news[0].title).toBeString();
    expect(parsedContent.news[0].url).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully perform a GitHub category search', async () => {
    const query = "web scraping python";
    const result = await mcpClient.callTool({
      name: "search",
      arguments: { query: query, limit: 1, categories: [{ type: "github" }] },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toHaveProperty("web"); // GitHub results are under 'web' with a category field
    expect(parsedContent.web).toBeArrayOfSize(1);
    expect(parsedContent.web[0].title).toBeString();
    expect(parsedContent.web[0].url).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully perform a search with location and tbs options', async () => {
    const query = "local events";
    const result = await mcpClient.callTool({
      name: "search",
      arguments: { query: query, limit: 1, location: "London", tbs: "qdr:w" },
    });

    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent).toHaveProperty("web");
    expect(parsedContent.web).toBeArrayOfSize(1);
    expect(parsedContent.web[0].title).toBeString();
    expect(parsedContent.web[0].url).toBeString();
    expect(result.isError).toBeUndefined();
  });
});
