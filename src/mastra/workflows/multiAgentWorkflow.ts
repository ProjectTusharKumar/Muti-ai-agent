import { createStep, createWorkflow } from "../inngest";
import { z } from "zod";
import { managerAgent } from "../agents/managerAgent";

const processWithMultiAgentTeam = createStep({
  id: "process-with-multi-agent-team",
  description:
    "Processes a problem through the multi-agent team: Manager coordinates Product Manager, Q&A, Tester, QA Manager, and Senior Software Engineer to deliver comprehensive solutions",

  inputSchema: z.object({}),

  outputSchema: z.object({
    result: z.string().describe("The comprehensive result from the multi-agent team"),
    status: z.string().describe("Status of the multi-agent processing"),
  }),

  execute: async ({ mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("🚀 [MultiAgentWorkflow] Starting multi-agent team processing...");

    const sampleProblem = `
PROBLEM: Design and implement a user authentication system for a web application.

REQUIREMENTS:
1. Support email/password login
2. Implement password hashing with bcrypt
3. Generate JWT tokens for session management
4. Handle password reset functionality
5. Rate limit login attempts to prevent brute force attacks
6. Log all authentication events for security auditing

Please analyze this problem, create a plan, identify potential issues, implement a solution, generate test cases, and review code quality.
`;

    try {
      logger?.info("📝 [MultiAgentWorkflow] Sending problem to Manager Agent for coordination...");

      const response = await managerAgent.generateLegacy(
        [
          {
            role: "user",
            content: `You are coordinating your team of 5 specialized agents to solve this problem. Use ALL your tools (Product Manager, Q&A, Tester, Quality Assurance Manager, Senior Software Engineer) to provide a comprehensive solution.

${sampleProblem}

Orchestrate your team through all phases:
1. Planning (Product Manager) - Call productManagerTool first
2. Risk Review (Q&A) - Call qaTool to review the approach
3. Implementation (Senior Engineer) - Call seniorSoftwareEngineerTool
4. Testing (Tester) - Call testerTool to generate test cases
5. Quality Review (QA Manager) - Call qualityAssuranceTool

You MUST call each tool in sequence. After calling all tools, provide a final consolidated report with insights from all agents.`,
          },
        ],
        {
          maxSteps: 10,
        }
      );

      logger?.info("✅ [MultiAgentWorkflow] Multi-agent team processing complete");

      return {
        result: response.text,
        status: "success",
      };
    } catch (error) {
      logger?.error("❌ [MultiAgentWorkflow] Error during processing", {
        error: error instanceof Error ? error.message : String(error),
      });

      return {
        result: `Error: ${error instanceof Error ? error.message : String(error)}`,
        status: "error",
      };
    }
  },
});

const formatOutput = createStep({
  id: "format-output",
  description: "Formats the multi-agent team output into a structured report",

  inputSchema: z.object({
    result: z.string(),
    status: z.string(),
  }),

  outputSchema: z.object({
    report: z.string().describe("Formatted final report"),
    executedAt: z.string().describe("Timestamp of execution"),
    success: z.boolean().describe("Whether the workflow completed successfully"),
  }),

  execute: async ({ inputData, mastra }) => {
    const logger = mastra?.getLogger();
    logger?.info("📤 [MultiAgentWorkflow] Formatting final output...");

    const formattedReport = `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🤖 MULTI-AGENT TEAM REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📅 Executed at: ${new Date().toISOString()}
📊 Status: ${inputData.status.toUpperCase()}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📋 CONSOLIDATED TEAM ANALYSIS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

${inputData.result}

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
🏁 END OF REPORT
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;

    logger?.info(formattedReport);
    logger?.info("✅ [MultiAgentWorkflow] Report formatted and logged");

    return {
      report: formattedReport,
      executedAt: new Date().toISOString(),
      success: inputData.status === "success",
    };
  },
});

export const multiAgentWorkflow = createWorkflow({
  id: "multi-agent-workflow",

  inputSchema: z.object({}) as any,

  outputSchema: z.object({
    report: z.string(),
    executedAt: z.string(),
    success: z.boolean(),
  }),
})
  .then(processWithMultiAgentTeam as any)
  .then(formatOutput as any)
  .commit();
