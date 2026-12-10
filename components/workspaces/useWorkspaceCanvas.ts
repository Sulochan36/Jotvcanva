"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
    AppState,
    ExcalidrawInitialDataState,
} from "@excalidraw/excalidraw/types";
import {
    ExcalidrawSceneSaveSchema,
    type ExcalidrawSceneSave,
} from "@/lib/excalidraw-validation";
import {
    areUrlCardOverlaysEqual,
    getPersistableAppState,
    getSceneSignature,
    getUrlCardOverlays,
    readSceneResponse,
    areNoteCardOverlaysEqual,
    getNoteCardOverlays,
    areCodeSnippetCardOverlaysEqual,
    getCodeSnippetCardOverlays,
    type OverlayElement,
    type PendingScene,
    type SaveState,
    type UrlCardOverlay,
    type NoteCardOverlay,
    type CodeSnippetCardOverlay,
} from "@/components/workspaces/excalidraw-workspace.utils";

const SAVE_DELAY_MS = 700;

type UseWorkspaceCanvasResult = {
    initialData: ExcalidrawInitialDataState | null;
    loadError: string | null;
    saveState: SaveState;
    saveError: string | null;
    elementCount: number;
    hasLocalImages: boolean;
    hasPendingSave: boolean;
    urlCards: UrlCardOverlay[];
    noteCards: NoteCardOverlay[];
    codeSnippetCards: CodeSnippetCardOverlay[];
    handleCanvasChange: (
        elements: readonly OverlayElement[],
        appState: AppState
    ) => void;
    retrySave: () => void;
};

export function useWorkspaceCanvas(
    canvasUrl: string
): UseWorkspaceCanvasResult {
    const [initialData, setInitialData] =
        useState<ExcalidrawInitialDataState | null>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [saveState, setSaveState] = useState<SaveState>("saved");
    const [saveError, setSaveError] = useState<string | null>(null);
    const [elementCount, setElementCount] = useState(0);
    const [hasLocalImages, setHasLocalImages] = useState(false);
    const [urlCards, setUrlCards] = useState<UrlCardOverlay[]>([]);
    const [noteCards, setNoteCards] = useState<NoteCardOverlay[]>([]);
    const [codeSnippetCards, setCodeSnippetCards] = useState<
        CodeSnippetCardOverlay[]
    >([]);

    const versionRef = useRef(0);
    const pendingSceneRef = useRef<PendingScene | null>(null);
    const savingRef = useRef(false);
    const saveBlockedRef = useRef(false);
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const lastObservedSceneSignatureRef = useRef<string | null>(null);

    const flushPendingScene = useCallback(
        async function flush() {
            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
                saveTimerRef.current = null;
            }

            if (
                savingRef.current ||
                saveBlockedRef.current ||
                !pendingSceneRef.current
            ) {
                return;
            }

            const pendingScene = pendingSceneRef.current;
            pendingSceneRef.current = null;
            savingRef.current = true;
            setSaveState("saving");

            try {
                const response = await fetch(canvasUrl, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        ...pendingScene,
                        version: versionRef.current,
                    }),
                });

                if (response.status === 409) {
                    saveBlockedRef.current = true;
                    pendingSceneRef.current ??= pendingScene;
                    setSaveState("conflict");
                    setSaveError(
                        "The canvas changed elsewhere. Your edits are still on this screen but are not saved."
                    );
                    return;
                }

                const savedScene = await readSceneResponse(response);
                versionRef.current = savedScene.version;
                setSaveError(null);
                setSaveState(
                    pendingSceneRef.current ? "unsaved" : "saved"
                );
            } catch (error) {
                saveBlockedRef.current = true;
                pendingSceneRef.current ??= pendingScene;
                setSaveState("error");
                setSaveError(
                    error instanceof Error
                        ? error.message
                        : "Canvas save failed"
                );
            } finally {
                savingRef.current = false;

                if (pendingSceneRef.current && !saveBlockedRef.current) {
                    saveTimerRef.current = setTimeout(() => {
                        void flush();
                    }, SAVE_DELAY_MS);
                }
            }
        },
        [canvasUrl]
    );

    useEffect(() => {
        let isCurrentEffect = true;

        async function loadCanvas() {
            setInitialData(null);
            setLoadError(null);

            try {
                const response = await fetch(canvasUrl);

                if (!isCurrentEffect) {
                    return;
                }

                const scene = await readSceneResponse(response);

                if (!isCurrentEffect) {
                    return;
                }

                versionRef.current = scene.version;
                lastObservedSceneSignatureRef.current =
                    getSceneSignature(scene);
                setElementCount(
                    scene.elements.filter(
                        (element) => element.isDeleted !== true
                    ).length
                );

                setUrlCards(getUrlCardOverlays(scene.elements));
                setNoteCards(getNoteCardOverlays(scene.elements));
                setCodeSnippetCards(
                    getCodeSnippetCardOverlays(scene.elements)
                );

                setInitialData({
                    elements: scene.elements,
                    appState: scene.appState,
                } as unknown as ExcalidrawInitialDataState);
                setSaveState("saved");
            } catch (error) {
                if (!isCurrentEffect) {
                    return;
                }

                setLoadError(
                    error instanceof Error
                        ? error.message
                        : "Canvas could not be loaded"
                );
            }
        }

        void loadCanvas();

        return () => {
            isCurrentEffect = false;

            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
            }
        };
    }, [canvasUrl]);

    const handleCanvasChange = useCallback(
        (elements: readonly OverlayElement[], appState: AppState) => {
            setElementCount(
                elements.filter((element) => !element.isDeleted).length
            );

            const nextUrlCards = getUrlCardOverlays(elements);
            setUrlCards((current) =>
                areUrlCardOverlaysEqual(current, nextUrlCards)
                    ? current
                    : nextUrlCards
            );

            const nextNoteCards = getNoteCardOverlays(elements);
            setNoteCards((current) =>
                areNoteCardOverlaysEqual(current, nextNoteCards)
                    ? current
                    : nextNoteCards
            );

            const nextCodeSnippetCards =
                getCodeSnippetCardOverlays(elements);
            setCodeSnippetCards((current) =>
                areCodeSnippetCardOverlaysEqual(
                    current,
                    nextCodeSnippetCards
                )
                    ? current
                    : nextCodeSnippetCards
            );

            setHasLocalImages(
                elements.some(
                    (element) =>
                        element.type === "image" && !element.isDeleted
                )
            );

            const saveableElements = elements.filter(
                (element) => element.type !== "image"
            );
            const parsed = ExcalidrawSceneSaveSchema.safeParse({
                elements: saveableElements,
                appState: getPersistableAppState(appState),
                version: versionRef.current,
            });

            if (!parsed.success) {
                saveBlockedRef.current = true;
                setSaveState("error");
                setSaveError(
                    "This canvas contains data that cannot be saved yet."
                );
                return;
            }

            const signature = getSceneSignature(parsed.data);
            if (signature === lastObservedSceneSignatureRef.current) {
                return;
            }
            lastObservedSceneSignatureRef.current = signature;

            pendingSceneRef.current = {
                elements: parsed.data.elements,
                appState: parsed.data.appState,
            };

            if (saveBlockedRef.current) {
                return;
            }

            setSaveError(null);
            setSaveState("unsaved");

            if (saveTimerRef.current) {
                clearTimeout(saveTimerRef.current);
            }

            saveTimerRef.current = setTimeout(() => {
                void flushPendingScene();
            }, SAVE_DELAY_MS);
        },
        [flushPendingScene]
    );

    const retrySave = useCallback(() => {
        saveBlockedRef.current = false;
        setSaveError(null);
        setSaveState("unsaved");
        void flushPendingScene();
    }, [flushPendingScene]);

    return {
        initialData,
        loadError,
        saveState,
        saveError,
        elementCount,
        hasLocalImages,
        hasPendingSave: pendingSceneRef.current !== null,
        urlCards,
        noteCards,
        codeSnippetCards,
        handleCanvasChange,
        retrySave,
    };
}
