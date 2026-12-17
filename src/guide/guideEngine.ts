export interface GuideLook {
  word: string;
  bg: string;
}

export interface GuideContext {
  activeIndex: number;
  busy: boolean;
  looks: readonly GuideLook[];
}

export type GuideAction =
  | { type: 'step'; direction: 'next' | 'prev' }
  | { type: 'select'; index: number };

export type GuideHighlight = 'controls' | 'discover' | 'edition';

export interface GuideLink {
  label: string;
  href: string;
}

export interface GuideReply {
  text: string;
  action?: GuideAction;
  chips?: string[];
  links?: GuideLink[];
  highlight?: GuideHighlight;
}

const REPO_URL = 'https://github.com/3020085-bit/3020085-bit.github.io';
const DISCOVER_URL = 'https://elvis-leather-hills-bobby.trycloudflare.com/';
const OWNER_NAME = 'Aaron Li';
const OWNER_AGE = 11;
const OWNER_BIRTHPLACE = 'Hong Kong';
const OWNER_INTERESTS = 'chess and Brawl Stars';

const COLOR_NAMES: Record<string, string> = {
  '#F4845F': 'warm coral',
  '#6BBF7A': 'mint green',
  '#E882B4': 'bubblegum pink',
  '#6EB5FF': 'sky blue',
};

const COLOR_KEYWORDS: Array<{ test: RegExp; index: number }> = [
  { test: /\b(orange|coral|peach|red)\b/, index: 0 },
  { test: /\b(green|mint|lime)\b/, index: 1 },
  { test: /\b(pink|rose|magenta)\b/, index: 2 },
  { test: /\b(blue|sky|azure)\b/, index: 3 },
];

function normalize(input: string) {
  return input
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function colorName(bg: string) {
  return COLOR_NAMES[bg.toUpperCase()] ?? 'its own colour';
}

function describeLook(look: GuideLook) {
  return `${look.word} — ${colorName(look.bg)}`;
}

function currentLook(ctx: GuideContext): GuideLook {
  return ctx.looks[ctx.activeIndex] ?? { word: 'this look', bg: '' };
}

function lookList(ctx: GuideContext) {
  return ctx.looks.map((look) => `• ${describeLook(look)}`).join('\n');
}

function findNamedLook(input: string, ctx: GuideContext) {
  const byName = ctx.looks.findIndex((look) => input.includes(look.word.toLowerCase()));
  if (byName !== -1) return byName;
  const byColor = COLOR_KEYWORDS.find((entry) => entry.test.test(input));
  return byColor && byColor.index < ctx.looks.length ? byColor.index : -1;
}

const DIRECT_LOOK_TRIGGER =
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:show|switch|change|go|take|give|select|put|display|jump|bring|i\s+(?:want|wanna|would\s+like))\b/;

const SHORT_LOOK_REPLY =
  /^(?:the\s+)?(3d me|real me|my shape|3d shape|orange|coral|green|mint|pink|rose|blue|sky)(?:\s+(?:one|look))?$/;

const NEXT_PATTERNS = [
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?next(?:\s+(?:look|one))?\b/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?another(?:\s+(?:look|one))?\b(?!\s+(?:question|thing|topic|idea))/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:cycle|switch|change|flip|advance)\b/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:show\s+(?:me\s+)?(?:the\s+next(?:\s+look)?|another(?:\s+(?:look|one))?|a\s+(?:new|different)(?:\s+look)?|something\s+(?:else|new))|go\s+to\s+(?:the\s+)?next(?:\s+look)?)\b/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?cycle\s+(?:the\s+)?looks?\b/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?surprise\s+me\b/,
];

const PREV_PATTERNS = [
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:prev|previous)(?:\s+(?:look|one))?\b/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:go\s+)?back(?:\s+(?:to\s+the\s+)?(?:prev(?:ious)?|last)(?:\s+look)?)?\b/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?last\s+look\b/,
  /^(?:(?:can|could|would|will)\s+you\s+)?(?:please\s+)?(?:show|take|bring)\s+(?:me\s+)?(?:to\s+)?(?:the\s+)?(?:prev|previous|last)(?:\s+look|\s+one)?\b/,
];

const BUSY_REPLY: GuideReply = {
  text: "Hold that thought — the figurine is still mid-change. Give it a split second, then try again.",
  chips: ['How do I change the look?', 'What are the four looks?'],
};

function stepReply(direction: 'next' | 'prev', ctx: GuideContext): GuideReply {
  if (!ctx.looks.length) {
    return {
      text: "The look controls aren't available right now.",
      chips: ['What is this site?'],
    };
  }
  if (ctx.busy) return BUSY_REPLY;

  const offset = direction === 'next' ? 1 : ctx.looks.length - 1;
  const targetIndex = (ctx.activeIndex + offset) % ctx.looks.length;
  const target = ctx.looks[targetIndex];
  const action: GuideAction = { type: 'step', direction };

  return {
    text: `Done — switched to ${describeLook(target)}.\n\nThere are four looks in the loop, and it keeps cycling on its own. Want another one?`,
    action,
    chips: ['Next look', 'Previous look', 'What are the four looks?'],
  };
}

function selectReply(index: number, ctx: GuideContext): GuideReply {
  if (ctx.busy) return BUSY_REPLY;
  const target = ctx.looks[index];
  if (!target) {
    return {
      text: "I couldn't find that look. Try 3D ME, REAL ME, MY SHAPE, or 3D SHAPE.",
      chips: ['What are the four looks?'],
    };
  }
  if (ctx.activeIndex === index) {
    return {
      text: `You're already on ${describeLook(target)}.\n\nWant me to move to a different one?`,
      chips: ['Next look', 'Show me the blue look', 'What are the four looks?'],
    };
  }
  return {
    text: `Jumping to ${describeLook(target)}.`,
    action: { type: 'select', index },
    chips: ['Next look', 'What are the four looks?', 'How does the 3D me work?'],
  };
}

function detectAction(input: string, ctx: GuideContext): GuideReply | null {
  if (!ctx.looks.length) return null;

  const direct =
    DIRECT_LOOK_TRIGGER.test(input) || SHORT_LOOK_REPLY.test(input)
      ? findNamedLook(input, ctx)
      : -1;
  if (direct !== -1) return selectReply(direct, ctx);

  if (NEXT_PATTERNS.some((pattern) => pattern.test(input))) {
    return stepReply('next', ctx);
  }
  if (PREV_PATTERNS.some((pattern) => pattern.test(input))) {
    return stepReply('prev', ctx);
  }
  return null;
}

type Pattern = [RegExp, number];

interface Intent {
  id: string;
  patterns: Pattern[];
  reply: (ctx: GuideContext, input: string) => GuideReply;
}

const INTENTS: Intent[] = [
  {
    id: 'assistant-personal',
    patterns: [
      [/\bhow old are you\b/, 6],
      [/\bwhat(?:'s| is) your age\b/, 6],
      [/\bwhere are you from\b/, 6],
      [/\bwhere were you born\b/, 6],
      [/\bwhen were you born\b/, 4],
      [/\bhow old is (toon|the guide|the ai)\b/, 6],
      [/\bwhere (is|was) (toon|the guide|the ai) (from|born)\b/, 6],
      [/\bwhat are your (hobbies|interests)\b/, 6],
      [/\bwhat do you (like|enjoy|play)\b/, 6],
      [/\bwhat (games|sports) do you play\b/, 6],
      [/\bwhat(?:'s| is) your favorite (game|activity|hobby)\b/, 6],
      [/\bdo you (like|play) (chess|brawl stars|brawlstars|games?)\b/, 6],
    ],
    reply: () => ({
      text: `I'm TOON, the site's AI guide — not a person, so I don't have an age, birthplace, or hobbies. The site belongs to ${OWNER_NAME}, who is ${OWNER_AGE} years old, was born in ${OWNER_BIRTHPLACE}, and likes ${OWNER_INTERESTS}.`,
      chips: ['Who is Aaron Li?', 'What is this site?', 'What can you do?'],
    }),
  },
  {
    id: 'identity',
    patterns: [
      [/\bwho are you\b/, 4],
      [/\bwhat are you\b/, 4],
      [/\byour name\b/, 4],
      [/\babout you\b/, 4],
      [/\bare you (a |an |really )?(ai|bot|robot|human|assistant|real)\b/, 5],
      [/\b(human|real ai|chatgpt|gpt|llm)\b/, 2],
      [/\bhow do you work\b/, 3],
      [/\bwho is (toon|the guide)\b/, 5],
      [/\bwhat is (toon|the guide)\b/, 4],
    ],
    reply: () => ({
      text: "I'm TOON — the on-device AI guide for Aaron Li's Personal 3D Edition. I know what's on this page, and I answer by matching your question to that knowledge. I can also run the look controls for you. No accounts, no external AI service, no API calls.",
      chips: ['What can you do?', 'What is this site?', 'Show me the green look'],
    }),
  },
  {
    id: 'owner',
    patterns: [
      [/\bwho (made|built|created|designed|owns|runs|is behind)\b/, 4],
      [/\bwho(?:'s| is) behind (this|the site|the page)\b/, 4],
      [/\bwhose (site|page|website)\b/, 4],
      [/\b(owner|creator|author|developer)\b/, 3],
      [/\bwho is (3020085-bit|the owner|the creator)\b/, 4],
      [/\bwho is aaron(?: li)?\b/, 6],
      [/\baaron(?: li)?\b/, 4],
      [/\bhow old (is|was) (aaron|the owner|the creator|he)\b/, 4],
      [/\bwhat(?:'s| is) (aaron'?s?|the owner'?s?|the creator'?s?|his) age\b/, 4],
      [/\bwhere (was|were) (aaron|the owner|the creator|he) born\b/, 4],
      [/\bwhere (is|was) (aaron|the owner|the creator|he) from\b/, 4],
      [/\bborn in hong kong\b/, 3],
      [/\b11[- ]year[- ]old\b/, 3],
      [/\b(his|the owner'?s?|the creator'?s?) name\b/, 3],
      [/\bbasic (info|information|details)\b/, 4],
      [/\b(chess|brawl stars|brawlstars)\b/, 4],
      [/\b(hobbies|hobby|interests|favorite (game|activity|hobby))\b/, 2],
      [/\b(aaron'?s?|the owner'?s?|his) (hobbies|hobby|interests|favorite (game|activity|hobby))\b/, 4],
      [/\bwhat does (aaron|the owner|he) (like|play|enjoy)\b/, 4],
      [/\bdoes (aaron|the owner|he) (like|play|enjoy)\b/, 4],
    ],
    reply: () => ({
      text: `The site belongs to ${OWNER_NAME}, who is ${OWNER_AGE} years old, was born in ${OWNER_BIRTHPLACE}, and likes ${OWNER_INTERESTS}. The public GitHub account behind it is 3020085-bit — the repo is linked below.`,
      links: [{ label: 'View the GitHub repo', href: REPO_URL }],
      chips: ['What is this site?', "What's the tech stack?", 'How does the 3D me work?'],
    }),
  },
  {
    id: 'shop',
    patterns: [
      [/\b(shop|store|buy|purchase|price|pricing|cost|checkout|cart|merch|for sale|how much)\b/, 3],
      [/\border (it|now|this|one)\b/, 3],
      [/\bcan i order\b/, 4],
      [/\b(hire|commission|customi[sz]e|contact|email|reach out)\b/, 3],
      [/\b(is it free|do i need to pay)\b/, 3],
    ],
    reply: () => ({
      text: "There's no shop, checkout, or public contact form here yet. The “Order now” line is display copy, not a working storefront. For custom work or the source, the GitHub repo is the best place to start.",
      links: [{ label: 'View the GitHub repo', href: REPO_URL }],
      chips: ["What's the tech stack?", 'Is this a one-of-one?'],
    }),
  },
  {
    id: 'discover',
    patterns: [
      [/\bdiscover( it)?\b/, 4],
      [/\bwhere does .* (link|go)\b/, 2],
      [/\b(localhost|127\.0\.0\.1|port 3000|3000)\b/, 3],
      [/\bother (project|site|website|experience)\b/, 3],
    ],
    reply: () => ({
      text: "Discover It is the gateway at the bottom-right. It opens the owner's other project, Zombie Uprising — a co-op wave survival game — through a Cloudflare tunnel. The tunnel URL can change whenever the project is restarted.",
      links: [{ label: 'Open Discover It', href: DISCOVER_URL }],
      highlight: 'discover',
      chips: ['What is this site?', 'What are the four looks?'],
    }),
  },
  {
    id: 'tech',
    patterns: [
      [/\btech(nology)? stack\b/, 4],
      [/\b(built|made|written) (with|using|in|on)\b/, 3],
      [/\bwhat (is|was) (this|it) (built|made|written) (with|in|using)\b/, 4],
      [/\b(react|typescript|vite|tailwind|three(\.js)?|lucide)\b/, 2],
      [/\b(source code|source|repo|repository|github|deploy(ed|ment)?)\b/, 3],
      [/\b(show|see|view|read) (me )?(the )?(code|source|repo|repository)\b/, 4],
      [/\bhow (is|was) (this|it) (built|made|deployed)\b/, 3],
    ],
    reply: () => ({
      text: 'Built with React 19, TypeScript, Vite, Tailwind CSS, Three.js, and Lucide icons. The 3D point cloud is baked into a binary file, and GitHub Actions deploys the site to GitHub Pages.',
      links: [{ label: 'View the source on GitHub', href: REPO_URL }],
      chips: ["What's the 1 of 1 badge?", 'How does the 3D me work?'],
    }),
  },
  {
    id: 'performance',
    patterns: [
      [/\b(lag|laggy|lagging|stutter|slow|performance|fps|frame rate|heavy|smooth)\b/, 3],
    ],
    reply: () => ({
      text: 'The 3D point cloud is the heaviest thing on the page — tens of thousands of points with a soft glow. It runs best in a WebGL browser with hardware acceleration enabled. If WebGL cannot start, the site switches to a static fallback image.',
      chips: ["What's the tech stack?", 'Which browser should I use?'],
    }),
  },
  {
    id: 'browser',
    patterns: [
      [/\b(webgl|fallback|doesn'?t load|not loading|black screen|blank|broken|browser support|which browser)\b/, 4],
    ],
    reply: () => ({
      text: 'The live 3D scene needs WebGL. If WebGL is unavailable, a static image of the figurine appears instead so the page keeps working. A modern browser with hardware acceleration gives the smoothest result.',
      chips: ["What's the tech stack?", 'Does it work on mobile?'],
    }),
  },
  {
    id: 'mobile',
    patterns: [
      [/\b(mobile|phone|tablet|responsive|small screen|iphone|android)\b/, 3],
    ],
    reply: () => ({
      text: 'Yes — the layout scales from phones up to wide screens. On mobile the copy simplifies, the 3D figure and arrow controls stay available, and touch drags still steer the figurine.',
      chips: ['How do I spin the 3D me?', 'What are the four looks?'],
    }),
  },
  {
    id: 'controls',
    patterns: [
      [/\b(controls?|arrows?|buttons?)\b/, 3],
      [/\b(prev|previous|next)\b/, 2],
      [/\bpause\b/, 4],
      [/\bmanual(ly)?\b/, 3],
      [/\bkeyboard\b/, 3],
      [/\bskip\b/, 2],
      [/\bhow (do|can) i (change|switch|cycle|control|skip|go to the next)\b/, 4],
      [/\bcan i (pause|control|stop the auto)\b/, 4],
    ],
    reply: () => ({
      text: "The two round buttons at bottom-left move between looks: left goes back, right goes forward. Using them restarts the countdown before the next auto-change.\n\nThere's no dedicated pause button yet; the looks keep cycling every few seconds. Tab to the buttons and press Enter or Space if you prefer the keyboard.",
      highlight: 'controls',
      chips: ['Next look', 'Previous look', 'What are the four looks?'],
    }),
  },
  {
    id: 'interaction',
    patterns: [
      [/\bhow (do|does|can) (i|you|it|the \w+) (rotate|spin|turn|move|tilt|follow)\b/, 4],
      [/\b(rotate|rotating|spin|spinning|tilt|tilting|parallax|sway|swaying|steer|steering)\b/, 2],
      [/\b(pointer|cursor|mouse|drag|touch|finger|track)\b/, 2],
    ],
    reply: () => ({
      text: "Move your pointer across the page and the figurine turns toward it — on a phone, drag a finger. It also rocks gently on its own.\n\nThere isn't a click-and-drag orbit control; the whole page acts like a soft steering surface.",
      chips: ['Next look', 'Why the visor?', "What's it built with?"],
    }),
  },
  {
    id: 'visor',
    patterns: [
      [/\b(visor|glasses|goggles|shades|sunglasses|eyewear)\b/, 4],
      [/\bwhy (the )?(eyes|face) (are )?cover(ed)?\b/, 3],
    ],
    reply: () => ({
      text: "The wraparound visor is part of the avatar's look, rendered straight into the 3D cloud. It gives the figurine a focused, collectible-toy feel.",
      chips: ['Show me the blue look', 'How does the 3D me work?'],
    }),
  },
  {
    id: 'edition',
    patterns: [
      [/\b(1 of 1|one of one|one-of-one|personal 3d edition|personal edition)\b/, 5],
      [/\b(badge|limited|exclusive|edition)\b/, 2],
    ],
    reply: () => ({
      text: "It's a Personal 3D Edition — a one-of-one piece rather than a mass-produced product. The “1 of 1” badge at the top-right is the giveaway.",
      highlight: 'edition',
      chips: ['Is this a shop?', 'What are the four looks?'],
    }),
  },
  {
    id: 'current',
    patterns: [
      [/\bwhich (look|colou?r|theme) (is (this|it|showing|on)|am i (seeing|on|looking at))\b/, 5],
      [/\bwhat (look|colou?r|theme) (is (this|it|showing|on)|am i (seeing|on|looking at))\b/, 5],
      [/\bwhat(?:'s| is) (showing|on screen|on right now)\b/, 4],
      [/\bcurrent (look|theme|colou?r)\b/, 4],
      [/\bright now\b/, 2],
      [/\bcurrently\b/, 2],
    ],
    reply: (ctx) => {
      const look = currentLook(ctx);
      return {
        text: `Right now it's showing ${describeLook(look)}.\n\nIt switches on its own every few seconds unless you use the arrows.`,
        chips: ['Next look', 'What are the four looks?', 'Show me the green look'],
      };
    },
  },
  {
    id: 'look-detail',
    patterns: [
      [/\b(what(?:'s| is)|tell me about|describe|explain)\b.*\b(3d me|real me|my shape|3d shape)\b/, 4],
      [/\b(what(?:'s| is)|tell me about|describe|explain)\b.*\b(orange|coral|peach|green|mint|lime|pink|rose|magenta|blue|sky|azure)\b/, 4],
    ],
    reply: (ctx, input) => {
      const index = findNamedLook(input, ctx);
      const look = ctx.looks[index];
      if (!look) {
        return {
          text: `Here's the full rotation:\n\n${lookList(ctx)}`,
          chips: ['What are the four looks?'],
        };
      }
      const onIt = ctx.activeIndex === index ? '\n\nYou are on that look right now.' : '';
      return {
        text: `The ${colorName(look.bg)} look is ${look.word}. It swaps the background, halo, giant word, and floating icon.${onIt}`,
        chips: [`Show me the ${look.word.toLowerCase()} look`, 'What are the four looks?', 'Where are the controls?'],
      };
    },
  },
  {
    id: 'looks',
    patterns: [
      [/\b(four|4) looks?\b/, 4],
      [/\blooks? (cycle|rotate|change|switch|auto)/, 3],
      [/\bauto(matic(ally)?)? (cycle|advance|rotate|change|switch)/, 3],
      [/\b(look|looks|theme|themes|colou?r|colou?rs|palette|background)\b/, 1],
      [/\b(what are|explain|list) (all )?(the )?(four |4 )?(looks|themes|colou?rs)\b/, 4],
      [/\bshow (me )?(the )?looks\b/, 4],
      [/\b(giant|big) (text|word|type)\b/, 3],
      [/\b(cycle|cycles|cycling)\b/, 2],
      [/\b(3d me|real me|my shape|3d shape)\b/, 1],
    ],
    reply: (ctx) => {
      const sentence =
        ctx.looks.length === 4
          ? 'There are four looks, and each one swaps the background, halo, giant word, and floating icon:'
          : 'Here are the looks in the rotation:';
      return {
        text: `${sentence}\n\n${lookList(ctx)}\n\nThe scene cycles on its own every few seconds, and the arrow buttons let you step through it manually.`,
        chips: ['Show me the green look', 'Next look', 'Where are the controls?'],
      };
    },
  },
  {
    id: 'figure',
    patterns: [
      [/\bpoint cloud\b/, 5],
      [/\b3d (me|figure|figurine|avatar|model|portrait|scan|star)\b/, 4],
      [/\b(figurine|avatar|portrait|scan of)\b/, 3],
      [/\bhow many (points|dots)\b/, 4],
      [/\bhow does (the )?(3d me|figurine|figure|avatar|point cloud|it) (work|move|sway)\b/, 3],
      [/\bhow (is|was) (the|this) (3d|figure|figurine|avatar) (made|built|rendered)\b/, 4],
      [/\b(three\.?js|webgl)\b/, 2],
    ],
    reply: () => ({
      text: 'The centrepiece is a live 3D point-cloud figurine: 120,000 points suspended in 3D above a glowing ring. It gently sways, and moving your pointer or dragging a finger tilts it toward you.\n\nIt is rendered in real time with Three.js.',
      chips: ['How do I spin it?', 'Why the visor?', "What's it built with?"],
    }),
  },
  {
    id: 'tour',
    patterns: [
      [/\b(quick )?tour\b/, 5],
      [/\bshow me around\b/, 5],
      [/\bguide me\b/, 4],
      [/\bwalk me through\b/, 4],
      [/\bhow (do|should) i use (this|the site|the page)\b/, 4],
      [/\bwhat should i (do|try|see)\b/, 3],
    ],
    reply: () => ({
      text: "Here's the short tour:\n\n1. The star — a live 3D point-cloud figurine above a glowing stage.\n2. The looks — the whole scene cycles through four colourways: 3D ME, REAL ME, MY SHAPE, and 3D SHAPE.\n3. The controls — bottom-left arrows step through the looks; moving your pointer steers the figure.\n4. Discover It — the bottom-right gateway to the owner's other project, Zombie Uprising.\n\nWant me to jump to a look or point out any part?",
      chips: ['Show me the green look', 'Where are the controls?', 'What does Discover It do?'],
    }),
  },
  {
    id: 'help',
    patterns: [
      [/\bhelp\b/, 3],
      [/\bwhat can you do\b/, 4],
      [/\bhow can you help\b/, 4],
      [/\bwhat can i ask\b/, 4],
      [/\bwhat do you know\b/, 4],
      [/\bwhat (are|is) my options\b/, 4],
    ],
    reply: () => ({
      text: "I can explain the 3D figurine, the four looks, the controls, Discover It, the tech stack, or tell you about Aaron Li. I can also change looks for you — try “show me the blue look”, “next look”, or “previous”.",
      chips: ['Who is Aaron Li?', 'Take the tour', 'Show me the blue look', "What's the tech stack?"],
    }),
  },
  {
    id: 'overview',
    patterns: [
      [/\bwhat is (this|the) (site|page|website|place|thing)\b/, 4],
      [/\bwhat(?:'s| is) this\b/, 3],
      [/\bwhat am i looking at\b/, 4],
      [/\babout (this|the) (site|page|website|place)\b/, 4],
      [/\boverview\b/, 3],
      [/\bwhat(?:'s| is) the (point|purpose) (of this|here)\b/, 4],
      [/\bintroduce (this|the site)\b/, 3],
      [/\bhow does (this|the) (site|page|website) work\b/, 3],
    ],
    reply: () => ({
      text: "You're on TOONHUB's Personal 3D Edition — Aaron Li's one-page 3D site. It's a one-of-one piece built around a live 3D point-cloud figurine, with four rotating looks and a gateway to another project.",
      chips: ['Take the tour', 'How does the 3D me work?', 'What are the four looks?'],
    }),
  },
  {
    id: 'thanks',
    patterns: [
      [/\b(thanks|thank you|cheers|appreciate it|love it|awesome|nice one|brilliant)\b/, 2],
    ],
    reply: () => ({
      text: "Happy to help. I'll be right here if you want another look.",
      chips: ['Take the tour', 'Next look'],
    }),
  },
  {
    id: 'farewell',
    patterns: [
      [/\b(bye|goodbye|see ya|see you|good night|gotta go)\b/, 3],
    ],
    reply: () => ({
      text: "See you around. The looks will keep cycling until you're back.",
    }),
  },
  {
    id: 'greeting',
    patterns: [
      [/^(hi|hey|hello|yo|hiya|howdy|good (morning|afternoon|evening))\b/, 3],
      [/\bhow are you\b/, 3],
    ],
    reply: () => ({
      text: "Hey! Welcome to Aaron Li's Personal 3D Edition. Want the quick tour, or shall I switch the look?",
      chips: ['Who is Aaron Li?', 'Take the tour', 'Next look'],
    }),
  },
];

function scoreIntent(input: string, intent: Intent) {
  let score = 0;
  for (const [pattern, weight] of intent.patterns) {
    if (pattern.test(input)) score += weight;
  }
  return score;
}

export function getGreeting(): GuideReply {
  return {
    text: "Hey — I'm TOON, your AI guide to Aaron Li's personal 3D edition.\n\nI can explain what's on screen, change the look for you, or point you to the good bits. Where do you want to start?",
    chips: ['Who is Aaron Li?', 'Take the tour', 'Next look', 'How do I spin the 3D me?', 'What does Discover It do?'],
  };
}

export function getGuideReply(rawInput: string, ctx: GuideContext): GuideReply {
  const input = normalize(rawInput);
  if (!input) {
    return {
      text: 'Ask me anything about this page, or tap one of the ideas below.',
      chips: ['Who is Aaron Li?', 'Take the tour', 'What are the four looks?'],
    };
  }

  const actionReply = detectAction(input, ctx);
  if (actionReply) return actionReply;

  let bestIntent: Intent | null = null;
  let bestScore = 0;
  for (const intent of INTENTS) {
    const score = scoreIntent(input, intent);
    if (score > bestScore) {
      bestIntent = intent;
      bestScore = score;
    }
  }

  if (bestIntent && bestScore >= 2) {
    return bestIntent.reply(ctx, input);
  }

  return {
    text: "I only know what's on this page, so I can't help with that one. I can show you the 3D figurine, explain the four looks, run the look controls, or point you to Discover It.",
    chips: ['Take the tour', 'What are the four looks?', 'What does Discover It do?'],
  };
}
