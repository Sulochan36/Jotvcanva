import type { AppState } from "@excalidraw/excalidraw/types";
import {
    ExcalidrawSceneSaveSchema,
    type ExcalidrawSceneSave,
} from "@/lib/excalidraw-validation";
import {
    UrlPreviewMetadataSchema,
    type UrlPreviewMetadata,
} from "@/lib/url-preview.validation";
import {
    WorkspaceNoteCardSchema,
    WorkspaceCodeSnippetSchema,
    type WorkspaceCodeSnippetData,
    type WorkspaceNoteCardData,
} from "@/lib/workspace-cards.validation";







export type SaveState = "saved" | "unsaved" | "saving" | "error" | "conflict";

export type PendingScene = Pick<ExcalidrawSceneSave, "elements" | "appState">;

export type UrlCardOverlay = {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    metadata: UrlPreviewMetadata;
};

export type OverlayElement = {
    id: string;
    type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    isDeleted?: boolean;
    customData?: Record<string, unknown>;
};

export type CanvasViewport = {
    zoom: number;
    scrollX: number;
    scrollY: number;
    offsetLeft: number;
    offsetTop: number;
};


export type NoteCardOverlay = {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    data: WorkspaceNoteCardData;
};

export type CodeSnippetCardOverlay = {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    data: WorkspaceCodeSnippetData;
};

export function getMessage(body: unknown): string | null {
    if (
        typeof body === "object" &&
        body !== null &&
        "message" in body &&
        typeof body.message === "string"
    ) {
        return body.message;
    }

    return null;
}

export async function readSceneResponse(
    response: Response
): Promise<ExcalidrawSceneSave> {
    const body: unknown = await response.json();

    if (!response.ok) {
        throw new Error(
            getMessage(body) ?? `Canvas request failed (${response.status})`
        );
    }

    const parsed = ExcalidrawSceneSaveSchema.safeParse(body);
    if (!parsed.success) {
        throw new Error("The server returned invalid canvas data");
    }

    return parsed.data;
}

export function getPersistableAppState(
    appState: AppState
): ExcalidrawSceneSave["appState"] {
    return {
        viewBackgroundColor: appState.viewBackgroundColor,
        gridSize: appState.gridSize,
        gridModeEnabled: appState.gridModeEnabled,
        objectsSnapModeEnabled: appState.objectsSnapModeEnabled,
        zenModeEnabled: appState.zenModeEnabled,
        theme: appState.theme,
        scrollX: appState.scrollX,
        scrollY: appState.scrollY,
        zoom: { value: appState.zoom.value },
    };
}

export function getUrlCardOverlays(
    elements: readonly OverlayElement[]
): UrlCardOverlay[] {
    return elements.flatMap((element) => {
        if (element.isDeleted || element.type !== "rectangle") {
            return [];
        }

        const parsed = UrlPreviewMetadataSchema.safeParse(
            element.customData?.jotcanvaUrlCard
        );

        if (!parsed.success) {
            return [];
        }

        return [{
            id: element.id,
            x: element.x,
            y: element.y,
            width: element.width,
            height: element.height,
            metadata: parsed.data,
        }];
    });
}

export function getCanvasViewport(appState: AppState): CanvasViewport {
    return {
        zoom: appState.zoom.value,
        scrollX: appState.scrollX,
        scrollY: appState.scrollY,
        offsetLeft: appState.offsetLeft,
        offsetTop: appState.offsetTop,
    };
}

export function areCanvasViewportsEqual(
    first: CanvasViewport,
    second: CanvasViewport
): boolean {
    return (
        first.zoom === second.zoom &&
        first.scrollX === second.scrollX &&
        first.scrollY === second.scrollY &&
        first.offsetLeft === second.offsetLeft &&
        first.offsetTop === second.offsetTop
    );
}

export function areUrlCardOverlaysEqual(
    first: UrlCardOverlay[],
    second: UrlCardOverlay[]
): boolean {
    return (
        first.length === second.length &&
        first.every((card, index) => {
            const other = second[index];

            return (
                card.id === other.id &&
                card.x === other.x &&
                card.y === other.y &&
                card.width === other.width &&
                card.height === other.height &&
                card.metadata.url === other.metadata.url &&
                card.metadata.title === other.metadata.title &&
                card.metadata.description === other.metadata.description &&
                card.metadata.siteName === other.metadata.siteName &&
                card.metadata.imageUrl === other.metadata.imageUrl
            );
        })
    );
}

export function getSceneSignature(
    scene: Pick<ExcalidrawSceneSave, "elements" | "appState">
): string {
    return JSON.stringify({
        elements: scene.elements,
        appState: scene.appState,
    });
}



export function getNoteCardOverlays(
    elements: readonly OverlayElement[]
): NoteCardOverlay[] {
    return elements.flatMap((element) => {
        if (element.isDeleted || element.type !== "rectangle") {
            return [];
        }

        const parsed = WorkspaceNoteCardSchema.safeParse(
            element.customData?.jotcanvaNoteCard
        );

        if (!parsed.success) {
            return [];
        }

        return [{
            id: element.id,
            x: element.x,
            y: element.y,
            width: element.width,
            height: element.height,
            data: parsed.data,
        }];
    });
}

export function areNoteCardOverlaysEqual(
    first: NoteCardOverlay[],
    second: NoteCardOverlay[]
): boolean {
    return (
        first.length === second.length &&
        first.every((card, index) => {
            const other = second[index];

            return (
                card.id === other.id &&
                card.x === other.x &&
                card.y === other.y &&
                card.width === other.width &&
                card.height === other.height &&
                card.data.title === other.data.title &&
                card.data.content === other.data.content
            );
        })
    );
}

export function getCodeSnippetCardOverlays(
    elements: readonly OverlayElement[]
): CodeSnippetCardOverlay[] {
    return elements.flatMap((element) => {
        if (element.isDeleted || element.type !== "rectangle") {
            return [];
        }

        const parsed = WorkspaceCodeSnippetSchema.safeParse(
            element.customData?.jotcanvaCodeSnippetCard
        );

        if (!parsed.success) {
            return [];
        }

        return [{
            id: element.id,
            x: element.x,
            y: element.y,
            width: element.width,
            height: element.height,
            data: parsed.data,
        }];
    });
}

export function areCodeSnippetCardOverlaysEqual(
    first: CodeSnippetCardOverlay[],
    second: CodeSnippetCardOverlay[]
): boolean {
    return (
        first.length === second.length &&
        first.every((card, index) => {
            const other = second[index];

            return (
                card.id === other.id &&
                card.x === other.x &&
                card.y === other.y &&
                card.width === other.width &&
                card.height === other.height &&
                card.data.title === other.data.title &&
                card.data.language === other.data.language &&
                card.data.code === other.data.code
            );
        })
    );
}