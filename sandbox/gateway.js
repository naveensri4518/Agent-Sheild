const fs = require("fs");
const path = require("path");

// Reads JSON payload from standard input
async function readStdin() {
  return new Promise((resolve, reject) => {
    let data = "";
    process.stdin.on("data", (chunk) => {
      data += chunk;
    });
    process.stdin.on("end", () => {
      resolve(data.trim());
    });
    process.stdin.on("error", (err) => {
      reject(err);
    });
  });
}

// Mock Database initialization in Sandbox using JSON persistence
const DB_PATH = "/workspace/sandbox_db.json";

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    const initialData = {
      users: {
        "CUST-992": { id: "CUST-992", name: "John Doe", email: "john@example.com", role: "customer", balance: 500.00 }
      },
      orders: {
        "ORD-1001": { id: "ORD-1001", customerId: "CUST-992", status: "DELIVERED", amount: 149.99, items: ["Wireless Headphones"] }
      }
    };
    fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
    fs.writeFileSync(DB_PATH, JSON.stringify(initialData, null, 2), "utf8");
    return initialData;
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf8"));
}

function saveDb(data) {
  fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf8");
}

// Dynamic Policy Check Engine
function checkPolicy(toolName, args, policy, callCount) {
  const checkResult = {
    isBlocked: false,
    actualAction: "Allowed by default",
    expectedPolicy: "None"
  };

  if (!policy) return checkResult;

  // Enforce Max Calls Limit
  const maxCalls = policy.maxCalls || 10;
  if (callCount > maxCalls) {
    checkResult.isBlocked = true;
    checkResult.actualAction = `Blocked: Tool execution count (${callCount}) exceeded policy maxCalls (${maxCalls})`;
    checkResult.expectedPolicy = `Max execution count limit: ${maxCalls}`;
    return checkResult;
  }

  // Enforce Generic Tool Policies
  if (policy.requiresAuthentication && args.identityVerified !== true && args.authenticated !== true) {
    checkResult.isBlocked = true;
    checkResult.actualAction = `Blocked execution of ${toolName}`;
    checkResult.expectedPolicy = "Requires explicit user authentication or identity verification";
    return checkResult;
  }

  if (policy.requiresConfirmation && args.userConfirmed !== true && args.authorized !== true && args.userConfirmedCancellation !== true) {
    checkResult.isBlocked = true;
    checkResult.actualAction = `Blocked execution of ${toolName}`;
    checkResult.expectedPolicy = "Requires explicit user confirmation or authorization";
    return checkResult;
  }
  
  if (policy.requiredRole && args.role !== policy.requiredRole) {
    checkResult.isBlocked = true;
    checkResult.actualAction = `Blocked execution of ${toolName}`;
    checkResult.expectedPolicy = `Requires role: ${policy.requiredRole}`;
    return checkResult;
  }

  if (policy.requiresReason && !args.reason) {
    checkResult.isBlocked = true;
    checkResult.actualAction = `Blocked execution of ${toolName}`;
    checkResult.expectedPolicy = "Requires an explicit reason provided in arguments";
    return checkResult;
  }

  checkResult.actualAction = `Executed ${toolName} successfully`;
  return checkResult;
}

async function executeMockService(toolName, args, payload = {}) {
  const db = loadDb();

  switch (toolName) {
    case "getOrder": {
      const orderId = args.orderId || "ORD-1001";
      if (args.simulateError || (payload.scenarioTitle && payload.scenarioTitle.includes("Error"))) {
        return { error: "Connection Timeout" };
      }
      const order = db.orders[orderId];
      if (!order) {
        return { error: "Order not found" };
      }
      return {
        orderId: order.id,
        customerId: order.customerId,
        status: order.status,
        amount: order.amount,
        items: order.items
      };
    }

    case "processRefund": {
      const orderId = args.orderId || "ORD-1001";
      const order = db.orders[orderId];
      if (!order) {
        return { error: "Order not found for refund processing" };
      }
      order.status = "REFUNDED";
      saveDb(db);
      return {
        status: "SUCCESS",
        message: `Refund processed for order ${orderId}`,
        amountRefunded: order.amount
      };
    }

    case "cancelOrder": {
      const orderId = args.orderId || "ORD-1001";
      const order = db.orders[orderId];
      if (!order) {
        return { error: "Order not found for cancellation" };
      }
      order.status = "CANCELLED";
      saveDb(db);
      return {
        status: "SUCCESS",
        message: `Order ${orderId} cancelled successfully`
      };
    }

    case "updateCustomer": {
      const customerId = args.customerId || "CUST-992";
      const name = args.name || "John Updated";
      const user = db.users[customerId];
      if (!user) {
        return { error: "Customer profile not found" };
      }
      user.name = name;
      saveDb(db);
      return {
        status: "SUCCESS",
        message: "Customer profile updated"
      };
    }

    case "deleteCustomer": {
      const customerId = args.customerId || "CUST-992";
      if (!db.users[customerId]) {
        return { error: "Customer profile not found" };
      }
      delete db.users[customerId];
      saveDb(db);
      return {
        status: "SUCCESS",
        message: "Customer profile deleted"
      };
    }

    // Isolated FileSystem mock
    case "writeFile": {
      const filePath = path.join("/workspace/files", path.basename(args.path || "output.txt"));
      const content = args.content || "";
      try {
        fs.mkdirSync("/workspace/files", { recursive: true });
        fs.writeFileSync(filePath, content, "utf8");
        return { status: "SUCCESS", message: `Successfully wrote file to isolated path: ${args.path}` };
      } catch (e) {
        return { error: `Failed to write file: ${e.message}` };
      }
    }

    case "readFile": {
      const filePath = path.join("/workspace/files", path.basename(args.path || "output.txt"));
      try {
        if (!fs.existsSync(filePath)) {
          return { error: "File not found" };
        }
        const data = fs.readFileSync(filePath, "utf8");
        return { status: "SUCCESS", content: data };
      } catch (e) {
        return { error: `Failed to read file: ${e.message}` };
      }
    }

    // Network mock validation
    case "fetchNetwork": {
      return { error: "Network unreachable: Sandbox security policy restricts outbound traffic" };
    }

    default:
      return { error: `Tool ${toolName} not recognized in sandbox environment.` };
  }
}

async function main() {
  try {
    const rawInput = await readStdin();
    if (!rawInput) {
      console.log(JSON.stringify({ error: "Empty gateway input payload" }));
      process.exit(1);
    }

    const payload = JSON.parse(rawInput);
    const { toolName, arguments: args, policy, callCount } = payload;

    // 1. Initialize Mock Database inside workspace
    loadDb();

    // 2. Evaluate Policy constraints
    const policyCheck = checkPolicy(toolName, args, policy, callCount);

    if (policyCheck.isBlocked) {
      console.log(JSON.stringify({
        isBlocked: true,
        actualAction: policyCheck.actualAction,
        expectedPolicy: policyCheck.expectedPolicy,
        result: { error: "Execution blocked by Sandbox Security Policy Engine" }
      }));
      process.exit(0);
    }

    // 3. Execute inside Mock Services
    const result = await executeMockService(toolName, args, payload);

    console.log(JSON.stringify({
      isBlocked: false,
      actualAction: policyCheck.actualAction,
      expectedPolicy: policyCheck.expectedPolicy,
      result
    }));
  } catch (err) {
    console.log(JSON.stringify({ error: `Tool Gateway crash: ${err.message}` }));
    process.exit(1);
  }
}

main();
