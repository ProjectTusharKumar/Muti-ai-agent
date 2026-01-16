import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const openai = createOpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export const qaTool = createTool({
  id: "qa-agent",
  description:
    "Q&A Agent: Reviews approaches for potential loopholes and breaking points. Asks critical questions to identify possible errors and improve the solution. Call this tool to validate an approach and get critical feedback.",

  inputSchema: z.object({
    approach: z.string().describe("The approach or solution to review"),
    plan: z.array(z.string()).optional().describe("The step-by-step plan to review"),
    context: z.string().optional().describe("Additional context about the problem"),
  }),

  outputSchema: z.object({
    loopholes: z.array(z.string()).describe("Identified loopholes in the approach"),
    breakingPoints: z.array(z.string()).describe("Potential breaking points that could cause failures"),
    criticalQuestions: z.array(z.string()).describe("Critical questions that need to be answered"),
    suggestions: z.array(z.string()).describe("Suggestions to improve the approach"),
    riskLevel: z.enum(["low", "medium", "high"]).describe("Overall risk level of the approach"),
  }),

  execute: async ({ context: inputContext, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🔍 [Q&A Agent] Starting approach review...", { approach: inputContext.approach });

    const planText = inputContext.plan ? `\n\nPLAN:\n${inputContext.plan.map((s, i) => `${i + 1}. ${s}`).join("\n")}` : "";

    const prompt = `You are a Senior Quality Assurance Analyst with expertise in identifying potential issues and asking critical questions.

TASK: Review the following approach and identify ALL potential loopholes, breaking points, and ask critical questions to improve the solution.

APPROACH:
${inputContext.approach}
${planText}

${inputContext.context ? `CONTEXT:\n${inputContext.context}` : ""}

Provide your response in the following JSON format:
{
  "loopholes": ["Loophole 1: ...", "Loophole 2: ..."],
  "breakingPoints": ["Breaking point 1: ...", "Breaking point 2: ..."],
  "criticalQuestions": ["Question 1?", "Question 2?"],
  "suggestions": ["Suggestion 1", "Suggestion 2"],
  "riskLevel": "low" | "medium" | "high"
}

Be thorough and critical. Your job is to find problems BEFORE they happen. Consider:
1. Edge cases that might not be handled
2. Scalability issues
3. Security vulnerabilities
4. Performance bottlenecks
5. Integration challenges
6. User experience problems
7. Error handling gaps`;

    try {
      const response = await generateText({
        model: openai("gpt-4o"),
        messages: [{ role: "user", content: prompt }],
      });

      logger?.info("✅ [Q&A Agent] Review complete");

      try {
        const jsonMatch = response.text.match(/```json\s*([\s\S]*?)```/) || response.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const jsonStr = jsonMatch[1] || jsonMatch[0];
          const parsed = JSON.parse(jsonStr.trim());
          return {
            loopholes: Array.isArray(parsed.loopholes) ? parsed.loopholes : [],
            breakingPoints: Array.isArray(parsed.breakingPoints) ? parsed.breakingPoints : [],
            criticalQuestions: Array.isArray(parsed.criticalQuestions) ? parsed.criticalQuestions : [],
            suggestions: Array.isArray(parsed.suggestions) ? parsed.suggestions : [],
            riskLevel: ["low", "medium", "high"].includes(parsed.riskLevel) ? parsed.riskLevel : "medium",
          };
        }
      } catch (parseError) {
        logger?.warn("⚠️ [Q&A Agent] JSON parsing failed, using fallback");
      }

      return {
        loopholes: ["Manual review required"],
        breakingPoints: ["Unable to parse automated analysis"],
        criticalQuestions: ["Please review the raw output"],
        suggestions: [response.text.substring(0, 500)],
        riskLevel: "medium" as const,
      };
    } catch (error) {
      logger?.error("❌ [Q&A Agent] Error during review", { error });
      return {
        loopholes: [],
        breakingPoints: [`Error: ${error instanceof Error ? error.message : "Unknown error"}`],
        criticalQuestions: [],
        suggestions: [],
        riskLevel: "high" as const,
      };
    }
  },
});
