import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

/**
 * Registers the 'checkCrawlStatus' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for checking crawl status.
 */
export function registerCheckCrawlStatusTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "checkCrawlStatus",
    {
      title: "Check Crawl Status",
      description: "Checks the status of a previously started crawl job.",
      inputSchema: { // Corrected: This is now a plain object
        crawlId: z.string().min(1, "Crawl ID cannot be empty"),
        autoPaginate: z.boolean().optional(),
        maxPages: z.number().int().positive().optional(),
        maxResults: z.number().int().positive().optional(),
        maxWaitTime: z.number().int().positive().optional(),
      },
    },
    async ({ crawlId, ...options }) => { // Destructure crawlId and rest of options
      try {
        console.log(`MCP Tool 'checkCrawlStatus' called for ID: ${crawlId}`);
        const status = await firecrawlService.getCrawlStatus(crawlId, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(status, null, 2), // Re-introduce JSON.stringify and content array
          }],
        };
      } catch (error) {
        console.error(`Error in 'checkCrawlStatus' tool for ID ${crawlId}:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to check crawl status for ID: ${crawlId}. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
