import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

/**
 * Registers the 'mapWebsite' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for mapping websites.
 */
export function registerMapWebsiteTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "mapWebsite",
    {
      title: "Map Website",
      description: "Maps a website to get its links and structure.",
      inputSchema: { // Corrected: This is now a plain object
        url: z.string().url("Invalid URL format"),
        limit: z.number().int().positive().optional(),
        excludes: z.array(z.string()).optional(),
        includes: z.array(z.string()).optional(),
        maxDepth: z.number().int().positive().optional(),
        allowList: z.array(z.string()).optional(),
        denyList: z.array(z.string()).optional(),
      },
    },
    async ({ url, ...options }) => { // Destructure url and rest of options
      try {
        console.log(`MCP Tool 'mapWebsite' called for URL: ${url}`);
        const mappedData = await firecrawlService.mapWebsite(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(mappedData, null, 2), // Re-introduce JSON.stringify and content array
          }],
        };
      } catch (error) {
        console.error(`Error in 'mapWebsite' tool for ${url}:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to map website: ${url}. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
