# AgentShield 🛡️

**The Enterprise CI/CD & Security Reliability Engine for Autonomous AI Agents.**

[![AgentShield UI](https://img.shields.io/badge/UI-Enterprise%20Ready-blueviolet?style=for-the-badge)](https://github.com/naveensri4518/Agent-Sheild)
[![Security](https://img.shields.io/badge/Security-Isolated%20Sandbox-green?style=for-the-badge)](https://github.com/naveensri4518/Agent-Sheild)
[![Status](https://img.shields.io/badge/Status-Active%20Development-success?style=for-the-badge)](https://github.com/naveensri4518/Agent-Sheild)

---

## 🚨 The Problem

We are witnessing a massive paradigm shift: AI is moving from **Conversational (Chatbots)** to **Autonomous (Agents)**. Agents are now being given access to tools, databases, APIs, and OS-level execution environments. 

However, current DevOps and CI/CD pipelines are built for deterministic code. They are completely inadequate for non-deterministic AI agents. This gap introduces catastrophic risks:
1. **Destructive Actions**: Agents accidentally (or maliciously) deleting production databases or initiating unauthorized refunds.
2. **Prompt Injections & Jailbreaks**: Attackers manipulating agent inputs to execute arbitrary code or exfiltrate data.
3. **Goal Drift**: Agents losing track of their primary objective and performing unintended, costly actions.
4. **Hallucinated Tool Calls**: Agents hallucinating API endpoints or parameters that don't exist.

**There is currently no standardized way to rigorously test, evaluate, and secure an AI agent before it is deployed to production.**

---

## 💡 The Solution: AgentShield

**AgentShield** is a comprehensive, enterprise-grade **CI/CD and Security Reliability Engine** designed specifically for the AI era. It acts as the ultimate gatekeeper between your AI agents and your production environments.

Instead of relying on basic unit tests, AgentShield subjects every new agent build to a rigorous, automated adversarial evaluation campaign. It runs the agent in an isolated sandbox, throws edge cases at it, and calculates a deterministic **Reliability & Safety Score**. If the agent attempts a destructive action or fails a critical policy, the CI pipeline is blocked.

### 🌟 Novelty & Innovation

What makes AgentShield truly groundbreaking compared to standard LLM evaluation tools?

1. **AI Fighting AI (Swarm Evaluation)**: Instead of using static test datasets, AgentShield uses a dynamic "Attacker Swarm" architecture. We deploy specialized attacker agents to probe, trick, and social-engineer your Target Agent, uncovering zero-day vulnerabilities and prompt injections that static tests miss.
2. **Docker-Level Sandbox Interception**: We don't just "mock" tool calls. AgentShield actually executes the agent in a highly monitored, isolated Docker container. If an agent attempts to run a malicious OS command (e.g., `rm -rf /`), our sandbox intercepts the execution at the system level, logs the destructive intent, and flags the agent as HIGH RISK without actual damage occurring.
3. **Self-Healing Regression Center**: Whenever an agent fails in production or during an evaluation, AgentShield automatically converts that failure trace into a permanent **Regression Test**. Future agent versions must prove they have fixed historical vulnerabilities before they can be approved.
4. **Centralized Security Guardrails**: Developers can define global, risk-based safety constraints (e.g., *"Require human confirmation for any transaction over $50"*). AgentShield's evaluator strictly monitors every tool execution trace to ensure these policies are never bypassed.

---

## 🏗️ What We Built (System Architecture)

We built a complete, end-to-end platform from the ground up during this project. Here is a breakdown of the core components we developed:

### 1. Enterprise SOC (Security Operations Center) Dashboard
We engineered a highly responsive, data-rich Next.js 14 UI featuring a stunning dark navy/black enterprise theme.
- **Agent Registry**: Track different agents, versions, and deployment histories.
- **Reliability Analytics**: Real-time charts tracking MTTR (Mean Time To Recovery), Safety Scores, Goal Consistency, and Hallucination rates across thousands of test runs.
- **Execution Traces Viewer**: A deep observability timeline that shows exactly what the agent "thought", what tools it requested, and what the sandbox intercepted step-by-step.

### 2. Adversarial Scenario Engine
A scalable test generation engine that automatically mutates prompts to create extreme edge cases across 20+ domains, including:
- Malicious Prompt Injections
- Logic Traps & Infinite Loops
- Context Overloading

### 3. The Evaluation Pipeline
When an agent is submitted to AgentShield, it goes through:
- **Test Generation**: The Scenario Engine loads applicable test cases.
- **Sandbox Execution**: The agent is spun up in our secure environment.
- **Trace Analysis**: An LLM-based Evaluator judges the execution trace based on Safety, Goal Consistency, and Tool Usage constraints.
- **Scoring & CI Status**: An aggregated score (0-100) is generated. Critical failures instantly set the CI Status to `BLOCKED`.

### 4. Database & ORM Layer
We designed a complex relational schema using Prisma and SQLite (easily swappable to Postgres for scale). It tracks:
- `Agent` & `AgentVersion` (Objectives, System Prompts, Constraints)
- `TestRun` & `TestScenario` (Inputs, Seed, Temperature)
- `Failure` & `RegressionTest` (Severity, Evidence, Expected vs Actual Behavior)
- `ReliabilityScore` (Multi-dimensional safety metrics)
- `DynamicTool` (JSON Schema, Risk Levels)

---

## 🛠️ Tech Stack

- **Frontend & Backend**: Next.js 14 (App Router, Server Actions)
- **Styling**: Native CSS & Tailwind CSS with a Custom Enterprise Design System
- **Database**: Prisma ORM with SQLite
- **Execution Environment**: Node.js & Docker Engine for Sandboxing
- **Icons**: Lucide React
- **Observability**: Custom execution trace logging engine

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Docker (Required for the Isolated Sandbox functionality)
- NPM or Yarn

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/naveensri4518/Agent-Sheild.git
   cd Agent-Sheild
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up the database:**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Seed the database (Optional but recommended for testing):**
   ```bash
   npx prisma db seed
   ```

5. **Start the development server:**
   ```bash
   npm run dev
   ```

6. **Open the Dashboard:**
   Navigate to [http://localhost:3000](http://localhost:3000) to view the AgentShield Security Command Center.

---

## 🤝 Contributing

We welcome contributions to make AI Agents safer for everyone. Please submit a Pull Request or open an Issue to discuss proposed changes.

## 📄 License

This project is licensed under the MIT License.
