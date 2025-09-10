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
    z.literal("raw"), // 'raw' is used in SDK, 'rawHtml' in API docs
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
 * Registers all Firecrawl-related tools with the MCP server.
 * @param mcpServer The McpServer instance to register the tools with.
 * @param firecrawlService The FirecrawlService instance to use for Firecrawl operations.
 */
export function registerFirecrawlTools(mcpServer: McpServer, firecrawlService: FirecrawlService) {

  // 1. scrapeUrl Tool
  mcpServer.registerTool(
    "scrapeUrl",
    {
      title: "Scrape URL",
      description: "Scrapes content from a given URL using Firecrawl. Returns content in markdown, html, or raw text.",
      inputSchema: z.object({ // This is the Zod object for the inputSchema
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
      }),
    },
    async ({ url, ...options }) => { // Destructure url and rest of options
      try {
        console.log(`MCP Tool 'scrapeUrl' called for URL: ${url}`);
        const scrapedData = await firecrawlService.scrapeUrl(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(scrapedData, null, 2),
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

  // 2. crawlUrl Tool
  mcpServer.registerTool(
    "crawlUrl",
    {
      title: "Crawl URL",
      description: "Crawls a website and waits for completion, returning all scraped data.",
      inputSchema: { // Directly define the object properties here
        url: z.string().url("Invalid URL format"),
        options: z.object({}).optional(), // Simplified schema
      },
    },
    async ({ url, options }) => {
      try {
        console.log(`MCP Tool 'crawlUrl' called for URL: ${url}`);
        const crawledData = await firecrawlService.crawlUrl(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(crawledData, null, 2),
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

  // 3. startCrawl Tool
  mcpServer.registerTool(
    "startCrawl",
    {
      title: "Start Crawl Job",
      description: "Starts a crawl job without waiting for completion, returning a job ID.",
      inputSchema: { // Directly define the object properties here
        url: z.string().url("Invalid URL format"),
        options: z.object({}).optional(), // Simplified schema
      },
    },
    async ({ url, options }) => {
      try {
        console.log(`MCP Tool 'startCrawl' called for URL: ${url}`);
        const { id } = await firecrawlService.startCrawl(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify({ jobId: id }, null, 2),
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

  // 4. checkCrawlStatus Tool
  mcpServer.registerTool(
    "checkCrawlStatus",
    {
      title: "Check Crawl Status",
      description: "Checks the status of a previously started crawl job.",
      inputSchema: { // Directly define the object properties here
        crawlId: z.string().min(1, "Crawl ID cannot be empty"),
        options: z.object({}).optional(),
      },
    },
    async ({ crawlId, options }) => {
      try {
        console.log(`MCP Tool 'checkCrawlStatus' called for ID: ${crawlId}`);
        const status = await firecrawlService.getCrawlStatus(crawlId, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(status, null, 2),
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

  // 5. cancelCrawl Tool
  mcpServer.registerTool(
    "cancelCrawl",
    {
      title: "Cancel Crawl Job",
      description: "Cancels a running crawl job.",
      inputSchema: { // Directly define the object properties here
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
            text: JSON.stringify({ success: ok, message: ok ? "Crawl job cancelled." : "Failed to cancel crawl job." }, null, 2),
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

  // 6. mapWebsite Tool
  mcpServer.registerTool(
    "mapWebsite",
    {
      title: "Map Website",
      description: "Maps a website to get its links and structure.",
      inputSchema: { // Directly define the object properties here
        url: z.string().url("Invalid URL format"),
        options: z.object({}).optional(), // Simplified schema
      },
    },
    async ({ url, options }) => {
      try {
        console.log(`MCP Tool 'mapWebsite' called for URL: ${url}`);
        const mappedData = await firecrawlService.mapWebsite(url, options);
        return {
          content: [{
            type: "text",
            text: JSON.stringify(mappedData, null, 2),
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

  // 7. batchScrape Tool
  mcpServer.registerTool(
    "batchScrape",
    {
      title: "Batch Scrape URLs",
      description: "Performs a batch scrape of multiple URLs.",
      inputSchema: { // Directly define the object properties here
        urls: z.array(z.string().url("Invalid URL format in array")).min(1, "At least one URL is required"),
        options: z.object({}).optional(), // Simplified schema
      },
    },
    async ({ urls, options }) => {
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
