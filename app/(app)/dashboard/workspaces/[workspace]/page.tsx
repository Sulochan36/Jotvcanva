import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import { getWorkspaceDirectoryById } from "@/lib/workspace.data";
import ExcalidrawWorkspace from "@/components/workspaces/ExcalidrawWorkspace";

export default async function WorkspacePage({
    params,
}: {
    params: Promise<{ workspace: string }>;
}) {
    const { workspace: workspaceId } = await params;
    const { userId } = await auth();

    if (!userId) {
        notFound();
    }
    const workspace = await getWorkspaceDirectoryById(userId, workspaceId);

    if (!workspace) {
        notFound();
    }

    return (
        <ExcalidrawWorkspace workspaceId={workspace._id.toString()} />
    );
}