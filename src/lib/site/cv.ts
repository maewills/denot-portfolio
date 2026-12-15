/**
 * The CV, in Megan's own words (src/app/cv). The About page, the structured
 * data and /llms.txt read the same entries.
 *
 * Every word is the fallback for a Site Copy slot (`cv.*`,
 * src/lib/copy/cv.ts): a ticked row in Notion replaces it.
 *
 * One rule, hers: education carries no years. (Client and employer work
 * may carry its figures since December 2026, her call.)
 */
export type Job = {
  title: string;
  organisation: string;
  /** Who the work was for, when it was done through someone else. */
  client?: string;
  /** Where it was done, such as a city. */
  place?: string;
  from: string;
  /** A year, or "present". */
  to: string;
  summary: string[];
  /** Her own venture: not an employer or a client. */
  founded?: boolean;
};

/** A piece of her early work: undated, by design. */
export type EarlyJob = {
  title: string;
  organisation: string;
  place?: string;
  summary: string[];
};

export type Skill = {
  area: string;
  detail: string;
};

export type Qualification = {
  award: string;
  /** Who awarded it; a certification may name none. */
  school?: string;
  place?: string;
};

export const CV = {
  intro: [
    "I’m Megan Williams, a London-based product, experience, and web designer.",
    "I design digital experiences people can move through: websites, products, learning journeys, and small worlds with a clear point of view.",
    "My work brings together UX design, content systems, learning design, analytics, lifecycle communication, and AI-assisted product building. I’m interested in what helps people understand where they are, know what to do next, and feel that an experience has been made for actual human lives.",
  ],
  whatIDo: [
    "Product and UX design",
    "Web design and development",
    "Digital experience design",
    "Learning experience design (LXD)",
    "Curriculum, assessment, and adaptive learning",
    "User research and usability testing",
    "Service and journey mapping",
    "Design systems and content systems",
    "AI-assisted product development",
    "AI skills, workflows, and folder structures",
    "Responsible AI and media literacy",
    "Lifecycle communication and chatbots",
    "Analytics, experimentation, and drop-off analysis",
    "Enablement, workshops, and communities of practice",
    "Inclusive and accessible design",
  ],
  range: "I’m comfortable moving between strategy, research, interaction design, content, visual direction, implementation, and measurement.",
  experience: [
    {
      title: "Founder and Product Designer",
      organisation: "Starboard Manifest",
      from: "Mar 2026",
      to: "present",
      place: "London, England",
      founded: true,
      summary: [
        "Designed, built, and launched a vision-board app for iOS, Android, and the web.",
        "I shaped the experience from the first idea through to how people return to their boards over time. I directed the AI-assisted development starting with a detailed PRD and branding decisions; testing and reviewing the results as the app took shape. The onboarding, daily loop, and communications are all designed around how people return to their own ideas over time.",
      ],
    },
    {
      title: "Founder",
      organisation: "The Dead Good Club",
      from: "2026",
      to: "present",
      place: "London, England",
      founded: true,
      summary: [
        "Brand, product, web, and experience design for a community and periodical on AI ethics, digital media literacy, and attention health.",
        "I designed and built the site around late-1960s and early-1970s magazine layout, so it reads as an editorial world. I made its interactive tools, including an illustrated essay, crossword puzzles, and games. I run the club’s campaigns, Ghost Mode and Mobile Free Mondays, and the resource library.",
      ],
    },
    {
      title: "Experience Design and Enablement",
      organisation: "Quadmark",
      client: "Google",
      from: "Jun 2021",
      to: "Feb 2026",
      place: "London, England",
      summary: [
        "Learning systems, digital journeys, and communications across Waymo, Chromebook, Made by Google, and Google Retail Training.",
        "I rebuilt the annual retail certification as a non-linear path where experienced staff could test out of what they already knew, and rewrote every assessment question against its supporting content, lifting engagement 22% and certification completions 17%. I also built Waymo’s five-phase communications framework, reshaped Learn Chromebook’s learner journey into one connected experience, grew the Ambassador programme, and set up the AI workflows and human-review practice the team used in localisation, QA, and personalisation.",
      ],
    },
    {
      title: "Elearning and EdTech Product Designer",
      organisation: "Digital Strategy Consulting and Digital Training Academy",
      from: "Nov 2011",
      to: "Jun 2021",
      place: "London, England",
      summary: [
        "Digital learning, products, and transformation programmes for Mastercard, Unilever, Coca-Cola, Diageo, and PwC, reaching more than 40,000 people across 30+ countries.",
        "I combined stakeholder and learner research with learning strategy, curriculum, content, platform experience, and communications, designed and maintained the CRM architecture, and built the integrations between learning platforms, and 3rd party tools that took the manual handling out of learner journeys. I delivered online and blended programmes and workshops for international teams, and used behavioural data and assessment to improve what was already in the field.",
      ],
    },
  ] satisfies Job[] as Job[],
  /** The line that opens her undated early work (its heading is
   *  `cv.ui.heading.earlier`). */
  earlier:
    "Before moving to London in 2011, I lived and worked in the San Francisco Bay Area, California. My work spanned dance, theatre, and the arts, both on stage and behind the scenes. It’s where I learned to embrace new ideas, work at pace with innovation, and make things happen on small budgets.",
  /** Her early work, after the dated jobs: no dates or years, by design. */
  earlierWork: [
    {
      title: "CRM and Digital Operations Specialist",
      organisation: "Children’s Musical Theater",
      place: "San Jose, CA",
      summary: [
        "I turned scattered spreadsheets into one clean performer, guardian, and donor database, led the CRM migration behind it, and helped train the team and roll it out.",
        "I ran the 50,000-subscriber newsletter programme with segmentation and A/B testing, holding open and click rates above sector benchmarks, that contributed to the rise in revenue and lift in email engagement. I also proposed and managed the pivot that got the stalled website project shipped.",
      ],
    },
    {
      title: "Marketing and Events Director",
      organisation: "sjDANCEco",
      place: "San Jose, CA",
      summary: [
        "I managed all of the festival logistics for the annual dance festival in downtown San Jose: while also building a caring partnership with each of the dance troupes participating, achieving meaningful impact for the community as a whole.",
        "Maintained and developed the registration, scheduling, sponsors, budgets, partnerships, and digital infrastructure. Year round I kept the company’s books, prepared grant applications, ran the administration, and supported the season’s other performances.",
      ],
    },
    {
      title: "Web and Digital Marketing",
      organisation: "Institute for Unpopular Culture",
      place: "San Francisco, CA",
      summary: [
        "Web and email marketing for an arts institute and the seminal punk label CD Presents. I designed and deployed the HTML newsletters for both organisations, maintained the websites, domains, and hosting, and managed the RSS feeds and digital content.",
      ],
    },
  ] satisfies EarlyJob[] as EarlyJob[],
  skills: [
    {
      area: "Product and UX design",
      detail: "Discovery, user research, journey mapping, information architecture, prototyping, usability testing, design systems, inclusive and accessible UX, Figma.",
    },
    {
      area: "Learning and enablement",
      detail:
        "Instructional design, LMS platforms including Exceed and Cornerstone, curriculum and assessment, learner journeys, gamification, workshops, train-the-trainer programmes, and communities of practice.",
    },
    {
      area: "Analytics and experimentation",
      detail: "GA4, Looker Studio, PostHog, event taxonomy, A/B testing, and drop-off analysis.",
    },
    {
      area: "AI practice and coding",
      detail: "Claude, Claude Code, Hermes, agentic workflows, MCP integrations, reusable skills, human-in-the-loop design, responsible AI, and AI ethics.",
    },
    {
      area: "Web and product development",
      detail: "Next.js, React, TypeScript, Supabase, Vercel, GitHub, HTML, CSS, Notion, and shipping products for iOS, Android, and web.",
    },
    {
      area: "Lifecycle and marketing technology",
      detail:
        "Tone of voice, dialogue design, chatbots, HTML email design, communication strategy, lifecycle email, Mailchimp, OneSignal, and Brevo.",
    },
  ] satisfies Skill[] as Skill[],
  education: [
    { award: "MSc Digital Marketing", school: "London School of Business and Finance" },
    { award: "Professional Development: Designing for the Internet", school: "UAL: Central Saint Martins" },
    { award: "BFA Dance", school: "Cornish College of the Arts", place: "Seattle" },
    { award: "Certified SAFe Product Owner / Product Manager", school: "Scaled Agile" },
  ] satisfies Qualification[] as Qualification[],
  /** What she writes, under Education (its heading is `cv.ui.heading.writing`).
   *  Each of her recent notes is named by its title, and linked to the Field
   *  Note of that title when there is one (src/lib/field-notes/titled.ts). */
  writing: {
    intro: "I write about AI, learning, attention, and the ways digital experiences shape what people choose.",
    label: "Recent field notes",
    notes: [
      "Why Learning Experiences Should Be Designed Like Real World Spaces",
      "Artificial Intelligence, Access, and Human Agency",
      "Designing for Attention and Curiosity Online",
      "What Enterprise Learning Taught Me About Designing for Real People",
    ],
    open: "I am open to editorial commissions, talks, and collaborations in that orbit.",
  },
  closing: {
    heading: "Let’s turn your idea into a story of its own",
    body: "If you’re working on a digital product, learning experience, website, AI-assisted tool, or communication system, I’m interested in the details that make it useful, legible, and worth returning to.",
  },
};

export type CvWords = typeof CV;
