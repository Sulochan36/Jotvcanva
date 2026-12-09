"use client";

import { createWorkspace } from "@/actions/workspace.action";
import { FormEvent, useState } from "react";

export default function CreateWorkspaceModal() {
    const [open, setOpen] = useState(false);
    const [error, setError] = useState("");
    const [pending, setPending] = useState(false);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        setPending(true);
        try {
            await createWorkspace(formData);
            setError("");
            setOpen(false);
        } catch (actionError) {
            setError(
                actionError instanceof Error
                    ? actionError.message
                    : "Could not create workspace"
            );
        } finally {
            setPending(false);
        }
    }

    return (
        <>

            <button
                onClick={() => {
                    setError("");
                    setOpen(true);
                }}
                className="rounded-xl bg-[#b4abff] px-5 py-3 text-sm font-medium text-black transition hover:opacity-90"
            >
                + Create workspace
            </button>

            {open && (

                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
                    role="presentation"
                    onMouseDown={(event) => {
                        if (!pending && event.target === event.currentTarget) {
                            setOpen(false);
                        }
                    }}
                >

                    <form
                        onSubmit={handleSubmit}
                        className="w-full max-w-md rounded-3xl border border-white/10 bg-[#111111] p-8"
                    >

                        <h2 className="mb-6 text-2xl font-bold">
                            Create Workspace
                        </h2>

                        <input
                            name="name"
                            placeholder="Workspace Name"
                            required
                            autoFocus
                            className="mb-6 w-full rounded-xl border border-white/10 bg-[#191919] px-4 py-3 outline-none"
                        />

                        {error && (
                            <p role="alert" className="mb-4 text-sm text-red-400">
                                {error}
                            </p>
                        )}

                        <div className="flex justify-end gap-3">

                            <button
                                type="button"
                                disabled={pending}
                                onClick={() => setOpen(false)}
                                className="rounded-xl border border-white/10 px-5 py-2"
                            >
                                Cancel
                            </button>

                            <button
                                type="submit"
                                disabled={pending}
                                className="rounded-xl bg-[#b4abff] px-5 py-2 font-medium text-black disabled:opacity-50"
                            >
                                {pending ? "Creating..." : "Create"}
                            </button>

                        </div>

                    </form>

                </div>

            )}

        </>
    );
}