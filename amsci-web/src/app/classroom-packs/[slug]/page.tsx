import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { ProductImage } from "@/components/ProductImage";
import { categoryTheme, type CategoryTheme } from "@/lib/categoryTheme";
import { canonicalMeta } from "@/lib/site";
import {
	CLASSROOM_PACKS,
	PACK_CLASS_SIZE,
	PACK_GROUPS,
	PACK_LESSON_MINUTES,
	PACK_SETUP_MINUTES,
	guideFileHref,
	guideHref,
	packBySlug,
} from "@/data/classroom-packs";
import { catalogPageData, loadPack, pricedSkus, type BoxTile } from "@/lib/classroom-packs";
import { PackPricingProvider } from "@/components/packs/PackPricing";
import { PackOrderBox, type PackOption } from "@/components/packs/PackOrderBox";
import { ComponentGuestNote, ComponentOrder } from "@/components/packs/ComponentOrder";
import { FULL_CATALOG, formatMegabytes } from "@/data/catalogs";

/**
 * One Classroom Pack, laid out like its page in the 2027 master catalog:
 * hero + order card with the class-time strip, 1 In the box, 2 setup, 3 the
 * activities, Deluxe extensions, then big ideas / teacher tips / safety.
 * Text: src/data/classroom-packs.ts. Pictures: scripts/build-pack-pages.py.
 *
 * Static + ISR like product pages: the HTML never contains a price; pricing and
 * every order control are resolved client-side after mount through one gated
 * bulk request (PackPricingProvider).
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
		openGraph: { images: [`/classroom-packs/art/${pack.slug}-setup.webp`] },
	};
}

function SectionHeading({ n, id, title, note, theme }: { n: number; id: string; title: string; note?: string; theme: CategoryTheme }) {
	return (
		<div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
			<h2 id={id} className="flex items-center gap-3 font-display text-2xl font-bold tracking-tight text-slate-900">
				<span className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-base text-white ${theme.tile}`} aria-hidden>
					{n}
				</span>
				{title}
			</h2>
			{note && <p className="text-sm text-slate-500">{note}</p>}
		</div>
	);
}

function Tile({ tile, theme }: { tile: BoxTile; theme: CategoryTheme }) {
	const link = tile.products.length === 1 ? tile.products[0].href : undefined;
	const fallback = tile.products[0]?.product;
	const media = (
		<div className="flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-slate-100 p-4">
			{tile.photo ? (
				/* eslint-disable-next-line @next/next/no-img-element */
				<img
					src={tile.photo.src}
					width={tile.photo.width}
					height={tile.photo.height}
					alt=""
					loading="lazy"
					className="max-h-full w-auto max-w-full object-contain mix-blend-multiply"
				/>
			) : fallback ? (
				<ProductImage product={fallback} className="h-full w-full rounded-xl" iconClassName="h-8 w-8" />
			) : null}
		</div>
	);
	return (
		<li className="group">
			{link ? (
				<Link href={link} tabIndex={-1} aria-hidden className="block transition-transform group-hover:-translate-y-0.5">
					{media}
				</Link>
			) : (
				media
			)}
			{tile.usage && <p className={`mt-3 text-sm font-semibold leading-snug ${theme.text}`}>{tile.usage}</p>}
			<h3 className="mt-1 font-semibold leading-snug text-slate-900">
				{link ? (
					<Link href={link} className="hover:text-brand-blue hover:underline">
						{tile.name}
					</Link>
				) : (
					tile.name
				)}
			</h3>
			<p className="mt-0.5 text-sm text-slate-500">
				{tile.products.length > 1
					? tile.products.map((p, i) => (
							<span key={p.product.sku}>
								{i > 0 && " / "}
								<Link href={p.href} className="hover:text-brand-blue hover:underline">
									{p.product.sku}
								</Link>
							</span>
						))
					: tile.skus.join(" / ")}
			</p>
		</li>
	);
}

function Mark({ mark, theme }: { mark: string; theme: CategoryTheme }) {
	return (
		<span className={`mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white ${theme.tile}`} aria-hidden>
			{mark === "check" ? (
				<svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
					<path d="M20 6 9 17l-5-5" />
				</svg>
			) : (
				mark
			)}
		</span>
	);
}

function BarList({ title, items, theme, id }: { title: string; items: string[]; theme: CategoryTheme; id: string }) {
	return (
		<section aria-labelledby={id}>
			<h2 id={id} className={`font-display text-xl font-bold ${theme.text}`}>
				{title}
			</h2>
			<ul className="mt-3 space-y-3">
				{items.map((t) => (
					<li key={t} className="flex gap-3 text-slate-700">
						<span className={`w-1 shrink-0 rounded-full ${theme.dot}`} aria-hidden />
						<span>{t}</span>
					</li>
				))}
			</ul>
		</section>
	);
}

export default async function ClassroomPackPage({ params }: { params: Promise<{ slug: string }> }) {
	const { slug } = await params;
	const pack = packBySlug(slug);
	if (!pack) notFound();

	const loaded = await loadPack(pack);
	const theme = categoryTheme(pack.themeSlug);
	const art = catalogPageData(pack.slug);
	const hasDeluxe = Boolean(pack.deluxeSku);
	const standardTiles = loaded.tiles.filter((t) => !t.deluxe);
	const deluxeTiles = loaded.tiles.filter((t) => t.deluxe);
	const shortName = pack.name.replace(/ Classroom Pack$/, "");
	const packImage = `/classroom-packs/art/${pack.slug}-setup.webp`;

	const options: PackOption[] = [];
	if (loaded.kit) {
		options.push({
			kind: "standard",
			label: "Standard",
			detail: `${standardTiles.length} components`,
			sku: loaded.kit.sku,
			title: pack.name,
			imageUrl: packImage,
		});
		if (hasDeluxe && loaded.deluxe) {
			options.push({
				kind: "deluxe",
				label: "Deluxe",
				detail: `Standard plus ${deluxeTiles.length} Deluxe ${deluxeTiles.length === 1 ? "add" : "adds"}`,
				sku: loaded.deluxe.sku,
				title: `${pack.name}, Deluxe`,
				imageUrl: packImage,
			});
		}
	}

	const orderRows = [
		{ label: "Classroom Pack", sku: pack.kitSku },
		...(pack.deluxeSku ? [{ label: "Deluxe box", sku: pack.deluxeSku }] : []),
	];
	const timeline = [
		{ label: "Setup", value: String(PACK_SETUP_MINUTES) },
		...pack.activities.map((a, i) => ({ label: `Act. ${i + 1}`, value: String(a.minutes) })),
	];
	const orderable = loaded.tiles.flatMap((t) => t.products.map((p) => ({ ...p, deluxe: t.deluxe, qtyInPack: t.qtyInPack })));
	const fullGuideUrl = guideFileHref(pack.fullGuide.file);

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

				{/* Hero band + order card, as on the catalog page. */}
				<div className="relative mt-6 overflow-hidden rounded-3xl bg-slate-900 text-white shadow-lg">
					<div className={`absolute inset-0 bg-gradient-to-br opacity-90 ${theme.tile}`} aria-hidden />
					<div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 to-transparent" aria-hidden />
					<div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[1fr_24rem] lg:p-10">
						<div>
							<ul className="flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wider">
								{[pack.topic, `Grades ${pack.grades}`, PACK_CLASS_SIZE].map((c) => (
									<li key={c} className="rounded-full px-3 py-1 ring-1 ring-inset ring-white/70">
										{c}
									</li>
								))}
							</ul>
							<h1 className="mt-5 font-display text-4xl font-bold leading-tight tracking-tight sm:text-5xl">
								{shortName}
								<span className="mt-1 block text-xl font-semibold tracking-normal text-white/85 sm:text-2xl">Classroom Pack</span>
							</h1>
							<p className="mt-4 max-w-xl text-lg text-white/90">{pack.summary}</p>
							<p className="mt-4 text-sm font-medium text-white/80">
								1 pack = {PACK_CLASS_SIZE} ({PACK_GROUPS}) · Teacher&apos;s guide included
							</p>
						</div>

						<div>
							<div className="rounded-2xl bg-white p-5 text-slate-900 shadow-xl">
								<p className={`text-xs font-bold uppercase tracking-widest ${theme.text}`}>Order</p>
								<dl className="mt-2 divide-y divide-slate-100 border-t border-slate-100">
									{orderRows.map((r) => (
										<div key={r.sku} className="flex items-center justify-between gap-3 py-2">
											<dt className="text-slate-700">{r.label}</dt>
											<dd className={`font-bold ${theme.text}`}>{r.sku}</dd>
										</div>
									))}
								</dl>
								<ol className="mt-3 grid grid-cols-6 overflow-hidden rounded-xl border border-slate-200 text-center" aria-label="Class time in minutes">
									{timeline.map((t) => (
										<li key={t.label} className="border-r border-slate-200 px-0.5 py-1.5">
											<span className="block text-[0.6rem] font-semibold uppercase tracking-wide text-slate-500">{t.label}</span>
											<span className="block text-base font-bold text-slate-900">{t.value}</span>
										</li>
									))}
									<li className={`bg-gradient-to-br px-0.5 py-1.5 text-white ${theme.tile}`}>
										<span className="block text-[0.6rem] font-semibold uppercase tracking-wide">Class time</span>
										<span className="block text-base font-bold">{PACK_LESSON_MINUTES}m</span>
									</li>
								</ol>
							</div>
							<div className="text-slate-900">
								<PackOrderBox options={options} />
							</div>
						</div>
					</div>
				</div>

				{/* 1 In the box */}
				<section aria-labelledby="in-the-box" className="mt-12">
					<SectionHeading n={1} id="in-the-box" title="In the box" note={`1 pack = ${PACK_CLASS_SIZE} (${PACK_GROUPS})`} theme={theme} />
					<div className="mt-6 flex flex-col gap-8 lg:flex-row">
						<ul className="grid flex-1 grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
							{standardTiles.map((t) => (
								<Tile key={t.sku} tile={t} theme={theme} />
							))}
						</ul>
						{deluxeTiles.length > 0 && (
							<div className="border-t-2 border-dashed border-slate-300 pt-6 lg:w-[30%] lg:border-l-2 lg:border-t-0 lg:pl-6 lg:pt-0">
								<p className={`-mt-1 mb-4 inline-flex rounded-full bg-gradient-to-br px-3 py-1 text-xs font-bold uppercase tracking-wider text-white ${theme.tile}`}>
									Deluxe box adds
								</p>
								<ul className="grid grid-cols-2 gap-x-4 gap-y-8">
									{deluxeTiles.map((t) => (
										<Tile key={t.sku} tile={t} theme={theme} />
									))}
								</ul>
							</div>
						)}
					</div>
				</section>

				{/* 2 Setup */}
				<section aria-labelledby="setup" className="mt-14">
					<SectionHeading n={2} id="setup" title={pack.setup.title} theme={theme} />
					<div className="mt-6 grid gap-5 lg:grid-cols-12">
						{art && (
							<>
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img
									src={`/classroom-packs/art/${pack.slug}-setup.webp`}
									width={art.setup.width}
									height={art.setup.height}
									alt={pack.setup.artAlt}
									data-pack-hero
									className="h-auto w-full rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-6"
								/>
							</>
						)}
						<div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:order-last lg:col-span-3">
							<h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">{pack.setup.stepsTitle}</h3>
							<ol className="mt-4 space-y-3">
								{pack.setup.steps.map((s) => (
									<li key={s.text} className="flex gap-3 text-slate-700">
										<Mark mark={s.mark} theme={theme} />
										<span>
											<span className="sr-only">{s.mark === "check" ? "First: " : `Step ${s.mark}: `}</span>
											{s.text}
										</span>
									</li>
								))}
							</ol>
						</div>
						{art && (
							/* eslint-disable-next-line @next/next/no-img-element */
							<img
								src={`/classroom-packs/art/${pack.slug}-diagram.webp`}
								width={art.diagram.width}
								height={art.diagram.height}
								alt={pack.setup.diagramAlt}
								loading="lazy"
								className="h-auto w-full self-start rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-3"
							/>
						)}
					</div>
				</section>

				{/* 3 Activities */}
				<section aria-labelledby="activities" className="mt-14">
					<SectionHeading n={3} id="activities" title="Run the activities" theme={theme} />
					<ol className="mt-6 grid gap-4 md:grid-cols-2">
						{pack.activities.map((a, i) => (
							<li key={a.title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
								<span className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-lg font-bold text-white ${theme.tile}`} aria-hidden>
									{i + 1}
								</span>
								<div className="min-w-0">
									<h3 className="font-display text-lg font-bold text-slate-900">
										<span className="sr-only">Activity {i + 1}: </span>
										{a.title}
										<span className="ml-2 text-sm font-medium text-slate-500">{a.minutes} min</span>
									</h3>
									<dl className="mt-2 space-y-1.5 text-slate-700">
										{(
											[
												["Do", a.do],
												["Look for", a.lookFor],
												["Ask", a.ask],
											] as const
										).map(([k, v]) => (
											<div key={k}>
												<dt className={`mr-2 inline text-xs font-bold uppercase tracking-widest ${theme.text}`}>{k}</dt>
												<dd className="inline">{v}</dd>
											</div>
										))}
									</dl>
								</div>
							</li>
						))}
					</ol>

					{hasDeluxe && pack.deluxeExtensions && (
						<div className="mt-4 grid gap-4 rounded-2xl bg-slate-100 p-5 sm:p-6 md:grid-cols-[10rem_1fr_1fr_1fr]">
							<h3 className={`font-display text-xl font-bold ${theme.text}`}>Deluxe extensions</h3>
							{pack.deluxeExtensions.map((e) => (
								<p key={e} className="text-slate-700">
									{e}
								</p>
							))}
						</div>
					)}
				</section>

				<div className="mt-12 grid gap-8 border-t border-slate-200 pt-10 md:grid-cols-3">
					<BarList id="big-ideas" title="Big ideas" items={pack.bigIdeas} theme={theme} />
					<BarList id="teacher-tips" title="Teacher tips" items={pack.teacherTips} theme={theme} />
					<BarList id="safety" title="Safety" items={pack.safety} theme={theme} />
				</div>
				<p className="mt-6 text-sm text-slate-500">{pack.notIncluded}</p>

				<div className="mt-14 grid gap-6 lg:grid-cols-[1fr_22rem]">
					{/* Single components, for reorders and refills. */}
					{orderable.length > 0 && (
						<section aria-labelledby="components" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
							<h2 id="components" className="font-display text-xl font-bold text-slate-900">
								Order single components
							</h2>
							<p className="mt-1 text-sm text-slate-500">Every item in the pack is also sold on its own, for reorders and refills. Pack quantities here are items as sold.</p>
							<ComponentGuestNote />
							<ul className="mt-4 divide-y divide-slate-100">
								{orderable.map(({ product, href, deluxe, qtyInPack }) => (
									<li key={product.sku} className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center">
										<div className="flex min-w-0 flex-1 items-center gap-3">
											<Link href={href} tabIndex={-1} aria-hidden className="shrink-0">
												<ProductImage product={product} className="h-12 w-12 rounded-lg border border-slate-100" iconClassName="h-5 w-5" />
											</Link>
											<div className="min-w-0">
												<Link href={href} className="font-semibold leading-snug text-slate-900 hover:text-brand-blue hover:underline">
													{product.title}
												</Link>
												<p className="text-sm text-slate-500">
													Item {product.sku}
													{qtyInPack != null && ` · ${qtyInPack} in ${deluxe ? "Deluxe " : ""}pack`}
													{deluxe && qtyInPack == null && " · Deluxe add"}
												</p>
											</div>
										</div>
										<ComponentOrder sku={product.sku} title={product.title} imageUrl={product.imageUrl} />
									</li>
								))}
							</ul>
						</section>
					)}

					<section aria-labelledby="teachers-guide" className="self-start rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
						<h2 id="teachers-guide" className="font-display text-xl font-bold text-slate-900">
							Teacher&apos;s guide
						</h2>
						<p className="mt-3 text-sm text-slate-700">
							The full {pack.fullGuide.pages}-page guide: materials, background, step-by-step activities, diagrams,
							troubleshooting and standards. Preview it here or share it with your customers.
						</p>
						<p className="mt-2 text-xs text-slate-500">
							PDF · {pack.fullGuide.pages} pages · {formatMegabytes(pack.fullGuide.bytes)}
						</p>
						<div className="mt-5 flex flex-wrap gap-2">
							<a
								href={fullGuideUrl}
								target="_blank"
								rel="noopener"
								className="brand-gradient inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-blue/20 transition-all hover:shadow-xl hover:brightness-105"
							>
								View guide<span className="sr-only"> (PDF, opens in a new tab)</span>
							</a>
							<a
								href={`${fullGuideUrl}?download=1`}
								download
								className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
							>
								Download PDF
							</a>
						</div>
						<ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
							<li>
								<a href={guideFileHref(pack.booklet.file)} target="_blank" rel="noopener" className="font-semibold text-brand-blue hover:underline">
									Print booklet<span className="sr-only"> (PDF, opens in a new tab)</span>
								</a>
								<span className="text-slate-500"> · print double-sided, fold in half · {formatMegabytes(pack.booklet.bytes)}</span>
							</li>
							<li>
								<a href={guideHref(pack)} target="_blank" rel="noopener" className="font-semibold text-brand-blue hover:underline">
									1-page quick guide<span className="sr-only"> (PDF, opens in a new tab)</span>
								</a>
								<span className="text-slate-500"> · {formatMegabytes(pack.guide.bytes)}</span>
							</li>
						</ul>
						{art && (
							<a
								href={`${FULL_CATALOG.href}#page=${art.page}`}
								target="_blank"
								rel="noopener"
								className="mt-5 block text-sm font-semibold text-brand-blue hover:underline"
							>
								See it on page {art.page} of the 2027 catalog<span className="sr-only"> (PDF, opens in a new tab)</span> →
							</a>
						)}
					</section>
				</div>
			</div>
		</PackPricingProvider>
	);
}

