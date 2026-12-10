import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import WorkspaceSettingsForm from "@/components/workspaces/WorkspaceSettingsForm";
import { getWorkspaceDirectoryById } from "@/lib/workspace.data";

export default async function WorkspaceSettingsPage({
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
        <section className="space-y-6">
            <header>
                <h2 className="text-2xl font-semibold text-white">
                    Workspace settings
                </h2>
                <p className="mt-2 text-sm text-zinc-500">
                    Update the details and appearance of this workspace.
                </p>
            </header>

            <WorkspaceSettingsForm
                workspaceId={workspace._id.toString()}
                name={workspace.name}
                description={workspace.description ?? ""}
                color={workspace.color}
                icon={workspace.icon}
                coverImage={workspace.coverImage ?? null}
            />

            <p className="text-xs text-zinc-500">
                Created {workspace.createdAt.toLocaleDateString()}
            </p>
        </section>
    );
}