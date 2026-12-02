import { catalogByFile } from "@/data/catalogs";
import { servePdf } from "@/lib/downloads";

/**
 * GET/HEAD /catalogs/<file>.pdf → the catalog PDF from R2.
 *
 * Only files listed in src/data/catalogs.json resolve; anything else is a 404.
 * These URLs are printed inside the PDFs themselves, so they must stay stable.
 */
export const dynamic = "force-dynamic";

async function handle(request: Request, { params }: { params: Promise<{ file: string }> }) {
	const { file } = await params;
	const catalog = catalogByFile(file);
	if (!catalog) return new Response("Not found.", { status: 404 });
	return servePdf(request, catalog.key, file);
}

export { handle as GET, handle as HEAD };
