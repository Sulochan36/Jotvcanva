import { auth } from "@clerk/nextjs/server";
import { createNote } from "@/actions/note.actions";
import NoteMetadata from "./NoteMetadata";
import EditorToolbar from "./EditorToolbar";
import TitleInput from "./TitleInput";
import ContentEditor from "./ContentEditor";
import { getNoteWorkspaceFormData } from "@/lib/workspace.data";


export default async function CreateNotePage({
    searchParams,
}: {
    searchParams: Promise<{ workspaceId?: string }>;
}) {
    const { workspaceId: requestedWorkspaceId } = await searchParams;
    const { userId } = await auth();

    if (!userId) {
        return <div>Unauthorized</div>;
    }

    const { options: workspaces, defaultWorkspace } =
        await getNoteWorkspaceFormData(userId, requestedWorkspaceId);

    return (
        <form action={createNote}>

            <EditorToolbar />

            <main className="mx-auto max-w-5xl px-8 py-12">

                <NoteMetadata
                    workspaces={workspaces}
                    defaultWorkspace={defaultWorkspace}
                />
                <TitleInput />
                <ContentEditor />

            </main>

        </form>
    );
}