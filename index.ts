import { serve, type Server } from "bun";
import { ModelContextProtocol } from "@modelcontextprotocol/sdk";
import { FirecrawlService } from "./service/firecrawl"; // Import FirecrawlService

// Environment variables
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;
const FIRECRAWL_BASE_URL = process.env.FIRECRAWL_BASE_URL || "http://localhost:3000";
const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY; // Optional

// Initialize FirecrawlService
const firecrawlService = new FirecrawlService({
  baseUrl: FIRECRAWL_BASE_URL,
  apiKey: FIRECRAWL_API_KEY,
});

// Initialize MCP SDK
const mcp = new ModelContextProtocol({
  // You might want to configure the MCP SDK further here
  // For example, defining the capabilities of this MCP
});

// Basic health check endpoint
const handleHealthCheck = () => {
  return new Response("OK", { status: 200 });
};

// Main MCP endpoint handler
const handleMCPRequest = async (request: Request) => {
  try {
    // For this e2e test, we'll simulate a simple scrape request
    // In a real MCP, you'd parse the MCP request body to determine the action
    // and parameters (e.g., URL to scrape).

    // Example: Assume the MCP request body contains a 'url' field for scraping
    const requestBody = await request.json();
    const urlToScrape = requestBody.url || "https://www.firecrawl.dev"; // Default for testing

    if (!urlToScrape) {
      return new Response(JSON.stringify({ error: "Missing 'url' in MCP request body" }), {
        headers: { "Content-Type": "application/json" },
        status: 400,
      });
    }

    console.log(`MCP Request: Scraping URL: ${urlToScrape}`);
    const firecrawlResult = await firecrawlService.scrapeUrl(urlToScrape, {
      formats: ['markdown', 'html'], // Example options
    });

    const mcpResponse = {
      status: "success",
      message: `Scraped URL: ${urlToScrape}`,
      data: {
        firecrawlBaseUrl: FIRECRAWL_BASE_URL,
        scrapedData: firecrawlResult,
      }
    };

    return new Response(JSON.stringify(mcpResponse), {
      headers: { "Content-Type": "application/json" },
      status: 200,
    });
  } catch (error) {
    console.error("Error handling MCP request:", error);
    return new Response(JSON.stringify({ error: "Internal Server Error", details: error.message }), {
      headers: { "Content-Type": "application/json" },
      status: 500,
    });
  }
};

// Server configuration
const serverConfig = {
  port: PORT,
  fetch(request: Request) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return handleHealthCheck();
    }

    if (url.pathname === "/mcp" && request.method === "POST") { // Assuming MCP requests are POST to /mcp
      return handleMCPRequest(request);
    }

    return new Response("Not Found", { status: 404 });
  },
  error(error: Error) {
    console.error("Server error:", error);
    return new Response("Internal Server Error", { status: 500 });
  },
};

let server: Server | null = null;

// Function to start the server
export const startServer = (): Server => {
  if (!server) {
    server = serve(serverConfig);
    console.log(`Firecrawl MCP server listening on ${server.url}`);
  }
  return server;
};

// Function to stop the server
export const stopServer = () => {
  if (server) {
    server.stop();
    server = null;
    console.log("Firecrawl MCP server stopped.");
  }
};

// Start the server only if this file is run directly (not imported)
if (import.meta.main) {
  startServer();
}
