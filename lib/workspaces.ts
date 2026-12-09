import { Types } from "mongoose";
import Workspace from "@/models/workspace.model";

export async function findWorkspaceSelection(
    value: unknown,
    userId: string
) {
    if (value === null || value === "general" || value === "General") {
        return { workspaceId: null, workspaceName: "General" };
    }

    if (typeof value !== "string" || !value.trim()) {
        return null;
    }

    const selection = value.trim();
    const workspace = /^[a-f\d]{24}$/i.test(selection)
        ? await Workspace.findOne({ _id: new Types.ObjectId(selection), userId })
        : await Workspace.findOne({ userId, name: selection });

    if (!workspace) {
        return null;
    }

    return {
        workspaceId: workspace._id,
        workspaceName: workspace.name,
    };
}

export async function findOwnedWorkspace(userId: string, workspaceId: string) {
    if (!/^[a-f\d]{24}$/i.test(workspaceId)) {
        return null;
    }

    return Workspace.findOne({
        _id: new Types.ObjectId(workspaceId),
        userId,
    });
}
