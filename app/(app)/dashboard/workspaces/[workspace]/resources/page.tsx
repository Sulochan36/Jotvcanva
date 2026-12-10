import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";

import { getWorkspaceResourcesData } from "@/lib/workspace-canvas.data";
import WorkspaceResourcesList from "@/components/workspaces/WorkspaceResourcesList";


export default async function WorkspaceResourcesPage({
    params,
}: {
    params: Promise<{ workspace: string }>;
}) {
    const { workspace: workspaceId } = await params;
    const { userId } = await auth();

    if (!userId) {
        notFound();
    }

    const resources = await getWorkspaceResourcesData(userId, workspaceId);

    if (!resources) {
        notFound();
    }

    return (
        <section className="space-y-6">
            <header>
                <h2 className="text-2xl font-semibold text-white">Resources</h2>
                <p className="mt-2 text-sm text-zinc-500">
                    URL cards saved on this workspace’s canvas.
                </p>
            </header>

            <WorkspaceResourcesList
                resources={resources}
                workspaceId={workspaceId}
            />
        </section>
    );
}