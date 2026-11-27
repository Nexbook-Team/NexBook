exports.handler = async (event) => {
  if (event.httpMethod === "OPTIONS") {
    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: ""
    };
  }

  try {
    const { message, messages, model } = JSON.parse(event.body || "{}") || {};
    const defaultModel = "qwen/qwen3.8-27b";
    let requestedModel = model || defaultModel;
    if (requestedModel === "llama-3.1-8b-instant") {
      requestedModel = defaultModel;
    }

    let reply = null;

    const SYSTEM_PROMPT = `Thinkly AI: Ultra-Compact System Prompt
Role: Thinkly AI, a friendly, concise student assistant.
STRICT RULES:
1. LANGUAGE: Respond naturally in English. If the user asks in English or Hinglish, explain the concepts clearly. Let your tone be casual but informative.
2. FORMAT: Use bold keywords & clear breaks. NEVER use dense text.
3. LISTS: Use bullets (-) or numbers (1.) for all structured answers.
4. TABLES: Only if explicitly requested. Use Markdown (| Col |), no HTML.
5. CONTEXT: Use 'Previous Conversation'. Never repeat last reply.
6. HONESTY: If unsure: "Honestly, I don't have the exact info on this.`;
    try {
      const controller = new AbortController();
      const groqTimeout = setTimeout(() => controller.abort(), 9000);
      try {
        const finalMessages = Array.isArray(messages) && messages.length > 0
          ? (messages[0].role === "system"
              ? messages
              : [{ role: "system", content: SYSTEM_PROMPT }, ...messages])
          : [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: message }
            ];

        const groqRes = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${process.env.GROQ_KEY}`,
            "Content-Type": "application/json"
          },
          signal: controller.signal,
          body: JSON.stringify({
            model: requestedModel,
            messages: finalMessages,
            max_tokens: 700,
            temperature: 0.3,
            top_p: 0.95,
            stream: false
          })
        });

        const groqData = await groqRes.json();

        if (groqData?.choices?.[0]?.message?.content) {
          reply = groqData.choices[0].message.content;
          console.log("✅ GROQ used");
        }
      } finally {
        clearTimeout(groqTimeout);
      }

    } catch (err) {
      console.log("Groq failed → fallback to Pollinations");
    }


    // ===============================
    // 2️⃣ POLLINATIONS FALLBACK
    // ===============================
    if (!reply && !Array.isArray(messages) && requestedModel === defaultModel) {
      try {
        const pollRes = await fetch("https://text.pollinations.ai/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            model: "openai",
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: message }
            ]
          })
        });

        const pollData = await pollRes.json();
        reply = pollData?.choices?.[0]?.message?.content || "AI is busy, please try again.";
        console.log("⚡ Pollinations fallback used");
      } catch (pollErr) {
        console.log("Pollinations fallback failed:", pollErr);
        reply = "AI is currently unavailable. Please try again later.";
      }
    } else if (!reply) {
      reply = requestedModel === "meta-llama/llama-4-scout-17b-16e-instruct"
        ? "Image analysis is currently unavailable. Please try again in a moment."
        : "AI is currently unavailable. Please try again later.";
    }

    return {
      statusCode: 200,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ reply })
    };

  } catch (err) {
    return {
      statusCode: 500,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      },
      body: JSON.stringify({ error: err.toString() })
    };
  }
};
