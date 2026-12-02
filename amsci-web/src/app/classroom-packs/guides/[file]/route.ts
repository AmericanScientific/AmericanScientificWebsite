import { packByGuideFile } from "@/data/classroom-packs";
import { servePdf } from "@/lib/downloads";

/**
 * GET/HEAD /classroom-packs/guides/<file>.pdf → a pack's 1-page teacher's guide
 * from R2. Only the 6 files named in src/data/classroom-packs.ts resolve.
 */
export const dynamic = "force-dynamic";

async function handle(request: Request, { params }: { params: Promise<{ file: string }> }) {
	const { file } = await params;
	const pack = packByGuideFile(file);
	if (!pack) return new Response("Not found.", { status: 404 });
	return servePdf(request, `classroom-packs/guides/${pack.guide.file}`, pack.guide.file);
}

export { handle as GET, handle as HEAD };
