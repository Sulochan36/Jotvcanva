import { auth } from "@clerk/nextjs/server";
import CreateWorkspaceModal from "@/components/dashboard/CreateWorkspaceModal";
import WorkspaceDirectory from "@/components/dashboard/WorkspaceDirectory";
import { getWorkspaceDirectoryData } from "@/lib/workspace.data";

export default async function WorkspacesPage() {
    const { userId } = await auth();

    if (!userId) {
        return <div>Unauthorized</div>;
    }

    const workspaces = await getWorkspaceDirectoryData(userId);

    return (
        <div className="space-y-10">

            {/* Header */}

            <div className="flex items-start justify-between">

                <div>

                    <h1 className="text-5xl font-bold tracking-tight">
                        Workspaces
                    </h1>

                    <p className="mt-3 text-zinc-400">
                        Manage your collaborative environments and personal canvases.
                    </p>

                    <div className="mt-5 flex gap-3">

                        <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-400">
                            {workspaces.length} Workspaces
                        </span>

                        <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-medium text-amber-400">
                            Synced
                        </span>

                    </div>

                </div>

            </div>

            <div className="flex justify-end">
                <CreateWorkspaceModal />
            </div>
            <WorkspaceDirectory workspaces={workspaces} />

        </div>
    );
}