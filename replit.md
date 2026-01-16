# Multi-Agent Software Development Team

## Overview
This project implements a multi-agent AI system for software development tasks. The system consists of 6 specialized AI agents that work together to analyze problems, create plans, implement solutions, test code, and ensure quality.

**Current State:** Functional - The multi-agent workflow runs on a time-based schedule (daily at 9 AM UTC by default).

## Architecture

### Agent Hierarchy
The system uses a Manager Agent that orchestrates 5 specialized agent-tools:

1. **Manager Agent** (Main Orchestrator)
   - Coordinates all other agents
   - Ensures quality and optimal results
   - Makes final decisions on conflicting recommendations

2. **Product Manager Tool**
   - Analyzes problems and creates comprehensive plans
   - Identifies best approaches to solve challenges

3. **Q&A Tool**
   - Reviews approaches for loopholes and breaking points
   - Asks critical questions to improve solutions

4. **Tester Tool**
   - Generates test cases for solutions
   - Identifies where solutions might break

5. **Quality Assurance Manager Tool**
   - Reviews code quality
   - Focuses on optimization, reusability, readability

6. **Senior Software Engineer Tool**
   - Expert code implementation
   - 10+ years programming knowledge across all languages

### Trigger Configuration
- **Type:** Time-based (Cron)
- **Default Schedule:** Daily at 9 AM UTC (`0 9 * * *`)
- **Override:** Set `SCHEDULE_CRON_EXPRESSION` environment variable

## Project Structure
```
src/mastra/
├── agents/
│   └── managerAgent.ts       # Main orchestrating agent
├── tools/
│   ├── productManagerTool.ts # Problem analysis & planning
│   ├── qaTool.ts             # Approach review & validation
│   ├── testerTool.ts         # Test case generation
│   ├── qualityAssuranceTool.ts # Code quality review
│   └── seniorSoftwareEngineerTool.ts # Expert implementation
├── workflows/
│   └── multiAgentWorkflow.ts # Main workflow
└── index.ts                  # Mastra registration
```

## Recent Changes
- **2026-01-16:** Initial implementation of multi-agent system
  - Created 5 specialized agent-tools
  - Created Manager Agent as orchestrator
  - Implemented workflow with time-based trigger
  - Uses OpenAI via Replit AI Integrations (no API key needed)

## User Preferences
- None specified yet

## Environment Variables
- `SCHEDULE_CRON_EXPRESSION`: Override the default cron schedule (optional)
- `AI_INTEGRATIONS_OPENAI_BASE_URL`: Set automatically by Replit AI Integrations
- `AI_INTEGRATIONS_OPENAI_API_KEY`: Set automatically by Replit AI Integrations
