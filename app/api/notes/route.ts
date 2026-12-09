import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import Note from "@/models/note.model";

import { auth } from "@clerk/nextjs/server";
import { findWorkspaceSelection } from "@/lib/workspaces";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET() {
    try {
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

        await connectDB();

        const notes = await Note.find({
            userId,
        }).sort({ createdAt: -1 });

        return NextResponse.json({
            success: true,
            message: "Notes fetched successfully",
            data: notes,
        });
    } catch (error) {
        console.error(error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to fetch notes",
            },
            { status: 500 }
        );
    }
}


export async function POST(req: Request) {
    try {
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

        await connectDB();

        const body: unknown = await req.json();
        if (!isRecord(body) || typeof body.title !== "string" || typeof body.content !== "string") {
            return NextResponse.json(
                { success: false, message: "Invalid note data" },
                { status: 400 }
            );
        }

        const workspaceValue = Object.hasOwn(body, "workspaceId")
            ? body.workspaceId
            : body.workspace ?? "general";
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

        if (
            body.tags !== undefined &&
            (!Array.isArray(body.tags) ||
                !body.tags.every((tag) => typeof tag === "string"))
        ) {
            return NextResponse.json(
                { success: false, message: "Invalid tags" },
                { status: 400 }
            );
        }

        const note = await Note.create({
            userId,
            title: body.title,
            content: body.content,
            workspaceId: workspaceSelection.workspaceId,
            workspace: workspaceSelection.workspaceName,
            theme: typeof body.theme === "string" ? body.theme : "aurora",
            tags: Array.isArray(body.tags) ? body.tags : [],
            slug: body.title
                .toLowerCase()
                .replace(/\s+/g, "-") + `-${Date.now()}`,
        });

        return NextResponse.json(
            {
                success: true,
                message: "Note created successfully",
                data: note,
            },
            { status: 201 }
        );
    } catch (error) {
        console.error(error);

        return NextResponse.json(
            {
                success: false,
                message: "Failed to create note",
            },
            { status: 500 }
        );
    }
}