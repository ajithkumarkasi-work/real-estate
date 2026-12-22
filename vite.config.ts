import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
const repoName = process.env.GITHUB_REPOSITORY?.split("/")[1];

function devChatApiPlugin(openAiKey?: string): Plugin {
  return {
    name: "dev-chat-api",
    configureServer(server) {
      server.middlewares.use("/api/chat", async (req, res, next) => {
        if (req.method !== "POST") {
          next();
          return;
        }
        if (!openAiKey) {
          res.statusCode = 503;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "OPENAI_API_KEY not configured" }));
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
          const { default: OpenAI } = await import("openai");
          const client = new OpenAI({ apiKey: openAiKey });

          const messages = Array.isArray(body.messages) ? body.messages : [];
          const matchingProperties = Array.isArray(body.matchingProperties)
            ? body.matchingProperties
            : [];

          const systemPrompt =
            "You are NestIQ AI, an expert Indian real estate assistant for NestIQ. Answer property and website questions concisely (under 180 words). Use Indian Rupee formatting (₹, Lakhs, Crores). When matching properties are provided, cite them by exact title, neighborhood, city, price, RERA/approval, and key specs. If no match exists, suggest the closest alternative.";

          const enriched = messages.map(
            (m: { role: "user" | "assistant"; content: string }, idx: number) => ({
              role: m.role,
              content:
                idx === messages.length - 1
                  ? `${m.content}\n\n[MATCHING PROPERTIES]\n${JSON.stringify(matchingProperties, null, 2)}`
                  : m.content,
            }),
          );

          const completion = await client.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [{ role: "system", content: systemPrompt }, ...enriched],
            max_tokens: 320,
            temperature: 0.6,
          });

          res.statusCode = 200;
          res.setHeader("Content-Type", "application/json");
          res.end(
            JSON.stringify({
              content:
                completion.choices[0]?.message?.content ??
                "I could not generate a response right now.",
            }),
          );
        } catch (error) {
          console.error("Dev /api/chat error:", error);
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ error: "Chat request failed" }));
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  return {
    base: isGitHubActions && repoName ? `/${repoName}/` : "/",
    plugins: [react(), devChatApiPlugin(env.OPENAI_API_KEY)],
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});
