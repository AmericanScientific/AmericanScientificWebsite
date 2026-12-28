import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * next/link with prefetching off. Import this instead of `next/link`.
 *
 * Next prefetches every link near the viewport, several requests each, and all
 * of them run the Worker. The nav's hidden flyouts count as visible, so one page
 * view cost 80-200 invocations (~316k/day, mostly bots, measured 2026-12-28).
 * `prefetch={false}` also turns off Next's prefetch on hover.
 */
export default function Link(props: ComponentProps<typeof NextLink>) {
	return <NextLink {...props} prefetch={false} />;
}
