import "server-only";
import type { Product } from "@/types/product";
import { getProductBySku } from "@/data/products";
import { isMultiVariant, pageForSku, slugForPage } from "@/data/variant-groups";
import type { ClassroomPack } from "@/data/classroom-packs";
import packCatalogPages from "@/data/pack-catalog-pages.json";

/**
 * Resolve a Classroom Pack's live data from the catalog cache (D1 at runtime,
 * catalog.json at build).
 *
 * "In the box" follows the catalog page (src/data/classroom-packs.ts), so the
 * page is complete even before the kit item itself is online. Each tile links
 * to the component's own product page when that item is in the web catalog.
 * Once the NetSuite kit syncs, its member lines add the "qty in pack" (items as
 * sold) to each tile, and any member the catalog page doesn't show is appended,
 * so NetSuite stays the authority on what a pack contains.
 */
export interface BoxTile {
	sku: string;
	/** Every item number on the tile (the Insects pack shows two on one tile). */
	skus: string[];
	name: string;
	/** Catalog usage line; empty for a NetSuite-only member. */
	usage: string;
	deluxe: boolean;
	/** Catalog photo (public path) when the catalog shows one. */
	photo?: { src: string; width: number; height: number };
	/** Kit member quantity from NetSuite, when the kit is synced. */
	qtyInPack?: number;
	/** Products for each item number that is in the web catalog. */
	products: { product: Product; href: string }[];
}

export interface LoadedPack {
	kit?: Product;
	deluxe?: Product;
	tiles: BoxTile[];
}

interface CatalogPageData {
	page: number;
	setup: { width: number; height: number };
	diagram: { width: number; height: number };
	items: Record<string, { width: number; height: number }>;
}

export function catalogPageData(slug: string): CatalogPageData | undefined {
	return (packCatalogPages as Record<string, CatalogPageData>)[slug];
}

/** A component's normal product page (same routing as the legacy /product/<sku> redirect). */
export function componentHref(sku: string): string {
	const page = pageForSku(sku);
	if (!page) return `/product/${encodeURIComponent(sku.toLowerCase())}`;
	return isMultiVariant(page)
		? `/product/${slugForPage(page)}?sku=${encodeURIComponent(sku)}`
		: `/product/${slugForPage(page)}`;
}

async function resolveProducts(skus: string[]): Promise<BoxTile["products"]> {
	const out: BoxTile["products"] = [];
	for (const sku of skus) {
		const product = await getProductBySku(sku);
		if (product) out.push({ product, href: componentHref(product.sku) });
	}
	return out;
}

export async function loadPack(pack: ClassroomPack): Promise<LoadedPack> {
	const kit = await getProductBySku(pack.kitSku);
	const deluxe = pack.deluxeSku ? await getProductBySku(pack.deluxeSku) : undefined;
	const photos = catalogPageData(pack.slug)?.items ?? {};

	const standardQty = new Map((kit?.members ?? []).map((m) => [m.sku.toLowerCase(), m.qty]));
	const deluxeQty = new Map((deluxe?.members ?? []).map((m) => [m.sku.toLowerCase(), m.qty]));

	const tiles: BoxTile[] = [];
	const shown = new Set<string>();
	for (const item of pack.box) {
		const sku = item.skus[0];
		item.skus.forEach((s) => shown.add(s.toLowerCase()));
		const qtyMap = item.deluxe ? deluxeQty : standardQty;
		const qtys = item.skus.map((s) => qtyMap.get(s.toLowerCase())).filter((q): q is number => q != null);
		const photo = photos[sku];
		tiles.push({
			sku,
			skus: item.skus,
			name: item.name,
			usage: item.usage,
			deluxe: Boolean(item.deluxe),
			photo: photo ? { src: `/classroom-packs/items/${encodeURIComponent(sku)}.webp`, ...photo } : undefined,
			qtyInPack: item.skus.length === 1 && qtys.length === 1 ? qtys[0] : undefined,
			products: await resolveProducts(item.skus),
		});
	}

	// NetSuite members the catalog page doesn't show.
	for (const [members, isDeluxe] of [
		[kit?.members ?? [], false],
		[deluxe?.members ?? [], true],
	] as const) {
		for (const m of members) {
			const key = m.sku.toLowerCase();
			if (shown.has(key)) continue;
			if (isDeluxe && standardQty.has(key)) continue;
			shown.add(key);
			const products = await resolveProducts([m.sku]);
			tiles.push({
				sku: m.sku,
				skus: [m.sku],
				name: products[0]?.product.title ?? `Item ${m.sku}`,
				usage: "",
				deluxe: isDeluxe,
				qtyInPack: m.qty,
				products,
			});
		}
	}

	return { kit, deluxe, tiles };
}

/** Every SKU a pack page prices (kits + components), for the single bulk price call. */
export function pricedSkus(loaded: LoadedPack): string[] {
	const skus = new Set<string>();
	if (loaded.kit) skus.add(loaded.kit.sku);
	if (loaded.deluxe) skus.add(loaded.deluxe.sku);
	for (const t of loaded.tiles) for (const p of t.products) skus.add(p.product.sku);
	return [...skus];
}
