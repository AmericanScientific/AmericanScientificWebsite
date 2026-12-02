import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * Serve a PDF from the `amsci-downloads` R2 bucket on our own origin.
 *
 * Used by /catalogs/<file>.pdf and /classroom-packs/guides/<file>.pdf. Callers
 * pass only keys from their own allowlist (the data files), never a raw path
 * from the request, so this can't be used to read arbitrary bucket objects.
 *
 * - Range requests are passed through so browser PDF viewers can open a large
 *   catalog at page 1 without downloading all ~25 MB first.
 * - `?download=1` switches Content-Disposition to attachment (a real "save").
 * - `no-cache` + ETag: browsers revalidate on every open (a cheap 304 when
 *   unchanged), so a PDF replaced in place shows up immediately.
 */
export async function servePdf(request: Request, key: string, filename: string): Promise<Response> {
	let bucket: R2Bucket | undefined;
	try {
		bucket = (getCloudflareContext().env as { DOWNLOADS?: R2Bucket }).DOWNLOADS;
	} catch {
		// No Cloudflare context (plain `next dev`).
	}
	if (!bucket) return new Response("Downloads are not available here.", { status: 503 });

	const isHead = request.method === "HEAD";
	const object = isHead
		? await bucket.head(key)
		: await bucket.get(key, { range: request.headers, onlyIf: request.headers });
	if (!object) return new Response("Not found.", { status: 404 });

	const download = new URL(request.url).searchParams.get("download") === "1";
	const headers = new Headers();
	object.writeHttpMetadata(headers);
	headers.set("Content-Type", "application/pdf");
	headers.set("ETag", object.httpEtag);
	headers.set("Accept-Ranges", "bytes");
	// Revalidate on every open: these URLs are stable and their PDFs get replaced
	// in place, so a cached copy must never outlive a replacement. The ETag makes
	// the check cheap (304, no body) when nothing changed. (Was max-age=3600, which
	// kept serving pre-fix PDFs with dead links for up to an hour.)
	headers.set("Cache-Control", "public, no-cache");
	headers.set("X-Content-Type-Options", "nosniff");
	headers.set("Content-Disposition", `${download ? "attachment" : "inline"}; filename="${filename}"`);

	if (isHead) {
		headers.set("Content-Length", String(object.size));
		return new Response(null, { status: 200, headers });
	}

	// `onlyIf` precondition failed (e.g. If-None-Match matched): R2 returns an object without a body.
	if (!("body" in object)) return new Response(null, { status: 304, headers });
	const body = (object as R2ObjectBody).body as ReadableStream;

	// R2's range object can carry keys whose value is undefined (seen locally:
	// `{ suffix: undefined }`), so test the values, not the keys.
	const range = (object as R2ObjectBody & { range?: { offset?: number; length?: number; suffix?: number } }).range;
	if (range && request.headers.has("range")) {
		let offset = 0;
		let length = object.size;
		if (typeof range.suffix === "number") {
			offset = Math.max(0, object.size - range.suffix);
			length = object.size - offset;
		} else {
			offset = typeof range.offset === "number" ? range.offset : 0;
			length = typeof range.length === "number" ? range.length : object.size - offset;
		}
		headers.set("Content-Range", `bytes ${offset}-${offset + length - 1}/${object.size}`);
		headers.set("Content-Length", String(length));
		return new Response(body, { status: 206, headers });
	}

	headers.set("Content-Length", String(object.size));
	return new Response(body, { status: 200, headers });
}
