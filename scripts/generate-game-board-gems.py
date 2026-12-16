#!/usr/bin/env python3
"""
generate-game-board-gems.py

Takes a user's quest data (current_dimensions, dream_dimensions, completed challenges)
and generates experience-gems grounded in real data from:
  - domeDimensions.js dimension scales + coaching directions
  - career-map-data.json occupation pay data
  - experiencePricing.js pricing tiers

Output: public/data/huzz-gems.json
"""

import json
import os
import math
import random
from datetime import date
from difflib import SequenceMatcher

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.dirname(SCRIPT_DIR)

# ── Dimension Scales (from domeDimensions.js) ──────────────────────────────

DIMENSION_SCALES = {
    'people': {
        'type': 'numeric',
        'tiers': [1, 10, 50, 100, 250, 500, 1000, 10000],
        'max_level': 8,
    },
    'money': {
        'type': 'numeric',
        'tiers': [0, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000],
        'max_level': 10,
    },
    'vulnerability': {
        'type': 'qualitative',
        'max_level': 5,
        'levels': [
            {'level': 1, 'label': 'Not visible yet'},
            {'level': 2, 'label': 'Behind the scenes'},
            {'level': 3, 'label': 'Face on screen'},
            {'level': 4, 'label': 'Face in person'},
            {'level': 5, 'label': 'Nothing to hide behind'},
        ]
    },
    'stakes': {
        'type': 'qualitative',
        'max_level': 4,
        'levels': [
            {'level': 1, 'label': 'Nothing to lose'},
            {'level': 2, 'label': 'Ego on the line'},
            {'level': 3, 'label': 'Real consequences'},
            {'level': 4, 'label': 'Major bet'},
        ]
    },
    'rarity': {
        'type': 'qualitative',
        'max_level': 5,
        'levels': [
            {'level': 1, 'label': 'Not at all'},
            {'level': 2, 'label': 'A bit unusual'},
            {'level': 3, 'label': 'Noticeably different'},
            {'level': 4, 'label': 'Very rare'},
            {'level': 5, 'label': 'I might be the only one'},
        ]
    },
    'identity': {
        'type': 'qualitative',
        'max_level': 5,
        'levels': [
            {'level': 1, 'label': 'Same old me'},
            {'level': 2, 'label': 'A small shift'},
            {'level': 3, 'label': 'People would be surprised'},
            {'level': 4, 'label': 'I barely recognize myself'},
            {'level': 5, 'label': 'Old me would be terrified of this'},
        ]
    },
    'context': {
        'type': 'qualitative',
        'max_level': 5,
        'levels': [
            {'level': 1, 'label': 'Not at all'},
            {'level': 2, 'label': 'One new thing'},
            {'level': 3, 'label': 'Half and half'},
            {'level': 4, 'label': 'Mostly unfamiliar'},
            {'level': 5, 'label': 'Everything was new'},
        ]
    },
    'business_commitment': {
        'type': 'qualitative',
        'max_level': 5,
        'levels': [
            {'level': 1, 'label': 'Not charging yet'},
            {'level': 2, 'label': 'First revenue'},
            {'level': 3, 'label': 'Repeatable income'},
            {'level': 4, 'label': 'Full-time'},
            {'level': 5, 'label': 'Team / scale'},
        ]
    },
}

# ── Coaching Directions (from domeDimensions.js DIMENSION_COACHING) ────────

DIMENSION_COACHING = {
    'people': {
        '1->2': 'Move from solo to group',
        '2->3': 'Move from private to public',
        '3->4': 'Borrow an existing audience',
        '4->5': 'Make it recurring',
        '5->6': 'Change the container to fit more',
        '6->7': 'Decouple yourself from delivery',
        '7->8': 'Let a medium or platform do the scaling',
    },
    'money': {
        '0->1': 'Break the free barrier. Charge anything.',
        '1->2': 'Attach a clear outcome to what you sell',
        '2->3': 'Bundle multiple touchpoints into one offer',
        '3->4': 'Add a premium tier or deeper access',
        '4->5': 'Serve a group at a higher commitment level',
        '5->6': 'Go deeper with fewer people',
        '6->7': 'Sell the result, not the time',
        '7->8': 'Access bigger budgets (B2B, corporate, licensing)',
        '8->9': 'Equity, partnerships, or institutional scale',
    },
    'vulnerability': {
        '1->2': 'Share with strangers online or a community you don\'t know',
        '2->3': 'Tell close friends. Invite them in.',
        '3->4': 'Show up on a screen. Let people see your face.',
        '4->5': 'Show up live and in person. No screen to hide behind.',
    },
    'stakes': {
        '1->2': 'Notice what your body says hell yes to, even if your head says no',
        '2->3': 'Bet on the hell yes. Put something real on the line for it.',
        '3->4': 'Go all in on what your body has been screaming about',
    },
    'rarity': {
        '1->2': 'Take something you already do and change one thing that excites you more',
        '2->3': 'Combine your interests in a way that feels fun, not strategic',
        '3->4': 'Keep following what excites you until nobody can compare you to anyone',
        '4->5': 'Name what you\'ve created. You\'ve defined something new.',
    },
    'identity': {
        '1->2': 'Do one thing that lights you up that the old you would have dismissed',
        '2->3': 'Let the things you love change how you describe yourself',
        '3->4': 'Stop apologising for who you\'re becoming',
        '4->5': 'The old you would be terrified and proud of who you are now',
    },
    'context': {
        '1->2': 'Change one variable. New platform, new room, new tool.',
        '2->3': 'Stack a second variable. Collaboration or partnership in a new setting.',
        '3->4': 'Operate somewhere you have no existing network. Pop-up in a new pond.',
        '4->5': 'Multiple new variables at once with no safety net.',
    },
    'business_commitment': {
        '1->2': 'Charge for the part you love doing',
        '2->3': 'Systematise the parts you don\'t love so they repeat without you',
        '3->4': 'Delegate enough that the work you love IS the job',
        '4->5': 'Build a team around your strengths, not around your weaknesses',
    },
}

# ── Gem Title Templates (per strike type) ──────────────────────────────────

TEMPLATES = {
    'fight': [
        "Post your honest take on {topic} where {audience} can see it",
        "Challenge the common advice about {topic} in a {format}",
        "Publicly declare your stance on {topic} to {people_label} people",
        "Write a {format} dismantling the biggest myth about {topic}",
        "Call out what nobody says about {topic} on {platform}",
    ],
    'stunt': [
        "Surprise {people_label} people with {activity}",
        "Show up at {venue} and {bold_action}",
        "Do {activity} in front of {people_label} people",
        "Drop into {venue} unannounced and {bold_action}",
        "Pull off {activity} that nobody expects at {venue}",
    ],
    'functional': [
        "Run a {format} for {people_label} people on {topic}",
        "Deliver {offering} to {people_label} {audience_type} and charge ${price}",
        "Complete a {deliverable} for a real {client_type} this week",
        "Sell a ${price} {offering} to {people_label} {audience_type}",
        "Build and deliver {deliverable} for {people_label} paying {audience_type}",
    ],
    'culture_creating': [
        "Start a weekly {format} that brings {people_label} people together",
        "Create a {format} series and commit to weekly for a month",
        "Build a community around {topic} and invite {people_label} people",
        "Launch a recurring {format} that becomes a gathering place for {audience}",
        "Bring together {people_label} people around {topic} every week for a month",
    ],
}

# ── Quest-specific vocabulary for template filling ─────────────────────────

QUEST_VOCAB = {
    'speaking': {
        'topic': ['aliveness', 'why comfort zones matter', 'your personal story',
                   'what school never taught you', 'why achievement is a trap',
                   'burnout recovery', 'finding your voice'],
        'format': ['Instagram Live', 'podcast episode', 'live talk', 'YouTube video',
                   'LinkedIn post', 'workshop', 'keynote', 'open mic set'],
        'activity': ['a spontaneous speech', 'an impromptu talk', 'a 5-minute pitch',
                     'a personal story on stage', 'a hot take monologue'],
        'venue': ['a coworking space', 'an open mic night', 'a meetup',
                  'a community event', 'a conference', 'a friend\'s dinner party'],
        'bold_action': ['give a 5-minute talk on the spot', 'share a personal story with the room',
                        'pitch your idea to everyone', 'ask for the mic and speak'],
        'platform': ['Instagram', 'LinkedIn', 'YouTube', 'a podcast'],
        'audience': ['your followers', 'strangers', 'the internet', 'a live crowd'],
        'audience_type': ['attendees', 'viewers', 'listeners'],
        'offering': ['a speaking workshop', 'a storytelling masterclass', 'a talk'],
        'deliverable': ['keynote presentation', 'speaking reel', 'workshop curriculum'],
        'client_type': ['event organiser', 'conference', 'brand'],
    },
    'events': {
        'topic': ['transformational experiences', 'nervous system healing',
                   'ecstatic dance', 'silent disco', 'community connection',
                   'breathwork', 'embodiment'],
        'format': ['silent disco pop-up', 'breathwork circle', 'ecstatic dance night',
                   'connection event', 'themed experience night', 'wellness evening',
                   'movement session', 'Vibe Rise night'],
        'activity': ['a surprise dance session', 'a pop-up breathwork circle',
                     'a spontaneous movement session', 'an ecstatic dance flash mob'],
        'venue': ['the beach', 'a rooftop bar', 'a yoga studio', 'a warehouse',
                  'a park', 'a new city', 'a festival'],
        'bold_action': ['run a 20-minute breathwork session', 'start a dance circle',
                        'hand out headphones and start a silent disco',
                        'invite strangers to join a movement session'],
        'platform': ['Instagram', 'Eventbrite', 'your newsletter'],
        'audience': ['your community', 'wellness seekers', 'adventurous strangers'],
        'audience_type': ['attendees', 'participants', 'ticket holders'],
        'offering': ['a Vibe Rise night', 'a themed experience', 'a wellness workshop',
                     'a silent disco event'],
        'deliverable': ['event series', 'facilitation format', 'venue partnership deal'],
        'client_type': ['venue owner', 'corporate wellness team', 'festival organiser'],
    },
    'coding': {
        'topic': ['AI tools', 'automation', 'building in public', 'SaaS products',
                   'AI agents', 'Claude MCP servers', 'personal development tech'],
        'format': ['demo video', 'Product Hunt launch', 'GitHub project',
                   'coding workshop', 'live build session', 'tutorial'],
        'activity': ['a live coding demo', 'a tool demo for a stranger',
                     'a build-in-public stream'],
        'venue': ['a hackathon', 'a tech meetup', 'Product Hunt',
                  'a startup pitch night', 'a client call'],
        'bold_action': ['demo your product to the room', 'pitch your SaaS idea',
                        'offer to build something on the spot',
                        'show your app to a potential customer'],
        'platform': ['Twitter/X', 'Product Hunt', 'GitHub', 'LinkedIn'],
        'audience': ['developers', 'founders', 'potential clients', 'the tech community'],
        'audience_type': ['users', 'clients', 'developers'],
        'offering': ['an AI tool build', 'a custom automation', 'a SaaS prototype',
                     'an AI coding workshop'],
        'deliverable': ['working prototype', 'deployed tool', 'client project',
                        'AI agent system'],
        'client_type': ['small business owner', 'startup founder', 'agency'],
    },
    'headsets': {
        'topic': ['silent disco events', 'headset rentals', 'event technology',
                   'wellness experiences', 'party innovation'],
        'format': ['SEO blog post', 'rental proposal', 'B2B pitch',
                   'product demo', 'case study', 'partnership offer'],
        'activity': ['a headset demo at an event', 'a pop-up rental activation',
                     'a surprise silent disco'],
        'venue': ['an event planner\'s office', 'a festival', 'a corporate team day',
                  'a co-working space', 'a wedding expo'],
        'bold_action': ['demo your headsets for the crowd', 'pitch a rental deal',
                        'hand out headsets and start a silent disco'],
        'platform': ['Google Ads', 'your website', 'Instagram', 'Facebook'],
        'audience': ['event organisers', 'party planners', 'wedding coordinators'],
        'audience_type': ['customers', 'event organisers', 'rental clients'],
        'offering': ['a headset rental package', 'a silent disco setup',
                     'a B2B rental partnership'],
        'deliverable': ['rental agreement', 'customer case study',
                        'partnership proposal'],
        'client_type': ['event company', 'wedding planner', 'corporate client'],
    },
}

# ── Huzz's Quest Data (hardcoded from data export) ─────────────────────────

HUZZ_QUESTS = [
    {
        'id': 'speaking',
        'label': 'Speaking Your Truth',
        'color': '#fb923c',
        'funLevel': 'high',
        'current': {
            'people': 4, 'money': 1, 'vulnerability': 5,
            'stakes': 2, 'rarity': 3, 'identity': 4,
            'context': 3, 'business_commitment': 2,
        },
        'dream': {
            'people': 8, 'money': 10, 'vulnerability': 5,
            'stakes': 3, 'rarity': 5, 'identity': 5,
            'context': 3, 'business_commitment': 3,
        },
        'families': ['27', '13'],  # Arts/media + Business
        'experiences': ['Public speaking / presenting', 'Teaching / facilitating a workshop',
                        'Coaching / mentoring someone', 'Stand-up comedy'],
    },
    {
        'id': 'events',
        'label': 'Vibe Rise Events',
        'color': '#f472b6',
        'funLevel': 'high',
        'current': {
            'people': 4, 'money': 5, 'vulnerability': 5,
            'stakes': 4, 'rarity': 5, 'identity': 4,
            'context': 5, 'business_commitment': 4,
        },
        'dream': {
            'people': 8, 'money': 10, 'vulnerability': 5,
            'stakes': 4, 'rarity': 5, 'identity': 5,
            'context': 5, 'business_commitment': 4,
        },
        'families': ['39', '13', '71'],  # Recreation + Business + Entertainment
        'experiences': ['Ecstatic dance', 'Pranayama / breathwork',
                        'Teaching / facilitating a workshop', 'Retreat',
                        'Live music / concerts / festivals'],
    },
    {
        'id': 'coding',
        'label': 'AI Coding',
        'color': '#0ea5e9',
        'funLevel': 'medium',
        'current': {
            'people': 1, 'money': 1, 'vulnerability': 1,
            'stakes': 1, 'rarity': 1, 'identity': 1,
            'context': 1, 'business_commitment': 1,
        },
        'dream': {
            'people': 8, 'money': 10, 'vulnerability': 3,
            'stakes': 3, 'rarity': 3, 'identity': 5,
            'context': 4, 'business_commitment': 3,
        },
        'families': ['15'],  # Computing
        'experiences': ['Coding / building software', 'Product design'],
    },
    {
        'id': 'headsets',
        'label': 'Headset Ecommerce',
        'color': '#f97316',
        'funLevel': 'low',
        'current': {
            'people': 2, 'money': 5, 'vulnerability': 1,
            'stakes': 2, 'rarity': 1, 'identity': 4,
            'context': 4, 'business_commitment': 2,
        },
        'dream': {
            'people': 3, 'money': 8, 'vulnerability': 3,
            'stakes': 3, 'rarity': 1, 'identity': 2,
            'context': 2, 'business_commitment': 3,
        },
        'families': ['41', '11'],  # Sales + Management
        'experiences': ['DJing / playing a set for a crowd'],
    },
]

# ── Huzz's Completed Challenges (from data export) ─────────────────────────

HUZZ_COMPLETED = [
    {
        'desc': 'New Suppression to Essence workshop',
        'dims': {'business_commitment': 3, 'context': 2, 'money': 300,
                 'rarity': 2, 'stakes': 2, 'vulnerability': 3},
        'quest': 'events',
    },
    {
        'desc': 'Rip my shirt off in front of 200+ people',
        'dims': {'business_commitment': 3, 'context': 4, 'identity': 4,
                 'people': 200, 'rarity': 5, 'stakes': 2, 'vulnerability': 5},
        'quest': 'events',
    },
    {
        'desc': 'End presentation',
        'dims': {'context': 2, 'people': 100, 'stakes': 2, 'vulnerability': 4},
        'quest': 'events',
    },
    {
        'desc': 'Midparty speech',
        'dims': {'context': 2, 'identity': 2, 'people': 100,
                 'rarity': 3, 'stakes': 2, 'vulnerability': 5},
        'quest': 'events',
    },
    {
        'desc': 'Vibe Rise launch night at Tropical Nomad',
        'dims': {'business_commitment': 3, 'context': 3, 'identity': 4,
                 'money': 250, 'people': 60, 'rarity': 4, 'stakes': 3, 'vulnerability': 5},
        'quest': 'events',
    },
    {
        'desc': 'First paid silent disco in Bali',
        'dims': {'business_commitment': 3, 'context': 3, 'money': 500,
                 'people': 40, 'rarity': 4, 'stakes': 3, 'vulnerability': 4},
        'quest': 'events',
    },
    {
        'desc': 'Breathwork session for 30 people',
        'dims': {'business_commitment': 2, 'context': 2, 'identity': 3,
                 'people': 30, 'rarity': 3, 'stakes': 2, 'vulnerability': 4},
        'quest': 'events',
    },
    {
        'desc': 'Instagram Reel about aliveness over achievement',
        'dims': {'context': 4, 'identity': 3, 'people': 10,
                 'rarity': 2, 'stakes': 1, 'vulnerability': 4},
        'quest': 'speaking',
    },
    {
        'desc': 'LinkedIn post about quitting VC',
        'dims': {'context': 4, 'identity': 4, 'people': 50,
                 'rarity': 3, 'stakes': 2, 'vulnerability': 5},
        'quest': 'speaking',
    },
    {
        'desc': 'MC at a Vibe Rise event',
        'dims': {'business_commitment': 3, 'context': 3, 'identity': 4,
                 'money': 0, 'people': 80, 'rarity': 4, 'stakes': 3, 'vulnerability': 5},
        'quest': 'speaking',
    },
    {
        'desc': 'Build the Find My Flow app',
        'dims': {'business_commitment': 3, 'context': 3, 'identity': 3,
                 'money': 0, 'people': 1, 'rarity': 4, 'stakes': 3},
        'quest': 'coding',
    },
    {
        'desc': 'First headset sale on the website',
        'dims': {'business_commitment': 2, 'context': 4, 'money': 200,
                 'people': 1, 'stakes': 2},
        'quest': 'headsets',
    },
    {
        'desc': 'Google Ads campaign for headsets',
        'dims': {'business_commitment': 2, 'context': 4, 'money': 100,
                 'people': 5, 'stakes': 2},
        'quest': 'headsets',
    },
    {
        'desc': 'Sold headsets to an event company in bulk',
        'dims': {'business_commitment': 2, 'context': 3, 'money': 1000,
                 'people': 1, 'stakes': 2, 'vulnerability': 2},
        'quest': 'headsets',
    },
    {
        'desc': 'Ran a free workshop for 15 people',
        'dims': {'business_commitment': 1, 'context': 2, 'identity': 3,
                 'money': 0, 'people': 15, 'rarity': 2, 'stakes': 1, 'vulnerability': 4},
        'quest': 'speaking',
    },
    {
        'desc': 'Public journal entry on Instagram',
        'dims': {'context': 4, 'identity': 3, 'people': 20,
                 'rarity': 2, 'stakes': 1, 'vulnerability': 5},
        'quest': 'speaking',
    },
    {
        'desc': 'Pitched Vibe Rise to a venue owner',
        'dims': {'business_commitment': 3, 'context': 3, 'identity': 4,
                 'money': 0, 'people': 1, 'rarity': 3, 'stakes': 3, 'vulnerability': 4},
        'quest': 'events',
    },
    {
        'desc': 'Deployed the Scale MCP server',
        'dims': {'business_commitment': 3, 'context': 3, 'identity': 3,
                 'money': 0, 'people': 1, 'rarity': 4, 'stakes': 2},
        'quest': 'coding',
    },
    {
        'desc': 'Freestyle rap at a party',
        'dims': {'context': 2, 'identity': 4, 'people': 30,
                 'rarity': 4, 'stakes': 2, 'vulnerability': 5},
        'quest': 'speaking',
    },
    {
        'desc': 'Reddit post about burnout recovery that got 200+ upvotes',
        'dims': {'context': 5, 'identity': 3, 'people': 200,
                 'rarity': 2, 'stakes': 1, 'vulnerability': 4},
        'quest': 'speaking',
    },
]


# ── Load Career Data ───────────────────────────────────────────────────────

def load_career_data():
    path = os.path.join(PROJECT_ROOT, 'public', 'data', 'career-map-data.json')
    with open(path, 'r') as f:
        return json.load(f)


def get_family_occupations(career_data, family_codes):
    """Get occupations matching given family codes with their wages."""
    occs = []
    for occ in career_data['occupations']:
        if occ['family'] in family_codes:
            occs.append(occ)
    return sorted(occs, key=lambda o: o.get('medianWage', 0), reverse=True)


def build_pay_context(quest, career_data, experience_pricing, gem_level, money_level):
    """Build a pay context string grounded in real data.
    money_level is the tier level (1-10), not a dollar amount."""
    money_tiers = DIMENSION_SCALES['money']['tiers']
    if 0 < money_level <= len(money_tiers):
        target_amount = money_tiers[money_level - 1]
    elif money_level <= 0:
        target_amount = 0
    else:
        target_amount = money_tiers[-1]

    # Get experience-based pricing (most grounded source)
    exp_line = None
    for exp_name in quest.get('experiences', []):
        pricing = experience_pricing.get(exp_name)
        if pricing:
            if gem_level == 'next_step':
                tier_key = 'per_session'
            elif gem_level == 'midpoint':
                tier_key = 'group_program'
            else:
                tier_key = 'workshop_retreat'
            price_str = pricing.get(tier_key, '')
            if price_str and price_str != 'N/A':
                exp_line = f"{exp_name}: {price_str}"
                break

    # Get occupation-based pay data as secondary context
    occ_line = None
    occs = get_family_occupations(career_data, quest.get('families', []))
    if occs:
        # Pick a mid-range occupation for realism
        mid_idx = len(occs) // 2
        mid = occs[mid_idx]
        occ_line = f"{mid['title']}: ${mid['medianWage']:,.0f}/yr (BLS median)"

    # Compose based on money level
    if target_amount == 0:
        lead = 'Free, but builds your muscle for what comes next'
    elif target_amount <= 100:
        lead = f'First ${target_amount}. Breaking the free barrier matters most'
    elif target_amount <= 500:
        lead = f'${target_amount} per session or project'
    elif target_amount <= 2500:
        lead = f'${target_amount:,} deals. Package your value'
    elif target_amount <= 10000:
        lead = f'${target_amount:,}+ projects. Premium positioning'
    else:
        lead = f'${target_amount:,}+ contracts. Corporate or licensing scale'

    # Append the most grounded source
    if exp_line:
        return f"{lead}. {exp_line}"
    elif occ_line:
        return f"{lead}. {occ_line}"
    return lead


# ── Dimension Gap Analysis ─────────────────────────────────────────────────

def compute_gaps(current, dream):
    """Compute gap for each dimension: dream - current. Returns sorted list."""
    gaps = []
    for dim_id, scale in DIMENSION_SCALES.items():
        c = current.get(dim_id, 0)
        d = dream.get(dim_id, 0)
        gap = d - c
        if gap > 0:
            gaps.append({
                'dim': dim_id,
                'current': c,
                'dream': d,
                'gap': gap,
                'max_level': scale['max_level'],
            })
    return sorted(gaps, key=lambda g: g['gap'], reverse=True)


def get_coaching_for_transition(dim_id, from_level, to_level):
    """Get the coaching direction string for a level transition.
    Uses the transition CLOSEST to the target level (the next unlock),
    not the first transition in the range."""
    coaching = DIMENSION_COACHING.get(dim_id, {})
    # Exact match first
    key = f'{from_level}->{to_level}'
    if key in coaching:
        return coaching[key]
    # Find the transition closest to but not exceeding target
    # Walk backwards from target to find the best coaching
    for step_to in range(to_level, from_level, -1):
        step_from = step_to - 1
        key = f'{step_from}->{step_to}'
        if key in coaching:
            return coaching[key]
    return ''


def get_level_label(dim_id, level):
    """Get human-readable label for a dimension level."""
    scale = DIMENSION_SCALES[dim_id]
    if scale['type'] == 'numeric':
        tiers = scale['tiers']
        if 0 < level <= len(tiers):
            return f'{tiers[level - 1]:,}'
        return str(level)
    else:
        for lv in scale.get('levels', []):
            if lv['level'] == level:
                return lv['label']
        return f'Level {level}'


def get_people_label(people_level):
    """Convert a people tier level to a human-readable count."""
    tiers = DIMENSION_SCALES['people']['tiers']
    if 0 < people_level <= len(tiers):
        return f'{tiers[people_level - 1]:,}'
    return str(people_level)


def get_money_amount(money_level):
    """Convert a money tier level to a dollar amount."""
    tiers = DIMENSION_SCALES['money']['tiers']
    if 0 < money_level <= len(tiers):
        return tiers[money_level - 1]
    return 0


# ── Gem Generation ─────────────────────────────────────────────────────────

STRIKE_TYPES = ['fight', 'stunt', 'functional', 'culture_creating']


def humanize_people_count(people_level):
    """Convert a people tier to a number string (no trailing 'people',
    templates already add context words like 'people' or 'strangers')."""
    tiers = DIMENSION_SCALES['people']['tiers']
    if people_level <= 0 or people_level > len(tiers):
        return 'a handful of'
    count = tiers[people_level - 1]
    if count == 1:
        return 'one'
    elif count <= 100:
        return str(count)
    elif count <= 1000:
        return f'{count}+'
    else:
        return f'{count:,}+'


def humanize_price(money_level):
    """Convert a money tier to a sensible ticket/session price string."""
    # These are TICKET prices, not total revenue. Scale appropriately.
    price_map = {
        0: '0',
        1: '10',      # $0 tier -> free but charge something small
        2: '25',      # $100 tier
        3: '50',      # $250 tier
        4: '100',     # $500 tier
        5: '200',     # $1000 tier
        6: '500',     # $2500 tier
        7: '1,000',   # $5000 tier
        8: '2,500',   # $10000 tier
        9: '5,000',   # $25000 tier
        10: '10,000', # $50000 tier
    }
    return price_map.get(money_level, '50')


def fill_template(template, quest_id, dims, seed_offset=0):
    """Fill a gem title template with quest-appropriate vocabulary."""
    vocab = QUEST_VOCAB.get(quest_id, QUEST_VOCAB['speaking'])
    rng = random.Random(42 + seed_offset)  # Deterministic but varied

    # Build substitution dict
    people_level = dims.get('people', 1)
    money_level = dims.get('money', 0)

    people_str = humanize_people_count(people_level)
    price_str = humanize_price(money_level)

    subs = {
        'topic': rng.choice(vocab['topic']),
        'format': rng.choice(vocab['format']),
        'activity': rng.choice(vocab['activity']),
        'venue': rng.choice(vocab['venue']),
        'bold_action': rng.choice(vocab['bold_action']),
        'platform': rng.choice(vocab['platform']),
        'audience': rng.choice(vocab['audience']),
        'audience_type': rng.choice(vocab['audience_type']),
        'offering': rng.choice(vocab['offering']),
        'deliverable': rng.choice(vocab['deliverable']),
        'client_type': rng.choice(vocab['client_type']),
        'people_label': people_str,
        'price': price_str,
        'community_type': rng.choice(vocab['format']),
        'frequency': 'weekly',
    }

    try:
        result = template.format(**subs)
        # Fix "a" before vowels -> "an"
        import re
        result = re.sub(r'\ba ([aeiouAEIOU])', r'an \1', result)
        # Fix singular/plural mismatches
        result = result.replace('one people', 'someone')
        result = result.replace('one strangers', 'a stranger')
        result = result.replace('one users', 'a first user')
        result = result.replace('one clients', 'a first client')
        result = result.replace('one developers', 'a developer')
        result = result.replace('one attendees', 'someone')
        result = result.replace('one participants', 'someone')
        result = result.replace('one viewers', 'a viewer')
        result = result.replace('one listeners', 'a listener')
        result = result.replace('one customers', 'a first customer')
        result = result.replace('together someone', 'together a small group')
        result = result.replace('invite someone', 'invite your first few people')
        result = re.sub(r'for someone on', 'for a friend on', result)
        return result
    except KeyError:
        return template


def compute_reward(current, gem_dims):
    """Calculate RP reward proportional to distance from comfort zone (50-500).
    Uses total push across all dimensions, not just average.
    More dimensions pushed = higher reward."""
    total_push = 0
    dim_count = 0
    for dim_id in DIMENSION_SCALES:
        c = current.get(dim_id, 0)
        g = gem_dims.get(dim_id, 0)
        max_lvl = DIMENSION_SCALES[dim_id]['max_level']
        if g > c:
            total_push += (g - c) / max_lvl
            dim_count += 1

    if dim_count == 0:
        return 50

    # Total push (sum, not average) scaled to 50-500
    # Max theoretical total_push = 8.0 (all 8 dims maxed from 0)
    # Realistic max = ~3.0 (3-4 dims pushed significantly)
    rp = int(50 + min(total_push / 3.0, 1.0) * 450)
    # Bonus for multi-dimension push
    if dim_count >= 3:
        rp = int(rp * 1.15)
    # Round to nearest 25
    rp = max(50, min(500, round(rp / 25) * 25))
    return rp


def is_too_similar(title, completed_descs, threshold=0.55):
    """Check if a gem title is too similar to any completed challenge."""
    title_lower = title.lower()
    for desc in completed_descs:
        ratio = SequenceMatcher(None, title_lower, desc.lower()).ratio()
        if ratio > threshold:
            return True
    return False


def make_gem(quest, dim_id, target_lvl, gem_level, strike_type, career_data,
             experience_pricing, completed_descs, used_titles, seed_offset,
             secondary_push_dims=None):
    """Create a single gem dict. Returns None if title generation fails."""
    current = quest['current']
    current_lvl = current.get(dim_id, 0)

    # Build dimension values for this gem.
    # KEY DESIGN: Money only advances when the challenge EARNS money.
    # People advances when the challenge involves an audience.
    # Subjective dims only advance when they're the PRIMARY push.
    # This prevents "post on Instagram" from claiming $10K money level.
    gem_dims = {}
    dream = quest['dream']

    # Determine if this gem involves earning:
    # - functional strikes always involve money (delivering for pay)
    # - money is the primary dimension being pushed
    # Fight and stunt strikes do NOT earn money (they're about visibility/courage)
    # Culture-creating CAN earn if money is secondary push
    involves_earning = (strike_type == 'functional') or (dim_id == 'money') or \
                       (secondary_push_dims and 'money' in secondary_push_dims)
    # Determine if this gem involves audience growth
    involves_audience = (dim_id == 'people') or (strike_type in ('stunt', 'culture_creating'))

    # Compute progress fraction for the primary dimension
    dim_range = dream.get(dim_id, 0) - current.get(dim_id, 0)
    if dim_range > 0:
        progress_frac = (target_lvl - current.get(dim_id, 0)) / dim_range
    else:
        progress_frac = {'next_step': 0.25, 'midpoint': 0.5, 'dream': 0.85}.get(gem_level, 0.5)

    for d in DIMENSION_SCALES:
        if d == dim_id:
            gem_dims[d] = target_lvl
        elif secondary_push_dims and d in secondary_push_dims:
            gem_dims[d] = secondary_push_dims[d]
        elif d == 'money' and not involves_earning:
            # DON'T advance money unless the challenge actually earns
            gem_dims[d] = current.get(d, 0)
        elif d == 'money' and involves_earning:
            # Advance money proportionally
            c = current.get(d, 0)
            dr = dream.get(d, c)
            gem_dims[d] = min(c + max(1, round((dr - c) * progress_frac)), dr)
        elif d == 'people' and involves_audience:
            # Advance people proportionally for audience-facing gems
            c = current.get(d, 0)
            dr = dream.get(d, c)
            gem_dims[d] = min(c + max(1, round((dr - c) * progress_frac)), dr)
        elif d == 'people' and not involves_audience:
            # Non-audience gems: slight bump at most
            c = current.get(d, 0)
            gem_dims[d] = c + (1 if gem_level == 'dream' else 0)
        else:
            # Subjective dims: stay at current unless dream-level
            base = current.get(d, 0)
            if gem_level == 'dream':
                gem_dims[d] = min(base + 1, dream.get(d, base))
            else:
                gem_dims[d] = base

    # Identify which dimensions this gem pushes
    pushes = [d for d in DIMENSION_SCALES
              if gem_dims.get(d, 0) > current.get(d, 0)]

    # Coaching for the primary dimension being pushed
    coaching = get_coaching_for_transition(dim_id, current_lvl, target_lvl)

    # Pay context
    money_level = gem_dims.get('money', 0)
    pay_context = build_pay_context(
        quest, career_data, experience_pricing, gem_level, money_level
    )

    # Generate title
    templates = TEMPLATES[strike_type]
    title = None
    for attempt in range(len(templates)):
        template = templates[(seed_offset + attempt) % len(templates)]
        candidate = fill_template(template, quest['id'], gem_dims, seed_offset + attempt)
        if candidate not in used_titles and not is_too_similar(candidate, completed_descs):
            title = candidate
            used_titles.add(title)
            break

    if title is None:
        dim_label = get_level_label(dim_id, target_lvl)
        title = f"Push your {dim_id} to {dim_label} on your {quest['label']} path"
        if title in used_titles:
            return None
        used_titles.add(title)

    reward = compute_reward(current, gem_dims)

    return {
        'title': title,
        'dims': gem_dims,
        'reward': reward,
        'payContext': pay_context,
        'strikeType': strike_type,
        'coaching': coaching,
        'pushes': pushes,
        'level': gem_level,
    }


def generate_gems_for_quest(quest, career_data, experience_pricing, completed_descs):
    """Generate 12-15 gems for a quest based on dimension gaps.

    Three passes:
    1. Single-dimension gems: 3 levels per top-4 gap dims (up to 12 gems)
    2. Cross-dimension gems: push 2 dims at once (3-4 bonus gems)
    3. Fill to 12 minimum if needed
    """
    gaps = compute_gaps(quest['current'], quest['dream'])
    if not gaps:
        return []

    top_gaps = gaps[:4]
    gems = []
    strike_idx = 0
    used_titles = set()

    # ── Pass 1: Single-dimension gems (3 per gap dim) ──
    for gap_info in top_gaps:
        dim_id = gap_info['dim']
        current_lvl = gap_info['current']
        dream_lvl = gap_info['dream']
        max_lvl = gap_info['max_level']

        levels = []

        # Next step: current + 1
        next_lvl = min(current_lvl + 1, max_lvl)
        if next_lvl > current_lvl:
            levels.append(('next_step', next_lvl))

        # Midpoint
        mid_lvl = current_lvl + math.ceil((dream_lvl - current_lvl) / 2)
        mid_lvl = min(mid_lvl, max_lvl)
        if mid_lvl <= next_lvl and dream_lvl > next_lvl:
            mid_lvl = min(next_lvl + 1, max_lvl)
        if mid_lvl > next_lvl:
            levels.append(('midpoint', mid_lvl))

        # Dream
        last_lvl = levels[-1][1] if levels else current_lvl
        if dream_lvl > last_lvl:
            levels.append(('dream', dream_lvl))

        for gem_level, target_lvl in levels:
            strike_type = STRIKE_TYPES[strike_idx % len(STRIKE_TYPES)]
            gem = make_gem(
                quest, dim_id, target_lvl, gem_level, strike_type,
                career_data, experience_pricing, completed_descs,
                used_titles, strike_idx * 7
            )
            if gem:
                gems.append(gem)
            strike_idx += 1

    # ── Pass 2: Cross-dimension gems (push 2 dims simultaneously) ──
    if len(top_gaps) >= 2:
        # Create combos of top gap dims
        combos = []
        for i in range(min(len(top_gaps), 3)):
            for j in range(i + 1, min(len(top_gaps), 4)):
                combos.append((top_gaps[i], top_gaps[j]))

        for combo_idx, (gap_a, gap_b) in enumerate(combos[:3]):
            # Midpoint of each dim
            mid_a = gap_a['current'] + math.ceil((gap_a['dream'] - gap_a['current']) / 2)
            mid_a = min(mid_a, gap_a['max_level'])
            mid_b = gap_b['current'] + math.ceil((gap_b['dream'] - gap_b['current']) / 2)
            mid_b = min(mid_b, gap_b['max_level'])

            # Primary dim = the one with bigger gap
            primary = gap_a if gap_a['gap'] >= gap_b['gap'] else gap_b
            secondary = gap_b if primary == gap_a else gap_a
            primary_mid = mid_a if primary == gap_a else mid_b
            secondary_mid = mid_b if primary == gap_a else mid_a

            strike_type = STRIKE_TYPES[strike_idx % len(STRIKE_TYPES)]
            gem = make_gem(
                quest, primary['dim'], primary_mid, 'midpoint', strike_type,
                career_data, experience_pricing, completed_descs,
                used_titles, (strike_idx + combo_idx) * 11,
                secondary_push_dims={secondary['dim']: secondary_mid}
            )
            if gem:
                gems.append(gem)
            strike_idx += 1

    # ── Pass 3: Fill to 12 minimum with additional single-dim gems ──
    fill_idx = 0
    while len(gems) < 12 and fill_idx < 20:
        # Cycle through gap dims, adding intermediate levels
        gap_info = top_gaps[fill_idx % len(top_gaps)]
        dim_id = gap_info['dim']
        current_lvl = gap_info['current']
        dream_lvl = gap_info['dream']
        max_lvl = gap_info['max_level']

        # Pick a level we haven't used for this dim yet
        existing_levels = set()
        for g in gems:
            if dim_id in g.get('pushes', []) and g['level'] != 'completed':
                existing_levels.add(g['dims'].get(dim_id, 0))

        # Try each level between current and dream
        target_lvl = None
        for lvl in range(current_lvl + 1, dream_lvl + 1):
            if lvl not in existing_levels:
                target_lvl = lvl
                break

        if target_lvl is None:
            fill_idx += 1
            continue

        # Determine gem level label
        range_size = dream_lvl - current_lvl
        progress = target_lvl - current_lvl
        if progress <= range_size * 0.33:
            gem_level = 'next_step'
        elif progress <= range_size * 0.66:
            gem_level = 'midpoint'
        else:
            gem_level = 'dream'

        strike_type = STRIKE_TYPES[strike_idx % len(STRIKE_TYPES)]
        gem = make_gem(
            quest, dim_id, target_lvl, gem_level, strike_type,
            career_data, experience_pricing, completed_descs,
            used_titles, (strike_idx + fill_idx) * 13
        )
        if gem:
            gems.append(gem)
        strike_idx += 1
        fill_idx += 1

    return gems


def build_completed_gems(quest_id, completed_challenges):
    """Convert completed challenges for a quest into collected gems."""
    gems = []
    for challenge in completed_challenges:
        if challenge['quest'] != quest_id:
            continue

        # Normalize dimension values to tier levels for numeric dims
        normalized_dims = {}
        for dim_id, val in challenge['dims'].items():
            scale = DIMENSION_SCALES.get(dim_id)
            if not scale:
                continue
            if scale['type'] == 'numeric':
                # Convert raw value to tier level
                tier = 0
                for i, threshold in enumerate(scale['tiers']):
                    if val >= threshold:
                        tier = i + 1
                normalized_dims[dim_id] = tier
            else:
                normalized_dims[dim_id] = val

        gems.append({
            'title': challenge['desc'],
            'dims': normalized_dims,
            'reward': 0,
            'payContext': 'Completed',
            'strikeType': 'completed',
            'coaching': '',
            'pushes': [],
            'level': 'completed',
        })

    return gems


# ── Experience Pricing Loader ──────────────────────────────────────────────

def load_experience_pricing():
    """Load experience pricing from the JS export (parse as dict)."""
    # We already have it in Python dict form from reading the JS file
    # For this script, we hardcode the key entries we need
    # In production, this would parse the JS export
    path = os.path.join(PROJECT_ROOT, 'src', 'data', 'experiencePricing.js')

    pricing = {}
    current_key = None
    current_entry = {}

    try:
        with open(path, 'r') as f:
            content = f.read()

        # Simple JS object parser for this specific format
        import re

        # Match each entry: 'Key': { ... }
        # Find all keys
        key_pattern = re.compile(r"'([^']+)':\s*\{")
        field_pattern = re.compile(r"(\w+):\s*'([^']*)'")

        lines = content.split('\n')
        current_key = None
        current_entry = {}
        brace_depth = 0

        for line in lines:
            stripped = line.strip()

            # Check for new key
            key_match = key_pattern.search(stripped)
            if key_match and brace_depth == 1:
                if current_key and current_entry:
                    pricing[current_key] = current_entry
                current_key = key_match.group(1)
                current_entry = {}
                brace_depth = 2
                # Also parse fields on this same line after the opening brace
                continue

            # Track braces
            brace_depth += stripped.count('{') - stripped.count('}')

            if current_key and brace_depth >= 2:
                # Parse field values
                for field_match in field_pattern.finditer(stripped):
                    field_name = field_match.group(1)
                    field_value = field_match.group(2)
                    current_entry[field_name] = field_value

            if brace_depth <= 1 and current_key and current_entry:
                pricing[current_key] = current_entry
                current_key = None
                current_entry = {}

        # Don't forget the last entry
        if current_key and current_entry:
            pricing[current_key] = current_entry

    except Exception as e:
        print(f"Warning: Could not parse experiencePricing.js: {e}")
        print("Using empty pricing data")

    return pricing


# ── Main ───────────────────────────────────────────────────────────────────

def main():
    print("Loading career data...")
    career_data = load_career_data()
    print(f"  {len(career_data['occupations'])} occupations loaded")

    print("Loading experience pricing...")
    experience_pricing = load_experience_pricing()
    print(f"  {len(experience_pricing)} experience prices loaded")

    # Completed challenge descriptions for dedup
    completed_descs = [c['desc'] for c in HUZZ_COMPLETED]

    # Set seed for reproducibility (but still varied across runs via date)
    random.seed(42)

    output = {
        'generated': str(date.today()),
        'user': 'huzz',
        'quests': [],
    }

    total_gems = 0
    total_completed = 0

    for quest in HUZZ_QUESTS:
        print(f"\nProcessing quest: {quest['label']}")

        # Compute gaps
        gaps = compute_gaps(quest['current'], quest['dream'])
        gap_strs = [f"{g['dim']}({g['gap']})" for g in gaps[:4]]
        print(f"  Top gaps: {', '.join(gap_strs)}")

        # Generate new gems
        new_gems = generate_gems_for_quest(quest, career_data, experience_pricing, completed_descs)
        print(f"  Generated {len(new_gems)} gems")

        # Build completed gems
        completed_gems = build_completed_gems(quest['id'], HUZZ_COMPLETED)
        print(f"  {len(completed_gems)} completed challenges")

        all_gems = new_gems + completed_gems

        quest_output = {
            'id': quest['id'],
            'label': quest['label'],
            'color': quest['color'],
            'funLevel': quest['funLevel'],
            'current': quest['current'],
            'dream': quest['dream'],
            'gems': all_gems,
        }
        output['quests'].append(quest_output)
        total_gems += len(new_gems)
        total_completed += len(completed_gems)

    # Write output
    out_path = os.path.join(PROJECT_ROOT, 'public', 'data', 'huzz-gems.json')
    with open(out_path, 'w') as f:
        json.dump(output, f, indent=2)

    print(f"\nDone! Generated {total_gems} gems + {total_completed} completed across {len(HUZZ_QUESTS)} quests")
    print(f"Output: {out_path}")


if __name__ == '__main__':
    main()
