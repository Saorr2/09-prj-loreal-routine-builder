export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json",
    };

    // Handle CORS preflight requests
    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(
        JSON.stringify({ error: "Method not allowed. Use POST." }),
        { status: 405, headers: corsHeaders },
      );
    }

    const apiKey = env.OPENAI_API_KEY; // Make sure to name your secret OPENAI_API_KEY in the Cloudflare Workers dashboard

    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "Server is missing OPENAI_API_KEY." }),
        { status: 500, headers: corsHeaders },
      );
    }

    const apiUrl = "https://api.openai.com/v1/chat/completions";
    let userInput;

    try {
      userInput = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON body." }), {
        status: 400,
        headers: corsHeaders,
      });
    }

    if (
      !userInput ||
      !Array.isArray(userInput.messages) ||
      userInput.messages.length === 0
    ) {
      return new Response(
        JSON.stringify({
          error: "Request body must include a non-empty messages array.",
        }),
        { status: 400, headers: corsHeaders },
      );
    }

    const requestBody = {
      model: "gpt-4o",
      messages: userInput.messages,
    };

    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      return new Response(JSON.stringify(data), {
        status: response.status,
        headers: corsHeaders,
      });
    } catch {
      return new Response(
        JSON.stringify({ error: "Worker could not reach OpenAI." }),
        { status: 502, headers: corsHeaders },
      );
    }
  },
};
