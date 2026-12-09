import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Note from "@/models/note.model";
import { auth } from "@clerk/nextjs/server";
import { findWorkspaceSelection } from "@/lib/workspaces";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}


export async function GET(
    req: Request,
    { params }: { params: Promise<{ noteId: string }> }
) {
    try {
        await connectDB();

        const { noteId } = await params;

        const { userId } = await auth();

        if (!userId) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Unauthorized",
                },
                { status: 401 }
            );
        }

        const note = await Note.findOne({
            _id: noteId,
            userId,
        });

        if (!note) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Note not found",
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            data: note,
        });
    } catch (error) {
        return NextResponse.json(
            {
                success: false,
                message: "Failed to fetch note",
            },
            { status: 500 }
        );
    }
}


export async function PATCH(
    req: Request,
    { params }: { params: Promise<{ noteId: string }> }
) {
    try {
        await connectDB();

        const { noteId } = await params;

        const body: unknown = await req.json();

        const { userId } = await auth();

        if (!userId) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Unauthorized",
                },
                { status: 401 }
            );
        }

        if (!isRecord(body)) {
            return NextResponse.json(
                { success: false, message: "Invalid note data" },
                { status: 400 }
            );
        }

        const updates: Record<string, unknown> = {};
        for (const field of ["title", "content", "theme"] as const) {
            if (Object.hasOwn(body, field)) {
                if (typeof body[field] !== "string") {
                    return NextResponse.json(
                        { success: false, message: `Invalid ${field}` },
                        { status: 400 }
                    );
                }
                updates[field] = body[field];
            }
        }

        if (Object.hasOwn(body, "tags")) {
            if (
                !Array.isArray(body.tags) ||
                !body.tags.every((tag) => typeof tag === "string")
            ) {
                return NextResponse.json(
                    { success: false, message: "Invalid tags" },
                    { status: 400 }
                );
            }
            updates.tags = body.tags;
        }

        for (const field of ["isFavorite", "isArchived"] as const) {
            if (Object.hasOwn(body, field)) {
                if (typeof body[field] !== "boolean") {
                    return NextResponse.json(
                        { success: false, message: `Invalid ${field}` },
                        { status: 400 }
                    );
                }
                updates[field] = body[field];
            }
        }

        if (Object.hasOwn(body, "workspaceId") || Object.hasOwn(body, "workspace")) {
            const workspaceValue = Object.hasOwn(body, "workspaceId")
                ? body.workspaceId
                : body.workspace;
            const workspaceSelection = await findWorkspaceSelection(
                workspaceValue,
                userId
            );
            if (!workspaceSelection) {
                return NextResponse.json(
                    { success: false, message: "Workspace not found" },
                    { status: 400 }
                );
            }
            updates.workspaceId = workspaceSelection.workspaceId;
            updates.workspace = workspaceSelection.workspaceName;
        }

        if (Object.keys(updates).length === 0) {
            return NextResponse.json(
                { success: false, message: "No supported note fields supplied" },
                { status: 400 }
            );
        }

        const updatedNote = await Note.findOneAndUpdate(
            {
                _id: noteId,
                userId,
            },
            updates,
            {
                returnDocument: "after",
            }
        );

        if (!updatedNote) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Note not found",
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Note updated successfully",
            data: updatedNote,
        });
    } catch (error) {
        return NextResponse.json(
            {
                success: false,
                message: "Failed to update note",
            },
            { status: 500 }
        );
    }
}



export async function DELETE(
    req: Request,
    { params }: { params: Promise<{ noteId: string }> }
) {
    try {
        await connectDB();

        const { noteId } = await params;

        const { userId } = await auth();

        if (!userId) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Unauthorized",
                },
                { status: 401 }
            );
        }

        const deletedNote = await Note.findOneAndDelete({
            _id: noteId,
            userId,
        });

        if (!deletedNote) {
            return NextResponse.json(
                {
                    success: false,
                    message: "Note not found",
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            success: true,
            message: "Note deleted successfully",
        });
    } catch (error) {
        return NextResponse.json(
            {
                success: false,
                message: "Failed to delete note",
            },
            { status: 500 }
        );
    }
}
