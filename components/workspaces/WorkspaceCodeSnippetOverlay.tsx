"use client";

import { useState } from "react";
import type {
    CanvasViewport,
    CodeSnippetCardOverlay,
} from "@/components/workspaces/excalidraw-workspace.utils";

type Props = {
    cards: CodeSnippetCardOverlay[];
    viewport: CanvasViewport;
    containerBounds: { left: number; top: number } | null;
    onEdit: (card: CodeSnippetCardOverlay) => void;
};

type CopyFeedback = {
    id: string;
    message: string;
    copied: boolean;
};

export default function WorkspaceCodeSnippetOverlay({
    cards,
    viewport,
    containerBounds,
    onEdit,
}: Props) {
    const [copyFeedback, setCopyFeedback] = useState<CopyFeedback | null>(
        null
    );

    async function handleCopy(card: CodeSnippetCardOverlay) {
        try {
            if (!navigator.clipboard?.writeText) {
                throw new Error("Clipboard access is unavailable in this browser.");
            }

            await navigator.clipboard.writeText(card.data.code);
            setCopyFeedback({
                id: card.id,
                message: "Copied to clipboard.",
                copied: true,
            });
        } catch (error) {
            setCopyFeedback({
                id: card.id,
                message:
                    error instanceof Error
                        ? `Copy failed: ${error.message}`
                        : "Copy failed. Check clipboard permissions and try again.",
                copied: false,
            });
        }
    }

    return (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {cards.map((card) => {
                const left =
                    (card.x + viewport.scrollX) * viewport.zoom +
                    viewport.offsetLeft -
                    (containerBounds?.left ?? viewport.offsetLeft);

                const top =
                    (card.y + viewport.scrollY) * viewport.zoom +
                    viewport.offsetTop -
                    (containerBounds?.top ?? viewport.offsetTop);
                const currentFeedback =
                    copyFeedback?.id === card.id ? copyFeedback : null;

                return (
                    <article
                        key={card.id}
                        className="pointer-events-none absolute origin-top-left overflow-hidden rounded-lg border border-cyan-300/50 bg-zinc-950 text-zinc-100 shadow-xl"
                        style={{
                            left,
                            top,
                            width: card.width,
                            height: card.height,
                            transform: `scale(${viewport.zoom})`,
                        }}
                    >
                        <header className="flex items-start justify-between gap-2 border-b border-white/10 px-3 py-2">
                            <div className="min-w-0">
                                <h3 className="truncate text-sm font-semibold">
                                    {card.data.title}
                                </h3>
                                <p className="text-xs text-cyan-200">
                                    {card.data.language}
                                </p>
                            </div>
                            <div className="flex shrink-0 gap-1">
                                <button
                                    type="button"
                                    onClick={() => void handleCopy(card)}
                                    className="pointer-events-auto rounded-md bg-white/10 px-2 py-1 text-xs hover:bg-white/20"
                                    aria-label={`Copy code from ${card.data.title}`}
                                >
                                    {currentFeedback?.copied ? "Copied" : "Copy"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => onEdit(card)}
                                    className="pointer-events-auto rounded-md bg-cyan-200 px-2 py-1 text-xs font-medium text-zinc-950 hover:bg-cyan-100"
                                    aria-label={`Edit code snippet: ${card.data.title}`}
                                >
                                    Edit
                                </button>
                            </div>
                        </header>
                        <pre className="pointer-events-none h-[calc(100%-3.25rem)] overflow-auto p-3 text-xs leading-5">
                            <code>{card.data.code}</code>
                        </pre>
                        {currentFeedback && (
                            <p
                                role="status"
                                className={`absolute bottom-1 right-2 rounded bg-zinc-900/90 px-2 py-1 text-[10px] ${
                                    currentFeedback.copied
                                        ? "text-emerald-300"
                                        : "text-red-300"
                                }`}
                            >
                                {currentFeedback.message}
                            </p>
                        )}
                    </article>
                );
            })}
        </div>
    );
}
