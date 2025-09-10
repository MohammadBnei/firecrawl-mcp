import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { FirecrawlService } from "../service/firecrawl";
import { registerScrapeUrlTool } from "./firecrawl"; // Renamed from firecrawl.ts to scrapeUrl.ts conceptually
import { registerCrawlUrlTool } from "./crawlUrl";
import { registerStartCrawlTool } from "./startCrawl";
import { registerCheckCrawlStatusTool } from "./checkCrawlStatus";
import { registerCancelCrawlTool } from "./cancelCrawl";
import { registerMapWebsiteTool } from "./mapWebsite";
import { registerBatchScrapeTool } from "./batchScrape";
import { registerSearchTool } from "./search";
import { registerExtractTool } from "./extract"; // Import the new extract tool

/**
 * Registers all Firecrawl-related tools with the MCP server.
 * @param mcpServer The McpServer instance to register tools with.
 * @param firecrawlService The FirecrawlService instance to use for tool operations.
 */
export function registerTools(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  registerScrapeUrlTool(mcpServer, firecrawlService);
  registerCrawlUrlTool(mcpServer, firecrawlService);
  registerStartCrawlTool(mcpServer, firecrawlService);
  registerCheckCrawlStatusTool(mcpServer, firecrawlService);
  registerCancelCrawlTool(mcpServer, firecrawlService);
  registerMapWebsiteTool(mcpServer, firecrawlService);
  registerBatchScrapeTool(mcpServer, firecrawlService);
  registerSearchTool(mcpServer, firecrawlService);
  registerExtractTool(mcpServer, firecrawlService); // Register the new extract tool
}
