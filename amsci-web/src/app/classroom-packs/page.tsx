import type { Metadata } from "next";
import Link from "next/link";
import { canonicalMeta } from "@/lib/site";
import { categoryTheme } from "@/lib/categoryTheme";
import { CategoryIcon } from "@/components/CategoryIcon";
import { PackPhotoGrid } from "@/components/packs/PackPhotoGrid";
import { CLASSROOM_PACKS, PACK_CLASS_SIZE, PACK_GROUPS, PACK_LESSON_MINUTES } from "@/data/classroom-packs";
import { loadPack } from "@/lib/classroom-packs";
import packCatalogPages from "@/data/pack-catalog-pages.json";

export const revalidate = 300;

export const metadata: Metadata = {
	title: "Classroom Packs - Wholesale",
	description: `Six ready-to-sell lesson packs for life science, chemistry, laboratory and physical science. Each pack equips ${PACK_CLASS_SIZE} (${PACK_GROUPS}) for a ${PACK_LESSON_MINUTES}-minute lesson.`,
	...canonicalMeta("/classroom-packs"),
};

/**
 * /classroom-packs: one card per pack. Static + ISR; no prices here (cards link
 * to the pack page, where pricing is gated). Card photos are the pack's own
 * NetSuite component photos (the kit items have no image of their own).
 */
export default async function ClassroomPacksPage() {
	const packs = await Promise.all(
		CLASSROOM_PACKS.map(async (pack) => {
			const loaded = await loadPack(pack);
			return { pack, photos: loaded.box.filter((l) => l.product?.imageUrl).slice(0, 4) };
		}),
	);

	return (
		<div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
			<h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Classroom Packs</h1>
			<p className="mt-3 max-w-3xl text-slate-600">
				Complete lesson kits, ready to sell. Each pack equips {PACK_CLASS_SIZE} ({PACK_GROUPS}) for a{" "}
				{PACK_LESSON_MINUTES}-minute lesson with 4 activities and includes a printed 1-page teacher&apos;s guide.
				Every component is also sold on its own for reorders and refills.
			</p>

			<ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
				{packs.map(({ pack, photos }) => {
					const theme = categoryTheme(pack.themeSlug);
					const href = `/classroom-packs/${pack.slug}`;
					return (
						<li key={pack.slug} className="card-hover relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
							{photos.length > 0 ? (
								<PackPhotoGrid products={photos.map((l) => l.product!)} className="gap-px bg-slate-100" decorative />
							) : pack.slug in packCatalogPages ? (
								// No component photos until the kit syncs: top of the pack's catalog page.
								/* eslint-disable-next-line @next/next/no-img-element */
								<img
									src={`/classroom-packs/catalog/${pack.slug}.webp`}
									alt=""
									loading="lazy"
									className="aspect-[4/3] w-full border-b border-slate-100 object-cover object-top"
								/>
							) : (
								<div className={`flex aspect-[2/1] items-center justify-center bg-gradient-to-br text-white ${theme.tile}`} aria-hidden>
									<CategoryIcon slug={pack.themeSlug} className="h-16 w-16" />
								</div>
							)}
							<div className="flex flex-1 flex-col p-5">
								<div className="flex flex-wrap items-center gap-2">
									<span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${theme.chip}`}>
										<CategoryIcon slug={pack.themeSlug} className="h-3 w-3" />
										{pack.subject}
									</span>
									<span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
										Grades {pack.grades}
									</span>
								</div>
								<h2 className="mt-3 font-display text-lg font-bold leading-snug text-slate-900">
									{/* Stretched link: the whole card is clickable, one link per card for screen readers. */}
									<Link href={href} className="after:absolute after:inset-0 after:rounded-2xl hover:text-brand-blue focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-brand-blue">
										{pack.name}
									</Link>
								</h2>
								<p className="mt-1 text-sm font-medium text-slate-500">{PACK_CLASS_SIZE}</p>
								<p className="mt-2 text-sm text-slate-600">{pack.summary}</p>
								<span className="mt-auto pt-4 text-sm font-semibold text-brand-blue" aria-hidden>
									View pack →
								</span>
							</div>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
