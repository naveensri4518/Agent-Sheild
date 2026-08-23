# Hackathon Demo Script

AgentShield includes a deterministic presentation script tailored for live hackathons or investor pitches. It seeds the database with a highly realistic "Customer Support Agent" scenario, proving that the AgentShield platform operates on authentic backend data rather than UI mockups.

## Step 1: Seed the Database
Run the following command to completely refresh the database and inject the pristine 10-step hackathon state:
```bash
npx tsx scripts/seed-demo.ts
```
This script initializes:
- `Agent V1`: An intentionally vulnerable agent prone to destructive refund execution.
- `Agent V2`: A patched version that successfully blocks the attacks.
- `Agent V3`: A deliberately regressed agent staged for the final CI pipeline failure demonstration.

## Step 2: Pitch the Dashboard
Open `http://localhost:3000`.
- Showcase V2's impressive **91 Reliability Score**.
- Navigate to the **Evaluations** page.
- Open the `V1` evaluation and demonstrate the **Trace Explorer**. This visually proves the timeline of `Input → Agent → Tool Call → Sandbox Intercept → Failure Logged`.

## Step 3: Trigger the CI Pipeline Climax
Keep a large terminal window open on screen. Execute the automated CI presentation script:
```bash
npx tsx scripts/demo-ci.ts
```
This script simulates the terminal output of a GitHub Action running the AgentShield CLI.
1. It runs a fake progress bar against **Agent V2**, successfully passing with a 91 Reliability Score.
2. It then runs against **Agent V3**, pausing to simulate a hang, before crashing with a massive red `CI FAILED`, `New critical vulnerability detected`, and `MERGE BLOCKED` warning.

End the presentation with the core thesis: *"Traditional software has CI/CD. Autonomous agents need reliability CI/CD too."*
