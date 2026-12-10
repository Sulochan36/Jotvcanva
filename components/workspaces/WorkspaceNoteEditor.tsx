"use client";

import { type FormEvent, useState } from "react";
import type { NoteCardOverlay } from "@/components/workspaces/excalidraw-workspace.utils";

type Props = {
    note: NoteCardOverlay;
    onSave: (id: string, title: string, content: string) => Promise<void>;
    onClose: () => void;
};

export default function WorkspaceNoteEditor({
    note,
    onSave,
    onClose,
}: Props) {
    const [title, setTitle] = useState(note.data.title);
    const [content, setContent] = useState(note.data.content);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setError("");

        try {
            await onSave(note.id, title, content);
            onClose();
        } catch (saveError) {
            setError(
                saveError instanceof Error
                    ? saveError.message
                    : "Could not save this note"
            );
        } finally {
            setPending(false);
        }
    }

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
            role="presentation"
            onMouseDown={(event) => {
                if (!pending && event.target === event.currentTarget) {
                    onClose();
                }
            }}
        >
            <form
                onSubmit={(event) => void handleSubmit(event)}
                className="w-full max-w-lg space-y-4 rounded-2xl border border-white/10 bg-[#111111] p-6"
                aria-label="Edit canvas note"
            >
                <h2 className="text-xl font-semibold text-white">
                    Edit note card
                </h2>

                <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                    maxLength={160}
                    aria-label="Note title"
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
                />

                <textarea
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    required
                    maxLength={10_000}
                    rows={8}
                    aria-label="Note content"
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
                />

                {error && (
                    <p role="alert" className="text-sm text-red-300">
                        {error}
                    </p>
                )}

                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        disabled={pending}
                        onClick={onClose}
                        className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white disabled:opacity-50"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={pending}
                        className="rounded-lg bg-[#b4abff] px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
                    >
                        {pending ? "Saving..." : "Save note"}
                    </button>
                </div>
            </form>
        </div>
    );
}
