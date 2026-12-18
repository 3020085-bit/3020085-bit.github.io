import { ZOMBIE_GAME_LABEL, ZOMBIE_GAME_URL } from '../siteInfo';

export interface GuideLink {
  label: string;
  href: string;
}

export interface GuideReply {
  text: string;
  chips?: string[];
  links?: GuideLink[];
}

const REPO_URL = 'https://github.com/3020085-bit/3020085-bit.github.io';
const LICHESS_URL = 'https://lichess.org/training';
const OWNER_NAME = 'Aaron Li';
const OWNER_AGE = 11;
const OWNER_BIRTHPLACE = 'Hong Kong';
const OWNER_INTERESTS = 'chess and Brawl Stars';

function normalize(input: string) {
  return input
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[^a-z0-9'\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

type Pattern = [RegExp, number];

interface Intent {
  id: string;
  patterns: Pattern[];
  reply: () => GuideReply;
}

const INTENTS: Intent[] = [
  {
    id: 'assistant-personal',
    patterns: [
      [/\bhow old are you\b/, 6],
      [/\bwhat(?:'s| is) your age\b/, 6],
      [/\bwhere are you from\b/, 6],
      [/\bwhere were you born\b/, 6],
      [/\bwhen were you born\b/, 5],
      [/\bhow old is (toon|the guide|the ai)\b/, 6],
      [/\bwhere (is|was) (toon|the guide|the ai) (from|born)\b/, 6],
      [/\bwhat are your (hobbies|interests)\b/, 6],
      [/\bwhat do you (like|enjoy|play)\b/, 6],
      [/\bwhat (games|sports) do you play\b/, 6],
      [/\bwhat(?:'s| is) your favorite (game|activity|hobby)\b/, 6],
      [/\bdo you (like|play) (chess|brawl stars|brawlstars)\b/, 6],
    ],
    reply: () => ({
      text: `I'm TOON, the site's AI guide — not a person, so I don't have an age, birthplace, or hobbies. The site belongs to ${OWNER_NAME}, who is ${OWNER_AGE} years old, was born in ${OWNER_BIRTHPLACE}, and likes ${OWNER_INTERESTS}.`,
      chips: ['Who is Aaron Li?', 'What is this site?', 'How do I play?'],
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
      text: "I'm TOON — the on-device AI guide for Aaron Li's chess puzzle page. I explain how the puzzles work and answer questions about the site. No accounts, no external AI service, no API calls.",
      chips: ['What can you do?', 'How do I play?', 'Who is Aaron Li?'],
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
      text: `This chess puzzle page belongs to ${OWNER_NAME}, who is ${OWNER_AGE} years old, was born in ${OWNER_BIRTHPLACE}, and likes ${OWNER_INTERESTS}. The public GitHub account behind it is 3020085-bit — the repo is linked below.`,
      links: [{ label: 'View the GitHub repo', href: REPO_URL }],
      chips: ['What is this site?', 'How do I play?', "What's the tech stack?"],
    }),
  },
  {
    id: 'how-to-play',
    patterns: [
      [/\bhow do i play\b/, 6],
      [/\bhow to play\b/, 5],
      [/\bhow does (this|it) work\b/, 6],
      [/\bhow do (the )?puzzles work\b/, 6],
      [/\bhow do i start\b/, 5],
      [/\bwhat do i do\b/, 5],
      [/\bwhat am i supposed to do\b/, 5],
      [/\binstructions?\b/, 4],
      [/\brules?\b/, 3],
      [/\bpuzzle instructions\b/, 5],
    ],
    reply: () => ({
      text: "Choose a difficulty, then play the side to move. Drag a piece to make what you think is the best move. If it's right, the opponent's reply plays automatically; if it's wrong, the piece snaps back so you can try again. Keep going until the winning line is complete.",
      chips: ['What are the difficulty levels?', 'How do hints work?', 'Where do the puzzles come from?'],
    }),
  },
  {
    id: 'difficulty',
    patterns: [
      [/\bdifficulty\b/, 4],
      [/\bdifficulty levels?\b/, 5],
      [/\blevels?\b/, 2],
      [/\b(easiest|easier|beginner|medium|harder|hardest|expert)\b/, 3],
      [/\bwhich (level|difficulty)\b/, 4],
      [/\bhow hard\b/, 4],
    ],
    reply: () => ({
      text: "There are five levels: Beginner, Easy, Medium, Hard, and Expert. They follow Lichess's easiest-to-hardest scale, and every puzzle shows its actual Lichess rating above the board.",
      chips: ['How do I play?', 'How do hints work?', 'Where do the puzzles come from?'],
    }),
  },
  {
    id: 'hint',
    patterns: [
      [/\bhint\b/, 5],
      [/\bstuck\b/, 4],
      [/\bclue\b/, 4],
      [/\bbest move\b/, 4],
      [/\bshow me a move\b/, 4],
      [/\bhelp me solve\b/, 5],
    ],
    reply: () => ({
      text: "Use the Hint button below the board. It highlights the piece that has the next winning move, without revealing the whole line. If you'd rather move on, press New puzzle.",
      chips: ['How do I play?', 'How do I get a new puzzle?', 'Can I see the solution?'],
    }),
  },
  {
    id: 'new-puzzle',
    patterns: [
      [/\bnew puzzle\b/, 5],
      [/\bnext puzzle\b/, 5],
      [/\banother puzzle\b/, 5],
      [/\bdifferent puzzle\b/, 4],
      [/\bskip\b/, 4],
      [/\brestart\b/, 3],
    ],
    reply: () => ({
      text: "Press New puzzle below the board to load another random puzzle at your chosen difficulty. Once you've solved one, that button becomes Next puzzle. The difficulty buttons switch levels as well.",
      chips: ['How do I play?', 'What are the difficulty levels?', 'Where do the puzzles come from?'],
    }),
  },
  {
    id: 'source',
    patterns: [
      [/\bwhere (do|does) (the )?puzzles? come from\b/, 6],
      [/\bwhere (does|do) (this|the site|it) get\b/, 5],
      [/\bwhere are (the )?puzzles? from\b/, 5],
      [/\blichess\b/, 4],
      [/\bpuzzle (source|api|provider)\b/, 5],
      [/\b(api|online|internet|offline)\b/, 3],
      [/\bwho made the puzzles\b/, 5],
    ],
    reply: () => ({
      text: "Puzzles are loaded live from Lichess's public puzzle API. Each new puzzle is random, so there's no fixed bank stored on this site. New puzzles need an internet connection; the board itself runs in your browser.",
      links: [{ label: 'Explore Lichess puzzles', href: LICHESS_URL }],
      chips: ['How many puzzles are there?', 'How do I play?', 'Is this free?'],
    }),
  },
  {
    id: 'zombie-game',
    patterns: [
      [/\b(zombes|zombies|zombie)(?:'s)?\s+fury\b/, 6],
      [/\b(newest|latest) (zombie )?(game|project)\b/, 5],
      [/\b(other|another) (zombie )?(game|project)\b/, 4],
      [/\bzombie (game|survival|shooter|uprising)\b/, 5],
      [/\b(co-?op|multiplayer) (zombie )?(game|shooter)\b/, 4],
      [/\bplay (the )?zombie\b/, 4],
    ],
    reply: () => ({
      text: `The ${ZOMBIE_GAME_LABEL.toUpperCase()} link in the top-right header opens Zombie Uprising, Aaron's newest zombie game — a co-op wave-survival shooter. Tap it to play.`,
      links: [{ label: `Play ${ZOMBIE_GAME_LABEL}`, href: ZOMBIE_GAME_URL }],
      chips: ['What is this site?', 'How do I play?', 'Who is Aaron Li?'],
    }),
  },
  {
    id: 'endless',
    patterns: [
      [/\bhow many puzzles\b/, 5],
      [/\binfinite\b/, 5],
      [/\bendless\b/, 4],
      [/\bever run out\b/, 5],
      [/\brun out\b/, 4],
      [/\blimit\b/, 3],
    ],
    reply: () => ({
      text: "It's endless. The page fetches another random puzzle from Lichess every time you press New puzzle or Next puzzle, so there's no fixed finish line to reach.",
      chips: ['Where do the puzzles come from?', 'How do I play?', 'Can I skip a puzzle?'],
    }),
  },
  {
    id: 'free',
    patterns: [
      [/\bfree\b/, 4],
      [/\bcost\b/, 4],
      [/\bprice\b/, 4],
      [/\bpay\b/, 4],
      [/\baccount\b/, 4],
      [/\blogin\b/, 4],
      [/\bsign in\b/, 4],
      [/\bsign up\b/, 4],
      [/\bregister\b/, 4],
    ],
    reply: () => ({
      text: "It's free and doesn't need an account. The puzzles are served by Lichess and the interactive board runs in your browser.",
      chips: ['Who is Aaron Li?', "What's the tech stack?", 'Where do the puzzles come from?'],
    }),
  },
  {
    id: 'side',
    patterns: [
      [/\bwhich (side|color|colour)\b/, 4],
      [/\bwhat (side|color|colour) am i\b/, 4],
      [/\bwhose turn\b/, 4],
      [/\bboard (flip|rotate|orientation)\b/, 4],
      [/\bplay as (white|black)\b/, 4],
      [/\bflip the board\b/, 3],
    ],
    reply: () => ({
      text: "You play the side to move in each puzzle. If it's Black to move, the board flips so your pieces are at the bottom.",
      chips: ['How do I play?', 'Where do the puzzles come from?', 'How does the hint work?'],
    }),
  },
  {
    id: 'progress',
    patterns: [
      [/\bsave (my )?progress\b/, 5],
      [/\b(progress|record|score|streak) (saved|stored|kept)\b/, 4],
      [/\bdoes it save\b/, 4],
      [/\bsolved count\b/, 4],
    ],
    reply: () => ({
      text: "Progress isn't saved between visits and there are no accounts. The counter beside the board only tracks how many puzzles you've solved in this session.",
      chips: ['Is this free?', 'How do I play?', 'What is this site?'],
    }),
  },
  {
    id: 'mobile',
    patterns: [
      [/\b(mobile|phone|tablet|touch|iphone|android|small screen)\b/, 4],
      [/\bdoes it work on (my )?phone\b/, 5],
      [/\bresponsive\b/, 4],
    ],
    reply: () => ({
      text: "Yes — the layout stacks on smaller screens, and you can drag pieces with a mouse or finger. The board flips to match the side to move.",
      chips: ['How do I play?', 'What are the difficulty levels?', 'Is this free?'],
    }),
  },
  {
    id: 'tech',
    patterns: [
      [/\btech(nology)? stack\b/, 5],
      [/\b(built|made|written) (with|using|in|on)\b/, 4],
      [/\bwhat (is|was) (this|it) (built|made) (with|in|using)\b/, 5],
      [/\b(react|typescript|vite|tailwind|chess\.js|react-chessboard)\b/, 3],
      [/\b(source code|source|repo|repository|github|deploy(ed|ment)?)\b/, 4],
      [/\bhow (is|was) (this|it) (built|made|deployed)\b/, 4],
    ],
    reply: () => ({
      text: "Built with React 19, TypeScript, Vite, Tailwind CSS, chess.js, and react-chessboard. The puzzles come from Lichess, and GitHub Actions deploys the site to GitHub Pages.",
      links: [{ label: 'View the source on GitHub', href: REPO_URL }],
      chips: ['Who made this?', 'How do I play?', 'Where do the puzzles come from?'],
    }),
  },
  {
    id: 'support',
    patterns: [
      [/\b(not loading|won't load|wont load|doesn't load|doesnt load|error|broken|blank screen|failed|try again)\b/, 5],
      [/\bbrowser\b/, 3],
      [/\bcan't see (a )?puzzle\b/, 4],
    ],
    reply: () => ({
      text: "New puzzles are fetched from Lichess, so you need a modern browser with JavaScript and an internet connection. If a puzzle doesn't load, check your connection and press Try again.",
      chips: ['Where do the puzzles come from?', 'What is this site?', 'How do I play?'],
    }),
  },
  {
    id: 'performance',
    patterns: [
      [/\b(lag|laggy|slow|performance|stutter|heavy)\b/, 4],
    ],
    reply: () => ({
      text: "The board is a lightweight React component; new puzzles are fetched over the network from Lichess. If a puzzle is slow to appear, it's usually the connection to Lichess rather than the board.",
      chips: ['What is this site?', "What's the tech stack?", 'Where do the puzzles come from?'],
    }),
  },
  {
    id: 'no-solution',
    patterns: [
      [/\b(show|give|reveal|tell) (me )?(the )?solution\b/, 5],
      [/\b(solve|finish) (it|this) for me\b/, 5],
      [/\bgive me the answer\b/, 5],
    ],
    reply: () => ({
      text: "I don't reveal the full solution — the puzzle is the fun part. The Hint button highlights which piece has the next winning move, and New puzzle lets you skip if you'd rather try a different one.",
      chips: ['How does the hint work?', 'How do I get a new puzzle?', 'How do I play?'],
    }),
  },
  {
    id: 'shop',
    patterns: [
      [/\b(shop|store|buy|purchase|price|pricing|cost|checkout|cart|for sale|how much)\b/, 3],
      [/\b(contact|email|reach out|hire|commission|customi[sz]e)\b/, 4],
    ],
    reply: () => ({
      text: "This is a free personal puzzle page — there's no shop, checkout, or public contact form. The code and puzzle page live on GitHub, linked below.",
      links: [{ label: 'View the GitHub repo', href: REPO_URL }],
      chips: ['Who is Aaron Li?', 'Is this free?', 'What is this site?'],
    }),
  },
  {
    id: 'help',
    patterns: [
      [/\bhelp\b/, 3],
      [/\bwhat can you do\b/, 5],
      [/\bhow can you help\b/, 5],
      [/\bwhat can i ask\b/, 5],
      [/\bwhat do you know\b/, 5],
      [/\bwhat (are|is) my options\b/, 5],
    ],
    reply: () => ({
      text: `I can explain how the puzzles work, the five difficulty levels, hints, where the puzzles come from, the ${ZOMBIE_GAME_LABEL.toUpperCase()} link, or tell you about Aaron Li. I can also explain the tech behind the page.`,
      chips: ['How do I play?', 'What are the difficulty levels?', 'Who is Aaron Li?'],
    }),
  },
  {
    id: 'overview',
    patterns: [
      [/\bwhat is (this|the) (site|page|website|place|thing)\b/, 5],
      [/\bwhat(?:'s| is) this\b/, 3],
      [/\bwhat am i looking at\b/, 4],
      [/\babout (this|the) (site|page|website|place)\b/, 4],
      [/\boverview\b/, 3],
      [/\bwhat(?:'s| is) the (point|purpose) (of this|here)\b/, 4],
      [/\bintroduce (this|the site)\b/, 3],
    ],
    reply: () => ({
      text: `This is TOONHUB, Aaron Li's chess puzzle page: endless Lichess puzzles, five difficulty levels, and an interactive board. The ${ZOMBIE_GAME_LABEL.toUpperCase()} link in the header opens his newest zombie game. Pick a level and try to find the winning line.`,
      chips: ['How do I play?', 'What are the difficulty levels?', 'Who is Aaron Li?'],
    }),
  },
  {
    id: 'thanks',
    patterns: [
      [/\b(thanks|thank you|cheers|appreciate it|love it|awesome|nice one|brilliant)\b/, 2],
    ],
    reply: () => ({
      text: "Happy to help. Enjoy the puzzles!",
      chips: ['How do I play?', 'What are the difficulty levels?'],
    }),
  },
  {
    id: 'farewell',
    patterns: [
      [/\b(bye|goodbye|see ya|see you|good night|gotta go)\b/, 3],
    ],
    reply: () => ({
      text: "See you around — the next puzzle is always waiting.",
    }),
  },
  {
    id: 'greeting',
    patterns: [
      [/^(hi|hey|hello|yo|hiya|howdy|good (morning|afternoon|evening))\b/, 3],
      [/\bhow are you\b/, 3],
    ],
    reply: () => ({
      text: "Hey! Welcome to Aaron Li's chess puzzle page. Want a quick guide, or are you ready to find the winning line?",
      chips: ['How do I play?', 'What are the difficulty levels?', 'Who is Aaron Li?'],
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
    text: `Hey — I'm TOON, your AI guide to Aaron Li's chess puzzle page.\n\nI can explain how to play, the difficulty levels, hints, or tell you about Aaron and his newest zombie game. Where do you want to start?`,
    chips: ['How do I play?', 'What are the difficulty levels?', 'Where do the puzzles come from?', 'Who is Aaron Li?', `What is ${ZOMBIE_GAME_LABEL}?`],
  };
}

export function getGuideReply(rawInput: string): GuideReply {
  const input = normalize(rawInput);
  if (!input) {
    return {
      text: 'Ask me anything about this page, or tap one of the ideas below.',
      chips: ['How do I play?', 'What are the difficulty levels?', 'Who is Aaron Li?'],
    };
  }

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
    return bestIntent.reply();
  }

  return {
    text: `I only know what's on this page, so I can't help with that one. I can explain how the puzzles work, the difficulty levels, hints, the ${ZOMBIE_GAME_LABEL.toUpperCase()} link, or tell you about Aaron Li.`,
    chips: ['How do I play?', 'What are the difficulty levels?', 'Who is Aaron Li?'],
  };
}
