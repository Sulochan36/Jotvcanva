import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
    WorkspaceCodeSnippetSchema,
    WorkspaceNoteCardSchema,
} from "@/lib/workspace-cards.validation";
import { insertWorkspaceCanvasCard } from "@/components/workspaces/insertWorkspaceCanvasCard";
import { updateWorkspaceCanvasCard } from "@/components/workspaces/updateWorkspaceCanvasCard";

function requireCanvasApi(
    api: ExcalidrawImperativeAPI | null
): ExcalidrawImperativeAPI {
    if (!api) {
        throw new Error("The canvas is still loading.");
    }

    return api;
}

export async function addWorkspaceNoteCard(
    api: ExcalidrawImperativeAPI | null,
    title: string,
    content: string
): Promise<void> {
    const parsed = WorkspaceNoteCardSchema.safeParse({ title, content });

    if (!parsed.success) {
        throw new Error(
            parsed.error.issues[0]?.message ?? "Invalid note card"
        );
    }

    await insertWorkspaceCanvasCard(requireCanvasApi(api), {
        title: parsed.data.title,
        subtitle: parsed.data.content.replace(/\s+/g, " ").slice(0, 120),
        customData: { jotcanvaNoteCard: parsed.data },
        width: 360,
        height: 240,
    });
}

export async function updateWorkspaceNoteCard(
    api: ExcalidrawImperativeAPI | null,
    noteId: string,
    title: string,
    content: string
): Promise<void> {
    const parsed = WorkspaceNoteCardSchema.safeParse({ title, content });

    if (!parsed.success) {
        throw new Error(
            parsed.error.issues[0]?.message ?? "Invalid note card"
        );
    }

    await updateWorkspaceCanvasCard(
        requireCanvasApi(api),
        noteId,
        "jotcanvaNoteCard",
        parsed.data
    );
}

export async function addWorkspaceCodeSnippetCard(
    api: ExcalidrawImperativeAPI | null,
    title: string,
    language: string,
    code: string
): Promise<void> {
    const parsed = WorkspaceCodeSnippetSchema.safeParse({
        title,
        language,
        code,
    });

    if (!parsed.success) {
        throw new Error(
            parsed.error.issues[0]?.message ?? "Invalid code snippet"
        );
    }

    await insertWorkspaceCanvasCard(requireCanvasApi(api), {
        title: parsed.data.title,
        subtitle: parsed.data.language,
        customData: { jotcanvaCodeSnippetCard: parsed.data },
        width: 420,
        height: 280,
    });
}

export async function updateWorkspaceCodeSnippetCard(
    api: ExcalidrawImperativeAPI | null,
    snippetId: string,
    title: string,
    language: string,
    code: string
): Promise<void> {
    const parsed = WorkspaceCodeSnippetSchema.safeParse({
        title,
        language,
        code,
    });

    if (!parsed.success) {
        throw new Error(
            parsed.error.issues[0]?.message ?? "Invalid code snippet"
        );
    }

    await updateWorkspaceCanvasCard(
        requireCanvasApi(api),
        snippetId,
        "jotcanvaCodeSnippetCard",
        parsed.data
    );
}
