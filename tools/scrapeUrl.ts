import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

/**
 * Registers the 'scrapeUrl' tool with the MCP server.
 * This tool allows scraping content from a given URL using Firecrawl.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for scraping.
 */
export function registerScrapeUrlTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "scrapeUrl",
    {
      title: "Scrape URL",
      description: "Scrapes content from a given URL using Firecrawl.",
      inputSchema: z.object({
        url: z.string().url("Invalid URL format"),
        // Temporarily removed options: z.record(z.any()).optional(), // Allow optional scrape options
      }),
    },
    async ({ url }) => { // Removed options from destructuring
      try {
        console.log(`MCP Tool 'scrapeUrl' called for URL: ${url}`);
        // Pass undefined for options for now
        const scrapedData = await firecrawlService.scrapeUrl(url, undefined);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(scrapedData, null, 2), // Return scraped data as JSON string
          }],
          // You might want to return a more structured response for MCP clients
          // For example, if Firecrawl returns markdown, you could return:
          // content: [{ type: "text", text: scrapedData[0]?.content || "", mimeType: "text/markdown" }]
        };
      } catch (error) {
        console.error(`Error in 'scrapeUrl' tool for ${url}:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to scrape URL: ${url}. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
