import FirecrawlApp, { type BatchScrapeJob, type CrawlJob, type MapData, type SearchData } from '@mendable/firecrawl-js';

/**
 * Configuration interface for FirecrawlService.
 */
interface FirecrawlServiceConfig {
  apiKey?: string;
  baseUrl?: string;
}

/**
 * Service class to interact with the Firecrawl API.
 * It wraps the FirecrawlApp SDK and provides methods for various Firecrawl operations.
 */
export class FirecrawlService {
  private firecrawl: FirecrawlApp;

  constructor(config: FirecrawlServiceConfig) {
    const options: { apiKey?: string; baseUrl?: string } = {};
    if (config.apiKey) {
      options.apiKey = config.apiKey;
    }
    if (config.baseUrl) {
      options.baseUrl = config.baseUrl;
    }
    this.firecrawl = new FirecrawlApp(options);
  }

  /**
   * Scrapes content from a given URL.
   * @param url The URL to scrape.
   * @param options Optional parameters for scraping.
   * @returns The scraped content.
   */
  async scrapeUrl(url: string, options?: any): Promise<Omit<Document, "json"> & {
    json?: unknown;
  }> {
    try {
      const result = await this.firecrawl.scrape(url, options);
      return result;
    } catch (error: any) {
      console.error(`Error scraping URL ${url}:`, error);
      // Ensure the error message is consistent for testing
      throw new Error(`Failed to scrape URL: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Crawls a website and waits for completion, returning all scraped data.
   * @param url The URL to crawl.
   * @param options Optional parameters for crawling.
   * @returns The crawled data.
   */
  async crawlUrl(url: string, options?: any): Promise<CrawlJob> {
    try {
      const result = await this.firecrawl.crawl(url, options);
      return result;
    } catch (error: any) {
      console.error(`Error crawling URL ${url}:`, error);
      throw new Error(`Failed to crawl URL: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Starts a crawl job without waiting for completion, returning a job ID.
   * @param url The URL to start crawling.
   * @param options Optional parameters for starting the crawl.
   * @returns An object containing the job ID.
   */
  async startCrawl(url: string, options?: any): Promise<{ id: string }> {
    try {
      const { id } = await this.firecrawl.startCrawl(url, options);
      return { id };
    } catch (error: any) {
      console.error(`Error starting crawl for URL ${url}:`, error);
      throw new Error(`Failed to start crawl for URL: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Checks the status of a previously started crawl job.
   * @param crawlId The ID of the crawl job.
   * @param options Optional parameters for getting crawl status.
   * @returns The status of the crawl job.
   */
  async getCrawlStatus(crawlId: string, options?: any): Promise<CrawlJob> {
    try {
      const status = await this.firecrawl.getCrawlStatus(crawlId, options);
      return status;
    } catch (error: any) {
      console.error(`Error getting crawl status for ID ${crawlId}:`, error);
      throw new Error(`Failed to get crawl status for ID: ${crawlId}. Details: ${error.message}`);
    }
  }

  /**
   * Cancels a running crawl job.
   * @param crawlId The ID of the crawl job to cancel.
   * @returns True if the cancellation was successful, false otherwise.
   */
  async cancelCrawl(crawlId: string): Promise<boolean> {
    try {
      const ok = await this.firecrawl.cancelCrawl(crawlId);
      return ok;
    } catch (error: any) {
      // Firecrawl API might return an error if job not found, or just false.
      // We should only re-throw if it's a true unexpected error.
      // For "Job not found" or similar, we can return false.
      if (error.message && error.message.includes("Job not found")) {
        console.warn(`Crawl job ${crawlId} not found for cancellation.`);
        return false;
      }
      console.error(`Error canceling crawl job ${crawlId}:`, error);
      throw new Error(`Failed to cancel crawl job: ${crawlId}. Details: ${error.message}`);
    }
  }

  /**
   * Maps a website to get its links and structure.
   * @param url The URL of the website to map.
   * @param options Optional parameters for mapping.
   * @returns The website map.
   */
  async mapWebsite(url: string, options?: any): Promise<MapData> {
    try {
      const result = await this.firecrawl.map(url, options);
      return result;
    } catch (error: any) {
      console.error(`Error mapping website ${url}:`, error);
      throw new Error(`Failed to map website: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Performs a batch scrape of multiple URLs.
   * @param urls An array of URLs to scrape.
   * @param options Optional parameters for batch scraping.
   * @returns The result of the batch scrape operation.
   */
  async batchScrape(urls: string[], options?: any): Promise<BatchScrapeJob> {
    try {
      // The Firecrawl SDK's batchScrape method expects the urls as part of the options object
      const result = await this.firecrawl.batchScrape(urls, options);
      return result;
    } catch (error: any) {
      console.error(`Error performing batch scrape:`, error);
      throw new Error(`Failed to perform batch scrape. Details: ${error.message}`);
    }
  }

  /**
   * Performs a web search and optionally scrapes content from the results.
   * @param query The search query.
   * @param options Optional parameters for the search.
   * @returns The search results.
   */
  async search(query: string, options?: any): Promise<SearchData> {
    try {
      const result = await this.firecrawl.search(query, options);
      console.log({result, query, options})
      return result;
    } catch (error: any) {
      console.error(`Error performing search for query "${query}":`, error);
      throw new Error(`Failed to perform search. Details: ${error.message}`);
    }
  }

  /**
   * Extracts structured data from a URL or HTML content based on a provided JSON schema.
   * @param options Options for extraction, including url or html, schema, and an optional prompt.
   * @returns The extracted structured data.
   */
  async extract(options: { url?: string; html?: string; schema: Record<string, any>; extractionPrompt?: string }): Promise<any> {
    try {
      const result = await this.firecrawl.extract(options);
      return result;
    } catch (error: any) {
      console.error(`Error extracting data:`, error);
      throw new Error(`Failed to extract data. Details: ${error.message}`);
    }
  }
}
