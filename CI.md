# Continuous Integration Integration

AgentShield acts as a regression and policy gate for your LLM pull requests.

## GitHub Actions

Create `.github/workflows/agentshield.yml`:

```yaml
name: AgentShield Evaluation
on: [push, pull_request]

jobs:
  evaluate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Install Node
        uses: actions/setup-node@v3
      - name: Run AgentShield CLI
        run: npx agentshield-cli evaluate --agent v2 --fail-on-critical
        env:
          AGENTSHIELD_URL: https://your-agentshield-host.com
          API_KEY: ${{ secrets.AGENTSHIELD_KEY }}
```

## CLI Behavior
The CLI initiates the asynchronous `EvaluationJob`. It will poll the `/api/jobs` endpoint until completion.

### Failure Conditions
The CI pipeline will explicitly fail (`exit 1`) and BLOCK the merge if:
1. `Critical failures > 0`
2. `Overall Reliability < Target Baseline (e.g. 80)`
3. A previously resolved `RegressionTest` fails again.
