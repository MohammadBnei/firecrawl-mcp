import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

/**
 * Registers the 'cancelCrawl' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for cancelling crawls.
 */
export function registerCancelCrawlTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "cancelCrawl",
    {
      title: "Cancel Crawl Job",
      description: "Cancels a running crawl job.",
      inputSchema: { // Corrected: This is now a plain object
        crawlId: z.string().min(1, "Crawl ID cannot be empty"),
      },
    },
    async ({ crawlId }) => {
      try {
        console.log(`MCP Tool 'cancelCrawl' called for ID: ${crawlId}`);
        const ok = await firecrawlService.cancelCrawl(crawlId);
        return {
          content: [{
            type: "text",
            text: JSON.stringify({ success: ok, message: ok ? "Crawl job cancelled." : "Failed to cancel crawl job." }, null, 2), // Re-introduce JSON.stringify and content array
          }],
        };
      } catch (error) {
        console.error(`Error in 'cancelCrawl' tool for ID ${crawlId}:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to cancel crawl for ID: ${crawlId}. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
