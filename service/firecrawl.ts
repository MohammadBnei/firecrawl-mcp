import FirecrawlApp from '@mendable/firecrawl-js';

interface FirecrawlServiceConfig {
  apiKey?: string;
  baseUrl?: string;
}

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
   * Scrapes a single URL.
   * @param url The URL to scrape.
   * @param options Optional scrape parameters (e.g., formats).
   * @returns The scraped data.
   */
  async scrapeUrl(url: string, options?: any): Promise<any> {
    try {
      const result = await this.firecrawl.scrape(url, options);
      return result;
    } catch (error) {
      console.error(`Error scraping URL ${url}:`, error);
      // Ensure the error message is consistent for testing
      throw new Error(`Failed to scrape URL: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Crawls a website and waits for completion, returning all scraped data.
   * @param url The URL to crawl.
   * @param options Optional crawl parameters.
   * @returns The crawled data.
   */
  async crawlUrl(url: string, options?: any): Promise<any> {
    try {
      const result = await this.firecrawl.crawl(url, options);
      return result;
    } catch (error) {
      console.error(`Error crawling URL ${url}:`, error);
      throw new Error(`Failed to crawl URL: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Starts a crawl job for a given URL.
   * @param url The starting URL for the crawl.
   * @param options Optional crawl parameters (e.g., limit, excludePaths).
   * @returns The job ID of the started crawl.
   */
  async startCrawl(url: string, options?: any): Promise<{ id: string }> {
    try {
      const { id } = await this.firecrawl.startCrawl(url, options);
      return { id };
    } catch (error) {
      console.error(`Error starting crawl for URL ${url}:`, error);
      throw new Error(`Failed to start crawl for URL: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Checks the status of a crawl job.
   * @param crawlId The ID of the crawl job.
   * @param options Optional parameters for checking status (e.g., autoPaginate, maxPages).
   * @returns The status and data of the crawl job.
   */
  async getCrawlStatus(crawlId: string, options?: any): Promise<any> {
    try {
      const status = await this.firecrawl.getCrawlStatus(crawlId, options);
      return status;
    } catch (error) {
      console.error(`Error getting crawl status for ID ${crawlId}:`, error);
      throw new Error(`Failed to get crawl status for ID: ${crawlId}. Details: ${error.message}`);
    }
  }

  /**
   * Cancels a running crawl job.
   * @param crawlId The ID of the crawl job to cancel.
   * @returns True if cancellation was successful, false otherwise.
   */
  async cancelCrawl(crawlId: string): Promise<boolean> {
    try {
      const ok = await this.firecrawl.cancelCrawl(crawlId);
      return ok;
    } catch (error) {
      // Firecrawl API might return an error if job not found, or just false.
      // We should only re-throw if it's a true unexpected error.
      // For "Job not found" or similar, we can return false.
      if (error.message && error.message.includes("Job not found")) {
        console.warn(`Crawl job ${crawlId} not found for cancellation.`);
        return false;
      }
      console.error(`Error cancelling crawl for ID ${crawlId}:`, error);
      throw new Error(`Failed to cancel crawl for ID: ${crawlId}. Details: ${error.message}`);
    }
  }

  /**
   * Maps a website to get its links.
   * @param url The URL to map.
   * @param options Optional map parameters (e.g., limit).
   * @returns The mapped data including links.
   */
  async mapWebsite(url: string, options?: any): Promise<any> {
    try {
      const result = await this.firecrawl.map(url, options);
      return result;
    } catch (error) {
      console.error(`Error mapping website ${url}:`, error);
      throw new Error(`Failed to map website: ${url}. Details: ${error.message}`);
    }
  }

  /**
   * Performs a batch scrape of multiple URLs.
   * @param urls An array of URLs to scrape.
   * @param options Optional batch scrape parameters.
   * @returns The result of the batch scrape.
   */
  async batchScrape(urls: string[], options?: any): Promise<any> {
    try {
      const result = await this.firecrawl.batchScrape(urls, options);
      return result;
    } catch (error) {
      console.error(`Error performing batch scrape:`, error);
      throw new Error(`Failed to perform batch scrape. Details: ${error.message}`);
    }
  }
}
