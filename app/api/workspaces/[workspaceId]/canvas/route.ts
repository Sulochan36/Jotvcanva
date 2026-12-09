import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import {
    getWorkspaceCanvasData,
    saveWorkspaceCanvasData,
} from "@/lib/workspace-canvas.data";
import { ExcalidrawSceneSaveSchema } from "@/lib/excalidraw-validation";

type RouteContext = {
    params: Promise<{ workspaceId: string }>;
};

export async function GET(_request: Request, { params }: RouteContext) {
    try {
        const { userId } = await auth();

        if (!userId) {
            return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
        }

        const { workspaceId } = await params;
        const scene = await getWorkspaceCanvasData(userId, workspaceId);

        if (!scene) {
            return NextResponse.json(
                { message: "Workspace not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(scene);
    } catch (error) {
        console.error("Canvas fetch failed:", error);
        return NextResponse.json(
            { message: "Failed to fetch canvas" },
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
        if (requestBody.length > 5_000_000) {
            return NextResponse.json(
                { message: "Canvas payload is too large" },
                { status: 413 }
            );
        }

        let body: unknown;
        try {
            body = JSON.parse(requestBody);
        } catch {
            return NextResponse.json({ message: "Invalid JSON" }, { status: 400 });
        }

        const parsed = ExcalidrawSceneSaveSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                {
                    message: "Invalid canvas scene",
                    errors: parsed.error.issues,
                },
                { status: 400 }
            );
        }

        const result = await saveWorkspaceCanvasData(
            userId,
            workspaceId,
            parsed.data
        );

        if (!result) {
            return NextResponse.json(
                { message: "Workspace not found" },
                { status: 404 }
            );
        }

        if (result.status === "conflict") {
            return NextResponse.json(
                { message: "Canvas version conflict. Reload before saving." },
                { status: 409 }
            );
        }

        return NextResponse.json(result.scene);
    } catch (error) {
        console.error("Canvas save failed:", error);
        return NextResponse.json(
            { message: "Failed to save canvas" },
            { status: 500 }
        );
    }
}