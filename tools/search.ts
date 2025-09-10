import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

// Define schemas for scrape options based on OpenAPI documentation
// These are duplicated from tools/batchScrape.ts. In a real project,
// these common schemas should be moved to a shared file (e.g., `tools/commonSchemas.ts`)
// and imported where needed to avoid duplication.
const FormatsSchema = z.array(z.union([
  z.object({ type: z.literal("markdown") }),
  z.object({ type: z.literal("summary") }),
  z.object({ type: z.literal("html") }),
  z.object({ type: z.literal("rawHtml") }),
  z.object({ type: z.literal("links") }),
  z.object({
    type: z.literal("screenshot"),
    fullPage: z.boolean().optional(),
    quality: z.number().int().min(1).max(100).optional(),
    viewport: z.object({
      width: z.number().int(),
      height: z.number().int(),
    }).optional(),
  }),
  z.object({
    type: z.literal("json"),
    schema: z.record(z.any()).optional(), // JSON Schema object
    prompt: z.string().optional(),
  }),
  z.object({
    type: z.literal("changeTracking"),
    modes: z.array(z.union([z.literal("git-diff"), z.literal("json")])).optional(),
    schema: z.record(z.any()).optional(),
    prompt: z.string().optional(),
    tag: z.string().nullable().optional(),
  }),
])).optional();

const ActionSchema = z.array(z.union([
  z.object({ type: z.literal("wait"), milliseconds: z.number().int().min(1), selector: z.string().optional() }),
  z.object({
    type: z.literal("screenshot"),
    fullPage: z.boolean().optional(),
    quality: z.number().int().optional(),
    viewport: z.object({ width: z.number().int(), height: z.number().int() }).optional(),
  }),
  z.object({ type: z.literal("click"), selector: z.string(), all: z.boolean().optional() }),
  z.object({ type: z.literal("write"), text: z.string() }),
  z.object({ type: z.literal("press"), key: z.string() }),
  z.object({ type: z.literal("scroll"), direction: z.union([z.literal("up"), z.literal("down")]).optional(), selector: z.string().optional() }),
  z.object({ type: z.literal("scrape") }),
  z.object({ type: z.literal("executeJavascript"), script: z.string() }),
  z.object({
    type: z.literal("pdf"),
    format: z.union([
      z.literal("A0"), z.literal("A1"), z.literal("A2"), z.literal("A3"), z.literal("A4"), z.literal("A5"), z.literal("A6"),
      z.literal("Letter"), z.literal("Legal"), z.literal("Tabloid"), z.literal("Ledger")
    ]).optional(),
    landscape: z.boolean().optional(),
    scale: z.number().optional(),
  }),
])).optional();

const ParsersSchema = z.array(z.union([
  z.literal("pdf"),
  z.object({
    type: z.literal("pdf"),
    maxPages: z.number().int().min(1).max(10000).optional(),
  }),
])).optional();

const LocationSchema = z.object({
  country: z.string().regex(/^[A-Z]{2}$/).optional(),
  languages: z.array(z.string()).optional(),
}).optional();

const ScrapeOptionsSchema = z.object({
  formats: FormatsSchema,
  onlyMainContent: z.boolean().optional(),
  includeTags: z.array(z.string()).optional(),
  excludeTags: z.array(z.string()).optional(),
  maxAge: z.number().int().optional(),
  headers: z.record(z.string()).optional(),
  waitFor: z.number().int().optional(),
  mobile: z.boolean().optional(),
  skipTlsVerification: z.boolean().optional(),
  timeout: z.number().int().optional(),
  parsers: ParsersSchema,
  actions: ActionSchema,
  location: LocationSchema,
  removeBase64Images: z.boolean().optional(),
  blockAds: z.boolean().optional(),
  proxy: z.union([z.literal("basic"), z.literal("stealth"), z.literal("auto")]).optional(),
  storeInCache: z.boolean().optional(),
  zeroDataRetention: z.boolean().optional(),
}).optional();


/**
 * Registers the 'search' tool with the MCP server.
 * @param mcpServer The McpServer instance to register the tool with.
 * @param firecrawlService The FirecrawlService instance to use for searching.
 */
export function registerSearchTool(mcpServer: McpServer, firecrawlService: FirecrawlService) {
  mcpServer.registerTool(
    "search",
    {
      title: "Search Web",
      description: "Performs a web search and optionally scrapes content from the results.",
      inputSchema: {
        query: z.string().min(1, "Search query cannot be empty"),
        limit: z.number().int().min(1).max(100).default(5).optional(),
        sources: z.array(z.union([
          z.object({ type: z.literal("web"), tbs: z.string().optional(), location: z.string().optional() }),
          z.object({ type: z.literal("images") }),
          z.object({ type: z.literal("news") }),
        ])).optional(),
        categories: z.array(z.union([
          z.object({ type: z.literal("github") }),
          z.object({ type: z.literal("research") }),
        ])).optional(),
        tbs: z.string().optional(), // Time-based search parameter
        location: z.string().optional(), // Location parameter for search results
        timeout: z.number().int().optional(), // Timeout in milliseconds
        ignoreInvalidURLs: z.boolean().optional(), // Excludes invalid URLs from search results
        scrapeOptions: ScrapeOptionsSchema, // Options for scraping search results
      },
    },
    async ({ query, limit, sources, categories, tbs, location, timeout, ignoreInvalidURLs, scrapeOptions }) => {
      try {
        console.log(`MCP Tool 'search' called for query: "${query}"`);

        const options: any = {
          query,
          limit,
          sources,
          categories,
          tbs,
          location,
          timeout,
          ignoreInvalidURLs,
          scrapeOptions,
        };

        const searchResult = await firecrawlService.search(query, options);

        // The API returns an object with a 'data' field which contains web, images, news arrays.
        // We need to return this data.
        return {
          content: [{
            type: "text",
            text: JSON.stringify(searchResult || {}, null, 2), // Re-introduce JSON.stringify and content array
          }],
        };
      } catch (error: any) {
        console.error(`Error in 'search' tool:`, error);
        return {
          content: [{
            type: "text",
            text: `Failed to perform search. Details: ${error.message}`,
          }],
          isError: true,
        };
      }
    }
  );
}
