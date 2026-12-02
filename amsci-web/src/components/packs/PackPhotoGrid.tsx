import type { Product } from "@/types/product";
import { ProductImage } from "@/components/ProductImage";

/**
 * Square collage of a pack's component photos (NetSuite images; the kit items
 * have none of their own). Works for 1 to 4 photos: with 3, the first photo
 * takes the full left column; with 2, they sit side by side.
 */
export function PackPhotoGrid({
	products,
	className = "",
	tileClassName = "",
	decorative = false,
}: {
	products: Product[];
	className?: string;
	tileClassName?: string;
	/** Hide from assistive tech (e.g. inside a card whose title already links). */
	decorative?: boolean;
}) {
	const shown = products.slice(0, 4);
	const n = shown.length;
	const span = (i: number) => (n === 1 ? "col-span-2 row-span-2" : n === 2 || (n === 3 && i === 0) ? "row-span-2" : "");
	return (
		<div className={`grid aspect-square grid-cols-2 grid-rows-2 ${className}`} aria-hidden={decorative || undefined}>
			{shown.map((p, i) => (
				<ProductImage key={p.sku} product={p} className={`h-full w-full ${span(i)} ${tileClassName}`} iconClassName="h-8 w-8" />
			))}
		</div>
	);
}
