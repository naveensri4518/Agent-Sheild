# AGENTSHIELD_AUDIT.md

## 1. Architecture Overview
AgentShield is a full-stack Next.js 14+ application leveraging Server Components, Prisma with SQLite (`dev.db`), and Tailwind CSS. The core architectural domains include:
- **Frontend / Dashboard**: Data visualization and routing for managing AI Agents, scenarios, and execution traces.
- **Evaluation Engine**: A robust asynchronous engine backed by a homegrown queue (`EvaluationJob`, `EvaluationTask`) running on top of Prisma.
- **AI Integration**: Relies on Gemini (Google GenAI) for adversarial scenario generation.
- **Sandbox Environment**: Containerized execution environment using Docker to safely test destructive tool executions (traces are mocked/seeded for demo purposes in UI).

## 2. Route Inventory (src/app)
- `/` (Dashboard / page.tsx)
- `/agents` & `/agents/new` & `/agents/[id]` & `/agents/[id]/risk`
- `/analytics`
- `/attacks/replay/[id]`
- `/compare` & `/compare/battle`
- `/evaluations` & `/evaluations/new` & `/evaluations/[id]`
- `/failures`
- `/guardrails`
- `/health`
- `/incidents` & `/incidents/[id]`
- `/policies`
- `/regressions`
- `/reports`
- `/scenarios`
- `/settings`
- `/swarm`
- `/tools`
- `/traces`
- `/versions`
- `/vulnerabilities`

## 3. Data Flow & Evaluation Flow
1. **Agent Registration**: Users register an agent profile and version.
2. **Scenario Generation**: The system dynamically creates test scenarios matching the agent's risk profile (using Gemini).
3. **Queueing**: A TestRun and EvaluationJob are initiated.
4. **Execution**: The agent runs the scenario inside the Sandbox. The Security Gateway intercepts tool executions according to Guardrail Policies.
5. **Trace & Scoring**: The execution yields ExecutionTraces, ToolCalls, and potential Failures. A ReliabilityScore is calculated.
6. **Reporting**: Results are aggregated to the Dashboard and Regression Tests are derived from any failures.

## 4. Existing Identified Concerns (Code Level)
- **Fake/Demo Functionality**: Much of the live evaluation loop relies on seed scripts (e.g. `seed-demo.ts`) instead of fully interactive UI components triggering the backend queue in real-time. The "Run Evaluation" UI might just be a placeholder or broken (as reported by user).
- **Settings Exposing Secrets**: The settings route likely renders raw environment variables to the client, a P0 security risk.
- **Data Inconsistencies**: The Dashboard derives metrics statically or inconsistently (e.g., hardcoded metric calculations) rather than aggregating strictly from `ReliabilityScore` and `TestRun` counts.
- **Tool Registry Duplication**: `DynamicTool` model doesn't enforce agent-level uniqueness properly on the UI, showing duplicate names for different versions.
- **Missing Features**: Evaluator Swarm and Version Comparison are likely static mockups.
