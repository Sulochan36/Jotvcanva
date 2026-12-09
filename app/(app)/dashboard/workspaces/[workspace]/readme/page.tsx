import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import WorkspaceReadmeEditor from "@/components/workspaces/WorkspaceReadmeEditor";
import { getWorkspaceReadmeData } from "@/lib/workspace.data";

export default async function WorkspaceReadmePage({
    params,
}: {
    params: Promise<{ workspace: string }>;
}) {
    const { workspace: workspaceId } = await params;
    const { userId } = await auth();
    if (!userId) {
        notFound();
    }

    const result = await getWorkspaceReadmeData(userId, workspaceId);
    if (!result) {
        notFound();
    }
    const { workspace, readme } = result;

    return (
        <section className="mx-auto max-w-4xl">
            <div className="mb-6">
                <h2 className="text-2xl font-semibold text-white">README</h2>
                <p className="mt-1 text-sm text-zinc-500">
                    Project documentation is stored separately from your canvas.
                </p>
            </div>
            <WorkspaceReadmeEditor
                workspaceId={workspace._id.toString()}
                initialContent={readme.content}
                isGenerated={readme.isGenerated}
            />
        </section>
    );
}
