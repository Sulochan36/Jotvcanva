"use client";

import { type FormEvent, useState } from "react";
import type { CodeSnippetCardOverlay } from "@/components/workspaces/excalidraw-workspace.utils";
import { WORKSPACE_CODE_LANGUAGES } from "@/lib/workspace-cards.validation";

type Props = {
    snippet: CodeSnippetCardOverlay;
    onSave: (
        id: string,
        title: string,
        language: string,
        code: string
    ) => Promise<void>;
    onClose: () => void;
};

export default function WorkspaceCodeSnippetEditor({
    snippet,
    onSave,
    onClose,
}: Props) {
    const [title, setTitle] = useState(snippet.data.title);
    const [language, setLanguage] = useState<string>(snippet.data.language);
    const [code, setCode] = useState(snippet.data.code);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setError("");

        try {
            await onSave(snippet.id, title, language, code);
            onClose();
        } catch (saveError) {
            setError(
                saveError instanceof Error
                    ? saveError.message
                    : "Could not save this code snippet"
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
                className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-white/10 bg-[#111111] p-6"
                aria-label="Edit code snippet card"
            >
                <h2 className="text-xl font-semibold text-white">
                    Edit code snippet
                </h2>

                <input
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                    maxLength={160}
                    aria-label="Snippet title"
                    className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
                />

                <select
                    value={language}
                    onChange={(event) => setLanguage(event.target.value)}
                    aria-label="Programming language"
                    className="w-full rounded-lg border border-white/10 bg-[#171717] px-3 py-2 text-sm text-white"
                >
                    {WORKSPACE_CODE_LANGUAGES.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>

                <textarea
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                    required
                    maxLength={20_000}
                    rows={16}
                    aria-label="Code snippet"
                    className="w-full resize-y rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-sm text-white"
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
                        {pending ? "Saving..." : "Save snippet"}
                    </button>
                </div>
            </form>
        </div>
    );
}
