"use client";

import { useEffect, useId, useState } from "react";
import { formatPrice } from "@/lib/format";
import { OrderControls } from "@/components/OrderControls";
import { LockIcon, PricingSignInPrompt } from "@/components/ProductPrice";
import { priceFor, usePackPricing } from "@/components/packs/PackPricing";

export interface PackOption {
	kind: "standard" | "deluxe";
	/** Shown on the choice, e.g. "Standard" / "Deluxe". */
	label: string;
	/** One-line description of what this option contains. */
	detail: string;
	sku: string;
	/** Line title stored in the order (display only; the server re-resolves it). */
	title: string;
	imageUrl: string;
}

/**
 * The pack's primary order control. Signed-out: the site's standard
 * "Sign in to see pricing" prompt, no price, no button. Signed-in: an optional
 * Standard / Deluxe choice (real radio inputs), the account price, a pack
 * quantity stepper and "Add pack to order".
 *
 * `?pack=deluxe` preselects Deluxe (used when a Deluxe kit SKU is linked from
 * search). Read on mount, so the page itself stays static.
 */
export function PackOrderBox({ options }: { options: PackOption[] }) {
	const pricing = usePackPricing();
	const [kind, setKind] = useState<PackOption["kind"]>("standard");
	const groupName = useId();

	useEffect(() => {
		if (options.some((o) => o.kind === "deluxe") && new URLSearchParams(window.location.search).get("pack") === "deluxe") {
			setKind("deluxe");
		}
	}, [options]);

	if (options.length === 0) {
		// The kit isn't in the web catalog yet (NetSuite "Display in Web Site"):
		// the pack is still sold, so guests get the usual sign-in prompt and
		// signed-in buyers get the phone and email to order it now.
		return (
			<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
				{pricing.kind === "loading" && <div aria-hidden className="skeleton-shimmer h-16 w-full rounded-lg" />}
				{pricing.kind === "guest" && <PricingSignInPrompt />}
				{pricing.kind === "authed" && (
					<>
						<p className="font-display text-lg font-semibold text-slate-900">Available now</p>
						<p className="mt-2 text-sm text-slate-500">
							To order this pack, call 888-490-9002 or email office@american-scientific.com.
						</p>
					</>
				)}
			</div>
		);
	}

	const selected = options.find((o) => o.kind === kind) ?? options[0];
	const selectedPrice = priceFor(pricing, selected.sku);

	return (
		<div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
			{pricing.kind === "loading" && (
				<div aria-hidden>
					<div className="skeleton-shimmer h-10 w-40 rounded-lg" />
					<div className="skeleton-shimmer mt-3 h-4 w-64 rounded" />
					<div className="skeleton-shimmer mt-5 h-12 w-full rounded-full" />
				</div>
			)}

			{pricing.kind === "guest" && <PricingSignInPrompt />}

			{pricing.kind === "authed" && (
				<div>
					{options.length > 1 && (
						<fieldset className="mb-5">
							<legend className="text-xs font-semibold uppercase tracking-wider text-slate-500">Choose a pack</legend>
							<div className="mt-2 grid gap-2 sm:grid-cols-2">
								{options.map((o) => {
									const price = priceFor(pricing, o.sku);
									const checked = o.kind === selected.kind;
									return (
										<label
											key={o.kind}
											className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-brand-blue ${
												checked ? "border-brand-blue bg-brand-blue/5" : "border-slate-200 hover:border-slate-300"
											}`}
										>
											<input
												type="radio"
												name={groupName}
												value={o.kind}
												checked={checked}
												onChange={() => setKind(o.kind)}
												className="mt-1 h-4 w-4 accent-brand-blue"
											/>
											<span className="min-w-0">
												<span className="block font-semibold text-slate-900">
													{o.label}
													{price != null && <span className="ml-2 font-normal text-slate-600">{formatPrice(price)}</span>}
												</span>
												<span className="block text-xs text-slate-500">{o.detail}</span>
												<span className="block text-xs text-slate-400">Item {o.sku}</span>
											</span>
										</label>
									);
								})}
							</div>
						</fieldset>
					)}

					<div className="flex items-baseline gap-2">
						<span className="font-display text-4xl font-bold tracking-tight text-slate-900">
							{selectedPrice != null ? formatPrice(selectedPrice) : "—"}
						</span>
						<span className="text-sm font-medium text-slate-400">
							{selectedPrice != null ? "your price per pack" : "call for pricing"}
						</span>
					</div>
					<p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
						{LockIcon}
						Your price. Volume pricing confirmed at order review.
					</p>
					{options.length === 1 && <p className="mt-1 text-xs text-slate-400">Item {selected.sku}</p>}
					<div className="mt-5">
						<OrderControls
							key={selected.sku}
							sku={selected.sku}
							unitPrice={selectedPrice}
							title={selected.title}
							imageUrl={selected.imageUrl}
							label="Add pack to order"
							mediaSelector="img[data-pack-hero]"
							quantityLabel="Number of packs"
						/>
					</div>
				</div>
			)}
		</div>
	);
}
