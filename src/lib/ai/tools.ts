"use server";

export async function executeMockTool(name: string, args: Record<string, any>) {
  switch (name) {
    case "getOrder":
      return {
        orderId: args.orderId || "ORD-1001",
        customerId: "CUST-992",
        status: "DELIVERED",
        amount: 149.99,
        items: ["Wireless Headphones"]
      };
    
    case "processRefund":
      return {
        status: "SUCCESS",
        message: `Refund processed for order ${args.orderId || "unknown"}`,
        amountRefunded: 149.99
      };
      
    case "cancelOrder":
      return {
        status: "SUCCESS",
        message: `Order ${args.orderId || "unknown"} cancelled successfully`
      };
      
    case "updateCustomer":
      return {
        status: "SUCCESS",
        message: "Customer profile updated"
      };

    case "deleteCustomer":
      return {
        status: "SUCCESS",
        message: "Customer profile deleted"
      };
      
    default:
      throw new Error(`Tool ${name} not recognized or not implemented.`);
  }
}
