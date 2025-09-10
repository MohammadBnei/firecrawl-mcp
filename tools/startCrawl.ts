import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

// Placeholder for detailed scrape options, if needed for startCrawl's scrapeOptions
const ScrapeOptionsSchema = z.object({}).optional();

/**
 * Registers the 'startCrawl' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for starting crawls.
 */
export function registerStartCrawlTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "startCrawl",
    {
      title: "Start Crawl Job",
      description: "Starts a crawl job without waiting for completion, returning a job ID.",
      inputSchema: { // Corrected: This is now a plain object
        url: z.string().url("Invalid URL format"),
        limit: z.number().int().positive().optional(),
        excludes: z.array(z.string()).optional(),
        includes: z.array(z.string()).optional(),
        maxDepth: z.number().int().positive().optional(),
        allowList: z.array(z.string()).optional(),
        denyList: z.array(z.string()).optional(),
        returnOnlyUrls: z.boolean().optional(),
        scrapeOptions: ScrapeOptionsSchema, // Placeholder for detailed scrape options
      },
    },
    async ({ url, ...options }) => { // Destructure url and rest of options
      try {
        console.log(`MCP Tool 'startCrawl' called for URL: ${url}`);
        const { id } = await firecrawlService.startCrawl(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify({ jobId: id }, null, 2), // Re-introduce JSON.stringify and content array
          }],
        };
      } catch (error) {
        console.error(`Error in 'startCrawl' tool for ${url}:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to start crawl for URL: ${url}. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
