import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { notFound } from "next/navigation";
import NoteCard from "@/components/notes/NoteCard";
import { getWorkspaceNotesData } from "@/lib/workspace.data";

export default async function WorkspaceNotesPage({
    params,
}: {
    params: Promise<{ workspace: string }>;
}) {
    const { workspace: workspaceId } = await params;
    const { userId } = await auth();
    if (!userId) {
        notFound();
    }

    const result = await getWorkspaceNotesData(userId, workspaceId);
    if (!result) {
        notFound();
    }
    const { workspace, notes } = result;

    return (
        <div className="space-y-6">
            <header className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-semibold text-white">Notes</h2>
                    <p className="mt-1 text-sm text-zinc-500">
                        Standalone notes saved in this workspace.
                    </p>
                </div>
                <Link
                    href={`/dashboard/notes/create?workspaceId=${workspace._id.toString()}`}
                    className="rounded-xl bg-[#b4abff] px-4 py-2.5 text-sm font-medium text-black hover:opacity-90"
                >
                    New note
                </Link>
            </header>

            {notes.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-zinc-500">
                    No notes in this workspace yet.
                </p>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {notes.map((note) => (
                        <NoteCard
                            key={note._id}
                            note={{
                                _id: note._id,
                                title: note.title,
                                content: note.content,
                                workspace: note.workspace,
                                tags: note.tags,
                                theme: note.theme,
                                createdAt: note.createdAt?.toISOString(),
                                isFavorite: note.isFavorite,
                                isArchived: note.isArchived,
                            }}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
