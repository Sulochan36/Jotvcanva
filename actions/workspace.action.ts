"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createWorkspaceData } from "@/lib/workspace.data";

export async function createWorkspace(
    formData: FormData
) {
    const { userId } = await auth();

    if (!userId) {
        throw new Error("Unauthorized");
    }

    const name = formData.get("name");

    // The form action handles auth and cache revalidation; workspace persistence is in the data layer.
    await createWorkspaceData(userId, name);

    revalidatePath("/dashboard/workspaces");
    revalidatePath("/dashboard");
}