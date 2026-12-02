/**
 * Classroom Packs: the editorial layer for the 6 pack pages.
 *
 * Everything here is copied from each pack's page in the 2027 master catalog
 * (the final, printed wording): the summary, "In the box" with how each item is
 * used, the station setup steps, the 4 activities, Deluxe extensions, big ideas,
 * teacher tips, safety and what's not included. The catalog's pictures (product
 * photos and setup art) are pulled from the same pages by
 * scripts/build-pack-pages.py into public/classroom-packs/.
 *
 * The kit's NetSuite member lines (CatalogRecord.members, synced) stay the
 * source of truth for what a pack contains as an order: when the kit is online
 * the page shows NetSuite's "qty in pack" next to the catalog's usage line.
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

/** One tile in the catalog's "In the box" row. */
export interface PackBoxItem {
	/** Item number(s) printed on the tile. The first one has the photo. */
	skus: string[];
	name: string;
	/** The catalog's usage line, e.g. "8 in box · 1 per group". */
	usage: string;
	/** In the "Deluxe box adds" group (Deluxe SKU only). */
	deluxe?: boolean;
}

export interface PackSetupStep {
	/** The marker drawn on the art: "1", "2", "3" or "check". */
	mark: string;
	text: string;
}

export interface ClassroomPack {
	slug: string;
	name: string;
	/** NetSuite Kit SKU for the standard pack. */
	kitSku: string;
	/** NetSuite Kit SKU for the Deluxe pack, only where one exists. */
	deluxeSku?: string;
	subject: string;
	/** The catalog's topic chip, e.g. "Electricity". */
	topic: string;
	/** Top-level category slug used for the subject color (src/lib/categoryTheme.ts). */
	themeSlug: string;
	grades: string;
	summary: string;
	box: PackBoxItem[];
	setup: {
		/** Section heading, e.g. "Set up the stations (Activities 1, 2 and 3)". */
		title: string;
		/** Heading of the numbered steps card. */
		stepsTitle: string;
		steps: PackSetupStep[];
		/** Alt text for the setup illustration and the side diagram. */
		artAlt: string;
		diagramAlt: string;
	};
	activities: PackActivity[];
	/** "Deluxe extensions". Only shown when `deluxeSku` exists. */
	deluxeExtensions?: string[];
	bigIdeas: string[];
	teacherTips: string[];
	safety: string[];
	notIncluded: string;
	/** 1-page teacher's guide PDF in R2 (`classroom-packs/guides/<file>`). */
	guide: { file: string; bytes: number };
	/** Full teacher's guide, page by page for screens. */
	fullGuide: { file: string; bytes: number; pages: number };
	/** The same full guide imposed as a booklet, to print double-sided. */
	booklet: { file: string; bytes: number };
}

/** Facts shared by every pack (from the catalog pages). */
export const PACK_CLASS_SIZE = "1 class of 32";
export const PACK_GROUPS = "8 groups of 4";
export const PACK_LESSON_MINUTES = 45;
export const PACK_SETUP_MINUTES = 5;

export const CLASSROOM_PACKS: ClassroomPack[] = [
	{
		slug: "heart-lungs",
		name: "Heart & Lungs Classroom Pack",
		kitSku: "AMS-HL",
		subject: "Life Science",
		topic: "Heart & Lungs",
		themeSlug: "life-science",
		grades: "4-8",
		summary: "Listen to the heart, time the pulse and measure a breath to see two body systems work together.",
		box: [
			{ skus: ["3646-02"], name: "Stethoscope", usage: "8 in box · 1 per group" },
			{ skus: ["9456-05"], name: "Stopwatch", usage: "8 in box · 1 per group" },
			{ skus: ["3646-15"], name: "Lung Volume Bag", usage: "32 in box · 4 per group" },
		],
		setup: {
			title: "Set up the stations (Activities 1, 2 and 3)",
			stepsTitle: "Set it up: numbers match the picture",
			steps: [
				{ mark: "1", text: "Wipe the earpieces, then place the chest piece just left of the breastbone and listen." },
				{ mark: "2", text: "Find the pulse at the wrist with two fingers; count beats for 15 seconds and multiply by 4." },
				{ mark: "3", text: "Take one deep breath and blow it all out into the lung volume bag; read the volume." },
			],
			artAlt:
				"Station illustration: a student listens to the heart with the stethoscope (1), times the pulse with the stopwatch (2) and blows one breath into the lung volume bag (3).",
			diagramAlt:
				"Blood makes a loop: the lungs load blood with oxygen, the heart pumps it to the body, and oxygen-poor blood returns. Red is oxygen-rich, blue is oxygen-poor blood.",
		},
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
		teacherTips: [
			"Wipe earpieces and chest pieces with an alcohol wipe between users.",
			"Use 15-second counts and multiply by 4 to save time.",
			"Pool the class data: bigger samples show clearer patterns.",
		],
		safety: [
			"Students with heart or breathing conditions observe or record instead of exercising.",
			"One mouthpiece per student; never share.",
			"Stop exercising if dizzy or short of breath.",
		],
		notIncluded: "Alcohol wipes, mouthpieces or straws and data sheets not included.",
		guide: { file: "heart-lungs-teachers-guide.pdf", bytes: 790431 },
		fullGuide: { file: "heart-lungs-teachers-guide-full.pdf", bytes: 1607318, pages: 8 },
		booklet: { file: "heart-lungs-teachers-guide-booklet.pdf", bytes: 1623718 },
	},
	{
		slug: "acids-bases-ph",
		name: "Acids, Bases & pH Classroom Pack",
		kitSku: "AMS-ABP",
		deluxeSku: "AMS-ABP-D",
		subject: "Chemistry",
		topic: "Acids, Bases & pH",
		themeSlug: "chemistry",
		grades: "5-8",
		summary: "Test household liquids with litmus, pH paper and cabbage juice, then neutralize an acid.",
		box: [
			{ skus: ["2092-10"], name: "pH Test Strips", usage: "8 in box · 1 per group" },
			{ skus: ["2091-01"], name: "Blue Litmus", usage: "8 in box · 1 per group" },
			{ skus: ["2091-02"], name: "Red Litmus", usage: "8 in box · 1 per group" },
			{ skus: ["1123-00"], name: "Spot Plates", usage: "45 in box · 5 per group + 5 spares" },
			{ skus: ["1085-34"], name: "Transfer Pipettes", usage: "200 in box · shared" },
			{ skus: ["9218-11"], name: "Safety Goggles", usage: "32 in box · 1 per student" },
			{ skus: ["5714-03"], name: "Erlenmeyer Flask", usage: "8 in box · 1 per group", deluxe: true },
			{ skus: ["2203-30"], name: "Graduated Cylinder", usage: "8 in box · 1 per group", deluxe: true },
		],
		setup: {
			title: "Set up the stations (Activities 1, 2 and 3)",
			stepsTitle: "Set it up: numbers match the picture",
			steps: [
				{ mark: "1", text: "Put 5 drops of each liquid in its own well, then add 3 drops of cabbage indicator." },
				{ mark: "2", text: "Touch a pH strip to each liquid and match the color to the chart." },
				{ mark: "3", text: "Dip blue and red litmus into each liquid and record any change." },
			],
			artAlt:
				"Station illustration: a 12-well spot plate with cabbage juice in each well (1), pH strips matched to the color chart (2), and blue and red litmus dipped in vinegar and soap (3).",
			diagramAlt:
				"The pH scale from 0 to 14: lemon and vinegar are acids, pure water and baking soda are near neutral, soap and ammonia are bases. pH 7 is neutral; lower is acidic, higher is basic.",
		},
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
		teacherTips: [
			"Make cabbage indicator: soak chopped red cabbage in hot water 10 min, then strain.",
			"Use 1 tsp baking soda in 100 mL water for the base.",
			"Label every well before adding liquids.",
		],
		safety: [
			"Goggles on for every test.",
			"Use only household liquids; never bleach or drain cleaner.",
			"Never taste or mix unknown liquids.",
		],
		notIncluded: "Household liquids, red cabbage and paper towels not included.",
		guide: { file: "acids-bases-ph-teachers-guide.pdf", bytes: 876752 },
		fullGuide: { file: "acids-bases-ph-teachers-guide-full.pdf", bytes: 1924403, pages: 8 },
		booklet: { file: "acids-bases-ph-teachers-guide-booklet.pdf", bytes: 1941599 },
	},
	{
		slug: "liquid-handling-pipetting",
		name: "Liquid Handling & Pipetting Classroom Pack",
		kitSku: "AMS-LHP",
		subject: "Laboratory",
		topic: "Liquid Handling & Pipetting",
		themeSlug: "laboratory",
		grades: "6-12",
		summary: "Transfer, measure and dilute liquids precisely with pipettes, cylinders and a volumetric flask.",
		box: [
			{ skus: ["1085-34"], name: "Transfer Pipettes", usage: "200 in box · shared" },
			{ skus: ["2203-30"], name: "Graduated Cylinder", usage: "8 in box · 1 per group" },
			{ skus: ["2203-31"], name: "Graduated Cylinder", usage: "8 in box · 1 per group" },
			{ skus: ["7001-00"], name: "Wash Bottle", usage: "8 in box · 1 per group" },
			{ skus: ["5910-30"], name: "Volumetric Flask", usage: "8 in box · 1 per group" },
			{ skus: ["1123-00"], name: "Spot Plates", usage: "45 in box · 5 per group + 5 spares" },
		],
		setup: {
			title: "Set up the stations (Activities 1, 2 and 3)",
			stepsTitle: "Set it up: numbers match the picture",
			steps: [
				{ mark: "1", text: "Count how many drops from your pipette make 1 mL in the 10 mL cylinder." },
				{ mark: "2", text: "Make a serial dilution of food coloring across the spot plate." },
				{ mark: "3", text: "Fill the volumetric flask to the line, adding the last drops with the wash bottle." },
			],
			artAlt:
				"Station illustration: counting drops into a 10 mL cylinder (1), a serial dilution across the spot plate, halving each step (2), and filling the volumetric flask to the line with the wash bottle (3).",
			diagramAlt:
				"Reading a transfer pipette: squeeze, dip and release slowly. Graduations from 0.5 to 3 mL count from the tip end; the 1.0 mL mark is shown drawn up.",
		},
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
		teacherTips: [
			"Use a fresh pipette for each liquid to avoid contamination.",
			"Have students practice squeezing and releasing over a sink first.",
			"Food coloring at 1 drop per 10 mL water makes a good stock.",
		],
		safety: [
			"Goggles on when handling any liquid.",
			"Never pipette by mouth.",
			"Handle the glass volumetric flask with two hands.",
		],
		notIncluded: "Water, food coloring, salt and paper towels not included.",
		guide: { file: "liquid-handling-pipetting-teachers-guide.pdf", bytes: 685909 },
		fullGuide: { file: "liquid-handling-pipetting-teachers-guide-full.pdf", bytes: 1576463, pages: 8 },
		booklet: { file: "liquid-handling-pipetting-teachers-guide-booklet.pdf", bytes: 1592396 },
	},
	{
		slug: "magnetism",
		name: "Magnetism Classroom Pack",
		kitSku: "AMS-MCP",
		subject: "Physical Science",
		topic: "Magnetism",
		themeSlug: "physics-physical-science",
		grades: "3-8",
		summary: "Poles, attraction and repulsion, magnetic fields, and what magnets attract.",
		box: [
			{ skus: ["3101-02"], name: "Bar Magnets", usage: "8 pairs · 1 pair per group" },
			{ skus: ["3102-02"], name: "Horseshoe Magnet", usage: "8 in box · 1 per group" },
			{ skus: ["3121-01"], name: "Compasses", usage: "32 in box · 4 per group" },
			{ skus: ["3124-00"], name: "Iron Filings", usage: "8 vials · 1 per group" },
			{ skus: ["3111-01G"], name: "Ring Magnets", usage: "32 in box · 4 per group" },
			{ skus: ["4010-70"], name: "Magnetic Wand", usage: "8 in box · 1 per group" },
		],
		setup: {
			title: "Set up the field map (Activity 3)",
			stepsTitle: "Set it up: numbers match the picture",
			steps: [
				{ mark: "1", text: "Lay a bar magnet flat and cover it with a sheet of paper." },
				{ mark: "2", text: "Pour the iron filings into a zip-top bag, seal it, lay it on the paper and tap gently." },
				{ mark: "3", text: "Set compasses around the magnet. Each red tip points along the field." },
			],
			artAlt:
				"Field map illustration: a bar magnet under paper (1), sealed iron filings forming field lines (2), and compasses around the magnet with red needle tips following the field out of N, around, into S (3).",
			diagramAlt: "Attract or repel: S near N attract; S near S repel.",
		},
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
				lookFor: "Only iron and steel stick. Aluminum, copper and plastic don't.",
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
		teacherTips: [
			"Keep filings sealed in a bag: no mess, no cleanup.",
			"Store bar magnets in N-S pairs so they stay strong.",
			"Keep compasses away from magnets between activities.",
		],
		safety: [
			"Keep magnets away from phones, cards and laptops.",
			"Filings stay in a sealed bag; wash hands after.",
			"Ring magnets can pinch when they snap together.",
		],
		notIncluded: "Paper, zip-top bags and paper clips not included.",
		guide: { file: "magnetism-teachers-guide.pdf", bytes: 1667006 },
		fullGuide: { file: "magnetism-teachers-guide-full.pdf", bytes: 2271772, pages: 8 },
		booklet: { file: "magnetism-teachers-guide-booklet.pdf", bytes: 2287602 },
	},
	{
		slug: "simple-circuits",
		name: "Simple Circuits Classroom Pack",
		kitSku: "AMS-SC",
		subject: "Physical Science",
		topic: "Electricity",
		themeSlug: "physics-physical-science",
		grades: "4-12",
		summary: "Open, closed, series and parallel circuits.",
		box: [
			{ skus: ["3163-01"], name: "Bulb Holders", usage: "40 in box · 3 per group + 16 spares" },
			{ skus: ["3160-00"], name: "D-Cell Holders", usage: "16 in box · 2 per group" },
			{ skus: ["3147-21"], name: "Knife Switch", usage: "8 in box · 1 per group" },
			{ skus: ["1911-11"], name: "Clip Leads, 12\"", usage: "32 pairs · 4 pairs per group" },
			{ skus: ["4009-15"], name: "Buzzer", usage: "8 in box · 1 per group" },
			{ skus: ["4008-22"], name: "Bulbs", usage: "60 in box · 3 per group + 36 spares" },
		],
		setup: {
			title: "Build the basic circuit (Activity 1)",
			stepsTitle: "Wire it: 3 leads, numbers match both views",
			steps: [
				{ mark: "check", text: "Snap the two holders together. Built-in tabs link the cells in series (3 V)." },
				{ mark: "1", text: "Red lead: free + terminal to one clip on the bulb holder." },
				{ mark: "2", text: "The holder's other clip to one side of the switch." },
				{ mark: "3", text: "Switch back to the free − terminal. Close the switch." },
			],
			artAlt:
				"Circuit illustration: two D-cell holders snapped together (3 V), lead 1 from + to the 2.5 V bulb holder, lead 2 from the bulb holder to the knife switch, lead 3 from the switch back to the − terminal, switch closed.",
			diagramAlt: "The same circuit as a diagram: 2 cells, a bulb and a switch in one loop, with leads 1, 2 and 3 marked.",
		},
		activities: [
			{
				title: "Light one bulb",
				minutes: 10,
				do: "Build the circuit above. Open and close the switch.",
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
				do: "On one D cell, wire the buzzer in series with the switch.",
				lookFor: "The buzzer sounds only in a closed loop.",
				ask: "Can one switch run the light and the buzzer?",
			},
		],
		bigIdeas: [
			"Current flows only in a closed loop.",
			"Series: one path; bulbs share voltage.",
			"Parallel: each bulb gets full voltage.",
		],
		teacherTips: [
			"Pre-sort each set; tick the boxes above.",
			"Students sketch the diagram before building.",
			"Buzzer silent? Reverse its leads.",
		],
		safety: [
			"Never clip + straight to − (short circuit).",
			"Let bulbs cool before unscrewing.",
			"Remove batteries before storing.",
		],
		notIncluded: "D cells not included.",
		guide: { file: "simple-circuits-teachers-guide.pdf", bytes: 2933544 },
		fullGuide: { file: "simple-circuits-teachers-guide-full.pdf", bytes: 3202684, pages: 8 },
		booklet: { file: "simple-circuits-teachers-guide-booklet.pdf", bytes: 3220543 },
	},
	{
		slug: "insects-field-study",
		name: "Insects & Field Study Classroom Pack",
		kitSku: "AMS-IF",
		subject: "Life Science",
		topic: "Insects & Field Study",
		themeSlug: "life-science",
		grades: "K-5",
		summary: "Collect, observe and raise insects to discover their body parts, life cycles and teamwork.",
		box: [
			{ skus: ["9112-30"], name: "Bug Viewer", usage: "8 in box · 1 per group" },
			{ skus: ["6457-75"], name: "Magnifier", usage: "8 in box · 1 per group" },
			{ skus: ["1010-09"], name: "Tripod Magnifier", usage: "8 in box · 1 per group" },
			{ skus: ["1055-55"], name: "Forceps", usage: "16 in box · 2 per group" },
			{ skus: ["1203-11"], name: "Thermometer", usage: "8 in box · 1 per group" },
			{ skus: ["9115-12", "9110-31"], name: "Butterfly Cage + Ant Habitat", usage: "2 cages + 2 habitats · shared" },
		],
		setup: {
			title: "Set up the stations (Activities 1, 2 and 3)",
			stepsTitle: "Set it up: numbers match the picture",
			steps: [
				{ mark: "1", text: "Gently place one small insect in the bug viewer and close the lid." },
				{ mark: "2", text: "Look through the magnifier and count body parts and legs." },
				{ mark: "3", text: "Set up the butterfly cage with caterpillars and their food plant." },
			],
			artAlt:
				"Station illustration: an insect in the bug viewer, observed from all sides (1), counting body parts and legs through the magnifier (2), and raising butterflies from larva to adult in the butterfly cage (3).",
			diagramAlt: "The insect body plan: head with eyes, antennae and mouth; thorax with 6 jointed legs and wings; abdomen with segments. 3 body parts + 6 legs = an insect.",
		},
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
		teacherTips: [
			"Order live caterpillars and ants from a biological supplier a few weeks ahead.",
			"Keep the cage out of direct sun and away from heaters.",
			"Use the forceps gently, by a leg or the edge of a wing.",
		],
		safety: [
			"Don't collect bees, wasps or fire ants.",
			"Release native insects where you found them.",
			"Wash hands after the field hunt.",
		],
		notIncluded: "Live caterpillars, ants, food plants and collecting cups not included.",
		guide: { file: "insects-field-study-teachers-guide.pdf", bytes: 902476 },
		fullGuide: { file: "insects-field-study-teachers-guide-full.pdf", bytes: 1857564, pages: 8 },
		booklet: { file: "insects-field-study-teachers-guide-booklet.pdf", bytes: 1874058 },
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

/** Public URL of a teacher's guide PDF (any of a pack's guide files). */
export function guideFileHref(file: string): string {
	return `/classroom-packs/guides/${file}`;
}

/** Public URL of a pack's 1-page teacher's guide PDF. */
export function guideHref(pack: ClassroomPack): string {
	return guideFileHref(pack.guide.file);
}

/** Teacher's guide by public file name (route allowlist): 1-page, full or booklet. */
export function guideByFile(file: string): string | undefined {
	const f = file.toLowerCase();
	for (const p of CLASSROOM_PACKS) {
		for (const g of [p.guide, p.fullGuide, p.booklet]) if (g.file === f) return g.file;
	}
	return undefined;
}
