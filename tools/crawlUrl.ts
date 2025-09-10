import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

// Placeholder for detailed scrape options, if needed for crawl's scrapeOptions
const ScrapeOptionsSchema = z.object({}).optional();

/**
 * Registers the 'crawlUrl' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for crawling.
 */
export function registerCrawlUrlTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "crawlUrl",
    {
      title: "Crawl URL",
      description: "Crawls a website and waits for completion, returning all scraped data.",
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
        autoPaginate: z.boolean().optional(),
        maxPages: z.number().int().positive().optional(),
        maxResults: z.number().int().positive().optional(),
        maxWaitTime: z.number().int().positive().optional(),
        pollInterval: z.number().int().positive().optional(),
        timeout: z.number().int().positive().optional(),
      },
    },
    async ({ url, ...options }) => { // Destructure url and rest of options
      try {
        console.log(`MCP Tool 'crawlUrl' called for URL: ${url}`);
        const crawledData = await firecrawlService.crawlUrl(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(crawledData, null, 2), // Re-introduce JSON.stringify and content array
          }],
        };
      }
      catch (error) {
        console.error(`Error in 'crawlUrl' tool for ${url}:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to crawl URL: ${url}. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
