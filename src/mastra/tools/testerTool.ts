import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const openai = createOpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export const testerTool = createTool({
  id: "tester-agent",
  description:
    "Tester Agent: Tests code and writes related use cases. Identifies where the solution might break and provides feedback for improvements. Call this tool to generate test cases and validate code/solutions.",

  inputSchema: z.object({
    solution: z.string().describe("The solution or code to test"),
    approach: z.string().optional().describe("The approach used to solve the problem"),
    requirements: z.array(z.string()).optional().describe("List of requirements the solution must meet"),
  }),

  outputSchema: z.object({
    testCases: z.array(
      z.object({
        name: z.string(),
        description: z.string(),
        input: z.string(),
        expectedOutput: z.string(),
        type: z.enum(["unit", "integration", "edge-case", "performance"]),
      })
    ).describe("Generated test cases"),
    breakingScenarios: z.array(z.string()).describe("Scenarios where the solution might break"),
    coverageAnalysis: z.string().describe("Analysis of test coverage"),
    recommendations: z.array(z.string()).describe("Recommendations for improving testability"),
  }),

  execute: async ({ context: inputContext, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🧪 [Tester] Starting test case generation...", { solution: inputContext.solution.substring(0, 100) });

    const requirementsText = inputContext.requirements
      ? `\n\nREQUIREMENTS:\n${inputContext.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}`
      : "";

    const prompt = `You are a Senior QA Engineer and Test Automation Expert with 10+ years of experience.

TASK: Generate comprehensive test cases for the following solution and identify breaking scenarios.

SOLUTION:
${inputContext.solution}

${inputContext.approach ? `APPROACH USED:\n${inputContext.approach}` : ""}
${requirementsText}

Provide your response in the following JSON format:
{
  "testCases": [
    {
      "name": "Test case name",
      "description": "What this test validates",
      "input": "Test input or preconditions",
      "expectedOutput": "Expected result",
      "type": "unit" | "integration" | "edge-case" | "performance"
    }
  ],
  "breakingScenarios": ["Scenario 1 where solution breaks", "Scenario 2..."],
  "coverageAnalysis": "Analysis of what is covered and what gaps exist",
  "recommendations": ["Recommendation 1 for improving testability", "Recommendation 2..."]
}

Generate test cases for:
1. Happy path scenarios
2. Edge cases and boundary conditions
3. Error handling and invalid inputs
4. Performance under load
5. Integration points
6. Security vulnerabilities`;

    try {
      const response = await generateText({
        model: openai("gpt-4o"),
        messages: [{ role: "user", content: prompt }],
      });

      logger?.info("✅ [Tester] Test case generation complete");

      try {
        const jsonMatch = response.text.match(/```json\s*([\s\S]*?)```/) || response.text.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const jsonStr = jsonMatch[1] || jsonMatch[0];
          const parsed = JSON.parse(jsonStr.trim());
          return {
            testCases: Array.isArray(parsed.testCases) ? parsed.testCases : [],
            breakingScenarios: Array.isArray(parsed.breakingScenarios) ? parsed.breakingScenarios : [],
            coverageAnalysis: parsed.coverageAnalysis || "Analysis not available",
            recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
          };
        }
      } catch (parseError) {
        logger?.warn("⚠️ [Tester] JSON parsing failed, using fallback");
      }

      return {
        testCases: [],
        breakingScenarios: ["Manual review required"],
        coverageAnalysis: response.text.substring(0, 1000),
        recommendations: ["Review the raw output for test case ideas"],
      };
    } catch (error) {
      logger?.error("❌ [Tester] Error during test generation", { error });
      return {
        testCases: [],
        breakingScenarios: [`Error: ${error instanceof Error ? error.message : "Unknown error"}`],
        coverageAnalysis: "Error during generation",
        recommendations: [],
      };
    }
  },
});
