import { describe, it, expect, mock, beforeEach } from "bun:test";
import { FirecrawlService } from "./firecrawl";
import FirecrawlApp from '@mendable/firecrawl-js';

// Mock the FirecrawlApp module
// We'll mock the default export (the class constructor)
const mockFirecrawlAppInstance = {
  scrape: mock((url, options) => {
    if (url === 'https://example.com/success') {
      return Promise.resolve([{ url, content: 'mocked content', ...options }]);
    }
    if (url === 'https://example.com/error') {
      return Promise.reject(new Error('Scrape failed'));
    }
    return Promise.resolve([]);
  }),
  startCrawl: mock((url, options) => {
    if (url === 'https://example.com/crawl-success') {
      return Promise.resolve({ id: 'mock-crawl-id-123', url, ...options });
    }
    if (url === 'https://example.com/crawl-error') {
      return Promise.reject(new Error('Start crawl failed'));
    }
    return Promise.resolve({ id: 'mock-crawl-id-default' });
  }),
  getCrawlStatus: mock((id, options) => {
    if (id === 'mock-crawl-id-123') {
      return Promise.resolve({ status: 'completed', data: [{ url: 'crawled.com', content: 'crawled' }], ...options });
    }
    if (id === 'mock-crawl-id-error') {
      return Promise.reject(new Error('Get crawl status failed'));
    }
    return Promise.resolve({ status: 'pending' });
  }),
  cancelCrawl: mock((id) => {
    if (id === 'mock-crawl-id-cancel-success') {
      return Promise.resolve(true);
    }
    if (id === 'mock-crawl-id-cancel-error') {
      return Promise.reject(new Error('Cancel crawl failed'));
    }
    return Promise.resolve(false);
  }),
  map: mock((url, options) => {
    if (url === 'https://example.com/map-success') {
      return Promise.resolve({ url, links: ['link1', 'link2'], ...options });
    }
    if (url === 'https://example.com/map-error') {
      return Promise.reject(new Error('Map failed'));
    }
    return Promise.resolve({ links: [] });
  }),
  batchScrape: mock((urls, options) => {
    if (urls.includes('https://example.com/batch-error')) {
      return Promise.reject(new Error('Batch scrape failed'));
    }
    return Promise.resolve(urls.map(url => ({ url, content: 'batch content', ...options })));
  }),
};

// Mock the constructor of FirecrawlApp
mock.module('@mendable/firecrawl-js', () => {
  return {
    default: mock(function() { return mockFirecrawlAppInstance; }), // Corrected: use mock() directly for the constructor
  };
});

describe('FirecrawlService', () => {
  let firecrawlService: FirecrawlService;

  beforeEach(() => {
    // Clear mock calls before each test
    mockFirecrawlAppInstance.scrape.mockClear();
    mockFirecrawlAppInstance.startCrawl.mockClear();
    mockFirecrawlAppInstance.getCrawlStatus.mockClear();
    mockFirecrawlAppInstance.cancelCrawl.mockClear();
    mockFirecrawlAppInstance.map.mockClear();
    mockFirecrawlAppInstance.batchScrape.mockClear();
    // No need to clear mock on the constructor itself, as we're mocking the module.

    // Re-initialize the service to get a fresh mock instance
    firecrawlService = new FirecrawlService({
      apiKey: 'test-api-key',
      baseUrl: 'http://localhost:3000'
    });
  });

  it('should initialize with provided config', () => {
    expect(FirecrawlApp).toHaveBeenCalledWith({
      apiKey: 'test-api-key',
      baseUrl: 'http://localhost:3000'
    });
  });

  it('should scrape a URL successfully', async () => {
    const url = 'https://example.com/success';
    const options = { formats: ['markdown'] };
    const result = await firecrawlService.scrapeUrl(url, options);

    expect(mockFirecrawlAppInstance.scrape).toHaveBeenCalledWith(url, options);
    expect(result).toEqual([{ url, content: 'mocked content', ...options }]);
  });

  it('should throw an error if scrape fails', async () => {
    const url = 'https://example.com/error';
    await expect(firecrawlService.scrapeUrl(url)).rejects.toThrow('Failed to scrape URL: https://example.com/error. Details: Scrape failed');
    expect(mockFirecrawlAppInstance.scrape).toHaveBeenCalledWith(url, undefined);
  });

  it('should start a crawl successfully', async () => {
    const url = 'https://example.com/crawl-success';
    const options = { limit: 10 };
    const result = await firecrawlService.startCrawl(url, options);

    expect(mockFirecrawlAppInstance.startCrawl).toHaveBeenCalledWith(url, options);
    expect(result).toEqual({ id: 'mock-crawl-id-123' });
  });

  it('should throw an error if start crawl fails', async () => {
    const url = 'https://example.com/crawl-error';
    await expect(firecrawlService.startCrawl(url)).rejects.toThrow('Failed to start crawl for URL: https://example.com/crawl-error. Details: Start crawl failed');
    expect(mockFirecrawlAppInstance.startCrawl).toHaveBeenCalledWith(url, undefined);
  });

  it('should get crawl status successfully', async () => {
    const crawlId = 'mock-crawl-id-123';
    const options = { pollInterval: 1 };
    const result = await firecrawlService.getCrawlStatus(crawlId, options);

    expect(mockFirecrawlAppInstance.getCrawlStatus).toHaveBeenCalledWith(crawlId, options);
    expect(result).toEqual({ status: 'completed', data: [{ url: 'crawled.com', content: 'crawled' }], ...options });
  });

  it('should throw an error if get crawl status fails', async () => {
    const crawlId = 'mock-crawl-id-error';
    await expect(firecrawlService.getCrawlStatus(crawlId)).rejects.toThrow('Failed to get crawl status for ID: mock-crawl-id-error. Details: Get crawl status failed');
    expect(mockFirecrawlAppInstance.getCrawlStatus).toHaveBeenCalledWith(crawlId, undefined);
  });

  it('should cancel a crawl successfully', async () => {
    const crawlId = 'mock-crawl-id-cancel-success';
    const result = await firecrawlService.cancelCrawl(crawlId);

    expect(mockFirecrawlAppInstance.cancelCrawl).toHaveBeenCalledWith(crawlId);
    expect(result).toBeTrue();
  });

  it('should throw an error if cancel crawl fails', async () => {
    const crawlId = 'mock-crawl-id-cancel-error';
    await expect(firecrawlService.cancelCrawl(crawlId)).rejects.toThrow('Failed to cancel crawl for ID: mock-crawl-id-cancel-error. Details: Cancel crawl failed');
    expect(mockFirecrawlAppInstance.cancelCrawl).toHaveBeenCalledWith(crawlId);
  });

  it('should map a website successfully', async () => {
    const url = 'https://example.com/map-success';
    const options = { limit: 5 };
    const result = await firecrawlService.mapWebsite(url, options);

    expect(mockFirecrawlAppInstance.map).toHaveBeenCalledWith(url, options);
    expect(result).toEqual({ url, links: ['link1', 'link2'], ...options });
  });

  it('should throw an error if map website fails', async () => {
    const url = 'https://example.com/map-error';
    await expect(firecrawlService.mapWebsite(url)).rejects.toThrow('Failed to map website: https://example.com/map-error. Details: Map failed');
    expect(mockFirecrawlAppInstance.map).toHaveBeenCalledWith(url, undefined);
  });

  it('should perform batch scrape successfully', async () => {
    const urls = ['https://example.com/batch1', 'https://example.com/batch2'];
    const options = { formats: ['html'] };
    const result = await firecrawlService.batchScrape(urls, options);

    expect(mockFirecrawlAppInstance.batchScrape).toHaveBeenCalledWith(urls, options);
    expect(result).toEqual(urls.map(url => ({ url, content: 'batch content', ...options })));
  });

  it('should throw an error if batch scrape fails', async () => {
    const urls = ['https://example.com/batch-error'];
    await expect(firecrawlService.batchScrape(urls)).rejects.toThrow('Failed to perform batch scrape. Details: Batch scrape failed');
    expect(mockFirecrawlAppInstance.batchScrape).toHaveBeenCalledWith(urls, undefined);
  });
});
