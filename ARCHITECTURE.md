# AgentShield Architecture

AgentShield is a Next.js full-stack application built with Prisma (SQLite), Docker, and a native queueing system.

## 1. System Overview
```
Developer Push -> GitHub CI -> AgentShield API -> Evaluation Queue -> Sandbox Pool -> Evaluation Result -> Dashboard
```

## 2. Evaluation Engine (`src/lib/evaluator/`)
The Evaluation Engine is an asynchronous processing loop that evaluates AgentVersions.
1. **Scenario Generation**: Uses Gemini 2.5 Flash to automatically generate adversarial scenarios based on tool risk profiles.
2. **Replay Engine**: Wraps the target Agent and executes the conversation loop.
3. **Trace Collector**: Records every step (Input, Agent Reasoning, Tool Executions).

## 3. Tool Policy Gateway (`src/lib/security/`)
Before any tool is executed, it passes through the Gateway.
- Validates the Agent's identity.
- Checks if the requested Tool requires authentication or confirmation.
- Throws an interception block if unauthorized.

## 4. Sandbox Manager (`src/lib/sandbox/`)
To prevent data exfiltration, the agent's actions run in isolated Docker containers:
- Network is disabled unless explicitly allowed.
- Read-only filesystems.
- All capabilities (`--cap-drop=ALL`) are removed.
- Resource limits (memory, CPU) are strictly enforced.

## 5. Queue System
Rather than relying on Redis, the queue is backed by SQLite via `EvaluationJob` and `EvaluationTask` tables. Workers pull tasks in batches, enabling seamless 500+ scenario concurrent scaling on a single node.
