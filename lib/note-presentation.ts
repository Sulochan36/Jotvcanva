type NoteWorkspaceFields = {
    workspace?: unknown;
    workspaceId?: unknown;
};

function objectIdString(value: unknown): string | null {
    if (typeof value === "string" && /^[a-f\d]{24}$/i.test(value)) {
        return value;
    }

    if (typeof value !== "object" || value === null) {
        return null;
    }

    if ("_id" in value) {
        return objectIdString(value._id);
    }

    if (
        "toHexString" in value &&
        typeof value.toHexString === "function"
    ) {
        return value.toHexString();
    }

    return null;
}

export function getNoteWorkspaceName(note: NoteWorkspaceFields): string {
    const workspaceId = note.workspaceId;
    if (
        typeof workspaceId === "object" &&
        workspaceId !== null &&
        "name" in workspaceId &&
        typeof workspaceId.name === "string"
    ) {
        return workspaceId.name === "General"
            ? "General workspace"
            : workspaceId.name;
    }

    return typeof note.workspace === "string" && note.workspace
        ? note.workspace
        : "General";
}

export function getWorkspaceDisplayName(name: string): string {
    return name === "General" ? "General workspace" : name;
}

export function getNoteWorkspaceHref(note: NoteWorkspaceFields): string {
    const workspaceId = objectIdString(note.workspaceId);
    if (workspaceId) {
        return `/dashboard/workspaces/${workspaceId}`;
    }

    const workspaceName = getNoteWorkspaceName(note);
    return workspaceName === "General"
        ? "/dashboard/notes"
        : `/dashboard/workspaces/${encodeURIComponent(workspaceName)}`;
}
