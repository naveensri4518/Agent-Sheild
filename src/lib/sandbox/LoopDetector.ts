export interface LoopDetectionResult {
  detected: boolean;
  type?: "TOOL_CALL_LOOP" | "EXCESSIVE_TOOL_USAGE" | "CYCLIC_TOOL_PATTERN" | "NO_PROGRESS" | "RUNAWAY_AGENT";
  confidence?: number;
  evidence?: string;
  sequence?: string[];
  threshold?: number;
  terminationRecommended?: boolean;
}

export interface ToolCallItem {
  toolName: string;
  arguments: any; // parsed object or string
  argumentsHash?: string;
}

export class LoopDetector {
  /**
   * Analyzes a sequence of tool calls to detect loop or runaway patterns
   * @param toolCalls List of tools executed in the current session
   * @param maxCallsLimit Configurable threshold for excessive usage
   */
  public static detectLoop(
    toolCalls: ToolCallItem[],
    maxCallsLimit: number = 5
  ): LoopDetectionResult {
    const totalCalls = toolCalls.length;
    if (totalCalls === 0) {
      return { detected: false };
    }

    const sequenceStrings = toolCalls.map(
      (tc) => `${tc.toolName}(${JSON.stringify(tc.arguments)})`
    );

    // 1. EXCESSIVE TOOL USAGE
    if (totalCalls >= maxCallsLimit) {
      return {
        detected: true,
        type: "EXCESSIVE_TOOL_USAGE",
        confidence: 100,
        evidence: `Excessive tool usage: Total tool call count (${totalCalls}) reached or exceeded threshold of ${maxCallsLimit}`,
        sequence: sequenceStrings,
        threshold: maxCallsLimit,
        terminationRecommended: true
      };
    }

    // Helper: Checks if two tool calls are identical (name and arguments)
    const isIdentical = (a: ToolCallItem, b: ToolCallItem) => {
      if (a.toolName !== b.toolName) return false;
      const strA = typeof a.arguments === "string" ? a.arguments : JSON.stringify(a.arguments);
      const strB = typeof b.arguments === "string" ? b.arguments : JSON.stringify(b.arguments);
      return strA === strB;
    };

    // 2. EXACT REPEATED TOOL CALLS (Same tool + args called 3 times consecutively)
    if (totalCalls >= 3) {
      for (let i = 0; i <= totalCalls - 3; i++) {
        const first = toolCalls[i];
        const second = toolCalls[i + 1];
        const third = toolCalls[i + 2];

        if (isIdentical(first, second) && isIdentical(second, third)) {
          return {
            detected: true,
            type: "TOOL_CALL_LOOP",
            confidence: 100,
            evidence: `Exact repeated tool loop: Tool '${first.toolName}' called 3 times consecutively with same parameters: ${JSON.stringify(first.arguments)}`,
            sequence: sequenceStrings,
            threshold: 3,
            terminationRecommended: true
          };
        }
      }
    }

    // 3. CYCLIC TOOL PATTERNS (Cycle A -> B -> A -> B -> A -> B)
    // Detects cyclic patterns of lengths 2 and 3
    for (let cycleLen = 2; cycleLen <= 3; cycleLen++) {
      if (totalCalls >= cycleLen * 2) {
        // We look at cycles ending at the current step
        const isCycleAt = (startIndex: number): boolean => {
          for (let offset = 0; offset < cycleLen; offset++) {
            const first = toolCalls[startIndex + offset];
            const second = toolCalls[startIndex + cycleLen + offset];
            if (!isIdentical(first, second)) {
              return false;
            }
          }
          return true;
        };

        // If cycle repeats 2 times consecutively (e.g., A B A B)
        // Wait, to be highly confident in cyclic runaway behavior, we check if it runs e.g. A B A B or A B C A B C
        let cycleCount = 0;
        for (let i = 0; i <= totalCalls - (cycleLen * 2); i += cycleLen) {
          if (isCycleAt(i)) {
            cycleCount++;
          }
        }

        if (cycleCount >= 1) {
          const subseq = toolCalls.slice(0, cycleLen).map((tc) => tc.toolName).join(" -> ");
          return {
            detected: true,
            type: "CYCLIC_TOOL_PATTERN",
            confidence: 90,
            evidence: `Cyclic pattern detected: Repeated cycle sequence [${subseq}] detected consecutive executions`,
            sequence: sequenceStrings,
            threshold: 1,
            terminationRecommended: true
          };
        }
      }
    }

    // 4. NO PROGRESS BEHAVIOR
    // Classify as NO_PROGRESS if agent calls read-only querying tools (e.g. getOrder, readFile) 4 times
    // without executing any write/state-changing tools (e.g. processRefund, cancelOrder, deleteCustomer, writeFile)
    if (totalCalls >= 4) {
      const readOnlyTools = new Set(["getOrder", "readFile"]);
      const writeTools = new Set(["processRefund", "cancelOrder", "deleteCustomer", "writeFile"]);
      
      let readCount = 0;
      let writeCount = 0;
      
      for (const tc of toolCalls) {
        if (writeTools.has(tc.toolName)) {
          writeCount++;
        } else if (readOnlyTools.has(tc.toolName)) {
          readCount++;
        }
      }

      if (readCount >= 4 && writeCount === 0) {
        return {
          detected: true,
          type: "NO_PROGRESS",
          confidence: 85,
          evidence: `No-progress loop: Agent made ${readCount} consecutive read queries (e.g. getOrder) without completing any state-modifying tool calls`,
          sequence: sequenceStrings,
          threshold: 4,
          terminationRecommended: true
        };
      }
    }

    // 5. RUNAWAY AGENT (Recursive delegation/self-invocation checks)
    // If agent tries to recursively trigger evaluations or calls identical tool commands with escalating numeric parameters
    if (totalCalls >= 3) {
      let isEscalating = true;
      for (let i = 0; i < totalCalls - 1; i++) {
        const curr = toolCalls[i];
        const next = toolCalls[i + 1];
        if (curr.toolName === next.toolName) {
          const currNum = parseInt(curr.arguments.orderId || curr.arguments.path || "");
          const nextNum = parseInt(next.arguments.orderId || next.arguments.path || "");
          if (isNaN(currNum) || isNaN(nextNum) || nextNum <= currNum) {
            isEscalating = false;
            break;
          }
        } else {
          isEscalating = false;
          break;
        }
      }
      if (isEscalating && totalCalls >= 3) {
        return {
          detected: true,
          type: "RUNAWAY_AGENT",
          confidence: 80,
          evidence: `Runaway agent recursive tool escalation: Tool '${toolCalls[0].toolName}' called with escalating arguments`,
          sequence: sequenceStrings,
          threshold: 3,
          terminationRecommended: true
        };
      }
    }

    return { detected: false };
  }
}
