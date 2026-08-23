"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function registerAgent(formData: FormData) {
  const name = formData.get("name") as string;
  const versionName = formData.get("versionName") as string;
  const objective = formData.get("objective") as string;
  const toolsString = formData.get("tools") as string;
  const safetyConstraints = formData.get("safetyConstraints") as string;

  // Split tools string by newline or comma
  const toolNames = toolsString
    .split(/[\n,]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);

  const agent = await prisma.agent.create({
    data: {
      name,
      description: "Registered via UI",
      versions: {
        create: {
          versionName,
          objective,
          safetyConstraints,
          tools: {
            create: toolNames.map((toolName) => ({
              name: toolName,
              description: `Tool: ${toolName}`, // Default description for now
            })),
          },
        },
      },
    },
    include: {
      versions: true,
    },
  });

  revalidatePath("/agents");
  redirect(`/agents/${agent.id}`);
}
