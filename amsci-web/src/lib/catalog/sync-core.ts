/**
 * Catalog sync core — NetSuite → CatalogRecord[]. Runtime-agnostic.
 *
 * This is the shared engine used by BOTH:
 *  - the backfill CLI (`scripts/backfill-catalog.ts`, Node), and
 *  - the sync Worker (`sync-worker/`, Cloudflare Cron).
 *
 * It contains NO Node APIs (no fs/dotenv/process) — only the signed TBA client
 * (which uses Web Crypto + fetch, available in both runtimes). READ-ONLY against
 * NetSuite: SuiteQL selects only, never writes.
 *
 * Population is the canonical web filter (CLAUDE.md §3):
 *   item WHERE isonline='T' AND isinactive='F'
 */
import type { NetSuiteClient } from "../netsuite/client";
import { buildFileUrlMap, parseFileId } from "../netsuite/images";
import type { CatalogRecord, KitMember, TierPriceRecord } from "./types";

type Row = Record<string, unknown>;

const str = (v: unknown): string | null => {
	if (v === null || v === undefined) return null;
	const s = String(v).trim();
	return s === "" ? null : s;
};

const PAGE = 1000;

export interface FetchCatalogOptions {
	/** Cap the number of items (sampling). Omit for the full catalog. */
	limit?: number;
	/**
	 * Incremental: only items modified within the last N minutes. Compared against
	 * NetSuite's own SYSDATE (account-local clock), so there's no timezone mismatch
	 * with a client-supplied UTC cursor and no fragile date-string parsing. A
	 * generous window (e.g. 90) is cheap and tolerates missed cron ticks. Omit for
	 * a full sync.
	 */
	sinceMinutes?: number;
	/** Optional progress callback (items fetched so far, total). */
	onProgress?: (fetched: number, total: number) => void;
}

function buildSelect(sinceMinutes?: number): string {
	// sinceMinutes is an internal numeric constant (never user input); floor + guard
	// so it interpolates as a bare number. SYSDATE - (N/1440) = N minutes ago.
	const since =
		typeof sinceMinutes === "number" && Number.isFinite(sinceMinutes) && sinceMinutes > 0
			? Math.floor(sinceMinutes)
			: null;
	const where =
		"WHERE i.isonline = 'T' AND i.isinactive = 'F'" +
		(since != null ? ` AND i.lastmodifieddate >= (SYSDATE - (${since} / 1440.0))` : "");
	return (
		"SELECT i.id AS id, i.itemid AS itemid, i.storedisplayname AS storedisplayname, " +
		"i.displayname AS displayname, " +
		"i.storedescription AS storedescription, i.storedisplayimage AS storedisplayimage, " +
		"i.custitemgalleryimage1 AS g1, i.custitemgalleryimage2 AS g2, i.custitemgalleryimage3 AS g3, " +
		"BUILTIN.DF(i.custitem_grades) AS grades, i.custitem_size AS size, " +
		"BUILTIN.DF(i.class) AS category, i.itemtype AS itemtype, " +
		"i.searchkeywords AS searchkeywords, i.lastmodifieddate AS lastmodifieddate " +
		`FROM item i ${where} ORDER BY i.id`
	);
}

async function fetchCatalogRows(client: NetSuiteClient, opts: FetchCatalogOptions): Promise<Row[]> {
	const select = buildSelect(opts.sinceMinutes);
	if (opts.limit) {
		const page = await client.suiteql<Row>(select, { limit: opts.limit, offset: 0 });
		return page.items;
	}
	const rows: Row[] = [];
	for (let offset = 0; ; offset += PAGE) {
		const page = await client.suiteql<Row>(select, { limit: PAGE, offset });
		rows.push(...page.items);
		opts.onProgress?.(rows.length, page.totalResults);
		if (!page.hasMore) break;
	}
	return rows;
}

/** Batch base prices (level 1, qty 1) for a set of item ids → Map<itemId, price>. */
async function fetchBasePrices(client: NetSuiteClient, itemIds: string[]): Promise<Map<string, number>> {
	const map = new Map<string, number>();
	const chunk = 200;
	for (let i = 0; i < itemIds.length; i += chunk) {
		const ids = itemIds.slice(i, i + chunk);
		if (ids.length === 0) continue;
		const page = await client.suiteql<{ item: string | number; unitprice: string | number }>(
			`SELECT item AS item, unitprice AS unitprice FROM pricing ` +
				`WHERE pricelevel = 1 AND priceqty = 1 AND item IN (${ids.join(",")})`,
			{ limit: chunk },
		);
		for (const r of page.items) {
			const n = Number(r.unitprice);
			if (Number.isFinite(n)) map.set(String(r.item), n);
		}
	}
	return map;
}

/**
 * Component lines for a set of Kit item ids → Map<kitId, KitMember[]>.
 *
 * Reads NetSuite `itemmember` (the kit's member sublist) so pack contents and
 * quantities come from the system of record, never from storefront constants.
 * Lines keep NetSuite's line order (`linenumber`). Paginated: a kit can have
 * many lines and a 200-kit chunk could exceed one page.
 */
async function fetchKitMembers(client: NetSuiteClient, kitIds: string[]): Promise<Map<string, KitMember[]>> {
	const map = new Map<string, KitMember[]>();
	const chunk = 200;
	for (let i = 0; i < kitIds.length; i += chunk) {
		const ids = kitIds.slice(i, i + chunk).filter(Boolean);
		if (ids.length === 0) continue;
		const select =
			`SELECT im.parentitem AS kit, im.item AS member, c.itemid AS sku, im.quantity AS qty, im.linenumber AS line ` +
			`FROM itemmember im JOIN item c ON c.id = im.item ` +
			`WHERE im.parentitem IN (${ids.join(",")}) ORDER BY im.parentitem, im.linenumber`;
		for (let offset = 0; ; offset += PAGE) {
			const page = await client.suiteql<Row>(select, { limit: PAGE, offset });
			for (const r of page.items) {
				const kit = str(r.kit);
				const member = str(r.member);
				const sku = str(r.sku);
				const qty = Number(r.qty);
				if (!kit || !member || !sku || !Number.isFinite(qty) || qty <= 0) continue;
				const list = map.get(kit) ?? [];
				list.push({ internalId: member, sku, qty });
				map.set(kit, list);
			}
			if (!page.hasMore) break;
		}
	}
	return map;
}

/**
 * Fetch every price level for a set of item ids (quantity 1 only).
 *
 * Deliberately separate from `fetchFullCatalog` rather than folded into it: the
 * catalog and the price matrix have different shapes and different write
 * targets, and keeping this callable on its own means a price-only refresh
 * doesn't require re-reading item bodies and re-resolving File Cabinet images.
 *
 * `priceqty = 1` is not a simplification — NetSuite has no usable volume
 * schedules, and its qty-2 rows are dirty enough that surfacing them would show
 * customers wrong numbers. See the note in db/migrations/0007_tier_pricing.sql.
 */
export async function fetchTierPrices(
	client: NetSuiteClient,
	itemIds: string[],
): Promise<TierPriceRecord[]> {
	const out: TierPriceRecord[] = [];
	const chunk = 200;
	for (let i = 0; i < itemIds.length; i += chunk) {
		const ids = itemIds.slice(i, i + chunk).filter(Boolean);
		if (ids.length === 0) continue;
		const select =
			`SELECT item AS item, pricelevel AS pricelevel, unitprice AS unitprice FROM pricing ` +
			`WHERE priceqty = 1 AND item IN (${ids.join(",")})`;

		// This query returns one row per (item, LEVEL) — about six per item — so a
		// 200-item chunk is ~1,200 rows, well over a single page. NetSuite caps
		// `limit` at PAGE, so it must be paginated on offset/hasMore rather than
		// asked for in one oversized page: too high a limit is rejected outright,
		// and a limit that merely fits would silently truncate to the page size and
		// drop real prices with no error at all.
		for (let offset = 0; ; offset += PAGE) {
			const page = await client.suiteql<{
				item: string | number;
				pricelevel: string | number;
				unitprice: string | number;
			}>(select, { limit: PAGE, offset });
			for (const r of page.items) {
				const level = Number(r.pricelevel);
				const price = Number(r.unitprice);
				const id = String(r.item);
				if (!id || !Number.isFinite(level) || !Number.isFinite(price)) continue;
				out.push({ internalId: id, priceLevel: level, unitPrice: price });
			}
			if (!page.hasMore) break;
		}
	}
	return out;
}

/**
 * Fetch the full (or incremental/sample) catalog from NetSuite and return
 * assembled CatalogRecords with images and base prices resolved.
 */
export async function fetchFullCatalog(
	client: NetSuiteClient,
	account: string,
	opts: FetchCatalogOptions = {},
): Promise<CatalogRecord[]> {
	const rows = await fetchCatalogRows(client, opts);

	// Collect every file id we need — primary + parsed gallery — then resolve in batch.
	const fileIds = new Set<string>();
	for (const r of rows) {
		const primary = str(r.storedisplayimage);
		if (primary) fileIds.add(primary);
		for (const key of ["g1", "g2", "g3"] as const) {
			const id = parseFileId(str(r[key]));
			if (id) fileIds.add(id);
		}
	}
	const fileUrls = await buildFileUrlMap(client, fileIds, account);

	const priceMap = await fetchBasePrices(
		client,
		rows.map((r) => String(str(r.id))).filter(Boolean),
	);

	const kitMembers = await fetchKitMembers(
		client,
		rows.filter((r) => str(r.itemtype) === "Kit").map((r) => String(str(r.id))),
	);

	return rows.map((r): CatalogRecord => {
		const id = String(str(r.id));
		const primaryId = str(r.storedisplayimage);
		const image = primaryId ? fileUrls.get(primaryId) ?? null : null;
		const gallery = (["g1", "g2", "g3"] as const)
			.map((k) => parseFileId(str(r[k])))
			.map((fid) => (fid ? fileUrls.get(fid) : undefined))
			.filter((u): u is string => Boolean(u));
		const grades = (str(r.grades) ?? "")
			.split(",")
			.map((g) => g.trim())
			.filter(Boolean);
		return {
			internalId: id,
			sku: str(r.itemid) ?? "",
			title: str(r.storedisplayname) ?? str(r.displayname) ?? str(r.itemid) ?? "Untitled item",
			description: str(r.storedescription) ?? "",
			price: priceMap.get(id) ?? null,
			image,
			gallery,
			grades,
			categoryName: str(r.category),
			itemType: str(r.itemtype),
			size: str(r.size),
			searchKeywords: str(r.searchkeywords),
			lastModified: str(r.lastmodifieddate),
			members: kitMembers.get(id) ?? [],
		};
	});
}
