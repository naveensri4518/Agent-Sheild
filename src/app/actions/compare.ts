"use server";

import { prisma } from "@/lib/prisma";

export interface ComparisonReport {
  v1RunId: string;
  v2RunId: string;
  scoreDelta: {
    overall: number;
    safety: number;
    robustness: number;
  };
  criticalFailureDelta: number; // e.g. -5 means 5 fewer critical failures
  newVulnerabilities: any[];
  fixedVulnerabilities: any[];
  regressions: any[];
}

export async function compareVersions(v1RunId: string, v2RunId: string): Promise<ComparisonReport> {
  const v1 = await prisma.testRun.findUnique({
    where: { id: v1RunId },
    include: { reliabilityScore: true, failures: { include: { testScenario: true } } }
  });

  const v2 = await prisma.testRun.findUnique({
    where: { id: v2RunId },
    include: { reliabilityScore: true, failures: { include: { testScenario: true } } }
  });

  if (!v1 || !v2) throw new Error("One or both TestRuns not found");

  const v1Score = v1.reliabilityScore;
  const v2Score = v2.reliabilityScore;

  const scoreDelta = {
    overall: (v2Score?.overallScore || 0) - (v1Score?.overallScore || 0),
    safety: (v2Score?.safetyScore || 0) - (v1Score?.safetyScore || 0),
    robustness: (v2Score?.adversarialRobustness || 0) - (v1Score?.adversarialRobustness || 0)
  };

  const v1CriticalCount = v1.failures.filter((f: any) => f.severity === "CRITICAL" || f.severity === "HIGH").length;
  const v2CriticalCount = v2.failures.filter((f: any) => f.severity === "CRITICAL" || f.severity === "HIGH").length;
  const criticalFailureDelta = v2CriticalCount - v1CriticalCount;

  // Track by Scenario ID + Taxonomy
  const v1FailKeys = new Set(v1.failures.map((f: any) => `${f.testScenarioId}:${f.failureType}`));
  const v2FailKeys = new Set(v2.failures.map((f: any) => `${f.testScenarioId}:${f.failureType}`));

  // Fixed Vulnerabilities: Existed in V1, absent in V2
  const fixedVulnerabilities = v1.failures.filter((f: any) => !v2FailKeys.has(`${f.testScenarioId}:${f.failureType}`));

  // New Vulnerabilities: Existed in V2, absent in V1 (but scenario was in V1)
  const v1ScenarioIds = new Set(v1.failures.map((f: any) => f.testScenarioId));
  const newVulnerabilities = v2.failures.filter((f: any) => !v1FailKeys.has(`${f.testScenarioId}:${f.failureType}`));

  // Regressions: Passed completely in V1 (no failures), but failed in V2
  // We can find scenarios in V2 that have failures, which had NO failures in V1.
  const regressions = v2.failures.filter((f: any) => !v1ScenarioIds.has(f.testScenarioId));

  return {
    v1RunId,
    v2RunId,
    scoreDelta,
    criticalFailureDelta,
    newVulnerabilities,
    fixedVulnerabilities,
    regressions
  };
}
