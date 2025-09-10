import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

/**
 * Registers the 'extract' tool with the MCP server.
 * This tool extracts structured data from a given URL or HTML content based on a provided Zod schema.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for extraction.
 */
export function registerExtractTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "extract",
    {
      title: "Extract Structured Data",
      description: "Extracts structured data from a given URL or HTML content based on a provided JSON schema.",
      inputSchema: {
        urls: z.array(z.string()).min(1, "At least one URL is required")z.string().describe("An array of one or more URLs. Supports wildcards (/*) for broader crawling.").url("Invalid URL format").optional(),
        html: z.string().min(1, "HTML content cannot be empty").optional(),
        schema: z.record(z.any()).describe("A JSON schema object that defines the structure of the data to be extracted."),
        enableWebSearch: z.boolean().default(false).optional().describe("When true, extraction can follow links outside the specified domain."),
        prompt: z.string().optional().describe("An optional prompt to guide the extraction process."),
      },
    },
    async ({ urls, html, schema, prompt }) => {
      try {
        console.log(`MCP Tool 'extract' called for ${urls.join(', ')}`);
        const extractedData = await firecrawlService.extract({ url, html, schema, prompt });
        return {
          content: [{
            type: "text",
            text: JSON.stringify(extractedData, null, 2),
          }],
        };
      } catch (error: any) {
        console.error(`Error in 'extract' tool for ${url || 'HTML'}:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to extract data. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
