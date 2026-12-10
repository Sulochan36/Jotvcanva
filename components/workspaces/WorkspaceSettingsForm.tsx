"use client";

import { type FormEvent, useState } from "react";
import { updateWorkspace } from "@/actions/workspace.action";

type Props = {
    workspaceId: string;
    name: string;
    description: string;
    color: string;
    icon: string;
    coverImage: string | null;
};

const inputClassName =
    "w-full rounded-xl border border-white/10 bg-[#191919] px-4 py-3 text-sm text-white outline-none focus:border-[#b4abff]/50";

export default function WorkspaceSettingsForm({
    workspaceId,
    name,
    description,
    color,
    icon,
    coverImage: initialCoverImage,
}: Props) {
    const [coverImage, setCoverImage] = useState(initialCoverImage ?? "");
    const [pending, setPending] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setPending(true);
        setError("");
        setMessage("");

        try {
            await updateWorkspace(
                workspaceId,
                new FormData(event.currentTarget)
            );
            setMessage("Workspace settings saved.");
        } catch (actionError) {
            setError(
                actionError instanceof Error
                    ? actionError.message
                    : "Could not save workspace settings"
            );
        } finally {
            setPending(false);
        }
    }

    return (
        <form
            onSubmit={(event) => void handleSubmit(event)}
            className="max-w-2xl space-y-5 rounded-2xl border border-white/10 bg-[#111111] p-6"
        >
            <label className="block space-y-2 text-sm text-zinc-300">
                <span>Workspace name</span>
                <input
                    name="name"
                    required
                    maxLength={80}
                    defaultValue={name}
                    className={inputClassName}
                />
            </label>

            <label className="block space-y-2 text-sm text-zinc-300">
                <span>Description</span>
                <textarea
                    name="description"
                    maxLength={500}
                    defaultValue={description}
                    rows={4}
                    className={inputClassName}
                />
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
                <label className="block space-y-2 text-sm text-zinc-300">
                    <span>Workspace color</span>
                    <input
                        name="color"
                        type="color"
                        defaultValue={color}
                        className="h-12 w-full cursor-pointer rounded-xl border border-white/10 bg-[#191919] p-1"
                    />
                </label>

                <label className="block space-y-2 text-sm text-zinc-300">
                    <span>Icon</span>
                    <select
                        name="icon"
                        defaultValue={icon}
                        className={inputClassName}
                    >
                        <option value="folder">Folder</option>
                        <option value="code">Code</option>
                        <option value="rocket">Rocket</option>
                        <option value="lightbulb">Lightbulb</option>
                    </select>
                </label>
            </div>

            <label className="block space-y-2 text-sm text-zinc-300">
                <span>Cover image URL (optional)</span>
                <input
                    name="coverImage"
                    type="url"
                    maxLength={2048}
                    value={coverImage}
                    onChange={(event) => setCoverImage(event.target.value)}
                    placeholder="https://example.com/image.jpg"
                    className={inputClassName}
                />
            </label>

            {coverImage && (
                <img
                    src={coverImage}
                    alt="Workspace cover preview"
                    referrerPolicy="no-referrer"
                    className="h-40 w-full rounded-xl border border-white/10 object-cover"
                />
            )}

            {error && (
                <p role="alert" className="text-sm text-red-300">
                    {error}
                </p>
            )}
            {message && (
                <p role="status" className="text-sm text-emerald-300">
                    {message}
                </p>
            )}

            <button
                type="submit"
                disabled={pending}
                className="rounded-xl bg-[#b4abff] px-5 py-3 text-sm font-medium text-black disabled:opacity-50"
            >
                {pending ? "Saving..." : "Save settings"}
            </button>
        </form>
    );
}