import { serve } from "bun";
import { ModelContextProtocol } from "@modelcontextprotocol/sdk";

// Environment variables
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 8080;
const FIRECRAWL_BASE_URL = process.env.FIRECRAWL_BASE_URL || "http://localhost:3000";
const FIRECRAWL_API_KEY = process.env.FIRECRAWL_API_KEY; // Optional

console.log(`Starting Firecrawl MCP server on port ${PORT}`);
console.log(`Firecrawl Base URL: ${FIRECRAWL_BASE_URL}`);
if (FIRECRAWL_API_KEY) {
  console.log("Firecrawl API Key provided.");
} else {
  console.log("No Firecrawl API Key provided. Ensure your Firecrawl instance doesn't require one or set FIRECRAWL_API_KEY.");
}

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
    // Here you would parse the MCP request,
    // interact with the Firecrawl API based on the request,
    // and then format the response according to MCP specifications.

    // Placeholder for Firecrawl interaction:
    // Example: If the MCP request is to scrape a URL, you'd call Firecrawl here.
    // const firecrawlResponse = await fetch(`${FIRECRAWL_BASE_URL}/api/v1/scrape`, {
    //   method: 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     ...(FIRECRAWL_API_KEY && { 'X-Api-Key': FIRECRAWL_API_KEY }),
    //   },
    //   body: JSON.stringify({ url: "https://example.com" }), // Example URL
    // });
    // const firecrawlData = await firecrawlResponse.json();

    // For now, just return a placeholder MCP response
    const mcpResponse = {
      status: "success",
      message: "Firecrawl MCP is running. Implement Firecrawl API calls here.",
      // Add actual MCP data based on the request and Firecrawl response
      data: {
        firecrawlBaseUrl: FIRECRAWL_BASE_URL,
        // firecrawlResult: firecrawlData, // Uncomment when Firecrawl integration is active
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

// Start the HTTP server
serve({
  port: PORT,
  fetch(request) {
    const url = new URL(request.url);

    if (url.pathname === "/health") {
      return handleHealthCheck();
    }

    // All MCP interactions typically happen on a single endpoint, e.g., /mcp
    if (url.pathname === "/mcp") {
      return handleMCPRequest(request);
    }

    return new Response("Not Found", { status: 404 });
  },
  error(error) {
    console.error("Server error:", error);
    return new Response("Internal Server Error", { status: 500 });
  },
});
