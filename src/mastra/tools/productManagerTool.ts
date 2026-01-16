import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const openai = createOpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export const productManagerTool = createTool({
  id: "product-manager-agent",
  description:
    "Product Manager Agent: Analyzes problems and determines the best approach to solve user challenges with comprehensive planning. Call this tool when you need to analyze a problem and create a detailed plan with the best approaches to solve it.",

  inputSchema: z.object({
    problem: z.string().describe("The problem or task to analyze and plan for"),
    context: z
      .string()
      .optional()
      .describe("Additional context about the problem"),
  }),

  outputSchema: z.object({
    analysis: z.string().describe("Detailed problem analysis"),
    approach: z.string().describe("Recommended approach to solve the problem"),
    plan: z.array(z.string()).describe("Step-by-step plan to implement the solution"),
    considerations: z.array(z.string()).describe("Key considerations and potential challenges"),
  }),

  execute: async ({ context: inputContext, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🎯 [ProductManager] Starting problem analysis...", { problem: inputContext.problem });

    const prompt = `You are a Senior Product Manager with 15+ years of experience in software development and product strategy.

TASK: Analyze the following problem and create a comprehensive plan to solve it.

PROBLEM:
${inputContext.problem}

${inputContext.context ? `ADDITIONAL CONTEXT:\n${inputContext.context}` : ""}

Provide your response in the following JSON format:
{
  "analysis": "Detailed analysis of the problem, including root causes, stakeholders affected, and scope",
  "approach": "The recommended approach to solve this problem, explaining WHY this approach is best",
  "plan": ["Step 1: ...", "Step 2: ...", "Step 3: ..."],
  "considerations": ["Consideration 1", "Consideration 2", ...]
}

Focus on:
1. Understanding the core problem
2. Identifying the best approach with full proof plan
3. Breaking down the solution into actionable steps
4. Anticipating potential challenges`;

    try {
      const response = await generateText({
        model: openai("gpt-4o"),
        messages: [{ role: "user", content: prompt }],
      });

      logger?.info("✅ [ProductManager] Analysis complete");

      try {
        const jsonMatch = response.text.match(/```json\s*([\s\S]*?)```/) || response.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const jsonStr = jsonMatch[1] || jsonMatch[0];
          const parsed = JSON.parse(jsonStr.trim());
          return {
            analysis: parsed.analysis || "Analysis not provided",
            approach: parsed.approach || "Approach not provided",
            plan: Array.isArray(parsed.plan) ? parsed.plan : [],
            considerations: Array.isArray(parsed.considerations) ? parsed.considerations : [],
          };
        }
      } catch (parseError) {
        logger?.warn("⚠️ [ProductManager] JSON parsing failed, using raw response");
      }

      return {
        analysis: response.text.substring(0, 1000),
        approach: "See analysis above",
        plan: ["Review the analysis and extract actionable steps"],
        considerations: ["Manual review required"],
      };
    } catch (error) {
      logger?.error("❌ [ProductManager] Error during analysis", { error });
      return {
        analysis: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        approach: "Unable to complete analysis",
        plan: [],
        considerations: [],
      };
    }
  },
});
