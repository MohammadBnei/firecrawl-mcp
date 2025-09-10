import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { FirecrawlService } from "../service/firecrawl";

const E2E_TEST_PORT = process.env.PORT || 7009;

describe('Firecrawl MCP E2E Test', () => {
  let serverUrl: string;
  let mcpClient: Client;
  let scrapeUrlSpy: jest.SpyInstance;
  let crawlUrlSpy: jest.SpyInstance;
  let startCrawlSpy: jest.SpyInstance;
  let getCrawlStatusSpy: jest.SpyInstance;
  let cancelCrawlSpy: jest.SpyInstance;
  let mapWebsiteSpy: jest.SpyInstance;
  let batchScrapeSpy: jest.SpyInstance;

  beforeAll(async () => {
    // Mock FirecrawlService methods
    scrapeUrlSpy = jest.spyOn(FirecrawlService.prototype, "scrapeUrl").mockImplementation(async (url: string, options?: any) => {
      if (url === "https://www.firecrawl.dev/blog") {
        return [{ url, content: "Mocked blog content", ...options }];
      }
      if (url === "https://invalid.url") {
        throw new Error("Mocked scrape error: Invalid URL");
      }
      return [];
    });

    crawlUrlSpy = jest.spyOn(FirecrawlService.prototype, "crawlUrl").mockImplementation(async (url: string, options?: any) => {
      if (url === "https://www.firecrawl.dev/docs") {
        return [{ url, content: "Mocked crawled doc 1" }, { url: `${url}/page2`, content: "Mocked crawled doc 2" }];
      }
      throw new Error("Mocked crawl error");
    });

    startCrawlSpy = jest.spyOn(FirecrawlService.prototype, "startCrawl").mockImplementation(async (url: string, options?: any) => {
      if (url === "https://www.firecrawl.dev/start") {
        return { id: "mock-crawl-id-123" };
      }
      throw new Error("Mocked startCrawl error");
    });

    getCrawlStatusSpy = jest.spyOn(FirecrawlService.prototype, "getCrawlStatus").mockImplementation(async (crawlId: string, options?: any) => {
      if (crawlId === "mock-crawl-id-123") {
        return { status: "completed", data: [{ url: "mocked.com/data", content: "Mocked crawl data" }] };
      }
      throw new Error("Mocked getCrawlStatus error: ID not found");
    });

    cancelCrawlSpy = jest.spyOn(FirecrawlService.prototype, "cancelCrawl").mockImplementation(async (crawlId: string) => {
      if (crawlId === "mock-crawl-id-123") {
        return true;
      }
      return false;
    });

    mapWebsiteSpy = jest.spyOn(FirecrawlService.prototype, "mapWebsite").mockImplementation(async (url: string, options?: any) => {
      if (url === "https://www.firecrawl.dev/map") {
        return { links: ["link1", "link2"], ...options };
      }
      throw new Error("Mocked mapWebsite error");
    });

    batchScrapeSpy = jest.spyOn(FirecrawlService.prototype, "batchScrape").mockImplementation(async (urls: string[], options?: any) => {
      if (urls.includes("https://www.firecrawl.dev/batch1")) {
        return [{ url: "https://www.firecrawl.dev/batch1", content: "Batch 1 content" }];
      }
      throw new Error("Mocked batchScrape error");
    });

    // Start the MCP server
    const server = startServer();
    serverUrl = `http://localhost:${E2E_TEST_PORT}/`;
    console.log(`E2E Test: MCP server started at ${serverUrl}`);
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
    // Restore all mocks
    scrapeUrlSpy.mockRestore();
    crawlUrlSpy.mockRestore();
    startCrawlSpy.mockRestore();
    getCrawlStatusSpy.mockRestore();
    cancelCrawlSpy.mockRestore();
    mapWebsiteSpy.mockRestore();
    batchScrapeSpy.mockRestore();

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
    const testUrl = "https://www.firecrawl.dev/blog";
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: testUrl, options: {} },
    });
    expect(scrapeUrlSpy).toHaveBeenCalledWith(testUrl, {});
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.length).toBeGreaterThan(0);
    expect(parsedContent[0].url).toBe(testUrl);
    expect(parsedContent[0].content).toBe("Mocked blog content");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for an invalid URL via the MCP client (scrapeUrl)', async () => {
    const invalidUrl = "https://invalid.url";
    const result = await mcpClient.callTool({
      name: "scrapeUrl",
      arguments: { url: invalidUrl },
    });
    expect(scrapeUrlSpy).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to scrape URL: ${invalidUrl}. Details: Mocked scrape error: Invalid URL`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully crawl a URL via the MCP client', async () => {
    const testUrl = "https://www.firecrawl.dev/docs";
    const result = await mcpClient.callTool({
      name: "crawlUrl",
      arguments: { url: testUrl, options: {} },
    });
    expect(crawlUrlSpy).toHaveBeenCalledWith(testUrl, {});
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.length).toBe(2);
    expect(parsedContent[0].content).toBe("Mocked crawled doc 1");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a failed crawl via the MCP client (crawlUrl)', async () => {
    const invalidUrl = "https://failed.crawl";
    const result = await mcpClient.callTool({
      name: "crawlUrl",
      arguments: { url: invalidUrl },
    });
    expect(crawlUrlSpy).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to crawl URL: ${invalidUrl}. Details: Mocked crawl error`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully start a crawl job via the MCP client', async () => {
    const testUrl = "https://www.firecrawl.dev/start";
    const result = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: testUrl },
    });
    expect(startCrawlSpy).toHaveBeenCalledWith(testUrl, undefined);
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.jobId).toBe("mock-crawl-id-123");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a failed startCrawl via the MCP client', async () => {
    const invalidUrl = "https://failed.start";
    const result = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: invalidUrl },
    });
    expect(startCrawlSpy).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to start crawl for URL: ${invalidUrl}. Details: Mocked startCrawl error`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully check crawl status via the MCP client', async () => {
    const crawlId = "mock-crawl-id-123";
    const result = await mcpClient.callTool({
      name: "checkCrawlStatus",
      arguments: { crawlId: crawlId },
    });
    expect(getCrawlStatusSpy).toHaveBeenCalledWith(crawlId, undefined);
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.status).toBe("completed");
    expect(parsedContent.data[0].content).toBe("Mocked crawl data");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a failed checkCrawlStatus via the MCP client', async () => {
    const invalidCrawlId = "non-existent-id";
    const result = await mcpClient.callTool({
      name: "checkCrawlStatus",
      arguments: { crawlId: invalidCrawlId },
    });
    expect(getCrawlStatusSpy).toHaveBeenCalledWith(invalidCrawlId, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to check crawl status for ID: ${invalidCrawlId}. Details: Mocked getCrawlStatus error: ID not found`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully cancel a crawl job via the MCP client', async () => {
    const crawlId = "mock-crawl-id-123";
    const result = await mcpClient.callTool({
      name: "cancelCrawl",
      arguments: { crawlId: crawlId },
    });
    expect(cancelCrawlSpy).toHaveBeenCalledWith(crawlId);
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.success).toBeTrue();
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a failed cancelCrawl via the MCP client', async () => {
    const invalidCrawlId = "non-existent-id";
    const result = await mcpClient.callTool({
      name: "cancelCrawl",
      arguments: { crawlId: invalidCrawlId },
    });
    expect(cancelCrawlSpy).toHaveBeenCalledWith(invalidCrawlId);
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.success).toBeFalse();
    expect(result.isError).toBeUndefined(); // cancelCrawl returns success:false, not an error
  });

  it('should successfully map a website via the MCP client', async () => {
    const testUrl = "https://www.firecrawl.dev/map";
    const result = await mcpClient.callTool({
      name: "mapWebsite",
      arguments: { url: testUrl },
    });
    expect(mapWebsiteSpy).toHaveBeenCalledWith(testUrl, undefined);
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.links).toEqual(["link1", "link2"]);
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a failed mapWebsite via the MCP client', async () => {
    const invalidUrl = "https://failed.map";
    const result = await mcpClient.callTool({
      name: "mapWebsite",
      arguments: { url: invalidUrl },
    });
    expect(mapWebsiteSpy).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to map website: ${invalidUrl}. Details: Mocked mapWebsite error`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully batch scrape URLs via the MCP client', async () => {
    const testUrls = ["https://www.firecrawl.dev/batch1", "https://www.firecrawl.dev/batch2"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: testUrls },
    });
    expect(batchScrapeSpy).toHaveBeenCalledWith(testUrls, undefined);
    expect(result.content[0].type).toBe("text");
    const parsedContent = JSON.parse(result.content[0].text);
    expect(parsedContent.length).toBeGreaterThan(0);
    expect(parsedContent[0].content).toBe("Batch 1 content");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error for a failed batchScrape via the MCP client', async () => {
    const invalidUrls = ["https://failed.batch"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: invalidUrls },
    });
    expect(batchScrapeSpy).toHaveBeenCalledWith(invalidUrls, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to perform batch scrape. Details: Mocked batchScrape error`);
    expect(result.isError).toBeTrue();
  });

  it('should list all available tools', async () => {
    const toolsResponse = await mcpClient.listTools();
    expect(toolsResponse.tools).toBeArrayOfSize(7); // Now 7 tools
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
