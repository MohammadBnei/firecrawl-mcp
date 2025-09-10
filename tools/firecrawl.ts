import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { FirecrawlService } from "../service/firecrawl";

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
      inputSchema: z.object({
        url: z.string().url("Invalid URL format"),
        options: z.object({
          formats: z.array(z.enum(["markdown", "html", "raw"])).optional(),
          pageOptions: z.object({
            onlyMainContent: z.boolean().optional(),
            includeAllHtml: z.boolean().optional(),
            includeRawHtml: z.boolean().optional(),
            includeHtml: z.boolean().optional(),
            includeMarkdown: z.boolean().optional(),
            includeText: z.boolean().optional(),
          }).optional(),
          extractorOptions: z.object({
            mode: z.enum(["llm-extraction", "xpath", "css"]).optional(),
            extractionSchema: z.record(z.any()).optional(), // JSON schema for extraction
            extractor: z.string().optional(), // XPath or CSS selector
          }).optional(),
          screenshotOptions: z.object({
            url: z.string().url().optional(),
            fullPage: z.boolean().optional(),
            width: z.number().int().positive().optional(),
            height: z.number().int().positive().optional(),
            quality: z.number().int().min(0).max(100).optional(),
            type: z.enum(["jpeg", "png", "webp"]).optional(),
            omitBackground: z.boolean().optional(),
            encoding: z.enum(["base64", "binary"]).optional(),
          }).optional(),
        }).optional(),
      }),
    },
    async ({ url, options }) => {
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
      inputSchema: z.object({
        url: z.string().url("Invalid URL format"),
        options: z.object({
          limit: z.number().int().positive().optional(),
          excludes: z.array(z.string()).optional(),
          includes: z.array(z.string()).optional(),
          maxDepth: z.number().int().positive().optional(),
          allowList: z.array(z.string()).optional(),
          denyList: z.array(z.string()).optional(),
          returnOnlyUrls: z.boolean().optional(),
          // scrapeOptions are the same as for scrapeUrl
          scrapeOptions: z.object({
            formats: z.array(z.enum(["markdown", "html", "raw"])).optional(),
            pageOptions: z.object({
              onlyMainContent: z.boolean().optional(),
              includeAllHtml: z.boolean().optional(),
              includeRawHtml: z.boolean().optional(),
              includeHtml: z.boolean().optional(),
              includeMarkdown: z.boolean().optional(),
              includeText: z.boolean().optional(),
            }).optional(),
            extractorOptions: z.object({
              mode: z.enum(["llm-extraction", "xpath", "css"]).optional(),
              extractionSchema: z.record(z.any()).optional(),
              extractor: z.string().optional(),
            }).optional(),
            screenshotOptions: z.object({
              url: z.string().url().optional(),
              fullPage: z.boolean().optional(),
              width: z.number().int().positive().optional(),
              height: z.number().int().positive().optional(),
              quality: z.number().int().min(0).max(100).optional(),
              type: z.enum(["jpeg", "png", "webp"]).optional(),
              omitBackground: z.boolean().optional(),
              encoding: z.enum(["base64", "binary"]).optional(),
            }).optional(),
          }).optional(),
          // Pagination options
          autoPaginate: z.boolean().optional(),
          maxPages: z.number().int().positive().optional(),
          maxResults: z.number().int().positive().optional(),
          maxWaitTime: z.number().int().positive().optional(),
          pollInterval: z.number().int().positive().optional(),
          timeout: z.number().int().positive().optional(),
        }).optional(),
      }),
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
      } catch (error) {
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
      inputSchema: z.object({
        url: z.string().url("Invalid URL format"),
        options: z.object({
          limit: z.number().int().positive().optional(),
          excludes: z.array(z.string()).optional(),
          includes: z.array(z.string()).optional(),
          maxDepth: z.number().int().positive().optional(),
          allowList: z.array(z.string()).optional(),
          denyList: z.array(z.string()).optional(),
          returnOnlyUrls: z.boolean().optional(),
          scrapeOptions: z.object({
            formats: z.array(z.enum(["markdown", "html", "raw"])).optional(),
            pageOptions: z.object({
              onlyMainContent: z.boolean().optional(),
              includeAllHtml: z.boolean().optional(),
              includeRawHtml: z.boolean().optional(),
              includeHtml: z.boolean().optional(),
              includeMarkdown: z.boolean().optional(),
              includeText: z.boolean().optional(),
            }).optional(),
            extractorOptions: z.object({
              mode: z.enum(["llm-extraction", "xpath", "css"]).optional(),
              extractionSchema: z.record(z.any()).optional(),
              extractor: z.string().optional(),
            }).optional(),
            screenshotOptions: z.object({
              url: z.string().url().optional(),
              fullPage: z.boolean().optional(),
              width: z.number().int().positive().optional(),
              height: z.number().int().positive().optional(),
              quality: z.number().int().min(0).max(100).optional(),
              type: z.enum(["jpeg", "png", "webp"]).optional(),
              omitBackground: z.boolean().optional(),
              encoding: z.enum(["base64", "binary"]).optional(),
            }).optional(),
          }).optional(),
        }).optional(),
      }),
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
      inputSchema: z.object({
        crawlId: z.string().min(1, "Crawl ID cannot be empty"),
        options: z.object({
          autoPaginate: z.boolean().optional(),
          maxPages: z.number().int().positive().optional(),
          maxResults: z.number().int().positive().optional(),
          maxWaitTime: z.number().int().positive().optional(),
        }).optional(),
      }),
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
      inputSchema: z.object({
        crawlId: z.string().min(1, "Crawl ID cannot be empty"),
      }),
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
      inputSchema: z.object({
        url: z.string().url("Invalid URL format"),
        options: z.object({
          limit: z.number().int().positive().optional(),
          excludes: z.array(z.string()).optional(),
          includes: z.array(z.string()).optional(),
          maxDepth: z.number().int().positive().optional(),
          allowList: z.array(z.string()).optional(),
          denyList: z.array(z.string()).optional(),
        }).optional(),
      }),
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
      inputSchema: z.object({
        urls: z.array(z.string().url("Invalid URL format in array")).min(1, "At least one URL is required"),
        options: z.object({
          // scrapeOptions are the same as for scrapeUrl
          scrapeOptions: z.object({
            formats: z.array(z.enum(["markdown", "html", "raw"])).optional(),
            pageOptions: z.object({
              onlyMainContent: z.boolean().optional(),
              includeAllHtml: z.boolean().optional(),
              includeRawHtml: z.boolean().optional(),
              includeHtml: z.boolean().optional(),
              includeMarkdown: z.boolean().optional(),
              includeText: z.boolean().optional(),
            }).optional(),
            extractorOptions: z.object({
              mode: z.enum(["llm-extraction", "xpath", "css"]).optional(),
              extractionSchema: z.record(z.any()).optional(),
              extractor: z.string().optional(),
            }).optional(),
            screenshotOptions: z.object({
              url: z.string().url().optional(),
              fullPage: z.boolean().optional(),
              width: z.number().int().positive().optional(),
              height: z.number().int().positive().optional(),
              quality: z.number().int().min(0).max(100).optional(),
              type: z.enum(["jpeg", "png", "webp"]).optional(),
              omitBackground: z.boolean().optional(),
              encoding: z.enum(["base64", "binary"]).optional(),
            }).optional(),
          }).optional(),
          // Pagination options
          autoPaginate: z.boolean().optional(),
          maxPages: z.number().int().positive().optional(),
          maxResults: z.number().int().positive().optional(),
          maxWaitTime: z.number().int().positive().optional(),
        }).optional(),
      }),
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
