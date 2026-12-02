"use client";

import { createContext, useContext, useEffect, useState } from "react";

/**
 * One login-gated price lookup for a whole Classroom Pack page.
 *
 * A pack page shows the kit (and Deluxe kit) plus every component, each with its
 * own order control. Rather than one request per row, the page wraps everything
 * in this provider, which makes a SINGLE POST /api/pricing/bulk for all SKUs on
 * the page. Guests get a 401 there; this fails closed (any non-200 = guest), so
 * a guest never sees a price or an order control. Nothing price-related is in
 * the server-rendered HTML.
 */
export type PackPricingState =
	| { kind: "loading" }
	| { kind: "guest" }
	| { kind: "authed"; prices: Record<string, number | null> };

const PackPricingContext = createContext<PackPricingState>({ kind: "loading" });

export function PackPricingProvider({ skus, children }: { skus: string[]; children: React.ReactNode }) {
	const [state, setState] = useState<PackPricingState>({ kind: "loading" });
	const key = skus.join("|");

	useEffect(() => {
		let alive = true;
		const list = key ? key.split("|") : [];
		fetch("/api/pricing/bulk", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			credentials: "same-origin",
			body: JSON.stringify({ skus: list }),
		})
			.then(async (res) => {
				if (!alive) return;
				if (res.status !== 200) return setState({ kind: "guest" });
				const data = (await res.json()) as { prices?: Record<string, number | null> };
				setState({ kind: "authed", prices: data.prices ?? {} });
			})
			.catch(() => alive && setState({ kind: "guest" }));
		return () => {
			alive = false;
		};
	}, [key]);

	return <PackPricingContext.Provider value={state}>{children}</PackPricingContext.Provider>;
}

export function usePackPricing(): PackPricingState {
	return useContext(PackPricingContext);
}

/** Price for one SKU when signed in; undefined while loading or for guests. */
export function priceFor(state: PackPricingState, sku: string): number | null | undefined {
	return state.kind === "authed" ? (state.prices[sku] ?? null) : undefined;
}
