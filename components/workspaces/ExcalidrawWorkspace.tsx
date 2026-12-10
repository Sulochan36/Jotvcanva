"use client";

import dynamic from "next/dynamic";
import { type FormEvent, useCallback, useRef, useState } from "react";
import type {
    AppState,
    ExcalidrawImperativeAPI,
} from "@excalidraw/excalidraw/types";
import { UrlPreviewMetadataSchema } from "@/lib/url-preview.validation";
import {
    areCanvasViewportsEqual,
    getCanvasViewport,
    getMessage,
    type CanvasViewport,
    type NoteCardOverlay,
    type CodeSnippetCardOverlay,
    type OverlayElement,
} from "@/components/workspaces/excalidraw-workspace.utils";
import WorkspaceUrlCardOverlay from "@/components/workspaces/WorkspaceUrlCardOverlay";
import { useWorkspaceCanvas } from "@/components/workspaces/useWorkspaceCanvas";
import WorkspaceNoteCapture from "@/components/workspaces/WorkspaceNoteCapture";
import WorkspaceNoteCardOverlay from "@/components/workspaces/WorkspaceNoteCardOverlay";
import WorkspaceNoteEditor from "@/components/workspaces/WorkspaceNoteEditor";
import WorkspaceCodeSnippetCapture from "@/components/workspaces/WorkspaceCodeSnippetCapture";
import WorkspaceCodeSnippetOverlay from "@/components/workspaces/WorkspaceCodeSnippetOverlay";
import WorkspaceCodeSnippetEditor from "@/components/workspaces/WorkspaceCodeSnippetEditor";
import {
    addWorkspaceCodeSnippetCard,
    addWorkspaceNoteCard,
    updateWorkspaceCodeSnippetCard,
    updateWorkspaceNoteCard,
} from "@/components/workspaces/workspaceCardActions";

const Excalidraw = dynamic(
    () =>
        import("@excalidraw/excalidraw").then((module) => module.Excalidraw),
    {
        ssr: false,
        loading: () => (
            <div className="flex h-155 items-center justify-center text-sm text-zinc-400">
                Loading drawing canvas...
            </div>
        ),
    }
);

type Props = {
    workspaceId: string;
};






export default function ExcalidrawWorkspace({ workspaceId }: Props) {
    const canvasUrl =
        `/api/workspaces/${encodeURIComponent(workspaceId)}/canvas`;

    const {
        initialData,
        loadError,
        saveState,
        saveError,
        elementCount,
        hasLocalImages,
        hasPendingSave,
        urlCards,
        noteCards,
        codeSnippetCards,
        handleCanvasChange: persistCanvasChange,
        retrySave,
    } = useWorkspaceCanvas(canvasUrl);

    const [urlInput, setUrlInput] = useState("");
    const [isAddingUrl, setIsAddingUrl] = useState(false);
    const [urlError, setUrlError] = useState<string | null>(null);
    const [editingNote, setEditingNote] = useState<NoteCardOverlay | null>(null);
    const [editingCodeSnippet, setEditingCodeSnippet] =
        useState<CodeSnippetCardOverlay | null>(null);
    const excalidrawApiRef = useRef<ExcalidrawImperativeAPI | null>(null);

    const [canvasViewport, setCanvasViewport] = useState<CanvasViewport>({
        zoom: 1,
        scrollX: 0,
        scrollY: 0,
        offsetLeft: 0,
        offsetTop: 0,
    });
    const canvasViewportRef = useRef<HTMLDivElement>(null);

    const setExcalidrawApi = useCallback((api: ExcalidrawImperativeAPI) => {
        excalidrawApiRef.current = api;
        const nextViewport = getCanvasViewport(api.getAppState());
        setCanvasViewport((current) =>
            areCanvasViewportsEqual(current, nextViewport)
                ? current
                : nextViewport
        );
    }, []);

    const handleChange = useCallback(
        (elements: readonly OverlayElement[], appState: AppState) => {
            persistCanvasChange(elements, appState);
            const nextViewport = getCanvasViewport(appState);
            setCanvasViewport((current) =>
                areCanvasViewportsEqual(current, nextViewport) ? current : nextViewport
            );
        },
        [persistCanvasChange]
    );

    const handleScrollChange = useCallback(
        (scrollX: number, scrollY: number, zoom: { value: number }) => {
            setCanvasViewport((current) => {
                const next = {
                    ...current,
                    scrollX,
                    scrollY,
                    zoom: zoom.value,
                };

                return areCanvasViewportsEqual(current, next)
                    ? current
                    : next;
            });
        },
        []
    );

    async function handleAddUrl(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const api = excalidrawApiRef.current;
        if (!api) {
            setUrlError("The canvas is still loading.");
            return;
        }

        const url = urlInput.trim();
        if (!url) {
            return;
        }

        setIsAddingUrl(true);
        setUrlError(null);

        try {
            const response = await fetch(
                `/api/workspaces/${encodeURIComponent(workspaceId)}/canvas/url-preview`,
                {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ url }),
                }
            );

            const body: unknown = await response.json();

            if (!response.ok) {
                throw new Error(
                    getMessage(body) ?? `Preview request failed (${response.status})`
                );
            }

            const parsed = UrlPreviewMetadataSchema.safeParse(body);
            if (!parsed.success) {
                throw new Error("The preview service returned invalid metadata.");
            }

            const preview = parsed.data;

            const { CaptureUpdateAction, convertToExcalidrawElements } =
                await import("@excalidraw/excalidraw");

            const currentElements = api.getSceneElements();

            const rightEdge = currentElements.reduce(
                (right, element) =>
                    Math.max(right, element.x + Math.max(element.width, 0)),
                100
            );

            const cardElements = convertToExcalidrawElements([
                {
                    type: "rectangle",
                    x: rightEdge + 60,
                    y: 100,
                    width: 360,
                    height: 220,
                    backgroundColor: "#27272a",
                    fillStyle: "solid",
                    strokeColor: "#a78bfa",
                    strokeWidth: 1,
                    roughness: 0,
                    link: preview.url,
                    customData: { jotcanvaUrlCard: preview },
                    label: {
                        text: `${preview.title}\n${preview.siteName ?? new URL(preview.url).hostname}`,
                        fontSize: 16,
                    },
                },
            ]);

            api.updateScene({
                elements: [...currentElements, ...cardElements],
                captureUpdate: CaptureUpdateAction.IMMEDIATELY,
            });
            api.scrollToContent(cardElements, {
                fitToViewport: true,
                animate: true,
            });

            setUrlInput("");
        } catch (error) {
            setUrlError(
                error instanceof Error ? error.message : "Could not add this URL."
            );
        } finally {
            setIsAddingUrl(false);
        }
    }

    if (loadError) {
        return (
            <section className="rounded-xl border border-red-400/30 p-5 text-sm text-red-200">
                <p>Canvas could not be loaded: {loadError}</p>
                <button
                    className="mt-3 underline"
                    onClick={() => window.location.reload()}
                >
                    Try again
                </button>
            </section>
        );
    }

    if (!initialData) {
        return (
            <div className="flex h-155 items-center justify-center text-sm text-zinc-400">
                Loading workspace canvas...
            </div>
        );
    }

    const canvasBounds = canvasViewportRef.current?.getBoundingClientRect();
    const containerBounds = canvasBounds
        ? { left: canvasBounds.left, top: canvasBounds.top }
        : null;



    async function handleAddNote(title: string, content: string) {
        await addWorkspaceNoteCard(
            excalidrawApiRef.current,
            title,
            content
        );
    }

    async function handleUpdateNote(
        noteId: string,
        title: string,
        content: string
    ) {
        await updateWorkspaceNoteCard(
            excalidrawApiRef.current,
            noteId,
            title,
            content
        );
    }

    async function handleAddCodeSnippet(
        title: string,
        language: string,
        code: string
    ) {
        await addWorkspaceCodeSnippetCard(
            excalidrawApiRef.current,
            title,
            language,
            code
        );
    }

    async function handleUpdateCodeSnippet(
        snippetId: string,
        title: string,
        language: string,
        code: string
    ) {
        await updateWorkspaceCodeSnippetCard(
            excalidrawApiRef.current,
            snippetId,
            title,
            language,
            code
        );
    }


    return (
        <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-zinc-400">
                <span>{elementCount} drawing elements</span>


                <form
                    className="flex flex-col gap-2 rounded-xl border border-white/10 bg-white/5 p-3 sm:flex-row"
                    onSubmit={(event) => void handleAddUrl(event)}
                >
                    <input
                        aria-label="URL to save to the canvas"
                        type="url"
                        inputMode="url"
                        autoComplete="url"
                        maxLength={2048}
                        required
                        value={urlInput}
                        onChange={(event) => setUrlInput(event.target.value)}
                        placeholder="Paste a research URL..."
                        className="min-w-0 flex-1 rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-violet-400"
                    />
                    <button
                        type="submit"
                        disabled={isAddingUrl || !urlInput.trim()}
                        className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isAddingUrl ? "Adding..." : "Add URL"}
                    </button>
                    {urlError && (
                        <p role="alert" className="basis-full text-sm text-red-300">
                            {urlError}
                        </p>
                    )}
                </form>

                <WorkspaceNoteCapture onAddNote={handleAddNote} />
                <WorkspaceCodeSnippetCapture
                    onAddSnippet={handleAddCodeSnippet}
                />

                <span>
                    {saveState === "saved" && "Saved"}
                    {saveState === "unsaved" && "Unsaved changes"}
                    {saveState === "saving" && "Saving..."}
                    {saveState === "error" && "Save failed"}
                    {saveState === "conflict" && "Save conflict"}
                </span>
            </div>

            {hasLocalImages && (
                <p className="text-sm text-amber-300">
                    Image elements are not saved yet. They will be missing when
                    you reload this workspace.
                </p>
            )}

            {saveError && (
                <div className="flex flex-wrap items-center gap-3 text-sm text-red-300">
                    <p>{saveError}</p>
                    {saveState === "error" && hasPendingSave && (
                        <button className="underline" onClick={retrySave}>
                            Retry save
                        </button>
                    )}
                    {saveState === "conflict" && (
                        <button
                            className="underline"
                            onClick={() => window.location.reload()}
                        >
                            Reload latest scene
                        </button>
                    )}
                </div>
            )}

            <div
                ref={canvasViewportRef}
                className="relative h-[min(75vh,900px)] min-h-155 overflow-hidden rounded-2xl border border-white/10"
            >
                <WorkspaceUrlCardOverlay
                    cards={urlCards}
                    viewport={canvasViewport}
                    containerBounds={containerBounds}
                />


                <WorkspaceNoteCardOverlay
                    cards={noteCards}
                    viewport={canvasViewport}
                    containerBounds={containerBounds}
                    onEdit={setEditingNote}
                />
                <WorkspaceCodeSnippetOverlay
                    cards={codeSnippetCards}
                    viewport={canvasViewport}
                    containerBounds={containerBounds}
                    onEdit={setEditingCodeSnippet}
                />

                <Excalidraw
                    theme="dark"
                    initialData={initialData}
                    onChange={handleChange}
                    excalidrawAPI={setExcalidrawApi}
                    onScrollChange={handleScrollChange}
                />
            </div>

            {editingNote && (
                <WorkspaceNoteEditor
                    key={editingNote.id}
                    note={editingNote}
                    onSave={handleUpdateNote}
                    onClose={() => setEditingNote(null)}
                />
            )}
            {editingCodeSnippet && (
                <WorkspaceCodeSnippetEditor
                    key={editingCodeSnippet.id}
                    snippet={editingCodeSnippet}
                    onSave={handleUpdateCodeSnippet}
                    onClose={() => setEditingCodeSnippet(null)}
                />
            )}
        </section>
    );
}