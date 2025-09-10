import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

// Placeholder for detailed scrape options, if needed for batchScrape's scrapeOptions
const ScrapeOptionsSchema = z.object({}).optional();

/**
 * Registers the 'batchScrape' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for batch scraping.
 */
export function registerBatchScrapeTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "batchScrape",
    {
      title: "Batch Scrape URLs",
      description: "Performs a batch scrape of multiple URLs.",
      inputSchema: z.object({ // Corrected: This is the Zod object for the inputSchema
        urls: z.array(z.string().url("Invalid URL format in array")).min(1, "At least one URL is required"),
        scrapeOptions: ScrapeOptionsSchema, // Placeholder for detailed scrape options
        autoPaginate: z.boolean().optional(),
        maxPages: z.number().int().positive().optional(),
        maxResults: z.number().int().positive().optional(),
        maxWaitTime: z.number().int().positive().optional(),
      }),
    },
    async ({ urls, ...options }) => { // Destructure urls and rest of options
      try {
        console.log(`MCP Tool 'batchScrape' called for URLs: ${urls.join(', ')}`);
        const batchScrapedData = await firecrawlService.batchScrape(urls, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(batchScrapedData, null, 2),
          }],
        };
      } catch (error) {
        console.error(`Error in 'batchScrape' tool:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to perform batch scrape. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
