/**
 * Classroom Packs: the editorial layer for the 6 pack pages.
 *
 * What lives HERE is only what NetSuite doesn't carry: the lesson content from
 * each pack's 1-page teacher's guide (summary, the 4 activities, big ideas,
 * safety, what's not included). Text is copied from the guides, with the
 * corrections from the 2027 catalog revisions sheet applied where the guide
 * still has the old wording (marked "revision" below).
 *
 * What does NOT live here: the box contents. Components and quantities come from
 * the NetSuite Kit item's member lines at sync time (CatalogRecord.members), so
 * this file never hardcodes a quantity. Names, photos and item numbers of the
 * components come from the catalog too.
 *
 * Packs are wholesale items sold to resellers and distributors; copy on the
 * pages speaks to them, never to schools as buyers.
 */

export interface PackActivity {
	title: string;
	minutes: number;
	do: string;
	lookFor: string;
	ask: string;
}

export interface ClassroomPack {
	slug: string;
	name: string;
	/** NetSuite Kit SKU for the standard pack. */
	kitSku: string;
	/** NetSuite Kit SKU for the Deluxe pack, only where one exists. */
	deluxeSku?: string;
	subject: string;
	/** Top-level category slug used for the subject color (src/lib/categoryTheme.ts). */
	themeSlug: string;
	grades: string;
	summary: string;
	activities: PackActivity[];
	/** "Deluxe extensions" from the guide. Only shown when `deluxeSku` exists. */
	deluxeExtensions?: string[];
	/** The guide's "Big ideas", shown as "Students learn". */
	bigIdeas: string[];
	safety: string[];
	notIncluded: string;
	/** Teacher's guide PDF in R2 (`classroom-packs/guides/<file>`). */
	guide: { file: string; bytes: number };
}

/** Facts shared by every pack (from the guides' header). */
export const PACK_CLASS_SIZE = "1 class of 32";
export const PACK_GROUPS = "8 groups of 4";
export const PACK_LESSON_MINUTES = 45;

export const CLASSROOM_PACKS: ClassroomPack[] = [
	{
		slug: "heart-lungs",
		name: "Heart & Lungs Classroom Pack",
		kitSku: "AMS-HL",
		subject: "Life Science",
		themeSlug: "life-science",
		grades: "4-8",
		summary: "Listen to the heart, time the pulse and measure a breath to see two body systems work together.",
		activities: [
			{
				title: "Heartbeat",
				minutes: 10,
				do: "Listen with the stethoscope and describe the sound.",
				lookFor: "Two sounds per beat: \"lub-dub\" (valves closing).",
				ask: "Why does the heart make two sounds?",
			},
			{
				title: "Pulse rate",
				minutes: 10,
				do: "Count pulse for 15 s at rest; multiply by 4.",
				lookFor: "Most students: about 60 to 100 beats per minute.",
				ask: "Is everyone's rate the same? Why not?",
			},
			{
				title: "Exercise",
				minutes: 10,
				do: "Jog in place 1 minute, then measure pulse and breaths again.",
				lookFor: "Heart rate and breathing rate both go up.",
				ask: "Why do both systems speed up together?",
			},
			{
				title: "Lung volume",
				minutes: 10,
				do: "Measure one full breath out with the bag; repeat 3 times.",
				lookFor: "Results vary with body size and fitness.",
				ask: "How could we make this a fair test?",
			},
		],
		bigIdeas: [
			"The heart pumps blood; the lungs load it with oxygen.",
			"Exercise raises heart rate and breathing rate together.",
			"Body systems work together to keep conditions steady.",
		],
		safety: [
			"Students with heart or breathing conditions observe or record instead of exercising.",
			"One mouthpiece per student; never share.",
			"Stop exercising if dizzy or short of breath.",
		],
		notIncluded: "Alcohol wipes, mouthpieces or straws and data sheets not included.",
		guide: { file: "heart-lungs-teachers-guide.pdf", bytes: 790431 },
	},
	{
		slug: "acids-bases-ph",
		name: "Acids, Bases & pH Classroom Pack",
		kitSku: "AMS-ABP",
		deluxeSku: "AMS-ABP-D",
		subject: "Chemistry",
		themeSlug: "chemistry",
		grades: "5-8",
		summary: "Test household liquids with litmus, pH paper and cabbage juice, then neutralize an acid.",
		activities: [
			{
				title: "Litmus",
				minutes: 10,
				do: "Test each liquid with blue and red litmus.",
				lookFor: "Acids turn blue litmus red; bases turn red litmus blue.",
				ask: "Which liquids changed neither strip?",
			},
			{
				title: "pH paper",
				minutes: 10,
				do: "Find the pH of each liquid with a strip.",
				lookFor: "Numbers from about 2 (lemon) to 11 (ammonia cleaner).",
				ask: "Which liquid is the strongest acid?",
			},
			{
				title: "Indicator",
				minutes: 10,
				do: "Add cabbage juice to each well.",
				lookFor: "Red/pink in acids, purple near 7, blue-green in bases.",
				ask: "Why do the colors change?",
			},
			{
				title: "Neutralize",
				minutes: 10,
				do: "Add baking soda solution drop by drop to vinegar + indicator.",
				lookFor: "Color shifts from red to purple, then green.",
				ask: "How many drops to reach purple?",
			},
		],
		deluxeExtensions: [
			"Measured neutralization: dilute 1 mL vinegar to 10 mL in the cylinder, then count drops in the flask.",
			"Swirl, don't stir: the flask shape prevents splashes.",
			"Repeat: 3 trials and average.",
		],
		bigIdeas: [
			"Acids have pH below 7; bases have pH above 7.",
			"Indicators change color to show acid or base.",
			"An acid and a base can neutralize each other.",
		],
		safety: [
			"Goggles on for every test.",
			"Use only household liquids; never bleach or drain cleaner.",
			"Never taste or mix unknown liquids.",
		],
		notIncluded: "Household liquids, red cabbage and paper towels not included.",
		guide: { file: "acids-bases-ph-teachers-guide.pdf", bytes: 876752 },
	},
	{
		slug: "liquid-handling-pipetting",
		name: "Liquid Handling & Pipetting Classroom Pack",
		kitSku: "AMS-LHP",
		subject: "Laboratory",
		themeSlug: "laboratory",
		grades: "6-12",
		summary: "Transfer, measure and dilute liquids precisely with pipettes, cylinders and a volumetric flask.",
		activities: [
			{
				title: "Drops per mL",
				minutes: 10,
				do: "Count drops into the 10 mL cylinder until it reads 1 mL.",
				lookFor: "About 20 to 25 drops, depending on the pipette.",
				ask: "Is a \"drop\" a good unit? Why or why not?",
			},
			{
				title: "Pipette volume",
				minutes: 10,
				do: "Draw up 1.0 mL using the graduations; check it in the cylinder.",
				lookFor: "Close to 1 mL when read at eye level.",
				ask: "Where do errors come from?",
			},
			{
				title: "Dilution",
				minutes: 10,
				do: "Make a 1:2 serial dilution of food coloring in 6 wells.",
				lookFor: "Each well is half as dark as the one before.",
				ask: "How dilute is well 6?",
			},
			{
				title: "To the line",
				minutes: 10,
				do: "Fill the 25 mL volumetric flask exactly to the mark.",
				lookFor: "Bottom of the meniscus on the line.",
				ask: "Why is the neck so narrow?",
			},
		],
		bigIdeas: [
			"Each tool has a job: pipettes move, cylinders measure, volumetric flasks make exact volumes.",
			"Read every liquid at eye level, at the bottom of the meniscus.",
			"A dilution lowers concentration by adding solvent.",
		],
		safety: [
			"Goggles on when handling any liquid.",
			"Never pipette by mouth.",
			"Handle the glass volumetric flask with two hands.",
		],
		notIncluded: "Water, food coloring, salt and paper towels not included.",
		guide: { file: "liquid-handling-pipetting-teachers-guide.pdf", bytes: 685909 },
	},
	{
		slug: "magnetism",
		name: "Magnetism Classroom Pack",
		kitSku: "AMS-MCP",
		subject: "Physical Science",
		themeSlug: "physics-physical-science",
		grades: "3-8",
		summary: "Poles, attraction and repulsion, magnetic fields, and what magnets attract.",
		activities: [
			{
				title: "Attract or repel",
				minutes: 10,
				do: "Bring the ends of two bar magnets together, then flip one.",
				lookFor: "N and S pull together; N and N push apart.",
				ask: "How could you find N on an unlabeled magnet?",
			},
			{
				title: "What sticks?",
				minutes: 10,
				do: "Test 10 classroom objects with the horseshoe magnet and sort them.",
				// revision: guide says "Only iron and steel stick."
				lookFor: "Only iron, steel, nickel and cobalt stick. Aluminum, copper and plastic don't.",
				ask: "Is every metal magnetic?",
			},
			{
				title: "Map the field",
				minutes: 10,
				do: "Bagged filings over the magnet, then compasses around it.",
				lookFor: "Filings form loops from pole to pole; needles follow them.",
				ask: "Where is the field strongest? How can you tell?",
			},
			{
				title: "Strength and distance",
				minutes: 10,
				do: "Slide a compass toward the magnet along a ruler. Repeat through paper, plastic and foil.",
				lookFor: "The pull grows fast up close and passes through non-iron materials.",
				ask: "Which materials block a magnet?",
			},
		],
		bigIdeas: [
			"Every magnet has a north and a south pole.",
			"Unlike poles attract; like poles repel.",
			"A field surrounds a magnet and is strongest at the poles.",
		],
		safety: [
			"Keep magnets away from phones, cards and laptops.",
			"Filings stay in a sealed bag; wash hands after.",
			"Ring magnets can pinch when they snap together.",
		],
		// revision: adds "Store compasses away from magnets."
		notIncluded: "Paper, zip-top bags and paper clips not included. Store compasses away from magnets.",
		guide: { file: "magnetism-teachers-guide.pdf", bytes: 1667006 },
	},
	{
		slug: "simple-circuits",
		name: "Simple Circuits Classroom Pack",
		kitSku: "AMS-SC",
		subject: "Physical Science",
		themeSlug: "physics-physical-science",
		grades: "4-12",
		summary: "Open, closed, series and parallel circuits.",
		activities: [
			{
				title: "Light one bulb",
				minutes: 10,
				// guide says "the circuit above" (its diagram); the page has no diagram.
				do: "Build the basic circuit from the teacher's guide. Open and close the switch.",
				lookFor: "The bulb lights only when the loop is closed.",
				ask: "What has to be true for the bulb to light?",
			},
			{
				title: "Bulbs in series",
				minutes: 10,
				do: "Chain 1, 2, then 3 holders end to end in one loop.",
				lookFor: "Bulbs dim as you add more; unscrew one and all go out.",
				ask: "Why does one loose bulb stop the whole circuit?",
			},
			{
				title: "Bulbs in parallel",
				minutes: 10,
				do: "Give each holder its own pair of leads across the cells.",
				lookFor: "Each bulb stays bright; unscrew one and the rest stay on.",
				ask: "How are the lights in your home wired, and why?",
			},
			{
				title: "Add the buzzer",
				minutes: 10,
				// revision: adds "red lead to +"
				do: "On one D cell, wire the buzzer in series with the switch, red lead to +.",
				lookFor: "The buzzer sounds only in a closed loop.",
				ask: "Can one switch run the light and the buzzer?",
			},
		],
		bigIdeas: [
			"Current flows only in a closed loop.",
			"Series: one path; bulbs share voltage.",
			"Parallel: each bulb gets full voltage.",
		],
		safety: [
			"Never clip + straight to − (short circuit).",
			"Let bulbs cool before unscrewing.",
			"Remove batteries before storing.",
		],
		notIncluded: "D cells not included.",
		guide: { file: "simple-circuits-teachers-guide.pdf", bytes: 2933544 },
	},
	{
		slug: "insects-field-study",
		name: "Insects & Field Study Classroom Pack",
		kitSku: "AMS-IF",
		subject: "Life Science",
		themeSlug: "life-science",
		grades: "K-5",
		summary: "Collect, observe and raise insects to discover their body parts, life cycles and teamwork.",
		activities: [
			{
				title: "Field hunt",
				minutes: 10,
				do: "Search a small patch of schoolyard for 10 minutes; record the temperature.",
				lookFor: "Ants, beetles, flies and more, even in a small space.",
				ask: "Where did you find the most insects?",
			},
			{
				title: "Body plan",
				minutes: 10,
				do: "Count body parts and legs with the magnifier.",
				lookFor: "3 body parts and 6 legs on every adult insect.",
				ask: "Is a spider an insect? How do you know?",
			},
			{
				title: "Life cycle",
				minutes: 10,
				do: "Raise caterpillars in the cage and record changes daily.",
				lookFor: "Larva, pupa (chrysalis), then adult butterfly.",
				ask: "What changes between each stage?",
			},
			{
				title: "Ant colony",
				minutes: 10,
				do: "Observe the ant habitat for a few minutes each day.",
				lookFor: "Tunnels grow; ants share the work.",
				ask: "How does living in a group help ants?",
			},
		],
		bigIdeas: [
			"Adult insects have 3 body parts and 6 legs.",
			"Butterflies go through complete metamorphosis: egg, larva, pupa, adult.",
			"Some animals, like ants, live in groups that help them survive.",
		],
		safety: [
			"Don't collect bees, wasps or fire ants.",
			"Release native insects where you found them.",
			"Wash hands after the field hunt.",
		],
		notIncluded: "Live caterpillars, ants, food plants and collecting cups not included.",
		guide: { file: "insects-field-study-teachers-guide.pdf", bytes: 902476 },
	},
];

export function packBySlug(slug: string): ClassroomPack | undefined {
	return CLASSROOM_PACKS.find((p) => p.slug === slug.toLowerCase());
}

/** The pack a kit SKU (standard or Deluxe) belongs to. Case-insensitive. */
export function packForSku(sku: string): ClassroomPack | undefined {
	const s = sku.trim().toLowerCase();
	return CLASSROOM_PACKS.find((p) => p.kitSku.toLowerCase() === s || p.deluxeSku?.toLowerCase() === s);
}

export function packHref(pack: ClassroomPack, sku?: string): string {
	const base = `/classroom-packs/${pack.slug}`;
	return sku && pack.deluxeSku && sku.toLowerCase() === pack.deluxeSku.toLowerCase() ? `${base}?pack=deluxe` : base;
}

/** Public URL of a pack's teacher's guide PDF. */
export function guideHref(pack: ClassroomPack): string {
	return `/classroom-packs/guides/${pack.guide.file}`;
}

/** Teacher's guide by public file name (route allowlist). */
export function packByGuideFile(file: string): ClassroomPack | undefined {
	const f = file.toLowerCase();
	return CLASSROOM_PACKS.find((p) => p.guide.file === f);
}
