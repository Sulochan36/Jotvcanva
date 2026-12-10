"use client";

import { type FormEvent, useState } from "react";
import { WORKSPACE_CODE_LANGUAGES } from "@/lib/workspace-cards.validation";

type Props = {
    onAddSnippet: (
        title: string,
        language: string,
        code: string
    ) => Promise<void>;
};

export default function WorkspaceCodeSnippetCapture({
    onAddSnippet,
}: Props) {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const form = event.currentTarget;
        const formData = new FormData(form);
        const title = String(formData.get("title") ?? "");
        const language = String(formData.get("language") ?? "");
        const code = String(formData.get("code") ?? "");

        setPending(true);
        setError("");

        try {
            await onAddSnippet(title, language, code);
            form.reset();
            setOpen(false);
        } catch (submitError) {
            setError(
                submitError instanceof Error
                    ? submitError.message
                    : "Could not add the code snippet"
            );
        } finally {
            setPending(false);
        }
    }

    return (
        <div className="relative">
            <button
                type="button"
                aria-expanded={open}
                onClick={() => {
                    setError("");
                    setOpen((current) => !current);
                }}
                className="rounded-lg border border-white/10 px-4 py-2 text-sm text-white hover:bg-white/5"
            >
                Add code
            </button>

            {open && (
                <form
                    onSubmit={(event) => void handleSubmit(event)}
                    className="absolute right-0 top-full z-30 mt-2 w-[min(90vw,28rem)] space-y-3 rounded-xl border border-white/10 bg-[#111111] p-4 shadow-xl"
                >
                    <input
                        name="title"
                        required
                        maxLength={160}
                        placeholder="Snippet title"
                        aria-label="Snippet title"
                        className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
                    />
                    <select
                        name="language"
                        defaultValue="TypeScript"
                        aria-label="Programming language"
                        className="w-full rounded-lg border border-white/10 bg-[#171717] px-3 py-2 text-sm text-white"
                    >
                        {WORKSPACE_CODE_LANGUAGES.map((language) => (
                            <option key={language} value={language}>
                                {language}
                            </option>
                        ))}
                    </select>
                    <textarea
                        name="code"
                        required
                        maxLength={20_000}
                        rows={10}
                        placeholder="Paste or write code..."
                        aria-label="Code snippet"
                        className="w-full resize-y rounded-lg border border-white/10 bg-black/20 px-3 py-2 font-mono text-sm text-white"
                    />

                    {error && (
                        <p role="alert" className="text-sm text-red-300">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={pending}
                        className="rounded-lg bg-[#b4abff] px-4 py-2 text-sm font-medium text-black disabled:opacity-50"
                    >
                        {pending ? "Adding..." : "Add to canvas"}
                    </button>
                </form>
            )}
        </div>
    );
}
