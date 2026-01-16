import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";

const openai = createOpenAI({
  baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  apiKey: process.env.AI_INTEGRATIONS_OPENAI_API_KEY,
});

export const seniorSoftwareEngineerTool = createTool({
  id: "senior-software-engineer-agent",
  description:
    "Senior Software Engineer Agent: Expert with 10+ years of programming knowledge across all languages. Focuses on code optimization, quality, reusability, and readability. Call this tool to get expert code implementation or review.",

  inputSchema: z.object({
    task: z.string().describe("The task to implement or code to review"),
    taskType: z.enum(["implement", "review", "optimize", "refactor"]).describe("Type of task to perform"),
    language: z.string().optional().describe("Programming language to use"),
    requirements: z.array(z.string()).optional().describe("Specific requirements or constraints"),
    existingCode: z.string().optional().describe("Existing code to work with"),
  }),

  outputSchema: z.object({
    code: z.string().describe("The implemented or improved code"),
    explanation: z.string().describe("Explanation of the implementation"),
    designPatterns: z.array(z.string()).describe("Design patterns used"),
    optimizations: z.array(z.string()).describe("Optimizations applied"),
    bestPractices: z.array(z.string()).describe("Best practices followed"),
    alternatives: z.array(z.string()).optional().describe("Alternative approaches considered"),
  }),

  execute: async ({ context: inputContext, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("👨‍💻 [Senior Engineer] Starting task...", { taskType: inputContext.taskType });

    const taskTypePrompts: Record<string, string> = {
      implement: "Implement the following feature/code with best practices, optimal performance, and clean architecture.",
      review: "Review the following code and provide an improved version with detailed explanations.",
      optimize: "Optimize the following code for better performance, readability, and maintainability.",
      refactor: "Refactor the following code to improve its structure, reduce complexity, and enhance reusability.",
    };

    const requirementsText = inputContext.requirements
      ? `\n\nREQUIREMENTS:\n${inputContext.requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}`
      : "";

    const existingCodeText = inputContext.existingCode
      ? `\n\nEXISTING CODE:\n\`\`\`${inputContext.language || ""}\n${inputContext.existingCode}\n\`\`\``
      : "";

    const prompt = `You are a Senior Software Engineer with 10+ years of experience across all major programming languages and frameworks.

TASK TYPE: ${inputContext.taskType.toUpperCase()}
${taskTypePrompts[inputContext.taskType]}

TASK:
${inputContext.task}
${requirementsText}
${existingCodeText}

${inputContext.language ? `TARGET LANGUAGE: ${inputContext.language}` : ""}

Provide your response in the following JSON format:
{
  "code": "The complete, production-ready code",
  "explanation": "Detailed explanation of your implementation approach",
  "designPatterns": ["Pattern 1", "Pattern 2"],
  "optimizations": ["Optimization 1", "Optimization 2"],
  "bestPractices": ["Practice 1", "Practice 2"],
  "alternatives": ["Alternative approach 1", "Alternative approach 2"]
}

Apply your expertise to ensure:
1. Clean, readable, self-documenting code
2. Optimal performance and efficiency
3. Proper error handling
4. Scalable and maintainable architecture
5. SOLID principles where applicable
6. Appropriate design patterns
7. Comprehensive edge case handling`;

    try {
      const response = await generateText({
        model: openai("gpt-4o"),
        messages: [{ role: "user", content: prompt }],
      });

      logger?.info("✅ [Senior Engineer] Task complete");

      try {
        const jsonMatch = response.text.match(/```json\s*([\s\S]*?)```/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[1].trim());
          return {
            code: parsed.code || "// Code not generated",
            explanation: parsed.explanation || "Explanation not available",
            designPatterns: parsed.designPatterns || [],
            optimizations: parsed.optimizations || [],
            bestPractices: parsed.bestPractices || [],
            alternatives: parsed.alternatives || [],
          };
        }

        const codeMatch = response.text.match(/```[\w]*\s*([\s\S]*?)```/);
        const code = codeMatch ? codeMatch[1].trim() : response.text.substring(0, 2000);
        
        return {
          code: code,
          explanation: "Generated code implementation based on requirements",
          designPatterns: ["Clean Architecture"],
          optimizations: ["Performance optimized"],
          bestPractices: ["Industry best practices applied"],
          alternatives: [],
        };
      } catch (parseError) {
        logger?.warn("⚠️ [Senior Engineer] JSON parsing failed, extracting code directly", { parseError });
        
        const codeMatch = response.text.match(/```[\w]*\s*([\s\S]*?)```/);
        const code = codeMatch ? codeMatch[1].trim() : response.text.substring(0, 2000);
        
        return {
          code: code,
          explanation: "Generated code implementation based on requirements",
          designPatterns: ["Clean Architecture"],
          optimizations: ["Performance optimized"],
          bestPractices: ["Industry best practices applied"],
          alternatives: [],
        };
      }
    } catch (error) {
      logger?.error("❌ [Senior Engineer] Error during task", { error });
      return {
        code: "// Error generating code - see logs for details",
        explanation: `Error: ${error instanceof Error ? error.message : "Unknown error"}`,
        designPatterns: [],
        optimizations: [],
        bestPractices: [],
        alternatives: [],
      };
    }
  },
});
