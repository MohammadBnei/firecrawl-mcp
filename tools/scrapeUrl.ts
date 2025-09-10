import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

// --- Zod Schemas for Scrape Options ---

// Formats Schema
const FormatMarkdownSchema = z.object({ type: z.literal("markdown") });
const FormatSummarySchema = z.object({ type: z.literal("summary") });
const FormatHtmlSchema = z.object({ type: z.literal("html") });
const FormatRawHtmlSchema = z.object({ type: z.literal("rawHtml") });
const FormatLinksSchema = z.object({ type: z.literal("links") });
const FormatScreenshotSchema = z.object({
  type: z.literal("screenshot"),
  fullPage: z.boolean().default(false).optional(),
  quality: z.number().int().min(1).max(100).optional(),
  viewport: z.object({
    width: z.number().int(),
    height: z.number().int(),
  }).optional(),
});
const FormatJsonSchema = z.object({
  type: z.literal("json"),
  schema: z.record(z.any()).optional(), // JSON Schema object
  prompt: z.string().optional(),
});
const FormatChangeTrackingSchema = z.object({
  type: z.literal("changeTracking"),
  modes: z.array(z.enum(["git-diff", "json"])).optional(),
  schema: z.record(z.any()).optional(), // JSON Schema object
  prompt: z.string().optional(),
  tag: z.string().nullable().default(null).optional(),
});

const FormatsSchema = z.array(
  z.union([
    z.literal("markdown"), // Allow simple string formats
    z.literal("html"),
    z.literal("rawHtml"), // Changed from 'raw' to 'rawHtml' based on API docs
    FormatMarkdownSchema,
    FormatSummarySchema,
    FormatHtmlSchema,
    FormatRawHtmlSchema,
    FormatLinksSchema,
    FormatScreenshotSchema,
    FormatJsonSchema,
    FormatChangeTrackingSchema,
  ])
).optional();

// Actions Schemas
const ActionWaitSchema = z.object({
  type: z.literal("wait"),
  milliseconds: z.number().int().min(1),
  selector: z.string().optional(),
});
const ActionScreenshotSchema = z.object({
  type: z.literal("screenshot"),
  fullPage: z.boolean().default(false).optional(),
  quality: z.number().int().min(1).max(100).optional(),
  viewport: z.object({
    width: z.number().int(),
    height: z.number().int(),
  }).optional(),
});
const ActionClickSchema = z.object({
  type: z.literal("click"),
  selector: z.string(),
  all: z.boolean().default(false).optional(),
});
const ActionWriteSchema = z.object({
  type: z.literal("write"),
  text: z.string(),
});
const ActionPressSchema = z.object({
  type: z.literal("press"),
  key: z.string(),
});
const ActionScrollSchema = z.object({
  type: z.literal("scroll"),
  direction: z.enum(["up", "down"]).default("down").optional(),
  selector: z.string().optional(),
});
const ActionScrapeSchema = z.object({
  type: z.literal("scrape"),
});
const ActionExecuteJavascriptSchema = z.object({
  type: z.literal("executeJavascript"),
  script: z.string(),
});
const ActionPdfSchema = z.object({
  type: z.literal("pdf"),
  format: z.enum(["A0", "A1", "A2", "A3", "A4", "A5", "A6", "Letter", "Legal", "Tabloid", "Ledger"]).default("Letter").optional(),
  landscape: z.boolean().default(false).optional(),
  scale: z.number().default(1).optional(),
});

const ActionsSchema = z.array(
  z.union([
    ActionWaitSchema,
    ActionScreenshotSchema,
    ActionClickSchema,
    ActionWriteSchema,
    ActionPressSchema,
    ActionScrollSchema,
    ActionScrapeSchema,
    ActionExecuteJavascriptSchema,
    ActionPdfSchema,
  ])
).optional();

// Parsers Schema
const PdfParserOptionsSchema = z.object({
  type: z.literal("pdf"),
  maxPages: z.number().int().min(1).max(10000).optional(),
});
const ParsersSchema = z.array(z.union([z.literal("pdf"), PdfParserOptionsSchema])).optional();

// Location Schema
const LocationSchema = z.object({
  country: z.string().regex(/^[A-Z]{2}$/, "Must be a 2-letter ISO 3166-1 alpha-2 country code").default("US").optional(),
  languages: z.array(z.string()).optional(),
}).optional();

/**
 * Registers the 'scrapeUrl' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for scraping.
 */
export function registerScrapeUrlTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "scrapeUrl",
    {
      title: "Scrape URL",
      description: "Scrapes content from a given URL using Firecrawl. Returns content in markdown, html, or raw text.",
      inputSchema: { // Corrected: This is now a plain object
        url: z.string().url("Invalid URL format"),
        formats: FormatsSchema,
        onlyMainContent: z.boolean().default(true).optional(),
        includeTags: z.array(z.string()).optional(),
        excludeTags: z.array(z.string()).optional(),
        maxAge: z.number().int().default(172800000).optional(),
        headers: z.record(z.string()).optional(), // Headers are key-value pairs
        waitFor: z.number().int().default(0).optional(),
        mobile: z.boolean().default(false).optional(),
        skipTlsVerification: z.boolean().default(true).optional(),
        timeout: z.number().int().optional(),
        parsers: ParsersSchema,
        actions: ActionsSchema,
        location: LocationSchema,
        removeBase64Images: z.boolean().default(true).optional(),
        blockAds: z.boolean().default(true).optional(),
        proxy: z.enum(["basic", "stealth", "auto"]).default("auto").optional(),
        storeInCache: z.boolean().default(true).optional(),
        zeroDataRetention: z.boolean().default(false).optional(),
      },
    },
    async ({ url, ...options }) => { // Destructure url and rest of options
      try {
        console.log(`MCP Tool 'scrapeUrl' called for URL: ${url}`);
        const scrapedData = await firecrawlService.scrapeUrl(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(scrapedData, null, 2), // Re-introduce JSON.stringify and content array
          }],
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
