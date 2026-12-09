"use client";

import { useMemo, useState } from "react";
import WorkspaceCard from "@/components/dashboard/WorkspaceCard";

type DirectoryWorkspace = {
    _id: string;
    name: string;
    color: string;
    description: string;
    count: number;
};

export default function WorkspaceDirectory({
    workspaces,
}: {
    workspaces: DirectoryWorkspace[];
}) {
    const [query, setQuery] = useState("");
    const filteredWorkspaces = useMemo(() => {
        const searchTerm = query.trim().toLowerCase();
        return searchTerm
            ? workspaces.filter((workspace) =>
                  workspace.name.toLowerCase().includes(searchTerm)
              )
            : workspaces;
    }, [query, workspaces]);

    return (
        <div>
            <label className="mb-6 block max-w-md">
                <span className="sr-only">Search workspaces</span>
                <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search workspaces..."
                    className="w-full rounded-xl border border-white/10 bg-[#111111] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-500 focus:border-[#b4abff]/50"
                />
            </label>

            {filteredWorkspaces.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-white/10 p-10 text-center text-zinc-500">
                    {workspaces.length === 0
                        ? "Create your first workspace to start organizing a project."
                        : "No workspaces match your search."}
                </p>
            ) : (
                <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {filteredWorkspaces.map((workspace) => (
                        <WorkspaceCard
                            key={workspace._id}
                            workspace={workspace}
                            count={workspace.count}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
