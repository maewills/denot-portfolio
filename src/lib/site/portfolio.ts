/**
 * The Work page (src/app/work): everything Megan has made, by theme.
 *
 * Every piece of work on it has a case study of its own, at /work/<id>:
 *  - the Selected Work case studies (src/lib/site/projects.ts): a page in the
 *    home page's book too, and the long story (problem, decisions, proof);
 *  - the entries below: the rest of the work from her CV, told shorter (what
 *    it is, what she did, what came of it) by EntryStudyContent
 *    (src/components/case-study). Each is a plate on the Work page as well,
 *    at /work#<slug>, that leads to its case study.
 *
 * Every word is the fallback for a Site Copy slot (`portfolio.*`,
 * src/lib/copy/portfolio.ts): a ticked row in Notion replaces it. A work's own
 * Work row in Notion can set its name, kind, line, role, client, link and
 * theme too, over both (src/lib/pages/work-words.ts).
 *
 * Rule for client work (`clientWork: true`): low key, and no figures. No
 * percentages, scores, head-counts or reach; outcomes in words only; the
 * client named once, plainly. Its case study's title and share card name no
 * client, and search engines are asked to leave it out of their results
 * (src/lib/seo/metadata.ts). (Checked by site.test.ts.)
 */
export type WorkTheme = {
  id: string;
  title: string;
  intro: string;
  /** The Selected Work case studies filed under this theme, by project id. */
  projects: string[];
};

import type { ProjectShot } from "@/lib/site/project-types";
import type { Device } from "./shots";
import type { WorkSocialLinks } from "./work-socials";

/** Where a piece of work lives, when it can be visited. */
export type WorkSite = {
  url: string;
  /** How the link names it, after "Visit". */
  label: string;
};

export type WorkEntry = {
  /** Made from a Work row in Notion whose Slug the code does not have
   *  (src/lib/pages/new-rows.ts): its words are the row's own, not slots. */
  fromNotion?: true;
  /** A row-made entry's pictures' alt text, from the row's Text. */
  alts?: Partial<Record<Device, string>>;
  /** Its lasting id: in the page's address and in its Site Copy slots, so it
   *  stays put when the work is renamed ("learn-chromebook" is now Compute
   *  with Google). */
  slug: string;
  theme: string;
  /** A drawing from the site, standing in while the work has no pictures. */
  image: string;
  /**
   * Real pictures of the work, a file under public/ for each screen: shown in
   * the book's browser and phone frames, as a case study's are. A picture
   * uploaded to the work's row in Notion (Desktop Image, Mobile Image), or to
   * the Image of the screen's Site Copy row
   * (`portfolio.entry.<slug>.shot.desktop` or `.phone`), takes the place of
   * the file, or fills a frame that has none (./shots.ts).
   */
  shots?: Partial<Record<Device, ProjectShot>>;
  /** Whose pictures they are, when they are not hers ("Image: Waymo"). */
  credit?: string;
  /** The live work, linked from its plate. */
  site?: WorkSite;
  /** The work's own accounts elsewhere, a mark each on its Work page plate
   *  (./work-socials.ts); a Work row's Text can change them. */
  socials?: WorkSocialLinks;
  clientWork?: boolean;
  name: string;
  tagline: string;
  /** What kind of thing it is, in two or three words. */
  kind: string;
  role: string;
  /** Who it was for, when it was not her own. */
  client?: string;
  /** One or two sentences: what it is and what she did. */
  summary: string;
  /** What she did, as a short list. */
  did: string[];
  /** What came of it, in words. */
  outcomes: string[];
};

export const THEMES: WorkTheme[] = [
  {
    id: "zero-to-one",
    title: "Zero-to-one products",
    intro: "From a blank page to something shipped: strategy, design, build, and measurement.",
    projects: ["starboard", "deadgoodclub", "mobilefreemondays", "repothem"],
  },
  {
    id: "learning-journeys",
    title: "Learning journeys at scale",
    intro: "Journeys, dialogue, and systems that help large groups of people learn, and keep going.",
    projects: [],
  },
  {
    id: "small-worlds",
    title: "Small worlds and play",
    intro: "Tiny places to enter rather than pages to read.",
    projects: ["sea-buddies", "how-to-puzzle-out-ai-writing"],
  },
  {
    id: "public",
    title: "Public and community",
    intro: "Design for people gathering in real streets, and putting their phones down.",
    projects: [],
  },
];

export const ENTRIES: WorkEntry[] = [
  {
    slug: "google-retail-training",
    theme: "learning-journeys",
    image: "/drawings/ghost.png",
    shots: {
      desktop: {
        src: "/work/google-retail-training-desktop.jpg",
        width: 854,
        height: 534,
        alt: "Google Retail Training's home page, with a Google Home Highlights banner and a row of new lessons headed \"What's new from Google\"",
      },
      phone: {
        src: "/work/google-retail-training-phone.jpg",
        width: 501,
        height: 1021,
        alt: "A Google Home Highlights lesson in Google Retail Training on a phone, with a Get Started button",
      },
    },
    credit: "Images: Google",
    clientWork: true,
    name: "Google Retail Training",
    tagline: "A learning programme people come back to",
    kind: "Learning programme",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Google, via Quadmark",
    summary: "I rebuilt the engagement architecture and certification pathways for Google Retail Training.",
    did: ["Engagement architecture", "Certification pathways", "Learning journeys", "Measurement"],
    outcomes: [
      "Engagement and completion both rose, and learners returned more often.",
      "The programme expanded globally after the initial launch.",
    ],
  },
  {
    slug: "waymo-learning-journeys",
    theme: "learning-journeys",
    image: "/drawings/cat.png",
    shots: {
      desktop: { src: "/work/waymo.jpg", width: 1600, height: 900, alt: "A white Waymo self-driving car plugged in at a charging station" },
      phone: { src: "/work/waymo-phone.jpg", width: 439, height: 952, alt: "Waymo's community page on a phone, headed \"Waymo community\", with links to Community Voices, Partners, and Impact" },
    },
    credit: "Images: Waymo",
    clientWork: true,
    name: "Waymo learning journeys",
    tagline: "Training that answers back",
    kind: "Learning journeys",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Waymo, via Quadmark",
    summary:
      "I designed trigger-based learning journeys that replaced manual training processes with clearer, more responsive dialogue.",
    did: [
      "Trigger-based journeys for enrolment, due dates, and milestones",
      "Stuck paths: overdue, incomplete, and repeat journeys",
      "Dialogue design and tone of voice",
    ],
    outcomes: ["The work brought the experience into one consistent voice across the system."],
  },
  {
    slug: "learn-chromebook",
    theme: "learning-journeys",
    image: "/drawings/mummy.png",
    shots: {
      desktop: {
        src: "/work/compute-with-google-desktop.jpg",
        width: 1600,
        height: 1000,
        alt: "Compute with Google's log-in page, over a photo of staff helping a customer in a Google store",
      },
      phone: {
        src: "/work/compute-with-google-phone.jpg",
        width: 500,
        height: 1050,
        alt: "Compute with Google's Learn catalogue on a phone: New Content, with a lesson on Gemini on Chromebook",
      },
    },
    credit: "Images: Google",
    clientWork: true,
    name: "Compute with Google",
    tagline: "The learner's journey, progress, and comms",
    kind: "Learning platform",
    role: "Digital Experience Designer and Enablement Lead",
    client: "Google, via Quadmark",
    summary:
      "A learning platform for retail and support staff, known as Learn Chromebook until it was renamed. I designed the user journey, the way progress is tracked and shown, and the comms strategy that carries people through it.",
    did: [
      "The user journey, from onboarding to offboarding",
      "Progress: how people track what they have learned and earned",
      "Comms strategy across notifications, email, community, and help desk support, with a style guide and workflows",
    ],
    outcomes: ["The style guide and workflows enabled other people to produce the next messages and experiences consistently."],
  },
  {
    slug: "oracle-cards",
    theme: "small-worlds",
    image: "/scenes/moon.webp",
    shots: {
      desktop: { src: "/work/oracle.jpg", width: 1440, height: 900, alt: "The Sailor's Oracle: a Draw your card button above a deck of illustrated cards, among them Two Swallows, Anchor, Nautical Star, and Shellback Turtle" },
      phone: { src: "/work/oracle-phone.jpg", width: 438, height: 952, alt: "The Sailor's Oracle on a phone: the Golden Dragon card, for power and expansion, above its reading" },
    },
    site: { url: "https://oracle.starboardmanifest.com/", label: "The Sailor's Oracle" },
    name: "The Sailor's Oracle",
    tagline: "Sixteen cards from sailor tattoo lore",
    kind: "Oracle deck",
    role: "Design and build",
    summary:
      "The Sailor's Oracle is a sixteen-card nautical oracle deck, part of Starboard. Each card is drawn from sailor tattoo lore: pause, pick the one that calls to you, and read what the sea has to say.",
    did: ["The sixteen cards and their readings", "Drawing a card, or browsing the whole deck", "Design and build"],
    outcomes: ["A pause in the day that leaves you with something to think about."],
  },
  {
    slug: "world-zombie-day-london",
    theme: "public",
    image: "/drawings/pumpkin-2.png",
    shots: {
      desktop: { src: "/work/world-zombie-day-desktop.jpg", width: 1440, height: 900, alt: "World Zombie Day: London, the home page: Saturday 9 October 2027, with Register and Donate buttons" },
      phone: { src: "/work/world-zombie-day-phone.jpg", width: 440, height: 950, alt: "World Zombie Day: London on a phone: the Donate page, with a Donate today button and where the money goes" },
    },
    site: { url: "https://worldzombieday.co.uk/", label: "worldzombieday.co.uk" },
    socials: {
      instagram: "https://www.instagram.com/worldzombieday/",
      discord: "https://discord.com/invite/EFr4eCu5Mh",
      whatsapp: "https://www.whatsapp.com/channel/0029Vb8N0wmInlqHa7MdYB1S",
      facebook: "https://www.facebook.com/worldzombiedaylondon/",
    },
    name: "World Zombie Day: London",
    tagline: "The website for London’s annual charity zombie walk",
    kind: "Event website",
    role: "Web design",
    summary: "World Zombie Day: London is a public website for London’s annual charity zombie walk.",
    did: ["Registration", "Access information", "A confidential meeting point", "Fundraising for The Dead Good Club"],
    outcomes: [
      "The site supported registration, access information, a confidential meeting point, and fundraising for The Dead Good Club.",
    ],
  },
];

/** An entry's case study: its page of its own, beside the Selected Work's. */
export const entryUrl = (entry: Pick<WorkEntry, "slug">) => `/work/${entry.slug}`;

/** The entry with this slug, if there is one. */
export const findEntry = (slug: string) => ENTRIES.find((entry) => entry.slug === slug);

/**
 * The CV's "Selected work", in her order: a case study by its project id, or
 * an entry above by its slug. Each has the CV's own short description.
 */
export const CV_WORK: { ref: string; name: string; summary: string }[] = [
  { ref: "google-retail-training", name: "Made by Google", summary: "The annual retail certification, rebuilt as a non-linear path with a test-out option and rewrote every assessment question against its supporting content. I developed the flow from awareness to Ambassador." },
  { ref: "waymo-learning-journeys", name: "Waymo University", summary: "A five-phase communications framework that triggered on enrolment, coupled with reusable guidance so the delivery team could improve and integrate their training systems and delivery." },
  { ref: "learn-chromebook", name: "Learn Chromebook", summary: "The user journey, progression, and comms strategy for the learning platform, including onboarding, gamification, and community building." },
  { ref: "starboard", name: "Starboard Manifest", summary: "Designed, built, and shipped the daily vision-board app for iOS, Android, and the web using AI-assisted development; helping people build a daily practice around their goals, with customisable reminders and personalisation features." },
  { ref: "deadgoodclub", name: "The Dead Good Club", summary: "Built the concept, branding, website, and interactive tools for a community and periodical on AI ethics, media literacy, and attention health. It draws on late-1960s and early-1970s magazine layout, so it reads as an editorial world rather than a blog." },
  { ref: "how-to-puzzle-out-ai-writing", name: "AI Writing Tells", summary: "Wrote and built an illustrated essay and three interactive crossword puzzles on spotting patterns in AI-written prose. Building compassion and curiosity was at the heart of the design." },
  { ref: "sea-buddies", name: "Sea-Buddies", summary: "Made a small underwater world to decorate and play in, built as a newsletter gift and edutainment piece about AI's water use. Meant to spark exploration and nostalgia." },
  { ref: "oracle-cards", name: "The Sailor's Oracle", summary: "Designed and built a nautical oracle deck of cards based on sailor tattoo lore. Sixteen beautifully illustrated cards to explore or draw at random." },
  { ref: "world-zombie-day-london", name: "World Zombie Day: London", summary: "Directed London’s annual charity zombie walk, developing branding, the website, logistics, press, and the budget since 2011. The event has been covered by BBC World News, The Guardian, Time Out, BuzzFeed, and Huffington Post." },
];
