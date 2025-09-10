import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { FirecrawlService } from "../service/firecrawl";
import { registerScrapeUrlTool } from "./scrapeUrl";

export function registerTools(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  registerScrapeUrlTool(mcpServer, firecrawlService);
}
