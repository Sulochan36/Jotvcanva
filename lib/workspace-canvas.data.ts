import { Types } from "mongoose";
import { connectDB } from "@/lib/db";
import type { ExcalidrawSceneSave } from "@/lib/excalidraw-validation";
import Workspace from "@/models/workspace.model";
import WorkspaceCanvas from "@/models/workspace-canvas.model";
import {
    UrlPreviewMetadataSchema,
    type UrlPreviewMetadata,
} from "@/lib/url-preview.validation";

type CanvasScene = {
    elements: unknown[];
    appState: Record<string, unknown>;
    version: number;
};

type SaveCanvasResult = { status: "saved"; scene: CanvasScene }
    | { status: "conflict" };


export type WorkspaceUrlResource = UrlPreviewMetadata & {
    id: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null;
}

function readUrlResource(element: unknown): WorkspaceUrlResource | null {
    if (
        !isRecord(element) ||
        element.type !== "rectangle" ||
        element.isDeleted === true ||
        !isRecord(element.customData) ||
        !("jotcanvaUrlCard" in element.customData)
    ) {
        return null;
    }

    if (typeof element.id !== "string") {
        throw new Error("A saved URL card has an invalid element ID");
    }

    const parsed = UrlPreviewMetadataSchema.safeParse(
        element.customData.jotcanvaUrlCard
    );

    if (!parsed.success) {
        throw new Error("A saved URL card has invalid metadata");
    }

    return { id: element.id, ...parsed.data };
}

export async function getWorkspaceResourcesData(
    userId: string,
    workspaceId: string
): Promise<WorkspaceUrlResource[] | null> {
    const scene = await getWorkspaceCanvasData(userId, workspaceId);

    if (!scene) {
        return null;
    }

    const resources: WorkspaceUrlResource[] = [];

    for (const element of scene.elements) {
        const resource = readUrlResource(element);

        if (resource) {
            resources.push(resource);
        }
    }

    return resources;
}

function isDuplicateKeyError(error: unknown): boolean {
    return (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
    );
}

/**
 * Loads the canvas for an owned workspace. A workspace without a canvas yet
 * returns an empty scene without creating a database document.
 */
export async function getWorkspaceCanvasData(
    userId: string,
    workspaceId: string
): Promise<CanvasScene | null> {
    if (!Types.ObjectId.isValid(workspaceId)) {
        return null;
    }

    await connectDB();

    const workspace = await Workspace.findOne({
        _id: new Types.ObjectId(workspaceId),
        userId,
    })
        .select("_id")
        .lean();

    if (!workspace) {
        return null;
    }

    const canvas = await WorkspaceCanvas.findOne({
        workspaceId: workspace._id,
        userId,
    }).lean();

    return {
        elements: canvas?.elements ?? [],
        appState: canvas?.appState ?? {},
        version: canvas?.version ?? 0,
    };
}

/**
 * Saves a scene only when its submitted version matches the stored version.
 * The version condition makes concurrent or stale saves return a conflict
 * instead of silently overwriting another scene.
 */
export async function saveWorkspaceCanvasData(
    userId: string,
    workspaceId: string,
    scene: ExcalidrawSceneSave
): Promise<SaveCanvasResult | null> {
    if (!Types.ObjectId.isValid(workspaceId)) {
        return null;
    }

    await connectDB();

    const workspace = await Workspace.findOne({
        _id: new Types.ObjectId(workspaceId),
        userId,
    })
        .select("_id")
        .lean();

    if (!workspace) {
        return null;
    }

    const currentCanvas = await WorkspaceCanvas.findOne({
        workspaceId: workspace._id,
        userId,
    })
        .select("version")
        .lean();

    if (
        (currentCanvas && currentCanvas.version !== scene.version) ||
        (!currentCanvas && scene.version !== 0)
    ) {
        return { status: "conflict" };
    }

    try {
        const savedCanvas = await WorkspaceCanvas.findOneAndUpdate(
            {
                workspaceId: workspace._id,
                userId,
                version: scene.version,
            },
            {
                $set: {
                    elements: scene.elements,
                    appState: scene.appState,
                    version: scene.version + 1,
                },
                $setOnInsert: {
                    workspaceId: workspace._id,
                    userId,
                },
            },
            {
                upsert: true,
                returnDocument: "after",
                runValidators: true,
            }
        );

        if (!savedCanvas) {
            throw new Error("Canvas save did not return a document");
        }

        return {
            status: "saved",
            scene: {
                elements: savedCanvas.elements,
                appState: savedCanvas.appState,
                version: savedCanvas.version,
            },
        };
    } catch (error) {
        // A concurrent first save can hit the unique workspaceId index.
        if (isDuplicateKeyError(error)) {
            return { status: "conflict" };
        }

        throw error;
    }
}