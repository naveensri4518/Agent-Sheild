const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function runTest() {
  // Mock Next.js Cache/Redirect
  jest.mock("next/cache", () => ({ revalidatePath: () => {} }));
  jest.mock("next/navigation", () => ({ redirect: () => { throw new Error("NEXT_REDIRECT"); } }));
}
runTest();
