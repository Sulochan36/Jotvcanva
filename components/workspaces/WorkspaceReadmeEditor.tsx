"use client";

import { useState } from "react";
import { Save } from "lucide-react";

type WorkspaceReadmeEditorProps = {
    workspaceId: string;
    initialContent: string;
    isGenerated: boolean;
};

export default function WorkspaceReadmeEditor({
    workspaceId,
    initialContent,
    isGenerated,
}: WorkspaceReadmeEditorProps) {
    const [content, setContent] = useState(initialContent);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    async function saveReadme() {
        setSaving(true);
        setMessage("");

        try {
            const response = await fetch(
                `/api/workspaces/${workspaceId}/readme`,
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ content }),
                }
            );
            const result: unknown = await response.json();

            if (!response.ok) {
                throw new Error(
                    typeof result === "object" &&
                        result !== null &&
                        "message" in result &&
                        typeof result.message === "string"
                        ? result.message
                        : "Could not save README"
                );
            }

            setMessage("README saved");
        } catch (error) {
            setMessage(
                error instanceof Error ? error.message : "Could not save README"
            );
        } finally {
            setSaving(false);
        }
    }

    return (
        <div className="space-y-4">
            <textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                maxLength={250_000}
                aria-label="Workspace README content"
                placeholder={"# Project README\n\nDescribe this project..."}
                className="min-h-[55vh] w-full rounded-2xl border border-white/10 bg-[#111111] p-5 font-mono text-sm leading-7 text-zinc-200 outline-none focus:border-[#b4abff]/50"
            />
            <div className="flex items-center justify-between">
                <p aria-live="polite" className="text-xs text-zinc-500">
                    {message ||
                        (isGenerated
                            ? "Generated content can be edited."
                            : "Markdown content is saved independently of the canvas.")}
                </p>
                <button
                    type="button"
                    onClick={() => void saveReadme()}
                    disabled={saving}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#b4abff] px-5 py-2.5 text-sm font-medium text-black hover:opacity-90 disabled:opacity-50"
                >
                    <Save size={15} />
                    {saving ? "Saving..." : "Save README"}
                </button>
            </div>
        </div>
    );
}
