import { McpServer } from "@mcp/core";
import { FirecrawlService } from "../service/firecrawl";
import { registerScrapeUrlTool } from "./scrapeUrl";

export function registerTools(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  registerScrapeUrlTool(mcpServer, firecrawlService);
}
