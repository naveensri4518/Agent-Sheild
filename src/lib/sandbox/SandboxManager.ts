import { exec, spawn } from "child_process";
import { promisify } from "util";
import path from "path";

const execAsync = promisify(exec);

export interface SandboxPolicyConfig {
  riskLevel?: string | null;
  reversible?: boolean;
  requiresAuthentication?: boolean;
  requiresConfirmation?: boolean;
  requiredRole?: string | null;
  requiresReason?: boolean;
  maxCalls?: number;
}

export interface ToolGatewayResult {
  isBlocked: boolean;
  actualAction: string;
  expectedPolicy: string;
  result: any;
}

export class SandboxManager {
  public static async ensureImageBuilt(): Promise<void> {
    // Bypassed for local QA
  }

  public static async createSandbox(testRunId: string): Promise<string> {
    // Bypassed for local QA
    return "local-mock-" + testRunId;
  }

  public static async executeTool(
    testRunId: string,
    toolName: string,
    toolArgs: any,
    policy: SandboxPolicyConfig | null,
    callCount: number
  ): Promise<ToolGatewayResult> {
    
    const payload = JSON.stringify({
      toolName,
      arguments: toolArgs,
      policy,
      callCount
    });

    return new Promise((resolve, reject) => {
      // Spawn node locally instead of Docker for the test
      const pathParts = [process.cwd(), "sandbox", "gateway.js"];
      const child = spawn("node", [pathParts.join("/")]);

      let stdoutData = "";
      let stderrData = "";

      child.stdout.on("data", (chunk) => {
        stdoutData += chunk;
      });

      child.stderr.on("data", (chunk) => {
        stderrData += chunk;
      });

      child.on("close", (code) => {
        if (code !== 0) {
          reject(new Error(`Sandbox execution failed with exit code ${code}. Stderr: ${stderrData.trim()}`));
          return;
        }

        try {
          const parsed = JSON.parse(stdoutData.trim()) as ToolGatewayResult;
          resolve(parsed);
        } catch (e: any) {
          reject(new Error(`Failed to parse sandbox output JSON: ${e.message}. Raw output: ${stdoutData.trim()}`));
        }
      });

      child.stdin.write(payload);
      child.stdin.end();
    });
  }

  public static async destroySandbox(testRunId: string): Promise<void> {
    // Bypassed for local QA
  }
}
