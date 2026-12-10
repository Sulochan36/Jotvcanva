"use client";

import { type FormEvent, useState } from "react";

type Props = {
    onAddNote: (title: string, content: string) => Promise<void>;
};

export default function WorkspaceNoteCapture({ onAddNote }: Props) {
    const [open, setOpen] = useState(false);
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const form = event.currentTarget;
        const formData = new FormData(form);
        const title = String(formData.get("title") ?? "");
        const content = String(formData.get("content") ?? "");

        setPending(true);
        setError("");

        try {
            await onAddNote(title, content);
            form.reset();
            setOpen(false);
        } catch (submitError) {
            setError(
                submitError instanceof Error
                    ? submitError.message
                    : "Could not add the note card"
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
                Add note
            </button>

            {open && (
                <form
                    onSubmit={(event) => void handleSubmit(event)}
                    className="absolute right-0 top-full z-30 mt-2 w-80 space-y-3 rounded-xl border border-white/10 bg-[#111111] p-4 shadow-xl"
                >
                    <input
                        name="title"
                        required
                        maxLength={160}
                        placeholder="Note title"
                        className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
                    />
                    <textarea
                        name="content"
                        required
                        maxLength={10_000}
                        rows={5}
                        placeholder="Write a quick note..."
                        className="w-full rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white"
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