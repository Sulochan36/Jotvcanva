import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import { getNoteWorkspaceName, getWorkspaceDisplayName } from "@/lib/note-presentation";
import { findWorkspaceSelection } from "@/lib/workspaces";
import Note from "@/models/note.model";
import Workspace from "@/models/workspace.model";
import WorkspaceDocument from "@/models/workspace-document.model";
import type { WorkspaceSettingsInput } from "@/lib/workspace.validation";

// Server-side query and persistence functions for workspace-related pages and API handlers.
/**
 * Creates a workspace and its initially empty canvas for the authenticated owner.
 * The owner ID is supplied by the calling server action; workspace names are
 * trimmed, checked for duplicates, and "General" is reserved for unassigned notes.
 */
export async function createWorkspaceData(userId: string, rawName: unknown) {
    if (typeof rawName !== "string" || !rawName.trim()) {
        throw new Error("Workspace name is required");
    }

    const name = rawName.trim();
    if (name.toLowerCase() === "general") {
        throw new Error("General is reserved for notes without a workspace");
    }

    await connectDB();

    if (await Workspace.exists({ userId, name })) {
        throw new Error("A workspace with this name already exists");
    }

    const workspace = await Workspace.create({ userId, name });
    

    return workspace;
}

/********************************************************************* */

export async function updateWorkspaceData(
    userId: string,
    workspaceId: string,
    settings: WorkspaceSettingsInput
) {
    if (!Types.ObjectId.isValid(workspaceId)) {
        return null;
    }

    await connectDB();

    const id = new Types.ObjectId(workspaceId);
    const ownedWorkspace = await Workspace.exists({ _id: id, userId });

    if (!ownedWorkspace) {
        return null;
    }

    const duplicateName = await Workspace.exists({
        userId,
        name: settings.name,
        _id: { $ne: id },
    });

    if (duplicateName) {
        throw new Error("A workspace with this name already exists");
    }

    return Workspace.findOneAndUpdate(
        { _id: id, userId },
        { $set: settings },
        { returnDocument: "after", runValidators: true }
    );
}

/**
 * Loads all workspaces for the directory, with active-note counts.
 * `userId` scopes both queries; legacy notes without `workspaceId` are counted
 * by their saved workspace name until the migration is complete.
 */
export async function getWorkspaceDirectoryData(userId: string) {
    await connectDB();

    const [workspaces, noteGroups] = await Promise.all([
        Workspace.find({ userId }).sort({ updatedAt: -1 }).lean(),
        Note.aggregate([
            { $match: { userId, isArchived: false } },
            {
                $group: {
                    _id: {
                        workspaceId: "$workspaceId",
                        workspaceName: "$workspace",
                    },
                    count: { $sum: 1 },
                },
            },
        ]),
    ]);

    const countsById = new Map<string, number>();
    const countsByLegacyName = new Map<string, number>();
    for (const group of noteGroups) {
        if (group._id.workspaceId) {
            countsById.set(
                group._id.workspaceId.toString(),
                (countsById.get(group._id.workspaceId.toString()) ?? 0) +
                group.count
            );
        } else if (typeof group._id.workspaceName === "string") {
            countsByLegacyName.set(
                group._id.workspaceName,
                (countsByLegacyName.get(group._id.workspaceName) ?? 0) +
                group.count
            );
        }
    }

    return workspaces.map((workspace) => ({
        _id: workspace._id.toString(),
        name: getWorkspaceDisplayName(workspace.name),
        color: workspace.color,
        description: workspace.description ?? "",
        count:
            (countsById.get(workspace._id.toString()) ?? 0) +
            (workspace.name === "General"
                ? 0
                : countsByLegacyName.get(workspace.name) ?? 0),
    }));
}

/**
 * Builds the dashboard's serialized overview: note totals, recent notes,
 * popular tags, and up to five workspaces ordered by recent note activity.
 * Legacy workspace names are considered so unmigrated notes still affect ordering.
 */
export async function getDashboardOverviewData(userId: string) {
    await connectDB();

    const [
        totalNotes,
        favorites,
        archived,
        workspaceCount,
        workspaces,
        workspaceActivity,
        recentNotes,
        tagNotes,
    ] = await Promise.all([
        Note.countDocuments({ userId }),
        Note.countDocuments({ userId, isFavorite: true }),
        Note.countDocuments({ userId, isArchived: true }),
        Workspace.countDocuments({ userId }),
        Workspace.find({ userId }).lean(),
        Note.aggregate([
            { $match: { userId } },
            {
                $group: {
                    _id: {
                        workspaceId: "$workspaceId",
                        workspaceName: "$workspace",
                    },
                    lastActivity: { $max: "$updatedAt" },
                },
            },
        ]),
        Note.find({ userId })
            .sort({ updatedAt: -1 })
            .limit(5)
            .populate("workspaceId", "name")
            .lean(),
        Note.find({ userId, isArchived: false }).select("tags").lean(),
    ]);

    const latestActivityByKey = new Map<string, number>();
    for (const item of workspaceActivity) {
        const key = item._id.workspaceId
            ? `id:${item._id.workspaceId.toString()}`
            : `name:${item._id.workspaceName ?? "General"}`;
        latestActivityByKey.set(
            key,
            item.lastActivity instanceof Date ? item.lastActivity.getTime() : 0
        );
    }

    const latestWorkspaces = [...workspaces]
        .sort((left, right) => {
            const rightActivity =
                latestActivityByKey.get(`id:${right._id.toString()}`) ??
                latestActivityByKey.get(`name:${right.name}`) ??
                right.updatedAt.getTime();
            const leftActivity =
                latestActivityByKey.get(`id:${left._id.toString()}`) ??
                latestActivityByKey.get(`name:${left.name}`) ??
                left.updatedAt.getTime();
            return rightActivity - leftActivity;
        })
        .slice(0, 5);

    const workspaceCounts = await getWorkspaceCounts(userId, latestWorkspaces);
    const tags = [...new Set(tagNotes.flatMap((note) => note.tags))];
    const noteCards = recentNotes.map((note) => ({
        _id: note._id.toString(),
        title: note.title,
        content: note.content,
        workspace: getNoteWorkspaceName(note),
        tags: note.tags,
        theme: note.theme,
        createdAt: note.createdAt?.toISOString(),
        isFavorite: note.isFavorite,
        isArchived: note.isArchived,
    }));

    return {
        totalNotes,
        favorites,
        archived,
        workspaceCount,
        workspaces: latestWorkspaces.map((workspace) => ({
            id: workspace._id.toString(),
            name: getWorkspaceDisplayName(workspace.name),
            count: workspaceCounts.get(workspace._id.toString()) ?? 0,
        })),
        recentNotes: noteCards,
        tags,
    };
}

/**
 * Counts notes for the supplied workspaces, including legacy name-based notes.
 * Returns counts keyed by workspace ObjectId string for safe use in UI props.
 */
async function getWorkspaceCounts(
    userId: string,
    workspaces: Array<{ _id: Types.ObjectId; name: string }>
) {
    const counts = await Promise.all(
        workspaces.map(async (workspace) => {
            const count = await Note.countDocuments({
                userId,
                $or: [
                    { workspaceId: workspace._id },
                    ...(workspace.name === "General"
                        ? []
                        : [
                            {
                                workspaceId: null,
                                workspace: workspace.name,
                            },
                        ]),
                ],
            });
            return [workspace._id.toString(), count] as const;
        })
    );

    return new Map(counts);
}

/**
 * Finds one workspace by ObjectId, but only within the given owner's records.
 * Returns null for malformed IDs or workspaces the owner cannot access.
 */
export async function getWorkspaceDirectoryById(userId: string, workspaceId: string) {
    if (!Types.ObjectId.isValid(workspaceId)) {
        return null;
    }

    await connectDB();
    return Workspace.findOne({
        _id: new Types.ObjectId(workspaceId),
        userId,
    });
}

/**
 * Resolves a workspace route segment as either its canonical ObjectId or an
 * older name-based URL. `isLegacyName` tells the layout when to redirect.
 */
export async function getWorkspaceByRouteKey(userId: string, routeKey: string) {
    await connectDB();

    if (Types.ObjectId.isValid(routeKey)) {
        const workspace = await Workspace.findOne({
            _id: new Types.ObjectId(routeKey),
            userId,
        });
        if (workspace) {
            return { workspace, isLegacyName: false };
        }
    }

    const workspace = await Workspace.findOne({ userId, name: routeKey });
    return workspace ? { workspace, isLegacyName: true } : null;
}







/**
 * Loads the workspace and its README, using empty editable content when no README
 * document exists yet. Returns null when the workspace is not owned by the user.
 */
export async function getWorkspaceReadmeData(
    userId: string,
    workspaceId: string
) {
    const workspace = await getWorkspaceDirectoryById(userId, workspaceId);
    if (!workspace) {
        return null;
    }

    const document = await WorkspaceDocument.findOne({
        workspaceId: workspace._id,
        userId,
        type: "readme",
    }).lean();

    return {
        workspace,
        readme: {
            content: document?.content ?? "",
            isGenerated: document?.isGenerated ?? false,
        },
    };
}

/**
 * Creates or updates the owner's README for a workspace independently of canvas
 * changes. Returns null for an unowned workspace and the saved document otherwise.
 */
export async function saveWorkspaceReadmeData(
    userId: string,
    workspaceId: string,
    content: string
) {
    const workspace = await getWorkspaceDirectoryById(userId, workspaceId);
    if (!workspace) {
        return null;
    }

    const document = await WorkspaceDocument.findOneAndUpdate(
        {
            workspaceId: workspace._id,
            userId,
            type: "readme",
        },
        {
            $set: { content },
            $setOnInsert: {
                workspaceId: workspace._id,
                userId,
                type: "readme",
                isGenerated: false,
                generatedAt: null,
            },
        },
        { upsert: true, returnDocument: "after", runValidators: true }
    );

    if (!document) {
        throw new Error("README document was not saved");
    }

    return {
        content: document.content,
        isGenerated: document.isGenerated,
        generatedAt: document.generatedAt,
        updatedAt: document.updatedAt,
    };
}

/**
 * Loads active notes for one owned workspace and converts them into serializable
 * card data. Also includes old name-based notes while they await migration.
 */
export async function getWorkspaceNotesData(userId: string, workspaceId: string) {
    const workspace = await getWorkspaceDirectoryById(userId, workspaceId);
    if (!workspace) {
        return null;
    }

    const notes = await Note.find({
        userId,
        isArchived: false,
        $or: [
            { workspaceId: workspace._id },
            ...(workspace.name === "General"
                ? []
                : [{ workspaceId: null, workspace: workspace.name }]),
        ],
    })
        .sort({ updatedAt: -1 })
        .populate("workspaceId", "name")
        .lean();

    return {
        workspace,
        notes: notes.map((note) => ({
            _id: note._id.toString(),
            title: note.title,
            content: note.content,
            workspace: getNoteWorkspaceName(note),
            tags: note.tags,
            theme: note.theme,
            createdAt: note.createdAt?.toISOString(),
            isFavorite: note.isFavorite,
            isArchived: note.isArchived,
        })),
    };
}

/**
 * Supplies workspace choices for note forms and resolves an optional requested
 * workspace ID against the current user. Invalid or unowned IDs default to General.
 */
export async function getNoteWorkspaceFormData(
    userId: string,
    requestedWorkspaceId?: string
) {
    await connectDB();
    const workspaces = await Workspace.find({ userId }).sort({ name: 1 }).lean();
    const options = [
        { _id: "general", name: "General" },
        ...workspaces.map((workspace) => ({
            _id: workspace._id.toString(),
            name:
                workspace.name === "General"
                    ? "General workspace"
                    : workspace.name,
        })),
    ];

    const selectedWorkspace = requestedWorkspaceId
        ? await findWorkspaceSelection(requestedWorkspaceId, userId)
        : null;

    return {
        options,
        defaultWorkspace:
            selectedWorkspace?.workspaceId?.toString() ?? "general",
    };
}

/**
 * Loads the fields needed by the note editor, requiring that the note belongs
 * to the supplied user. Returns null when no owned note matches.
 */
export async function getNoteEditData(userId: string, noteId: string) {
    await connectDB();
    const note = await Note.findOne({ _id: noteId, userId }).lean();
    if (!note) {
        return null;
    }

    return {
        id: note._id.toString(),
        title: note.title,
        content: note.content,
        theme: note.theme,
        tags: note.tags,
        workspaceId: note.workspaceId?.toString() ?? null,
        workspace: note.workspace,
    };
}

/**
 * Resolves an existing note's workspace for the edit form.
 * Uses the ObjectId reference when available, otherwise checks the legacy name;
 * returns the virtual General option when neither resolves to an owned workspace.
 */
export async function getNoteDefaultWorkspaceId(
    userId: string,
    workspaceId: string | null,
    legacyWorkspaceName: unknown
) {
    await connectDB();
    const selection = await findWorkspaceSelection(
        workspaceId ?? legacyWorkspaceName,
        userId
    );

    return selection?.workspaceId?.toString() ?? "general";
}
