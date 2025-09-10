import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { FirecrawlService } from "../service/firecrawl";
import { registerScrapeUrlTool } from "./scrapeUrl";
import { registerCrawlUrlTool } from "./crawlUrl";
import { registerStartCrawlTool } from "./startCrawl";
import { registerCheckCrawlStatusTool } from "./checkCrawlStatus";
import { registerCancelCrawlTool } from "./cancelCrawl";
import { registerMapWebsiteTool } from "./mapWebsite";
import { registerBatchScrapeTool } from "./batchScrape";

export function registerTools(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  registerScrapeUrlTool(mcpServer, firecrawlService);
  registerCrawlUrlTool(mcpServer, firecrawlService);
  registerStartCrawlTool(mcpServer, firecrawlService);
  registerCheckCrawlStatusTool(mcpServer, firecrawlService);
  registerCancelCrawlTool(mcpServer, firecrawlService);
  registerMapWebsiteTool(mcpServer, firecrawlService);
  registerBatchScrapeTool(mcpServer, firecrawlService);
}
