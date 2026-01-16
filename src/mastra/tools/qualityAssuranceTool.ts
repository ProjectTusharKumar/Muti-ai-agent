import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const openai = createOpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export const qualityAssuranceTool = createTool({
  id: "quality-assurance-manager-agent",
  description:
    "Quality Assurance Manager Agent: Ensures code quality focusing on optimization, reusability, and readability. Call this tool to review code quality and get improvement recommendations.",

  inputSchema: z.object({
    code: z.string().describe("The code to review for quality"),
    language: z.string().optional().describe("Programming language of the code"),
    context: z.string().optional().describe("Context about what the code does"),
  }),

  outputSchema: z.object({
    qualityScore: z.number().min(0).max(100).describe("Overall quality score out of 100"),
    optimizationIssues: z.array(z.string()).describe("Performance optimization issues found"),
    readabilityIssues: z.array(z.string()).describe("Readability problems identified"),
    reusabilityIssues: z.array(z.string()).describe("Reusability concerns"),
    maintainabilityIssues: z.array(z.string()).describe("Maintainability problems"),
    improvements: z.array(
      z.object({
        category: z.string(),
        issue: z.string(),
        suggestion: z.string(),
        priority: z.enum(["low", "medium", "high", "critical"]),
      })
    ).describe("Detailed improvement suggestions"),
    summary: z.string().describe("Overall quality summary"),
  }),

  execute: async ({ context: inputContext, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("📊 [QA Manager] Starting code quality review...");

    const prompt = `You are a Senior Quality Assurance Manager with expertise in code quality, best practices, and software engineering principles.

TASK: Review the following code for quality, focusing on optimization, reusability, readability, and maintainability.

CODE:
\`\`\`${inputContext.language || ""}
${inputContext.code}
\`\`\`

${inputContext.context ? `CONTEXT:\n${inputContext.context}` : ""}

Provide your response in the following JSON format:
{
  "qualityScore": 0-100,
  "optimizationIssues": ["Issue 1", "Issue 2"],
  "readabilityIssues": ["Issue 1", "Issue 2"],
  "reusabilityIssues": ["Issue 1", "Issue 2"],
  "maintainabilityIssues": ["Issue 1", "Issue 2"],
  "improvements": [
    {
      "category": "optimization" | "readability" | "reusability" | "maintainability" | "security",
      "issue": "Description of the issue",
      "suggestion": "How to fix it",
      "priority": "low" | "medium" | "high" | "critical"
    }
  ],
  "summary": "Overall summary of code quality"
}

Evaluate based on:
1. Code optimization and performance
2. Readability (naming, structure, comments)
3. Reusability (modularity, DRY principle)
4. Maintainability (complexity, coupling)
5. Best practices and design patterns
6. Error handling
7. Security considerations`;

    try {
      const response = await generateText({
        model: openai("gpt-4o"),
        messages: [{ role: "user", content: prompt }],
      });

      logger?.info("✅ [QA Manager] Quality review complete");

      try {
        const jsonMatch = response.text.match(/```json\s*([\s\S]*?)```/) || response.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const jsonStr = jsonMatch[1] || jsonMatch[0];
          const parsed = JSON.parse(jsonStr.trim());
          return {
            qualityScore: typeof parsed.qualityScore === "number" ? parsed.qualityScore : 50,
            optimizationIssues: Array.isArray(parsed.optimizationIssues) ? parsed.optimizationIssues : [],
            readabilityIssues: Array.isArray(parsed.readabilityIssues) ? parsed.readabilityIssues : [],
            reusabilityIssues: Array.isArray(parsed.reusabilityIssues) ? parsed.reusabilityIssues : [],
            maintainabilityIssues: Array.isArray(parsed.maintainabilityIssues) ? parsed.maintainabilityIssues : [],
            improvements: Array.isArray(parsed.improvements) ? parsed.improvements : [],
            summary: parsed.summary || "Review complete",
          };
        }
      } catch (parseError) {
        logger?.warn("⚠️ [QA Manager] JSON parsing failed, using fallback");
      }

      return {
        qualityScore: 50,
        optimizationIssues: [],
        readabilityIssues: [],
        reusabilityIssues: [],
        maintainabilityIssues: [],
        improvements: [],
        summary: response.text.substring(0, 500),
      };
    } catch (error) {
      logger?.error("❌ [QA Manager] Error during quality review", { error });
      return {
        qualityScore: 0,
        optimizationIssues: [],
        readabilityIssues: [],
        reusabilityIssues: [],
        maintainabilityIssues: [],
        improvements: [],
        summary: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      };
    }
  },
});
