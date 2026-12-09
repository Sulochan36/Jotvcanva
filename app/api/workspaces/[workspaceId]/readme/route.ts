import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
    getWorkspaceReadmeData,
    saveWorkspaceReadmeData,
} from "@/lib/workspace.data";

type RouteContext = {
    params: Promise<{ workspaceId: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

export async function GET(_request: Request, { params }: RouteContext) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { workspaceId } = await params;
        // The data helper checks ownership and keeps an absent README distinct from a missing workspace.
        const result = await getWorkspaceReadmeData(userId, workspaceId);
        if (!result) {
            return NextResponse.json({ message: "Workspace not found" }, { status: 404 });
        }

        return NextResponse.json({
            content: result.readme.content,
            isGenerated: result.readme.isGenerated,
        });
    } catch (error) {
        console.error("README fetch failed:", error);
        return NextResponse.json(
            { message: "Failed to fetch README" },
            { status: 500 }
        );
    }
}

export async function PUT(request: Request, { params }: RouteContext) {
    try {
        const { userId } = await auth();
        if (!userId) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { workspaceId } = await params;

        const requestBody = await request.text();
        if (requestBody.length > 1_000_000) {
            return NextResponse.json(
                { message: "README payload is too large" },
                { status: 413 }
            );
        }

        let body: unknown;
        try {
            body = JSON.parse(requestBody);
        } catch {
            return NextResponse.json(
                { message: "Invalid JSON" },
                { status: 400 }
            );
        }

        if (
            !isRecord(body) ||
            !("content" in body) ||
            typeof body.content !== "string" ||
            body.content.length > 250_000
        ) {
            return NextResponse.json(
                { message: "README content must be under 250,000 characters" },
                { status: 400 }
            );
        }

        const document = await saveWorkspaceReadmeData(
            userId,
            workspaceId,
            body.content
        );
        if (!document) {
            return NextResponse.json({ message: "Workspace not found" }, { status: 404 });
        }

        return NextResponse.json({
            content: document.content,
            isGenerated: document.isGenerated,
            generatedAt: document.generatedAt,
            updatedAt: document.updatedAt,
        });
    } catch (error) {
        console.error("README save failed:", error);
        return NextResponse.json(
            { message: "Failed to save README" },
            { status: 500 }
        );
    }
}
