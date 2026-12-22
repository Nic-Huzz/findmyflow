/**
 * debArchetypeData.js — Data for the /try/deb Discovery Archetypes quiz
 *
 * Contains: category definitions, 10 quiz questions, activity-to-category map.
 * Source of truth for all quiz-specific data. No UI code here.
 *
 * References:
 *   - docs/features/deb-discovery-archetypes-spec.md (Deb's question design)
 *   - docs/features/deb-flow-categories-mapping.md (activity assignments)
 */

// ── Category definitions ──
export const DEB_CATEGORIES = {
  creator: {
    label: 'The Creator',
    icon: 'PaintBrushIcon',
    color: '#E040FB',
    desc: 'You are drawn to making, expressing and imagining.',
    possibilities: 'Art, writing, music, design, crafts, photography and creative businesses.',
  },
  explorer: {
    label: 'The Explorer',
    icon: 'GlobeAltIcon',
    color: '#10b981',
    desc: 'You are energised by experiences, discovery and adventure.',
    possibilities: 'Travel, nature, gardening, food experiences, outdoor activities and experience-based projects.',
  },
  connector: {
    label: 'The Connector',
    icon: 'UserGroupIcon',
    color: '#3b82f6',
    desc: 'You are drawn to people, relationships and shared experiences.',
    possibilities: 'Hosting, community building, events, social clubs, networking and bringing people together.',
  },
  discoverer: {
    label: 'The Discoverer',
    icon: 'LightBulbIcon',
    color: '#f59e0b',
    desc: 'You are motivated by curiosity, learning and understanding.',
    possibilities: 'Research, writing, teaching, history, lifelong learning, educational content and sharing knowledge.',
  },
  contributor: {
    label: 'The Contributor',
    icon: 'HeartIcon',
    color: '#ef4444',
    desc: 'You find meaning in helping, supporting and making a difference.',
    possibilities: 'Mentoring, volunteering, advocacy, coaching, community projects and supporting others.',
  },
  entrepreneur: {
    label: 'The Entrepreneur',
    icon: 'RocketLaunchIcon',
    color: '#8b5cf6',
    desc: 'You are excited by possibilities, independence and turning ideas into reality.',
    possibilities: 'Small businesses, consulting, products, services, digital ventures and independent income.',
  },
}

// Category keys in display order
export const CATEGORY_ORDER = ['creator', 'explorer', 'connector', 'discoverer', 'contributor', 'entrepreneur']

// ── 10 Archetype Questions ──
// Source: docs/features/deb-discovery-archetypes-spec.md (Deb's design)
// Each option maps to exactly one category. Scoring: count answers per category.
export const ARCHETYPE_QUESTIONS = [
  {
    question: 'You suddenly have an entire day free, with absolutely no obligations. What sounds most appealing?',
    options: [
      { key: 'A', text: 'Make something beautiful, creative or original.', category: 'creator' },
      { key: 'B', text: 'Head somewhere new and see where the day takes me.', category: 'explorer' },
      { key: 'C', text: 'Invite people over or arrange something enjoyable with others.', category: 'connector' },
      { key: 'D', text: 'Learn about a subject I have always been curious about.', category: 'discoverer' },
      { key: 'E', text: 'Spend time doing something meaningful for someone else.', category: 'contributor' },
      { key: 'F', text: 'Work on an idea I have been thinking about turning into something of my own.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'Imagine you could become involved in a completely new project. Which would excite you most?',
    options: [
      { key: 'A', text: 'Designing, writing, painting, making or producing something.', category: 'creator' },
      { key: 'B', text: 'Creating an experience involving travel, nature, food or discovery.', category: 'explorer' },
      { key: 'C', text: 'Bringing a group of people together around a shared interest.', category: 'connector' },
      { key: 'D', text: 'Researching a fascinating subject and becoming knowledgeable about it.', category: 'discoverer' },
      { key: 'E', text: 'Creating a project that helps people or makes a difference.', category: 'contributor' },
      { key: 'F', text: 'Building a new business, product or service.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'Which of these compliments would make you happiest?',
    options: [
      { key: 'A', text: 'You have such a wonderful imagination.', category: 'creator' },
      { key: 'B', text: 'You always know how to find interesting experiences.', category: 'explorer' },
      { key: 'C', text: 'You have a gift for bringing people together.', category: 'connector' },
      { key: 'D', text: 'You always seem to know something fascinating.', category: 'discoverer' },
      { key: 'E', text: 'You have such a generous and caring nature.', category: 'contributor' },
      { key: 'F', text: 'You have an incredible ability to turn ideas into reality.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'You discover you have an interest you have never explored before. What would you naturally do first?',
    options: [
      { key: 'A', text: 'Experiment with it and create something of my own.', category: 'creator' },
      { key: 'B', text: 'Go out and experience it firsthand.', category: 'explorer' },
      { key: 'C', text: 'Find others who enjoy it and connect with them.', category: 'connector' },
      { key: 'D', text: 'Read, research and understand everything I can about it.', category: 'discoverer' },
      { key: 'E', text: 'Look for ways it could benefit or inspire other people.', category: 'contributor' },
      { key: 'F', text: 'Investigate whether there is an opportunity to develop it into something bigger.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'Which activity would you most enjoy sharing with other people?',
    options: [
      { key: 'A', text: 'Showing someone something I have made or created.', category: 'creator' },
      { key: 'B', text: 'Taking people on an interesting outing or adventure.', category: 'explorer' },
      { key: 'C', text: 'Hosting a gathering where people can meet and connect.', category: 'connector' },
      { key: 'D', text: 'Sharing something interesting I have learned or discovered.', category: 'discoverer' },
      { key: 'E', text: 'Helping someone learn a skill or overcome a challenge.', category: 'contributor' },
      { key: 'F', text: 'Sharing an idea or project I have developed and inviting others to participate.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'Imagine you could spend six months exploring one completely new direction. Which would you choose?',
    options: [
      { key: 'A', text: 'Develop my creative side through art, music, writing or design.', category: 'creator' },
      { key: 'B', text: 'Explore different places, cultures, experiences or outdoor activities.', category: 'explorer' },
      { key: 'C', text: 'Build new friendships, communities or social experiences.', category: 'connector' },
      { key: 'D', text: 'Study a fascinating subject and expand my knowledge.', category: 'discoverer' },
      { key: 'E', text: 'Become involved in a cause, mentoring or helping others.', category: 'contributor' },
      { key: 'F', text: 'Develop a business idea or create an independent income stream.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'When you see someone doing something interesting, what most often goes through your mind?',
    options: [
      { key: 'A', text: 'I would love to try making something like that!', category: 'creator' },
      { key: 'B', text: 'I would love to experience that for myself!', category: 'explorer' },
      { key: 'C', text: 'I wonder who else would enjoy doing that with me?', category: 'connector' },
      { key: 'D', text: 'I would love to understand how that works!', category: 'discoverer' },
      { key: 'E', text: 'I wonder how I could help or share that with others?', category: 'contributor' },
      { key: 'F', text: 'I wonder if I could turn that idea into an opportunity?', category: 'entrepreneur' },
    ],
  },
  {
    question: 'What kind of accomplishment would give you the greatest sense of satisfaction?',
    options: [
      { key: 'A', text: 'Creating something that reflects my own ideas and imagination.', category: 'creator' },
      { key: 'B', text: 'Having experiences that make me feel alive and inspired.', category: 'explorer' },
      { key: 'C', text: 'Building meaningful relationships and a wonderful community.', category: 'connector' },
      { key: 'D', text: 'Discovering something new and expanding my understanding.', category: 'discoverer' },
      { key: 'E', text: 'Knowing that I have made a positive difference in someone else\'s life.', category: 'contributor' },
      { key: 'F', text: 'Turning an idea into something real, sustainable and successful.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'If you were invited to lead a small group activity, which would you most naturally choose?',
    options: [
      { key: 'A', text: 'A creative workshop where everyone makes something.', category: 'creator' },
      { key: 'B', text: 'An outing or experience where everyone explores something new.', category: 'explorer' },
      { key: 'C', text: 'A social gathering where people connect and share stories.', category: 'connector' },
      { key: 'D', text: 'A discussion or learning session around an interesting subject.', category: 'discoverer' },
      { key: 'E', text: 'A group activity focused on helping, supporting or encouraging others.', category: 'contributor' },
      { key: 'F', text: 'A brainstorming session to develop new ideas or business opportunities.', category: 'entrepreneur' },
    ],
  },
  {
    question: 'Imagine yourself one year from now. Which statement would make you feel most excited about the year you have had?',
    options: [
      { key: 'A', text: 'I have discovered a creative side of myself I did not know existed.', category: 'creator' },
      { key: 'B', text: 'I have experienced so many new things and stepped outside my usual routine.', category: 'explorer' },
      { key: 'C', text: 'I have developed wonderful new friendships and connections.', category: 'connector' },
      { key: 'D', text: 'I have learned things that have completely expanded my world.', category: 'discoverer' },
      { key: 'E', text: 'I have found meaningful ways to contribute and share what I have to offer.', category: 'contributor' },
      { key: 'F', text: 'I have taken an idea and turned it into something tangible of my own.', category: 'entrepreneur' },
    ],
  },
]

// ── Activity-to-category mapping (primary only) ──
// Source: docs/features/deb-flow-categories-mapping.md
// 65 activities across 6 categories. Used to filter EXPERIENCE_ACTIVITIES
// for the scoped fun/not-fun game after the user picks their top categories.
export const DEB_CATEGORY_MAP = {
  // Creator (16)
  'sub-craft-1880': 'creator',       // Painting / pottery / art workshops
  'media-1826': 'creator',           // Photography / visual storytelling
  'exp-creative-writing': 'creator', // Creative writing
  'sub-written-1999': 'creator',     // Journaling / personal writing
  'media-1954': 'creator',           // Playing an instrument / making music
  'exp-singing': 'creator',          // Singing
  'sub-video-2005': 'creator',       // Filming / editing / publishing videos
  'media-2018': 'creator',           // Making Reels / TikToks / short videos
  'exp-acting': 'creator',           // Acting / improv / theatre
  'sub-oral-1860': 'creator',        // Stand-up comedy / open mic
  'exp-graphic-design': 'creator',   // Graphic design
  'exp-baking': 'creator',           // Cooking / baking
  'exp-gardening': 'creator',        // Gardening / growing food
  'exp-sewing': 'creator',           // Sewing / tailoring
  'exp-quilting': 'creator',         // Quilting / textile crafts
  'exp-making': 'creator',           // Making something with your hands
  // Explorer (17)
  'exp-travel': 'explorer',          // Travel / exploring a new place
  'car-1952': 'explorer',            // Backpacking / gap years / exploring
  'sub-strength-2010': 'explorer',   // Day hikes / nature walks
  'sub-outdoor-1907': 'explorer',    // Camping / hiking / bushcraft
  'car-1886': 'explorer',            // Road trips / scenic drives
  'exp-swimming': 'explorer',        // Swimming / ocean
  'exp-cycling': 'explorer',         // Cycling
  'exp-walking': 'explorer',         // Walking
  'sub-endurance-1962': 'explorer',  // Running / jogging / marathons
  'exp-climbing': 'explorer',        // Rock climbing / bouldering
  'exp-skiing': 'explorer',          // Skiing / snowboarding
  'exp-horse-riding': 'explorer',    // Horse riding
  'exp-fishing': 'explorer',         // Fishing
  'exp-thrill': 'explorer',          // Adrenaline / thrill ride
  'sub-ordeal-2015': 'explorer',     // Survival experiences / outdoor challenges
  'exp-nature-stillness': 'explorer', // Being in nature without an activity
  'sub-alt-2011': 'explorer',        // Van life / nomad culture
  // Connector (12)
  'exp-drinks-friends': 'connector', // Hanging out with friends
  'exp-family-time': 'connector',    // Family outings / quality time
  'exp-hosting-home': 'connector',   // Hosting people in your home
  'intimacy-2012': 'connector',      // Dating / getting to know someone
  'exp-vulnerable-convo': 'connector', // Having a vulnerable conversation
  'sub-communal-2017': 'connector',  // Community meetups / social groups
  'exp-caring-kids': 'connector',    // Caring for kids
  'exp-pets': 'connector',           // Pet ownership / caring for animals
  'sub-sport-1871': 'connector',     // Team sports / pickup games
  'sub-board-1995': 'connector',     // Board games / game nights
  'sub-oral-2015': 'connector',      // Live music / concerts / festivals
  'sub-combustion-1400': 'connector', // Fire rituals / gathering
  // Discoverer (13)
  'exp-research': 'discoverer',      // Researching / going down rabbit holes
  'sub-audio-2005': 'discoverer',    // Podcasts / audiobooks
  'exp-attending-workshop': 'discoverer', // Attending a workshop / class
  'sub-breathwork-2015': 'discoverer', // Meditation / breathwork / yoga nidra
  'exp-spiritual': 'discoverer',     // Spiritual practice
  'sub-bodywork-1960': 'discoverer', // Massage / acupuncture / bodywork
  'sub-somatic-2010': 'discoverer',  // Somatic experiencing / body-based healing
  'sub-energy-2015': 'discoverer',   // Sound healing / gong baths
  'sub-mental-1964': 'discoverer',   // Talk therapy / counselling
  'sub-psychedelic-2018': 'discoverer', // Plant medicine / ceremony
  'sub-temperature-2019': 'discoverer', // Sauna / steam rooms / hot springs
  'sub-states-1954': 'discoverer',   // Float tanks / sensory deprivation
  'sub-dream-1975': 'discoverer',    // Lucid dreaming / dream journaling
  // Contributor (4)
  'exp-volunteering': 'contributor', // Volunteering / giving back
  'exp-coaching': 'contributor',     // Coaching / mentoring someone
  'exp-teaching': 'contributor',     // Teaching / facilitating a workshop
  'exp-public-speaking': 'contributor', // Public speaking / presenting
  // Entrepreneur (3)
  'exp-selling': 'entrepreneur',     // Selling / pitching
  'exp-investing': 'entrepreneur',   // Investing / trading
  'exp-spreadsheets': 'entrepreneur', // Spreadsheets / data
}

// ── Context for AI prompt ──
export const DEB_CONTEXT = 'This person is a woman over 50 exploring what experiences bring her joy and purpose in this stage of life. Suggest life path directions that feel achievable, exciting, and meaningful for someone with decades of life experience. Avoid suggesting paths that assume youth, extreme fitness, or starting from scratch. Celebrate wisdom, depth, and the freedom that comes with this life stage.'

// ── Scoring helpers ──

/**
 * Tally quiz answers into category scores.
 * @param {Object} answers - { 0: 'creator', 1: 'explorer', ... } (question index → category)
 * @returns {Object} - { creator: 4, explorer: 3, ... }
 */
export function tallyScores(answers) {
  const scores = {}
  for (const cat of CATEGORY_ORDER) scores[cat] = 0
  for (const cat of Object.values(answers)) {
    if (scores[cat] !== undefined) scores[cat]++
  }
  return scores
}

/**
 * Rank categories by score, breaking ties by first appearance in answers.
 * @param {Object} scores - { creator: 4, explorer: 3, ... }
 * @param {Object} answers - { 0: 'creator', 1: 'explorer', ... }
 * @returns {string[]} - category keys sorted by score desc, then first-answer-index asc
 */
export function rankCategories(scores, answers) {
  // Build first-appearance map
  const firstAppearance = {}
  const answerList = Object.entries(answers).sort(([a], [b]) => Number(a) - Number(b))
  for (const [idx, cat] of answerList) {
    if (firstAppearance[cat] === undefined) firstAppearance[cat] = Number(idx)
  }
  // Categories not answered get a high index (sorts last)
  for (const cat of CATEGORY_ORDER) {
    if (firstAppearance[cat] === undefined) firstAppearance[cat] = 999
  }

  return [...CATEGORY_ORDER].sort((a, b) => {
    const scoreDiff = scores[b] - scores[a]
    if (scoreDiff !== 0) return scoreDiff
    return firstAppearance[a] - firstAppearance[b]
  })
}

/**
 * Get the activity IDs for the given categories.
 * @param {string[]} categories - e.g. ['creator', 'explorer']
 * @returns {Set<string>} - set of activity IDs
 */
export function getActivityIdsForCategories(categories) {
  const catSet = new Set(categories)
  return new Set(
    Object.entries(DEB_CATEGORY_MAP)
      .filter(([_, cat]) => catSet.has(cat))
      .map(([id]) => id)
  )
}
