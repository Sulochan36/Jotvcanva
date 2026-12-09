import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { UrlPreviewRequestSchema } from "@/lib/url-preview.validation";
import {
    getUrlPreviewData,
    UrlPreviewError,
} from "@/lib/url-preview.service";

export const runtime = "nodejs";

type RouteContext = {
    params: Promise<{ workspaceId: string }>;
};

export async function POST(request: Request, { params }: RouteContext) {
    try {
        const { userId } = await auth();

        if (!userId) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        const requestText = await request.text();
        if (requestText.length > 10_000) {
            return NextResponse.json(
                { message: "Request is too large" },
                { status: 413 }
            );
        }

        let body: unknown;
        try {
            body = JSON.parse(requestText);
        } catch {
            return NextResponse.json(
                { message: "Invalid JSON" },
                { status: 400 }
            );
        }

        const parsed = UrlPreviewRequestSchema.safeParse(body);
        if (!parsed.success) {
            return NextResponse.json(
                {
                    message: "Enter a valid HTTP or HTTPS URL",
                    errors: parsed.error.issues,
                },
                { status: 400 }
            );
        }

        const { workspaceId } = await params;
        const preview = await getUrlPreviewData(
            userId,
            workspaceId,
            parsed.data.url
        );

        if (!preview) {
            return NextResponse.json(
                { message: "Workspace not found" },
                { status: 404 }
            );
        }

        return NextResponse.json(preview);
    } catch (error) {
        if (error instanceof UrlPreviewError) {
            return NextResponse.json(
                { message: error.message },
                { status: error.status }
            );
        }

        console.error("URL preview request failed:", error);
        return NextResponse.json(
            { message: "Could not create the URL preview" },
            { status: 500 }
        );
    }
}