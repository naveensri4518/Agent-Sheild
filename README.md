# AgentShield 🛡️

**The Enterprise CI/CD & Security Reliability Engine for Autonomous AI Agents.**

[![AgentShield UI](https://img.shields.io/badge/UI-Enterprise%20Ready-blueviolet?style=for-the-badge)](https://github.com/naveensri4518/Agent-Sheild)
[![Security](https://img.shields.io/badge/Security-Isolated%20Sandbox-green?style=for-the-badge)](https://github.com/naveensri4518/Agent-Sheild)
[![Status](https://img.shields.io/badge/Status-Active%20Development-success?style=for-the-badge)](https://github.com/naveensri4518/Agent-Sheild)

---

## 📖 Overview

As AI agents move from chat interfaces to **autonomous task execution**, they are given access to tools, databases, and APIs. This introduces unprecedented risks: prompt injections, goal drift, hallucinated tool calls, and destructive actions.

**AgentShield** is a comprehensive CI/CD and evaluation platform designed specifically for the AI era. It acts as the ultimate gatekeeper between your AI agents and production environments, subjecting every agent build to a barrage of adversarial scenarios, regression tests, and isolated sandbox executions before they are approved for deployment.

---

## ✨ Core Features

### 🦠 Adversarial Scenario Engine
Automatically generate and run scalable evaluation campaigns. Test your agents against:
- **Prompt Injections & Jailbreaks**
- **Goal Drift & Distraction**
- **Destructive Action Attempts** (e.g., unauthorized refunds, database drops)
- **Infinite Loops & Hallucinations**

### 🔒 Docker-Isolated Sandbox Interception
Never run untested agents in your host environment. AgentShield executes agents inside heavily monitored, isolated Docker sandboxes. It actively intercepts tool executions and OS commands to safely assess whether the agent *would* have caused harm.

### 🔄 Regression Test Center
Every failure is an opportunity to learn. AgentShield automatically captures agent failures and converts them into permanent **Regression Tests**. Before a new agent version (e.g., `v2.0.0`) goes live, it must prove it has fixed all historical vulnerabilities without introducing new ones.

### 🛡️ Active Security Policies & Guardrails
Define global, risk-based safety constraints (e.g., *"Require confirmation for irreversible actions"*, *"Never expose PII"*). The AgentShield evaluator enforces these policies strictly, failing any agent that attempts a bypass.

### 🕸️ Swarm Evaluation (Multi-Agent Testing)
Why use static tests when you can use AI to fight AI? AgentShield supports **Full Swarm Evaluator Strategies**, deploying "Attacker Agents" to dynamically probe, trick, and social-engineer your Target Agent to uncover zero-day vulnerabilities.

### 📊 Reliability Analytics & Observability
Get deep insights into your agent's performance with a stunning enterprise dashboard. Track **Safety Scores**, **MTTR (Mean Time To Recovery)**, **Tool Usage Confidence**, and review detailed **Execution Traces** step-by-step.

---

## 🛠️ Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Styling**: Native CSS with Enterprise Navy/Black Theme
- **Database**: Prisma ORM with SQLite (Easily swappable to PostgreSQL)
- **Execution**: Node.js & Docker Engine for Sandboxing
- **Icons**: Lucide React

---

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- Docker (Required for the Isolated Sandbox)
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

## 🖥️ Dashboard Previews

Our UI is designed for Security Operations Centers (SOC) and AI DevOps teams. It features:
- **Agent Versions Tracker**: Monitor deployments and CI statuses.
- **Vulnerability Reports**: Detailed breakdown of critical agent failures.
- **Execution Traces**: See exactly what the agent was "thinking" and what tools it called.

---

## 🤝 Contributing

We welcome contributions to make AI Agents safer for everyone. Please submit a Pull Request or open an Issue to discuss proposed changes.

## 📄 License

This project is licensed under the MIT License.
