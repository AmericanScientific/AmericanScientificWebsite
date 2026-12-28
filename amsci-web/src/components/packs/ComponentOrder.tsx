"use client";

import Link from "@/components/Link";
import { formatPrice } from "@/lib/format";
import { OrderControls } from "@/components/OrderControls";
import { LockIcon } from "@/components/ProductPrice";
import { priceFor, usePackPricing } from "@/components/packs/PackPricing";

/**
 * Per-component order control on a pack page ("What's in the box"). Signed-in
 * buyers get the unit price, a quantity stepper and "Add To Order" so single
 * components can be reordered or combined into a refill. Guests and the loading
 * state render nothing here (the list shows one sign-in note instead).
 */
export function ComponentOrder({ sku, title, imageUrl }: { sku: string; title: string; imageUrl: string }) {
	const pricing = usePackPricing();
	if (pricing.kind === "loading") {
		return <div aria-hidden className="skeleton-shimmer h-9 w-full rounded-full sm:w-64" />;
	}
	if (pricing.kind !== "authed") return null;
	const price = priceFor(pricing, sku);
	return (
		<div className="w-full sm:w-72">
			<p className="mb-2 text-sm text-slate-600">
				<span className="font-semibold text-slate-900">{price != null ? formatPrice(price) : "Call for pricing"}</span>
				{price != null && <span className="text-slate-400"> each</span>}
			</p>
			<OrderControls
				sku={sku}
				unitPrice={price}
				title={title}
				imageUrl={imageUrl}
				compact
				mediaSelector={`[data-component-media="${sku}"] img`}
				quantityLabel={`Quantity of ${sku}`}
			/>
		</div>
	);
}

/** One note above the component list for signed-out visitors. */
export function ComponentGuestNote() {
	const pricing = usePackPricing();
	if (pricing.kind !== "guest") return null;
	return (
		<p className="mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
			{LockIcon}
			<span>
				<Link href="/login" className="font-semibold text-brand-blue hover:underline">
					Sign in
				</Link>{" "}
				to see pricing and order single components.
			</span>
		</p>
	);
}
