"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { createWorkspaceData, updateWorkspaceData } from "@/lib/workspace.data";
import { WorkspaceSettingsSchema } from "@/lib/workspace.validation";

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



export async function updateWorkspace(
    workspaceId: string,
    formData: FormData
) {
    const { userId } = await auth();

    if (!userId) {
        throw new Error("Unauthorized");
    }

    const parsed = WorkspaceSettingsSchema.safeParse({
        name: formData.get("name"),
        description: formData.get("description"),
        color: formData.get("color"),
        icon: formData.get("icon"),
        coverImage: formData.get("coverImage"),
    });

    if (!parsed.success) {
        throw new Error(
            parsed.error.issues[0]?.message ?? "Invalid workspace settings"
        );
    }

    const workspace = await updateWorkspaceData(
        userId,
        workspaceId,
        parsed.data
    );

    if (!workspace) {
        throw new Error("Workspace not found");
    }

    revalidatePath("/dashboard/workspaces");
    revalidatePath("/dashboard");
    revalidatePath(`/dashboard/workspaces/${workspaceId}`);
    revalidatePath(`/dashboard/workspaces/${workspaceId}/settings`);
}