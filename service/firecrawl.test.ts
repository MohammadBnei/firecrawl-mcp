import { describe, it, expect, mock } from "bun:test";
import { FirecrawlService } from "./firecrawl";
import FirecrawlApp from '@mendable/firecrawl-js';

// Mock the FirecrawlApp module
mock.module('@mendable/firecrawl-js', () => {
  return {
    default: mock.fn().mockImplementation((config) => ({
      scrape: mock.fn((url, options) => {
        if (url === 'https://example.com/success') {
          return Promise.resolve([{ url, content: 'mocked content', ...options }]);
        }
        if (url === 'https://example.com/error') {
          return Promise.reject(new Error('Scrape failed'));
        }
        return Promise.resolve([]);
      }),
      startCrawl: mock.fn((url, options) => {
        if (url === 'https://example.com/crawl-success') {
          return Promise.resolve({ id: 'mock-crawl-id-123', url, ...options });
        }
        if (url === 'https://example.com/crawl-error') {
          return Promise.reject(new Error('Start crawl failed'));
        }
        return Promise.resolve({ id: 'mock-crawl-id-default' });
      }),
      getCrawlStatus: mock.fn((id, options) => {
        if (id === 'mock-crawl-id-123') {
          return Promise.resolve({ status: 'completed', data: [{ url: 'crawled.com', content: 'crawled' }], ...options });
        }
        if (id === 'mock-crawl-id-error') {
          return Promise.reject(new Error('Get crawl status failed'));
        }
        return Promise.resolve({ status: 'pending' });
      }),
      cancelCrawl: mock.fn((id) => {
        if (id === 'mock-crawl-id-cancel-success') {
          return Promise.resolve(true);
        }
        if (id === 'mock-crawl-id-cancel-error') {
          return Promise.reject(new Error('Cancel crawl failed'));
        }
        return Promise.resolve(false);
      }),
      map: mock.fn((url, options) => {
        if (url === 'https://example.com/map-success') {
          return Promise.resolve({ url, links: ['link1', 'link2'], ...options });
        }
        if (url === 'https://example.com/map-error') {
          return Promise.reject(new Error('Map failed'));
        }
        return Promise.resolve({ links: [] });
      }),
      batchScrape: mock.fn((urls, options) => {
        if (urls.includes('https://example.com/batch-error')) {
          return Promise.reject(new Error('Batch scrape failed'));
        }
        return Promise.resolve(urls.map(url => ({ url, content: 'batch content', ...options })));
      }),
    })),
  };
});

describe('FirecrawlService', () => {
  let firecrawlService: FirecrawlService;
  let mockFirecrawlApp: jest.Mocked<FirecrawlApp>;

  beforeEach(() => {
    // Reset mocks before each test
    mock.resetAllMocks();
    firecrawlService = new FirecrawlService({
      apiKey: 'test-api-key',
      baseUrl: 'http://localhost:3000'
    });
    // Access the mocked instance
    mockFirecrawlApp = (FirecrawlApp as unknown as jest.Mock).mock.results[0].value;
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

    expect(mockFirecrawlApp.scrape).toHaveBeenCalledWith(url, options);
    expect(result).toEqual([{ url, content: 'mocked content', ...options }]);
  });

  it('should throw an error if scrape fails', async () => {
    const url = 'https://example.com/error';
    await expect(firecrawlService.scrapeUrl(url)).rejects.toThrow('Failed to scrape URL: https://example.com/error. Details: Scrape failed');
    expect(mockFirecrawlApp.scrape).toHaveBeenCalledWith(url, undefined);
  });

  it('should start a crawl successfully', async () => {
    const url = 'https://example.com/crawl-success';
    const options = { limit: 10 };
    const result = await firecrawlService.startCrawl(url, options);

    expect(mockFirecrawlApp.startCrawl).toHaveBeenCalledWith(url, options);
    expect(result).toEqual({ id: 'mock-crawl-id-123' });
  });

  it('should throw an error if start crawl fails', async () => {
    const url = 'https://example.com/crawl-error';
    await expect(firecrawlService.startCrawl(url)).rejects.toThrow('Failed to start crawl for URL: https://example.com/crawl-error. Details: Start crawl failed');
    expect(mockFirecrawlApp.startCrawl).toHaveBeenCalledWith(url, undefined);
  });

  it('should get crawl status successfully', async () => {
    const crawlId = 'mock-crawl-id-123';
    const options = { pollInterval: 1 };
    const result = await firecrawlService.getCrawlStatus(crawlId, options);

    expect(mockFirecrawlApp.getCrawlStatus).toHaveBeenCalledWith(crawlId, options);
    expect(result).toEqual({ status: 'completed', data: [{ url: 'crawled.com', content: 'crawled' }], ...options });
  });

  it('should throw an error if get crawl status fails', async () => {
    const crawlId = 'mock-crawl-id-error';
    await expect(firecrawlService.getCrawlStatus(crawlId)).rejects.toThrow('Failed to get crawl status for ID: mock-crawl-id-error. Details: Get crawl status failed');
    expect(mockFirecrawlApp.getCrawlStatus).toHaveBeenCalledWith(crawlId, undefined);
  });

  it('should cancel a crawl successfully', async () => {
    const crawlId = 'mock-crawl-id-cancel-success';
    const result = await firecrawlService.cancelCrawl(crawlId);

    expect(mockFirecrawlApp.cancelCrawl).toHaveBeenCalledWith(crawlId);
    expect(result).toBeTrue();
  });

  it('should throw an error if cancel crawl fails', async () => {
    const crawlId = 'mock-crawl-id-cancel-error';
    await expect(firecrawlService.cancelCrawl(crawlId)).rejects.toThrow('Failed to cancel crawl for ID: mock-crawl-id-cancel-error. Details: Cancel crawl failed');
    expect(mockFirecrawlApp.cancelCrawl).toHaveBeenCalledWith(crawlId);
  });

  it('should map a website successfully', async () => {
    const url = 'https://example.com/map-success';
    const options = { limit: 5 };
    const result = await firecrawlService.mapWebsite(url, options);

    expect(mockFirecrawlApp.map).toHaveBeenCalledWith(url, options);
    expect(result).toEqual({ url, links: ['link1', 'link2'], ...options });
  });

  it('should throw an error if map website fails', async () => {
    const url = 'https://example.com/map-error';
    await expect(firecrawlService.mapWebsite(url)).rejects.toThrow('Failed to map website: https://example.com/map-error. Details: Map failed');
    expect(mockFirecrawlApp.map).toHaveBeenCalledWith(url, undefined);
  });

  it('should perform batch scrape successfully', async () => {
    const urls = ['https://example.com/batch1', 'https://example.com/batch2'];
    const options = { formats: ['html'] };
    const result = await firecrawlService.batchScrape(urls, options);

    expect(mockFirecrawlApp.batchScrape).toHaveBeenCalledWith(urls, options);
    expect(result).toEqual(urls.map(url => ({ url, content: 'batch content', ...options })));
  });

  it('should throw an error if batch scrape fails', async () => {
    const urls = ['https://example.com/batch-error'];
    await expect(firecrawlService.batchScrape(urls)).rejects.toThrow('Failed to perform batch scrape. Details: Batch scrape failed');
    expect(mockFirecrawlApp.batchScrape).toHaveBeenCalledWith(urls, undefined);
  });
});
