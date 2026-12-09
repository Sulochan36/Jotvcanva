import { lookup } from "node:dns/promises";
import {
    request as httpRequest,
    type ClientRequest,
    type LookupAddress,
    type IncomingMessage,
    type RequestOptions,
} from "node:http";
import { request as httpsRequest } from "node:https";
import { isIP } from "node:net";
import { load } from "cheerio";
import ipaddr from "ipaddr.js";
import {
    getWorkspaceDirectoryById,
} from "@/lib/workspace.data";
import {
    UrlPreviewMetadataSchema,
    type UrlPreviewMetadata,
} from "@/lib/url-preview.validation";


const MAX_REDIRECTS = 3;
const MAX_HTML_BYTES = 1_000_000;
const REQUEST_TIMEOUT_MS = 8_000;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export class UrlPreviewError extends Error {
    constructor(
        message: string,
        readonly status: 400 | 502 | 504
    ) {
        super(message);
        this.name = "UrlPreviewError";
    }
}

type HtmlResponse = {
    status: number;
    location?: string;
    html: string;
};

function normalizeWebUrl(input: string | URL): URL {
    let url: URL;

    try {
        url = input instanceof URL ? new URL(input.href) : new URL(input);
    } catch {
        throw new UrlPreviewError("Enter a valid website URL.", 400);
    }

    if (
        (url.protocol !== "http:" && url.protocol !== "https:") ||
        url.username ||
        url.password
    ) {
        throw new UrlPreviewError(
            "Only public HTTP or HTTPS website URLs are supported.",
            400
        );
    }

    const defaultPort = url.protocol === "https:" ? "443" : "80";
    if (url.port && url.port !== defaultPort) {
        throw new UrlPreviewError("This website port is not supported.", 400);
    }

    const hostname = url.hostname
        .replace(/^\[|\]$/g, "")
        .replace(/\.$/, "")
        .toLowerCase();

    if (
        !hostname ||
        isIP(hostname) !== 0 ||
        hostname === "localhost" ||
        hostname.endsWith(".localhost") ||
        hostname.endsWith(".local") ||
        hostname.endsWith(".internal")
    ) {
        throw new UrlPreviewError(
            "The URL must point to a public website.",
            400
        );
    }

    url.hostname = hostname;
    url.hash = "";

    return url;
}

function isPublicAddress(address: string): boolean {
    try {
        return ipaddr.parse(address).range() === "unicast";
    } catch {
        return false;
    }
}

async function resolvePublicAddresses(
    hostname: string,
    timeoutMs: number
): Promise<LookupAddress[]> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let addresses: LookupAddress[];

    try {
        addresses = await Promise.race([
            lookup(hostname, { all: true, verbatim: true }),
            new Promise<never>((_, reject) => {
                timer = setTimeout(
                    () =>
                        reject(
                            new UrlPreviewError(
                                "The website took too long to respond.",
                                504
                            )
                        ),
                    timeoutMs
                );
            }),
        ]);
    } catch (error) {
        if (error instanceof UrlPreviewError) {
            throw error;
        }

        throw new UrlPreviewError(
            "The website host could not be resolved.",
            502
        );
    } finally {
        if (timer) {
            clearTimeout(timer);
        }
    }

    if (
        addresses.length === 0 ||
        addresses.some(({ address }) => !isPublicAddress(address))
    ) {
        throw new UrlPreviewError(
            "The URL must point to a public website.",
            400
        );
    }

    return addresses;
}

function requestHtml(
    url: URL,
    addresses: LookupAddress[],
    timeoutMs: number
): Promise<{ status: number; location?: string; html: string }> {
    return new Promise((resolve, reject) => {
        let request: ClientRequest;
        let timer: ReturnType<typeof setTimeout>;
        let settled = false;

        const finish = (error?: Error, result?: HtmlResponse) => {
            if (settled) {
                return;
            }

            settled = true;
            clearTimeout(timer);

            if (error) {
                reject(error);
            } else if (result) {
                resolve(result);
            } else {
                reject(new Error("The website returned an empty response."));
            }
        };

        const options: RequestOptions = {
            method: "GET",
            agent: false,
            headers: {
                Accept: "text/html,application/xhtml+xml",
                "Accept-Encoding": "identity",
                "User-Agent": "JotCanva URL Preview",
            },
            // Use the already-checked DNS answers for the connection itself.
            lookup: (_hostname, lookupOptions, callback) => {
                if (lookupOptions.all) {
                    callback(null, addresses);
                } else {
                    callback(
                        null,
                        addresses[0].address,
                        addresses[0].family
                    );
                }
            },
        };

        const handleResponse = (response: Parameters<
            NonNullable<RequestOptions["lookup"]>
        >[0] extends never ? never : import("node:http").IncomingMessage) => {
            const status = response.statusCode ?? 0;
            const locationHeader = response.headers.location;
            const location = Array.isArray(locationHeader)
                ? locationHeader[0]
                : locationHeader;

            if (REDIRECT_STATUSES.has(status)) {
                response.resume();
                finish(undefined, {
                    status,
                    location,
                    html: "",
                });
                return;
            }

            if (status !== 200) {
                response.resume();
                finish(
                    new UrlPreviewError(
                        "The website did not provide a preview.",
                        502
                    )
                );
                return;
            }

            const contentType =
                response.headers["content-type"]
                    ?.split(";")[0]
                    ?.trim()
                    .toLowerCase() ?? "";

            if (
                contentType !== "text/html" &&
                contentType !== "application/xhtml+xml"
            ) {
                response.resume();
                finish(
                    new UrlPreviewError(
                        "That URL does not point to an HTML page.",
                        502
                    )
                );
                return;
            }

            const encoding = response.headers["content-encoding"];
            if (encoding && encoding !== "identity") {
                response.resume();
                finish(
                    new UrlPreviewError(
                        "The website returned an unsupported response format.",
                        502
                    )
                );
                return;
            }

            const declaredLength = Number(
                response.headers["content-length"]
            );
            if (
                Number.isFinite(declaredLength) &&
                declaredLength > MAX_HTML_BYTES
            ) {
                response.resume();
                finish(
                    new UrlPreviewError(
                        "The website page is too large to preview.",
                        502
                    )
                );
                return;
            }

            const chunks: Buffer[] = [];
            let receivedBytes = 0;

            response.on("data", (chunk: Buffer) => {
                const buffer = Buffer.from(chunk);
                receivedBytes += buffer.length;

                if (receivedBytes > MAX_HTML_BYTES) {
                    request.destroy(
                        new UrlPreviewError(
                            "The website page is too large to preview.",
                            502
                        )
                    );
                    return;
                }

                chunks.push(buffer);
            });

            response.on("end", () => {
                finish(undefined, {
                    status,
                    html: Buffer.concat(chunks).toString("utf8"),
                });
            });

            response.on("error", (error) => finish(error));
            response.on("aborted", () =>
                finish(
                    new UrlPreviewError(
                        "The website response ended unexpectedly.",
                        502
                    )
                )
            );
        };

        request =
            url.protocol === "https:"
                ? httpsRequest(url, options, handleResponse)
                : httpRequest(url, options, handleResponse);

        request.on("error", (error) => finish(error));

        timer = setTimeout(
            () =>
                request.destroy(
                    new UrlPreviewError(
                        "The website took too long to respond.",
                        504
                    )
                ),
            timeoutMs
        );

        request.end();
    });
}

async function fetchPageHtml(inputUrl: string) {
    let currentUrl = normalizeWebUrl(inputUrl);
    const deadline = Date.now() + REQUEST_TIMEOUT_MS;

    for (let redirectCount = 0; redirectCount <= MAX_REDIRECTS; redirectCount++) {
        const remainingMs = deadline - Date.now();
        if (remainingMs <= 0) {
            throw new UrlPreviewError(
                "The website took too long to respond.",
                504
            );
        }

        const addresses = await resolvePublicAddresses(
            currentUrl.hostname,
            remainingMs
        );

        let response: HtmlResponse;
        try {
            response = await requestHtml(currentUrl, addresses, remainingMs);
        } catch (error) {
            if (error instanceof UrlPreviewError) {
                throw error;
            }

            throw new UrlPreviewError(
                "Could not retrieve the website preview.",
                502
            );
        }

        if (REDIRECT_STATUSES.has(response.status)) {
            if (!response.location || redirectCount === MAX_REDIRECTS) {
                throw new UrlPreviewError(
                    "The website redirected too many times.",
                    502
                );
            }

            try {
                currentUrl = normalizeWebUrl(
                    new URL(response.location, currentUrl)
                );
            } catch (error) {
                if (error instanceof UrlPreviewError) {
                    throw error;
                }

                throw new UrlPreviewError(
                    "The website redirected to an invalid URL.",
                    400
                );
            }

            continue;
        }

        return { url: currentUrl, html: response.html };
    }

    throw new UrlPreviewError("Could not retrieve the website preview.", 502);
}

function cleanText(value: string, maxLength: number): string {
    return value.replace(/\s+/g, " ").trim().slice(0, maxLength);
}

async function getSafeImageUrl(
    rawImageUrl: string,
    pageUrl: URL
): Promise<string | null> {
    let imageUrl: URL;

    try {
        imageUrl = normalizeWebUrl(new URL(rawImageUrl, pageUrl));
        await resolvePublicAddresses(imageUrl.hostname, REQUEST_TIMEOUT_MS);
    } catch (error) {
        if (error instanceof UrlPreviewError || error instanceof TypeError) {
            return null;
        }

        throw error;
    }

    return imageUrl.href;
}

/**
 * Confirms workspace ownership before making an outbound request, then returns
 * only the page metadata needed to build a URL card.
 */
export async function getUrlPreviewData(
    userId: string,
    workspaceId: string,
    rawUrl: string
): Promise<UrlPreviewMetadata | null> {
    const workspace = await getWorkspaceDirectoryById(userId, workspaceId);
    if (!workspace) {
        return null;
    }

    const page = await fetchPageHtml(rawUrl);
    const $ = load(page.html);

    const meta = (selector: string) =>
        $(selector).first().attr("content")?.trim() ?? "";

    const title = cleanText(
        meta('meta[property="og:title"]') ||
        meta('meta[name="twitter:title"]') ||
        $("title").first().text() ||
        page.url.hostname,
        300
    );

    const description = cleanText(
        meta('meta[property="og:description"]') ||
        meta('meta[name="description"]') ||
        meta('meta[name="twitter:description"]'),
        1200
    );

    const rawImageUrl =
        meta('meta[property="og:image"]') ||
        meta('meta[name="twitter:image"]');

    const imageUrl = rawImageUrl
        ? await getSafeImageUrl(rawImageUrl, page.url)
        : null;

    const siteName = cleanText(
        meta('meta[property="og:site_name"]') || page.url.hostname,
        200
    );

    return UrlPreviewMetadataSchema.parse({
        url: page.url.href,
        title: title || page.url.hostname,
        description: description || null,
        siteName: siteName || null,
        imageUrl,
    });
}