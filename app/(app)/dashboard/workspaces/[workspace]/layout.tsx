import { auth } from "@clerk/nextjs/server";
import { notFound, redirect } from "next/navigation";
import { getWorkspaceByRouteKey } from "@/lib/workspace.data";
import WorkspaceNavigation from "@/components/workspaces/WorkspaceNavigation";
import "@excalidraw/excalidraw/index.css";

export default async function WorkspaceLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ workspace: string }>;
}) {
    const { workspace: workspaceKey } = await params;
    const { userId } = await auth();

    if (!userId) {
        notFound();
    }

    const result = await getWorkspaceByRouteKey(userId, workspaceKey);
    if (!result) {
        if (workspaceKey === "General") {
            redirect("/dashboard/notes");
        }
        notFound();
    }

    const { workspace } = result;
    if (result.isLegacyName) {
        // Keep old name-based workspace links working, then send them to the canonical ObjectId URL.
        redirect(`/dashboard/workspaces/${workspace._id.toString()}`);
    }

    return (
        <section>
            <header className="mb-7">
                <p className="text-sm font-medium uppercase tracking-[0.2em] text-[#b4abff]">
                    Workspace
                </p>
                <h1 className="mt-2 text-3xl font-semibold text-white">
                    {workspace.name === "General" ? "General workspace" : workspace.name}
                </h1>
                {workspace.description && (
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
                        {workspace.description}
                    </p>
                )}
            </header>
            <WorkspaceNavigation workspaceId={workspace._id.toString()} />
            {children}
        </section>
    );
}
