import { guideByFile } from "@/data/classroom-packs";
import { servePdf } from "@/lib/downloads";

/**
 * GET/HEAD /classroom-packs/guides/<file>.pdf → a pack's teacher's guide (1-page,
 * full, or print booklet) from R2. Only files named in src/data/classroom-packs.ts resolve.
 */
export const dynamic = "force-dynamic";

async function handle(request: Request, { params }: { params: Promise<{ file: string }> }) {
	const { file } = await params;
	const name = guideByFile(file);
	if (!name) return new Response("Not found.", { status: 404 });
	return servePdf(request, `classroom-packs/guides/${name}`, name);
}

export { handle as GET, handle as HEAD };
