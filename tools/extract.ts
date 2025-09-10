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
        url: z.string().url("Invalid URL format").optional(),
        html: z.string().min(1, "HTML content cannot be empty").optional(),
        schema: z.record(z.any(), "Schema must be a valid JSON object").describe("A JSON schema object that defines the structure of the data to be extracted."),
        extractionPrompt: z.string().optional().describe("An optional prompt to guide the extraction process."),
      },
    },
    async ({ url, html, schema, extractionPrompt }) => {
      if (!url && !html) {
        return {
          content: [{
            type: "text",
            text: "Either 'url' or 'html' must be provided for extraction.",
          }],
          isError: true,
        };
      }
      if (url && html) {
        return {
          content: [{
            type: "text",
            text: "Only one of 'url' or 'html' can be provided for extraction, not both.",
          }],
          isError: true,
        };
      }

      try {
        console.log(`MCP Tool 'extract' called for ${url ? `URL: ${url}` : 'HTML content'}`);
        const extractedData = await firecrawlService.extract({ url, html, schema, extractionPrompt });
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
