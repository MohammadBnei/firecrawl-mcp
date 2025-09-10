import { describe, it, expect, beforeAll, afterAll, jest } from "bun:test";
import { startServer, stopServer } from "../index";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

// Define the port for the e2e test server
const E2E_TEST_PORT = process.env.PORT ? parseInt(process.env.PORT) : 7009;

// Set a global test timeout for E2E tests (e.g., 30 seconds)
jest.setTimeout(30000);

describe('Firecrawl MCP extract Tool E2E Test (Live API)', () => {
  let serverUrl: string;
  let mcpClient: Client;

  beforeAll(async () => {
    console.log("E2E Test: Starting MCP server and client for extract...");
    const server = startServer();
    serverUrl = `http://localhost:${E2E_TEST_PORT}/`;
    await new Promise(resolve => setTimeout(resolve, 1000)); // Give server time to start
    mcpClient = new Client({ name: "e2e-test-client", version: "1.0.0" });
    const transport = new StreamableHTTPClientTransport(new URL(`${serverUrl}mcp`));
    await mcpClient.connect(transport);
  });

  afterAll(async () => {
    stopServer();
    if (mcpClient) {
      await mcpClient.close();
    }
    console.log("E2E Test: MCP server and client stopped for extract.");
  });

  it('should successfully extract data from a URL with a given schema', async () => {
    const testUrl = "https://www.google.com/about/our-story/"; // A page with some text
    const schema = {
      type: "object",
      properties: {
        title: { type: "string" },
        firstParagraph: { type: "string" },
      },
      required: ["title", "firstParagraph"],
    };

    const result = await mcpClient.callTool({
      name: "extract",
      arguments: { url: testUrl, schema: schema },
    });

    expect(result.content[0].type).toBe("text");
    const extractedData = JSON.parse(result.content[0].text);
    expect(extractedData).toBeObject();
    expect(extractedData.title).toBeString();
    expect(extractedData.firstParagraph).toBeString();
    expect(result.isError).toBeUndefined();
  });

  it('should successfully extract data from HTML content with a given schema', async () => {
    const testHtml = `
      <html>
        <body>
          <h1>Product Information</h1>
          <p>This is a great product with many features.</p>
          <p>Price: $19.99</p>
          <div id="description">Detailed description here.</div>
        </body>
      </html>
    `;
    const schema = {
      type: "object",
      properties: {
        productName: { type: "string", description: "The main product name" },
        price: { type: "string", description: "The product's price" },
        description: { type: "string", description: "The detailed product description" },
      },
      required: ["productName", "price"],
    };

    const result = await mcpClient.callTool({
      name: "extract",
      arguments: { html: testHtml, schema: schema, extractionPrompt: "Extract product details." },
    });

    console.log({result: JSON.stringify(result)});
    
    expect(result.content[0].type).toBe("text");
    const extractedData = JSON.parse(result.content[0].text);
    expect(extractedData).toBeObject();
    expect(extractedData.productName).toBe("Product Information");
    expect(extractedData.price).toBe("$19.99");
    expect(extractedData.description).toBe("Detailed description here.");
    expect(result.isError).toBeUndefined();
  });

  it('should return an error if neither url nor html is provided', async () => {
    const schema = { type: "object", properties: { test: { type: "string" } } };
    const result = await mcpClient.callTool({
      name: "extract",
      arguments: { schema: schema },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain("Either 'url' or 'html' must be provided for extraction.");
    expect(result.isError).toBeTrue();
  });

  it('should return an error if both url and html are provided', async () => {
    const schema = { type: "object", properties: { test: { type: "string" } } };
    const result = await mcpClient.callTool({
      name: "extract",
      arguments: { url: "http://example.com", html: "<div>test</div>", schema: schema },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain("Only one of 'url' or 'html' can be provided for extraction, not both.");
    expect(result.isError).toBeTrue();
  });

  it('should return an error for an invalid URL', async () => {
    const invalidUrl = "not-a-valid-url";
    const schema = { type: "object", properties: { test: { type: "string" } } };
    const result = await mcpClient.callTool({
      name: "extract",
      arguments: { url: invalidUrl, schema: schema },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain("Invalid URL format");
    expect(result.isError).toBeTrue();
  });

  it('should return an error for a non-existent URL', async () => {
    const nonExistentUrl = "https://this-domain-definitely-does-not-exist-12345.com";
    const schema = { type: "object", properties: { test: { type: "string" } } };
    const result = await mcpClient.callTool({
      name: "extract",
      arguments: { url: nonExistentUrl, schema: schema },
    });

    expect(result.content[0].type).toBe("text");
    expect(result.content[0].text).toContain("Failed to extract data. Details:");
    expect(result.isError).toBeTrue();
  });
});
