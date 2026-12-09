import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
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
        <section>
            <h2 className="text-2xl font-semibold text-white">Settings</h2>
            <dl className="mt-5 grid max-w-xl gap-4 rounded-2xl border border-white/10 bg-[#111111] p-6 text-sm">
                <div>
                    <dt className="text-zinc-500">Workspace name</dt>
                    <dd className="mt-1 text-white">
                        {workspace.name === "General"
                            ? "General workspace"
                            : workspace.name}
                    </dd>
                </div>
                <div>
                    <dt className="text-zinc-500">Description</dt>
                    <dd className="mt-1 text-white">
                        {workspace.description || "No description"}
                    </dd>
                </div>
                <div>
                    <dt className="text-zinc-500">Created</dt>
                    <dd className="mt-1 text-white">
                        {workspace.createdAt.toLocaleDateString()}
                    </dd>
                </div>
            </dl>
        </section>
    );
}
