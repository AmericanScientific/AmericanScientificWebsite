import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ProductImage";
import { CategoryIcon } from "@/components/CategoryIcon";
import { categoryTheme } from "@/lib/categoryTheme";
import { canonicalMeta } from "@/lib/site";
import {
	CLASSROOM_PACKS,
	PACK_CLASS_SIZE,
	PACK_GROUPS,
	PACK_LESSON_MINUTES,
	guideHref,
	packBySlug,
	type ClassroomPack,
} from "@/data/classroom-packs";
import { loadPack, pricedSkus, type BoxLine } from "@/lib/classroom-packs";
import { PackPricingProvider } from "@/components/packs/PackPricing";
import { PackOrderBox, type PackOption } from "@/components/packs/PackOrderBox";
import { PackPhotoGrid } from "@/components/packs/PackPhotoGrid";
import { ComponentGuestNote, ComponentOrder } from "@/components/packs/ComponentOrder";
import { FULL_CATALOG, formatMegabytes } from "@/data/catalogs";
import packCatalogPages from "@/data/pack-catalog-pages.json";

/**
 * One Classroom Pack. Static + ISR like product pages: the HTML never contains a
 * price; pricing and every order control are resolved client-side after mount
 * through one gated bulk request (PackPricingProvider). Box contents come from
 * the NetSuite Kit item's members (src/lib/classroom-packs.ts).
 */
export const revalidate = 300;

export function generateStaticParams() {
	return CLASSROOM_PACKS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
	const { slug } = await params;
	const pack = packBySlug(slug);
	if (!pack) return { title: "Classroom Pack not found" };
	return {
		title: `${pack.name} - Wholesale`,
		description: `${pack.summary} ${pack.subject}, grades ${pack.grades}. One pack equips ${PACK_CLASS_SIZE} (${PACK_GROUPS}).`,
		...canonicalMeta(`/classroom-packs/${pack.slug}`),
	};
}

function BoxRow({ line, note }: { line: BoxLine; note?: string }) {
	const p = line.product;
	const title = p?.title ?? `Item ${line.sku}`;
	return (
		<li className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
			<div className="flex min-w-0 flex-1 items-center gap-4">
				<div data-component-media={line.sku} className="shrink-0">
					{p ? (
						<Link href={line.href!} tabIndex={-1} aria-hidden>
							<ProductImage product={p} className="h-20 w-20 rounded-xl border border-slate-100" iconClassName="h-8 w-8" />
						</Link>
					) : (
						<div className="h-20 w-20 rounded-xl bg-slate-100" aria-hidden />
					)}
				</div>
				<div className="min-w-0">
					<h3 className="font-semibold leading-snug text-slate-900">
						{p ? (
							<Link href={line.href!} className="hover:text-brand-blue hover:underline">
								{title}
							</Link>
						) : (
							title
						)}
					</h3>
					<p className="mt-1 text-sm text-slate-500">Item {line.sku}</p>
					<p className="mt-2 inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
						{note ?? `Qty in pack: ${line.qty}`}
					</p>
				</div>
			</div>
			{p && <ComponentOrder sku={p.sku} title={p.title} imageUrl={p.imageUrl} />}
		</li>
	);
}

function Facts({ pack, activities }: { pack: ClassroomPack; activities: number }) {
	const facts = [
		`1 pack = ${PACK_CLASS_SIZE} (${PACK_GROUPS})`,
		`${PACK_LESSON_MINUTES}-minute lesson`,
		`${activities} activities`,
		"Includes a printed 1-page teacher's guide",
	];
	return (
		<ul className="mt-5 grid gap-2 text-sm text-slate-700 sm:grid-cols-2">
			{facts.map((f) => (
				<li key={f} className="flex items-start gap-2">
					<svg viewBox="0 0 24 24" className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
						<path d="M20 6 9 17l-5-5" />
					</svg>
					{f}
				</li>
			))}
			<li className="sr-only">Grades {pack.grades}</li>
		</ul>
	);
}

export default async function ClassroomPackPage({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params;
	const pack = packBySlug(slug);
	if (!pack) notFound();

	const loaded = await loadPack(pack);
	const theme = categoryTheme(pack.themeSlug);
	const heroLines = loaded.box.filter((l) => l.product?.imageUrl).slice(0, 4);
	const hasDeluxe = Boolean(pack.deluxeSku && loaded.deluxe);

	const options: PackOption[] = [];
	if (loaded.kit) {
		options.push({
			kind: "standard",
			label: "Standard",
			detail: `${loaded.box.length} components`,
			sku: loaded.kit.sku,
			title: pack.name,
			imageUrl: heroLines[0]?.product?.imageUrl ?? "",
		});
		if (hasDeluxe && loaded.deluxe) {
			options.push({
				kind: "deluxe",
				label: "Deluxe",
				detail: `Standard plus ${loaded.deluxeAdds.length} Deluxe ${loaded.deluxeAdds.length === 1 ? "add" : "adds"}`,
				sku: loaded.deluxe.sku,
				title: `${pack.name}, Deluxe`,
				imageUrl: heroLines[0]?.product?.imageUrl ?? "",
			});
		}
	}

	const guideUrl = guideHref(pack);
	// The pack's page from the 2027 master catalog (scripts/build-pack-pages.py).
	const catalogPage = (packCatalogPages as Record<string, { page: number; width: number; height: number }>)[pack.slug];

	return (
		<PackPricingProvider skus={pricedSkus(loaded)}>
			<div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
				<nav aria-label="Breadcrumb" className="text-sm text-slate-500">
					<ol className="flex flex-wrap items-center gap-1.5">
						<li>
							<Link href="/classroom-packs" className="hover:text-slate-900 hover:underline">
								Classroom Packs
							</Link>
						</li>
						<li aria-hidden>/</li>
						<li aria-current="page" className="text-slate-700">
							{pack.name}
						</li>
					</ol>
				</nav>

				{/* Hero */}
				<div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
					<div data-pack-hero className="order-2 lg:order-1">
						{heroLines.length > 0 ? (
							<PackPhotoGrid
								products={heroLines.map((l) => l.product!)}
								className="gap-3"
								tileClassName="rounded-2xl border border-slate-100 shadow-sm"
							/>
						) : catalogPage ? (
							// No component photos until the kit syncs: show the top of the catalog page.
							/* eslint-disable-next-line @next/next/no-img-element */
							<img
								src={`/classroom-packs/catalog/${pack.slug}.webp`}
								alt=""
								className="aspect-[4/3] w-full rounded-3xl border border-slate-200 object-cover object-top shadow-sm"
							/>
						) : (
							<div className={`flex aspect-[4/3] items-center justify-center rounded-3xl bg-gradient-to-br text-white ${theme.tile}`} aria-hidden>
								<CategoryIcon slug={pack.themeSlug} className="h-24 w-24" />
							</div>
						)}
					</div>

					<div className="order-1 lg:order-2">
						<div className="flex flex-wrap items-center gap-2">
							<span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide ring-1 ring-inset ${theme.chip}`}>
								<CategoryIcon slug={pack.themeSlug} className="h-3.5 w-3.5" />
								{pack.subject}
							</span>
							<span className="inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-700">
								Grades {pack.grades}
							</span>
						</div>
						<h1 className="mt-4 font-display text-3xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
							{pack.name}
						</h1>
						<p className="mt-3 text-lg text-slate-600">{pack.summary}</p>
						<Facts pack={pack} activities={pack.activities.length} />
						<PackOrderBox options={options} />
					</div>
				</div>

				{/* The pack's page from the 2027 catalog: the full layout with every
				    graphic. Interim until this page is rebuilt natively; the text
				    version is in "Lesson details" below. */}
				{catalogPage && (
					<section aria-labelledby="catalog-page" className="mt-16">
						<div className="flex flex-wrap items-end justify-between gap-3">
							<h2 id="catalog-page" className="font-display text-2xl font-bold tracking-tight text-slate-900">
								From the 2027 catalog
							</h2>
							<a
								href={`${FULL_CATALOG.href}#page=${catalogPage.page}`}
								target="_blank"
								rel="noopener"
								className="text-sm font-semibold text-brand-blue hover:underline"
							>
								Open page {catalogPage.page} in the catalog PDF
								<span className="sr-only"> (opens in a new tab)</span> →
							</a>
						</div>
						<a
							href={`${FULL_CATALOG.href}#page=${catalogPage.page}`}
							target="_blank"
							rel="noopener"
							className="mt-4 block overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-lg"
						>
							{/* eslint-disable-next-line @next/next/no-img-element */}
							<img
								src={`/classroom-packs/catalog/${pack.slug}.webp`}
								width={catalogPage.width}
								height={catalogPage.height}
								alt={`2027 catalog page ${catalogPage.page}: ${pack.name}. What's in the box with quantities per group, how to set up the stations, the 4 activities, big ideas, teacher tips and safety. A text version is under Lesson details below.`}
								className="h-auto w-full"
								loading="lazy"
							/>
						</a>
					</section>
				)}

				{/* What's in the box */}
				{loaded.kit && (
					<section aria-labelledby="in-the-box" className="mt-16">
						<h2 id="in-the-box" className="font-display text-2xl font-bold tracking-tight text-slate-900">
							Order single components
						</h2>
						<p className="mt-2 max-w-2xl text-slate-500">
							Everything in the {hasDeluxe ? "Standard " : ""}pack is also sold on its own, for reorders and
							refills. Quantities are items as sold (for example, 2 packs of 15).
						</p>
						<ComponentGuestNote />
						<ul className="mt-6 grid gap-3">
							{loaded.box.map((l) => (
								<BoxRow key={l.sku} line={l} />
							))}
						</ul>

						{hasDeluxe && loaded.deluxeAdds.length > 0 && (
							<div className="mt-10 rounded-3xl border-2 border-dashed border-brand-blue/30 bg-brand-blue/[0.03] p-4 sm:p-6">
								<h3 className="font-display text-xl font-bold text-slate-900">Deluxe pack adds</h3>
								<p className="mt-1 text-sm text-slate-500">
									Item {loaded.deluxe!.sku} includes everything above, plus:
								</p>
								<ul className="mt-4 grid gap-3">
									{loaded.deluxeAdds.map((l) => (
										<BoxRow
											key={l.sku}
											line={l}
											note={
												l.standardQty
													? `+${l.qty} more (qty in Deluxe pack: ${l.standardQty + l.qty})`
													: `Qty in Deluxe pack: ${l.qty}`
											}
										/>
									))}
								</ul>
							</div>
						)}
					</section>
				)}

				{/* Text version of the catalog page (accessible + searchable). */}
				<details className="mt-12 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
					<summary className="cursor-pointer font-display text-xl font-bold text-slate-900">
						Lesson details (text version)
					</summary>
				<section aria-labelledby="activities" className="mt-6">
					<h2 id="activities" className="font-display text-2xl font-bold tracking-tight text-slate-900">
						The {pack.activities.length} activities
					</h2>
					<p className="mt-2 text-slate-500">
						{PACK_LESSON_MINUTES}-minute lesson: 5 minutes of setup, then {pack.activities.length} activities.
					</p>
					<ol className="mt-6 grid gap-4 sm:grid-cols-2">
						{pack.activities.map((a, i) => (
							<li key={a.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
								<div className="flex items-center justify-between gap-3">
									<h3 className="font-display text-lg font-bold text-slate-900">
										<span className={`mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br text-sm text-white ${theme.tile}`} aria-hidden>
											{i + 1}
										</span>
										<span className="sr-only">Activity {i + 1}: </span>
										{a.title}
									</h3>
									<span className="shrink-0 text-xs font-semibold text-slate-400">{a.minutes} min</span>
								</div>
								<dl className="mt-4 space-y-2 text-sm">
									{(
										[
											["Do", a.do],
											["Look for", a.lookFor],
											["Ask", a.ask],
										] as const
									).map(([k, v]) => (
										<div key={k} className="grid grid-cols-[5.5rem_1fr] gap-2">
											<dt className="text-xs font-semibold uppercase tracking-wider text-slate-500">{k}</dt>
											<dd className="text-slate-700">{v}</dd>
										</div>
									))}
								</dl>
							</li>
						))}
					</ol>
					{hasDeluxe && pack.deluxeExtensions && (
						<div className="mt-4 rounded-2xl border-2 border-dashed border-brand-blue/30 bg-brand-blue/[0.03] p-5">
							<h3 className="font-display text-lg font-bold text-slate-900">Deluxe extensions</h3>
							<ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-slate-700">
								{pack.deluxeExtensions.map((e) => (
									<li key={e}>{e}</li>
								))}
							</ul>
						</div>
					)}
				</section>

				<div className="mt-8 grid gap-6 lg:grid-cols-2">
					<section aria-labelledby="students-learn" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
						<h2 id="students-learn" className="font-display text-xl font-bold text-slate-900">
							Students learn
						</h2>
						<ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
							{pack.bigIdeas.map((b) => (
								<li key={b}>{b}</li>
							))}
						</ul>
					</section>
					<section aria-labelledby="safety" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
						<h2 id="safety" className="font-display text-xl font-bold text-slate-900">
							Safety
						</h2>
						<ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-slate-700">
							{pack.safety.map((s) => (
								<li key={s}>{s}</li>
							))}
						</ul>
						<h3 className="mt-6 text-xs font-semibold uppercase tracking-wider text-slate-500">Not included</h3>
						<p className="mt-2 text-sm text-slate-700">{pack.notIncluded}</p>
					</section>
				</div>
				</details>

				<div className="mt-8 max-w-xl">
					<section aria-labelledby="teachers-guide" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
						<h2 id="teachers-guide" className="font-display text-xl font-bold text-slate-900">
							Teacher&apos;s guide
						</h2>
						<p className="mt-3 text-sm text-slate-700">
							A printed 1-page guide ships in every pack. Preview it here or share it with your customers.
						</p>
						<p className="mt-2 text-xs text-slate-500">PDF · 1 page · {formatMegabytes(pack.guide.bytes)}</p>
						<div className="mt-5 flex flex-wrap gap-2">
							<a
								href={guideUrl}
								target="_blank"
								rel="noopener"
								className="brand-gradient inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-blue/20 transition-all hover:shadow-xl hover:brightness-105"
							>
								View guide<span className="sr-only"> (PDF, opens in a new tab)</span>
							</a>
							<a
								href={`${guideUrl}?download=1`}
								download
								className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
							>
								Download PDF
							</a>
						</div>
					</section>
				</div>
			</div>
		</PackPricingProvider>
	);
}
