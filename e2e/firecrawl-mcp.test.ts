import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import FirecrawlApp from '@mendable/firecrawl-js'; // Import FirecrawlApp directly

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT || 7009;

describe('Firecrawl MCP E2E Test', () => {
  let serverUrl: string;
  let mcpClient: Client;
  let firecrawlAppMock: jest.Mocked<FirecrawlApp>; // Type for the mocked FirecrawlApp instance

  beforeAll(async () => {
    // Mock the FirecrawlApp constructor
    const FirecrawlAppMock = jest.fn(() => {
      firecrawlAppMock = {
        scrape: jest.fn(async (url: string, options?: any) => {
          if (url === "https://www.firecrawl.dev/blog") {
            return [{ url, content: "Mocked blog content", ...options }];
          }
          if (url === "https://invalid.url") {
            // This is the error that FirecrawlService.scrapeUrl will catch and re-throw
            throw new Error("Mocked scrape error: Invalid URL from FirecrawlApp");
          }
          return [];
        }),
        crawl: jest.fn(async (url: string, options?: any) => {
          if (url === "https://www.firecrawl.dev/docs") {
            return [{ url, content: "Mocked crawled doc 1" }, { url: `${url}/page2`, content: "Mocked crawled doc 2" }];
          }
          throw new Error("Mocked crawl error from FirecrawlApp");
        }),
        startCrawl: jest.fn(async (url: string, options?: any) => {
          if (url === "https://www.firecrawl.dev/start") {
            return { id: "mock-crawl-id-123" };
          }
          throw new Error("Mocked startCrawl error from FirecrawlApp");
        }),
        getCrawlStatus: jest.fn(async (crawlId: string, options?: any) => {
          if (crawlId === "mock-crawl-id-123") {
            return { status: "completed", data: [{ url: "mocked.com/data", content: "Mocked crawl data" }] };
          }
          throw new Error("Mocked getCrawlStatus error: ID not found from FirecrawlApp");
        }),
        cancelCrawl: jest.fn(async (crawlId: string) => {
          if (crawlId === "mock-crawl-id-123") {
            return true;
          }
          return false;
        }),
        map: jest.fn(async (url: string, options?: any) => {
          if (url === "https://www.firecrawl.dev/map") {
            return { links: ["link1", "link2"], ...options };
          }
          throw new Error("Mocked mapWebsite error from FirecrawlApp");
        }),
        batchScrape: jest.fn(async (urls: string[], options?: any) => {
          if (urls.includes("https://www.firecrawl.dev/batch1")) {
            return [{ url: "https://www.firecrawl.dev/batch1", content: "Batch 1 content" }];
          }
          throw new Error("Mocked batchScrape error from FirecrawlApp");
        }),
        // Add other methods of FirecrawlApp if they are used by FirecrawlService
        // For example, if FirecrawlApp has a 'scrapeUrl' method, mock it here.
      } as unknown as FirecrawlApp; // Cast to FirecrawlApp
      return firecrawlAppMock;
    });

    // Replace the actual FirecrawlApp with our mock
    jest.mock('@mendable/firecrawl-js', () => ({
      default: FirecrawlAppMock,
    }));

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
    jest.restoreAllMocks(); // This restores all mocks created with jest.mock and jest.spyOn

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
    expect(firecrawlAppMock.scrape).toHaveBeenCalledWith(testUrl, {});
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
    expect(firecrawlAppMock.scrape).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    // The error message will be wrapped by FirecrawlService
    expect(result.content[0].text).toContain(`Failed to scrape URL: ${invalidUrl}. Details: Mocked scrape error: Invalid URL from FirecrawlApp`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully crawl a URL via the MCP client', async () => {
    const testUrl = "https://www.firecrawl.dev/docs";
    const result = await mcpClient.callTool({
      name: "crawlUrl",
      arguments: { url: testUrl, options: {} },
    });
    expect(firecrawlAppMock.crawl).toHaveBeenCalledWith(testUrl, {});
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
    expect(firecrawlAppMock.crawl).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to crawl URL: ${invalidUrl}. Details: Mocked crawl error from FirecrawlApp`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully start a crawl job via the MCP client', async () => {
    const testUrl = "https://www.firecrawl.dev/start";
    const result = await mcpClient.callTool({
      name: "startCrawl",
      arguments: { url: testUrl },
    });
    expect(firecrawlAppMock.startCrawl).toHaveBeenCalledWith(testUrl, undefined);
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
    expect(firecrawlAppMock.startCrawl).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to start crawl for URL: ${invalidUrl}. Details: Mocked startCrawl error from FirecrawlApp`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully check crawl status via the MCP client', async () => {
    const crawlId = "mock-crawl-id-123";
    const result = await mcpClient.callTool({
      name: "checkCrawlStatus",
      arguments: { crawlId: crawlId },
    });
    expect(firecrawlAppMock.getCrawlStatus).toHaveBeenCalledWith(crawlId, undefined);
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
    expect(firecrawlAppMock.getCrawlStatus).toHaveBeenCalledWith(invalidCrawlId, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to get crawl status for ID: ${invalidCrawlId}. Details: Mocked getCrawlStatus error: ID not found from FirecrawlApp`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully cancel a crawl job via the MCP client', async () => {
    const crawlId = "mock-crawl-id-123";
    const result = await mcpClient.callTool({
      name: "cancelCrawl",
      arguments: { crawlId: crawlId },
    });
    expect(firecrawlAppMock.cancelCrawl).toHaveBeenCalledWith(crawlId);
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
    expect(firecrawlAppMock.cancelCrawl).toHaveBeenCalledWith(invalidCrawlId);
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
    expect(firecrawlAppMock.map).toHaveBeenCalledWith(testUrl, undefined);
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
    expect(firecrawlAppMock.map).toHaveBeenCalledWith(invalidUrl, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to map website: ${invalidUrl}. Details: Mocked mapWebsite error from FirecrawlApp`);
    expect(result.isError).toBeTrue();
  });

  it('should successfully batch scrape URLs via the MCP client', async () => {
    const testUrls = ["https://www.firecrawl.dev/batch1", "https://www.firecrawl.dev/batch2"];
    const result = await mcpClient.callTool({
      name: "batchScrape",
      arguments: { urls: testUrls },
    });
    expect(firecrawlAppMock.batchScrape).toHaveBeenCalledWith(testUrls, undefined);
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
    expect(firecrawlAppMock.batchScrape).toHaveBeenCalledWith(invalidUrls, undefined);
    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain(`Failed to perform batch scrape. Details: Mocked batchScrape error from FirecrawlApp`);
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
