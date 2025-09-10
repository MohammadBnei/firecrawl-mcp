import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { FirecrawlService } from "../service/firecrawl";
import { registerFirecrawlTools } from "./firecrawl"; // Updated import path

export function registerTools(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  registerFirecrawlTools(mcpServer, firecrawlService); // Updated function call
}
