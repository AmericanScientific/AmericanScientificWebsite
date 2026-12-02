import type { Metadata } from "next";
import Link from "next/link";
import { canonicalMeta } from "@/lib/site";
import { FULL_CATALOG, SECTION_CATALOGS, formatMegabytes, type CatalogPdf } from "@/data/catalogs";

export const metadata: Metadata = {
	title: "2027 Wholesale Catalogs",
	description:
		"Download the American Scientific 2027 Wholesale Catalog or a section catalog: Chemistry, Laboratory, Plasticware, Life Sciences, and Physics & Physical Science.",
	...canonicalMeta("/catalogs"),
};

/**
 * /catalogs: the 2027 print catalogs as PDFs (served from R2, see
 * src/app/catalogs/[file]/route.ts). Static page; the catalogs carry no prices,
 * so nothing here is gated.
 */

const ViewIcon = (
	<svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
		<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
		<circle cx="12" cy="12" r="3" />
	</svg>
);

const DownloadIcon = (
	<svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
		<path d="M12 3v12m0 0-4-4m4 4 4-4M4 21h16" />
	</svg>
);

function CatalogActions({ catalog, large = false }: { catalog: CatalogPdf; large?: boolean }) {
	const size = large ? "px-6 py-3" : "w-full justify-center whitespace-nowrap px-2 py-2.5 sm:px-3";
	return (
		<div className={large ? "flex flex-wrap gap-2" : "grid gap-2"}>
			<a
				href={catalog.href}
				target="_blank"
				rel="noopener"
				className={`brand-gradient inline-flex items-center gap-2 rounded-full ${size} text-sm font-semibold text-white shadow-lg shadow-brand-blue/20 transition-all hover:shadow-xl hover:brightness-105`}
			>
				{ViewIcon}
				<span>
					View<span className="sr-only"> the {catalog.title} catalog (PDF, opens in a new tab)</span>
				</span>
			</a>
			<a
				href={`${catalog.href}?download=1`}
				download
				className={`inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white ${size} text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50`}
			>
				{DownloadIcon}
				<span>
					Download<span className="sr-only"> the {catalog.title} catalog as a</span> PDF
				</span>
			</a>
		</div>
	);
}

export default function CatalogsPage() {
	const full = FULL_CATALOG;
	return (
		<div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
			<h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Catalogs</h1>
			<p className="mt-3 max-w-2xl text-slate-600">
				The 2027 American Scientific wholesale line as print-ready PDFs. Share them with your customers or use
				them to plan your next order. Catalogs do not list prices.{" "}
				<Link href="/login" className="font-semibold text-brand-blue hover:underline">
					Sign in
				</Link>{" "}
				to see your account pricing.
			</p>

			{/* Featured: the full catalog */}
			<section aria-labelledby="full-catalog" className="mt-10">
				<div className="grid items-center gap-8 overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8 md:grid-cols-[minmax(0,18rem)_1fr]">
					<a href={full.href} target="_blank" rel="noopener" className="mx-auto block w-full max-w-[18rem]" tabIndex={-1} aria-hidden>
						{/* eslint-disable-next-line @next/next/no-img-element */}
						<img
							src={full.cover}
							width={full.coverWidth}
							height={full.coverHeight}
							alt=""
							fetchPriority="high"
							className="h-auto w-full rounded-lg shadow-2xl shadow-slate-900/20 ring-1 ring-black/5"
						/>
					</a>
					<div>
						<span className="text-xs font-semibold uppercase tracking-wider text-brand-blue">Full catalog</span>
						<h2 id="full-catalog" className="mt-2 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
							{full.title}
						</h2>
						<p className="mt-3 max-w-xl text-slate-600">
							Every section in one book: Chemistry, Laboratory, Plasticware, Life Sciences, and Physics &amp;
							Physical Science.
						</p>
						<p className="mt-3 text-sm text-slate-500">
							{full.pages} pages · PDF · {formatMegabytes(full.bytes)}
						</p>
						<div className="mt-6">
							<CatalogActions catalog={full} large />
						</div>
					</div>
				</div>
			</section>

			{/* Section catalogs */}
			<section aria-labelledby="section-catalogs" className="mt-14">
				<h2 id="section-catalogs" className="font-display text-2xl font-bold tracking-tight text-slate-900">
					Section catalogs
				</h2>
				<p className="mt-2 max-w-2xl text-slate-500">Smaller PDFs, one per product section.</p>
				<ul className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3 xl:grid-cols-5">
					{SECTION_CATALOGS.map((c) => (
						<li
							key={c.id}
							className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
							style={{ borderTop: `4px solid ${c.color}` }}
						>
							<div className="p-3 pb-0 sm:p-4 sm:pb-0">
								{/* eslint-disable-next-line @next/next/no-img-element */}
								<img
									src={c.cover}
									width={c.coverWidth}
									height={c.coverHeight}
									alt={`Cover of the 2027 ${c.title} section catalog`}
									loading="lazy"
									className="h-auto w-full rounded-md ring-1 ring-black/5"
								/>
							</div>
							<div className="flex flex-1 flex-col p-3 sm:p-4">
								<h3 className="font-display text-base font-bold leading-tight text-slate-900 sm:text-lg">
									<span className="mr-2 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ backgroundColor: c.color }} aria-hidden />
									{c.title}
								</h3>
								<p className="mt-1 text-sm text-slate-500">
									{c.pages} pages · {formatMegabytes(c.bytes)}
								</p>
								<div className="mt-auto pt-4">
									<CatalogActions catalog={c} />
								</div>
							</div>
						</li>
					))}
				</ul>
			</section>
		</div>
	);
}
