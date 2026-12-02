import "server-only";
import type { Product } from "@/types/product";
import { getProductBySku } from "@/data/products";
import { isMultiVariant, pageForSku, slugForPage } from "@/data/variant-groups";
import type { ClassroomPack } from "@/data/classroom-packs";

/**
 * Resolve a Classroom Pack's live data from the catalog cache (D1 at runtime,
 * catalog.json at build): the kit item(s) and each component line.
 *
 * Contents and quantities come ONLY from the NetSuite Kit's member lines. The
 * Deluxe adds are derived, not declared: anything in the Deluxe kit that isn't
 * in the standard kit, or that it has more of.
 */
export interface BoxLine {
	sku: string;
	/** Quantity of this component in the kit (or, for a Deluxe add, the extra quantity). */
	qty: number;
	/** Deluxe adds only: the item is also in the standard pack at this quantity. */
	standardQty?: number;
	/** Catalog product; undefined if the component isn't in the web catalog. */
	product?: Product;
	/** Its normal product page. */
	href?: string;
}

export interface LoadedPack {
	kit?: Product;
	deluxe?: Product;
	box: BoxLine[];
	deluxeAdds: BoxLine[];
}

/** A component's normal product page (same routing as the legacy /product/<sku> redirect). */
export function componentHref(sku: string): string {
	const page = pageForSku(sku);
	if (!page) return `/product/${encodeURIComponent(sku.toLowerCase())}`;
	return isMultiVariant(page)
		? `/product/${slugForPage(page)}?sku=${encodeURIComponent(sku)}`
		: `/product/${slugForPage(page)}`;
}

async function toLine(sku: string, qty: number, standardQty?: number): Promise<BoxLine> {
	const product = await getProductBySku(sku);
	return {
		sku: product?.sku ?? sku,
		qty,
		...(standardQty != null ? { standardQty } : {}),
		product,
		href: product ? componentHref(product.sku) : undefined,
	};
}

export async function loadPack(pack: ClassroomPack): Promise<LoadedPack> {
	const kit = await getProductBySku(pack.kitSku);
	const deluxe = pack.deluxeSku ? await getProductBySku(pack.deluxeSku) : undefined;

	const members = kit?.members ?? [];
	const box = await Promise.all(members.map((m) => toLine(m.sku, m.qty)));

	const standardQty = new Map(members.map((m) => [m.sku.toLowerCase(), m.qty]));
	const deluxeAdds: BoxLine[] = [];
	for (const m of deluxe?.members ?? []) {
		const inStandard = standardQty.get(m.sku.toLowerCase()) ?? 0;
		if (m.qty > inStandard) {
			deluxeAdds.push(await toLine(m.sku, m.qty - inStandard, inStandard > 0 ? inStandard : undefined));
		}
	}

	return { kit, deluxe, box, deluxeAdds };
}

/** Every SKU a pack page prices (kits + components), for the single bulk price call. */
export function pricedSkus(loaded: LoadedPack): string[] {
	const skus = new Set<string>();
	if (loaded.kit) skus.add(loaded.kit.sku);
	if (loaded.deluxe) skus.add(loaded.deluxe.sku);
	for (const l of [...loaded.box, ...loaded.deluxeAdds]) if (l.product) skus.add(l.product.sku);
	return [...skus];
}
