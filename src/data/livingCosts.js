/**
 * Monthly living costs by location for Path Economics.
 * Shows: "You need to earn $X/mo to live in [place]."
 *
 * All costs in USD/month. Estimates for 2026, conservative.
 * Three tiers: bare_minimum (scrappy), comfortable (the main number), premium (nice life).
 *
 * Sources: Nomad List 2026, Expatistan, Numbeo, Slowmadly, WorldCostOfLiving,
 *          r/digitalnomad, city-specific nomad guides (2025-2026 data).
 *
 * Local average salaries show the geo-arbitrage reality.
 */

export const LIVING_COSTS = {
  // ─────────────────────────────────────────────
  // DIGITAL NOMAD HUBS (lower cost of living)
  // ─────────────────────────────────────────────

  bali: {
    label: 'Bali, Indonesia',
    region: 'nomad_hub',
    currency: 'IDR',
    exchange_note: '1 USD ~ 15,800 IDR (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 950,
        breakdown: {
          rent: 350,
          coworking: 0,
          food: 280,
          transport: 55,
          insurance: 120,
          phone: 15,
          entertainment: 130,
        },
        note: 'Shared villa room in Canggu, cooking + warungs, scooter, cafe wifi',
      },
      comfortable: {
        total: 1850,
        breakdown: {
          rent: 800,
          coworking: 110,
          food: 420,
          transport: 70,
          insurance: 150,
          phone: 15,
          entertainment: 285,
        },
        note: '1BR villa in Canggu, mix of cooking + warungs + restaurants, coworking',
      },
      premium: {
        total: 3500,
        breakdown: {
          rent: 1400,
          coworking: 150,
          food: 700,
          transport: 100,
          insurance: 200,
          phone: 20,
          entertainment: 930,
        },
        note: 'Nice 2BR villa with pool, eat out daily, gym, active social life',
      },
    },
    local_avg_salary: 197,
    visa_note: 'B211A visa ~$300/6mo. Digital nomad visa (E33G) launched 2024, ~$375/5yr but limited uptake.',
    popular_areas: ['Canggu', 'Ubud', 'Seminyak', 'Uluwatu'],
    sources: ['Nomad List 2026', 'nomads.com/canggu', 'asialifestylemagazine.com', 'affordwhere.com'],
  },

  sri_lanka: {
    label: 'Sri Lanka',
    region: 'nomad_hub',
    currency: 'LKR',
    exchange_note: '1 USD ~ 300 LKR (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 700,
        breakdown: {
          rent: 250,
          coworking: 0,
          food: 200,
          transport: 50,
          insurance: 100,
          phone: 10,
          entertainment: 90,
        },
        note: 'Basic room on south coast, local rice and curry, tuk tuks, cafe wifi',
      },
      comfortable: {
        total: 1230,
        breakdown: {
          rent: 500,
          coworking: 75,
          food: 230,
          transport: 80,
          insurance: 130,
          phone: 15,
          entertainment: 200,
        },
        note: '1BR apartment in Colombo or south coast villa, mix of local + cafe food',
      },
      premium: {
        total: 2500,
        breakdown: {
          rent: 900,
          coworking: 100,
          food: 500,
          transport: 150,
          insurance: 180,
          phone: 20,
          entertainment: 650,
        },
        note: 'Nice apartment in Colombo 7, frequent restaurants, weekend trips, gym',
      },
    },
    local_avg_salary: 184,
    visa_note: 'Residence visa (since Feb 2026) ~$500/yr, requires $2,000/mo income proof.',
    popular_areas: ['Colombo', 'Mirissa', 'Unawatuna', 'Weligama', 'Ahangama'],
    sources: ['genki.world/sri-lanka', 'worldcostofliving.com', 'hopscotchtravels.com'],
  },

  portugal: {
    label: 'Portugal',
    region: 'nomad_hub',
    currency: 'EUR',
    exchange_note: '1 USD ~ 0.92 EUR (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 1500,
        breakdown: {
          rent: 700,
          coworking: 0,
          food: 350,
          transport: 40,
          insurance: 150,
          phone: 30,
          entertainment: 230,
        },
        note: 'Shared flat or coliving in Lisbon, cooking mostly, public transport, cafe wifi',
      },
      comfortable: {
        total: 2600,
        breakdown: {
          rent: 1300,
          coworking: 190,
          food: 450,
          transport: 45,
          insurance: 180,
          phone: 35,
          entertainment: 400,
        },
        note: '1BR in Lisbon center, coworking, mix of cooking + restaurants',
      },
      premium: {
        total: 4000,
        breakdown: {
          rent: 1800,
          coworking: 220,
          food: 650,
          transport: 80,
          insurance: 200,
          phone: 40,
          entertainment: 1010,
        },
        note: 'Nice flat in Chiado/Principe Real, eat out often, gym, travel weekends',
      },
    },
    local_avg_salary: 1450,
    visa_note: 'D8 Digital Nomad Visa ~$83 fee, min income 4x PT minimum wage (~$3,500/mo).',
    popular_areas: ['Lisbon', 'Porto', 'Ericeira', 'Lagos', 'Madeira'],
    sources: ['genki.world/cost-lisbon', 'slowmadly.com', 'nomadbriefing.com'],
  },

  thailand: {
    label: 'Thailand',
    region: 'nomad_hub',
    currency: 'THB',
    exchange_note: '1 USD ~ 35 THB (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 800,
        breakdown: {
          rent: 300,
          coworking: 0,
          food: 230,
          transport: 50,
          insurance: 100,
          phone: 15,
          entertainment: 105,
        },
        note: 'Basic condo in Chiang Mai, street food, scooter, cafe wifi',
      },
      comfortable: {
        total: 1500,
        breakdown: {
          rent: 600,
          coworking: 100,
          food: 350,
          transport: 70,
          insurance: 140,
          phone: 15,
          entertainment: 225,
        },
        note: 'Nice condo in Nimman (CM) or Bangkok mid-range, coworking, mix of meals',
      },
      premium: {
        total: 3000,
        breakdown: {
          rent: 1200,
          coworking: 150,
          food: 550,
          transport: 120,
          insurance: 180,
          phone: 20,
          entertainment: 780,
        },
        note: 'Premium condo in Bangkok, eat out daily, gym, social life, weekend trips',
      },
    },
    local_avg_salary: 450,
    visa_note: 'DTV (Destination Thailand Visa) 10,000 THB (~$285), valid 180 days, extendable.',
    popular_areas: ['Chiang Mai', 'Bangkok', 'Koh Lanta', 'Koh Phangan', 'Pai'],
    sources: ['thenomadhq.com', 'nomadeer.com', 'chiangmaicompass.com', 'settlednomad.com'],
  },

  colombia: {
    label: 'Colombia',
    region: 'nomad_hub',
    currency: 'COP',
    exchange_note: '1 USD ~ 4,100 COP (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 1000,
        breakdown: {
          rent: 400,
          coworking: 0,
          food: 250,
          transport: 60,
          insurance: 120,
          phone: 20,
          entertainment: 150,
        },
        note: 'Studio in Laureles/Envigado, cooking mostly, bus + metro, cafe wifi',
      },
      comfortable: {
        total: 1800,
        breakdown: {
          rent: 750,
          coworking: 150,
          food: 350,
          transport: 80,
          insurance: 150,
          phone: 20,
          entertainment: 300,
        },
        note: '1BR in El Poblado or Laureles, coworking, mix of cooking + restaurants',
      },
      premium: {
        total: 3500,
        breakdown: {
          rent: 1400,
          coworking: 200,
          food: 600,
          transport: 120,
          insurance: 200,
          phone: 25,
          entertainment: 955,
        },
        note: 'Nice 2BR in El Poblado, eat out daily, gym, active nightlife, travel',
      },
    },
    local_avg_salary: 450,
    visa_note: 'Digital Nomad Visa (V type) ~$55, valid 2 years, min income 3x minimum wage (~$780/mo).',
    popular_areas: ['Medellin', 'Bogota', 'Cartagena', 'Santa Marta'],
    sources: ['slowmadly.com/medellin', 'yournewbase.com', 'noodlepants.com', 'getwherenext.com'],
  },

  mexico: {
    label: 'Mexico',
    region: 'nomad_hub',
    currency: 'MXN',
    exchange_note: '1 USD ~ 17 MXN (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 1100,
        breakdown: {
          rent: 450,
          coworking: 0,
          food: 280,
          transport: 60,
          insurance: 120,
          phone: 20,
          entertainment: 170,
        },
        note: 'Studio in Del Valle/Narvarte (CDMX), street food + cooking, metro, cafe wifi',
      },
      comfortable: {
        total: 2000,
        breakdown: {
          rent: 850,
          coworking: 150,
          food: 400,
          transport: 80,
          insurance: 150,
          phone: 20,
          entertainment: 350,
        },
        note: '1BR in Roma/Condesa (CDMX), coworking, tacos + restaurants',
      },
      premium: {
        total: 3800,
        breakdown: {
          rent: 1500,
          coworking: 200,
          food: 650,
          transport: 150,
          insurance: 200,
          phone: 25,
          entertainment: 1075,
        },
        note: 'Nice flat in Polanco/Roma, eat out daily, gym, Playa del Carmen weekends',
      },
    },
    local_avg_salary: 620,
    visa_note: 'Tourist visa free for 180 days (most nationalities). Temp resident visa ~$200 for 1yr.',
    popular_areas: ['Mexico City (Roma/Condesa)', 'Playa del Carmen', 'Oaxaca', 'Merida', 'Puerto Vallarta'],
    sources: ['slowmadly.com/mexico-city', 'nomadbriefing.com', 'rinconesmexicanos.mx'],
  },

  vietnam: {
    label: 'Vietnam',
    region: 'nomad_hub',
    currency: 'VND',
    exchange_note: '1 USD ~ 25,400 VND (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 750,
        breakdown: {
          rent: 280,
          coworking: 0,
          food: 220,
          transport: 50,
          insurance: 100,
          phone: 10,
          entertainment: 90,
        },
        note: 'Basic apartment in Da Nang or HCMC outskirts, street food, scooter, cafe wifi',
      },
      comfortable: {
        total: 1300,
        breakdown: {
          rent: 450,
          coworking: 100,
          food: 320,
          transport: 80,
          insurance: 130,
          phone: 15,
          entertainment: 205,
        },
        note: '1BR in District 1 (HCMC) or beachside Da Nang, coworking, mix of meals',
      },
      premium: {
        total: 2800,
        breakdown: {
          rent: 1100,
          coworking: 150,
          food: 550,
          transport: 120,
          insurance: 180,
          phone: 20,
          entertainment: 680,
        },
        note: 'Modern apartment in HCMC center, eat out daily, gym, travel weekends',
      },
    },
    local_avg_salary: 315,
    visa_note: 'E-visa $25 for 90 days, can extend. No official DN visa yet. Business visa via agent ~$300.',
    popular_areas: ['Ho Chi Minh City', 'Da Nang', 'Hanoi', 'Hoi An', 'Phu Quoc'],
    sources: ['digital-nomad-guides.com', 'nomadcost.com', 'nomadeer.com', 'seekvietnam.com'],
  },

  // ─────────────────────────────────────────────
  // HOME COUNTRIES (higher cost of living)
  // ─────────────────────────────────────────────

  australia: {
    label: 'Australia',
    region: 'home_country',
    currency: 'AUD',
    exchange_note: '1 USD ~ 1.55 AUD (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 2400,
        breakdown: {
          rent: 1200,
          coworking: 0,
          food: 450,
          transport: 120,
          insurance: 180,
          phone: 50,
          entertainment: 400,
        },
        note: 'Shared house in Melbourne/regional city, cooking mostly, public transport',
      },
      comfortable: {
        total: 4200,
        breakdown: {
          rent: 2100,
          coworking: 250,
          food: 650,
          transport: 180,
          insurance: 220,
          phone: 60,
          entertainment: 740,
        },
        note: '1BR apartment in Melbourne CBD or Sydney inner west, coworking',
      },
      premium: {
        total: 6500,
        breakdown: {
          rent: 3200,
          coworking: 300,
          food: 900,
          transport: 250,
          insurance: 250,
          phone: 70,
          entertainment: 1530,
        },
        note: '1BR in Sydney CBD/Eastern Suburbs, eat out often, gym, active life',
      },
    },
    local_avg_salary: 5500,
    visa_note: 'Citizens/PR free. WHV (417/462) for under 35s. Skilled visa points-based.',
    popular_areas: ['Sydney', 'Melbourne', 'Brisbane', 'Gold Coast', 'Byron Bay'],
    city_variance: {
      sydney: { comfortable_total: 4900, note: 'Most expensive city, 15-25% above Melbourne' },
      melbourne: { comfortable_total: 4200, note: 'Second most expensive, strong cafe culture' },
      regional: { comfortable_total: 2800, note: 'Regional towns 30-40% cheaper than Sydney' },
    },
    sources: ['upmove.com.au', 'settleau.com.au', 'affordwhere.com/australia', 'worldcostofliving.com'],
  },

  usa: {
    label: 'United States',
    region: 'home_country',
    currency: 'USD',
    exchange_note: 'Base currency',
    tiers: {
      bare_minimum: {
        total: 2500,
        breakdown: {
          rent: 1200,
          coworking: 0,
          food: 500,
          transport: 150,
          insurance: 350,
          phone: 60,
          entertainment: 240,
        },
        note: 'Shared apartment in mid-tier city, cooking, public transport or old car',
      },
      comfortable: {
        total: 4000,
        breakdown: {
          rent: 1800,
          coworking: 200,
          food: 650,
          transport: 250,
          insurance: 400,
          phone: 70,
          entertainment: 630,
        },
        note: '1BR in mid-tier city (Austin/Denver), coworking, mix of cooking + eating out',
      },
      premium: {
        total: 6500,
        breakdown: {
          rent: 3300,
          coworking: 300,
          food: 850,
          transport: 300,
          insurance: 450,
          phone: 80,
          entertainment: 1220,
        },
        note: '1BR in NYC/SF, eat out regularly, gym, social life',
      },
    },
    local_avg_salary: 5200,
    visa_note: 'Citizens free. B1/B2 tourist 90 days. H1B/O1 for work. No DN visa.',
    popular_areas: ['New York', 'San Francisco', 'Austin', 'Denver', 'Miami', 'LA'],
    city_variance: {
      major_city: { comfortable_total: 5500, note: 'NYC/SF/LA, rent $3,000-3,500/mo' },
      mid_tier: { comfortable_total: 3500, note: 'Austin/Denver/Nashville, rent $1,400-2,000/mo' },
      rural: { comfortable_total: 2200, note: 'Small towns, rent $800-1,200/mo' },
    },
    sources: ['affordwhere.com/usa', 'internationalinsurance.com', 'worldcostofliving.com'],
  },

  uk: {
    label: 'United Kingdom',
    region: 'home_country',
    currency: 'GBP',
    exchange_note: '1 USD ~ 0.79 GBP (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 2000,
        breakdown: {
          rent: 950,
          coworking: 0,
          food: 400,
          transport: 130,
          insurance: 0,
          phone: 30,
          entertainment: 490,
        },
        note: 'Shared flat outside London (Manchester/Birmingham), cooking, bus. NHS covers health.',
      },
      comfortable: {
        total: 3500,
        breakdown: {
          rent: 1800,
          coworking: 200,
          food: 550,
          transport: 160,
          insurance: 0,
          phone: 40,
          entertainment: 750,
        },
        note: '1BR in zone 2-3 London, coworking, mix of cooking + eating out. NHS included.',
      },
      premium: {
        total: 5500,
        breakdown: {
          rent: 2900,
          coworking: 280,
          food: 750,
          transport: 200,
          insurance: 0,
          phone: 50,
          entertainment: 1320,
        },
        note: '1BR in central London, eat out often, gym, active social life',
      },
    },
    local_avg_salary: 4100,
    visa_note: 'Citizens free. Standard Visitor 6mo. Skilled Worker visa for employment.',
    popular_areas: ['London', 'Manchester', 'Bristol', 'Edinburgh', 'Brighton'],
    city_variance: {
      london: { comfortable_total: 3800, note: 'Rent drives 40-50% higher costs than other UK cities' },
      other_cities: { comfortable_total: 2400, note: 'Manchester/Birmingham/Bristol, decent quality of life' },
    },
    sources: ['expatica.com/uk', 'uklifecosts.com', 'affordwhere.com', 'worldcostofliving.com'],
  },

  europe: {
    label: 'Europe (average)',
    region: 'home_country',
    currency: 'EUR',
    exchange_note: '1 USD ~ 0.92 EUR (Dec 2026)',
    tiers: {
      bare_minimum: {
        total: 1800,
        breakdown: {
          rent: 850,
          coworking: 0,
          food: 380,
          transport: 60,
          insurance: 180,
          phone: 30,
          entertainment: 300,
        },
        note: 'Shared flat in Berlin or Barcelona outskirts, cooking mostly, public transport',
      },
      comfortable: {
        total: 3000,
        breakdown: {
          rent: 1400,
          coworking: 200,
          food: 500,
          transport: 70,
          insurance: 200,
          phone: 35,
          entertainment: 595,
        },
        note: '1BR in Berlin/Barcelona center, coworking, mix of cooking + eating out',
      },
      premium: {
        total: 4800,
        breakdown: {
          rent: 2200,
          coworking: 250,
          food: 700,
          transport: 100,
          insurance: 220,
          phone: 40,
          entertainment: 1290,
        },
        note: 'Nice flat in central Amsterdam/Barcelona, eat out regularly, travel weekends',
      },
    },
    local_avg_salary: 3200,
    visa_note: 'EU citizens free. Various DN visas available (Spain, Germany, Netherlands). Schengen 90/180 for tourists.',
    popular_areas: ['Berlin', 'Barcelona', 'Amsterdam', 'Prague', 'Budapest', 'Split'],
    city_variance: {
      berlin: { comfortable_total: 2600, note: 'Cheapest major Western European city for nomads' },
      barcelona: { comfortable_total: 2800, note: 'Great lifestyle, rising rents' },
      amsterdam: { comfortable_total: 3600, note: 'Most expensive of the three, high rent' },
    },
    sources: ['genki.world', 'nomadoutfit.com', 'migaku.com', 'globalcitizensolutions.com'],
  },
}

/**
 * All location keys.
 */
export const LOCATION_KEYS = Object.keys(LIVING_COSTS)

/**
 * Get all locations sorted by comfortable tier cost (cheapest first).
 * Returns array of { key, label, comfortable_total, region }.
 */
export function getLocationsByBudget() {
  return LOCATION_KEYS
    .map((key) => ({
      key,
      label: LIVING_COSTS[key].label,
      comfortable_total: LIVING_COSTS[key].tiers.comfortable.total,
      region: LIVING_COSTS[key].region,
    }))
    .sort((a, b) => a.comfortable_total - b.comfortable_total)
}

/**
 * Find locations affordable on a given monthly income.
 * Returns locations where tier total <= monthlyIncome, sorted cheapest first.
 *
 * @param {number} monthlyIncome - Monthly income in USD
 * @param {'bare_minimum'|'comfortable'|'premium'} tier - Budget tier to compare against
 * @returns {Array<{ key: string, label: string, total: number, surplus: number, region: string }>}
 */
export function getAffordableLocations(monthlyIncome, tier = 'comfortable') {
  return LOCATION_KEYS
    .filter((key) => LIVING_COSTS[key].tiers[tier].total <= monthlyIncome)
    .map((key) => ({
      key,
      label: LIVING_COSTS[key].label,
      total: LIVING_COSTS[key].tiers[tier].total,
      surplus: monthlyIncome - LIVING_COSTS[key].tiers[tier].total,
      region: LIVING_COSTS[key].region,
    }))
    .sort((a, b) => a.total - b.total)
}

/**
 * Calculate months of runway for a given savings amount in a location.
 *
 * @param {number} savings - Total savings in USD
 * @param {string} locationKey - Key from LIVING_COSTS (e.g. 'bali', 'portugal')
 * @param {'bare_minimum'|'comfortable'|'premium'} tier - Budget tier
 * @returns {{ months: number, monthly_cost: number, location: string } | null}
 */
export function getRunwayMonths(savings, locationKey, tier = 'comfortable') {
  const location = LIVING_COSTS[locationKey]
  if (!location) return null
  const monthlyCost = location.tiers[tier].total
  return {
    months: Math.floor(savings / monthlyCost),
    monthly_cost: monthlyCost,
    location: location.label,
  }
}

/**
 * Compare cost of living between two locations.
 * Returns the savings and percentage difference.
 *
 * @param {string} fromKey - Current location key
 * @param {string} toKey - Target location key
 * @param {'bare_minimum'|'comfortable'|'premium'} tier
 * @returns {{ from: string, to: string, from_cost: number, to_cost: number, monthly_savings: number, yearly_savings: number, percent_cheaper: number } | null}
 */
export function compareLocations(fromKey, toKey, tier = 'comfortable') {
  const from = LIVING_COSTS[fromKey]
  const to = LIVING_COSTS[toKey]
  if (!from || !to) return null
  const fromCost = from.tiers[tier].total
  const toCost = to.tiers[tier].total
  const monthlySavings = fromCost - toCost
  return {
    from: from.label,
    to: to.label,
    from_cost: fromCost,
    to_cost: toCost,
    monthly_savings: monthlySavings,
    yearly_savings: monthlySavings * 12,
    percent_cheaper: fromCost > 0 ? Math.round((monthlySavings / fromCost) * 100) : 0,
  }
}

/**
 * Get the geo-arbitrage multiplier: how many times more purchasing power
 * you get by earning home-country income in a nomad hub.
 *
 * @param {string} homeKey - Home country location key
 * @param {string} hubKey - Nomad hub location key
 * @param {'bare_minimum'|'comfortable'|'premium'} tier
 * @returns {{ multiplier: number, home: string, hub: string, home_cost: number, hub_cost: number } | null}
 */
export function getArbitrageMultiplier(homeKey, hubKey, tier = 'comfortable') {
  const home = LIVING_COSTS[homeKey]
  const hub = LIVING_COSTS[hubKey]
  if (!home || !hub) return null
  const homeCost = home.tiers[tier].total
  const hubCost = hub.tiers[tier].total
  return {
    multiplier: hubCost > 0 ? Math.round((homeCost / hubCost) * 10) / 10 : 0,
    home: home.label,
    hub: hub.label,
    home_cost: homeCost,
    hub_cost: hubCost,
  }
}

/**
 * Get all locations with costs converted to a target currency.
 * Supports USD (base) and AUD.
 * @param {'USD'|'AUD'} currency
 * @returns {Array<{ key, label, comfortable_usd, comfortable_converted, currency, rate }>}
 */
export function getLocationsByCurrency(currency = 'USD') {
  const rates = { USD: 1, AUD: 1.55 }  // 1 USD = 1.55 AUD
  const rate = rates[currency] || 1
  return LOCATION_KEYS
    .map((key) => ({
      key,
      label: LIVING_COSTS[key].label,
      comfortable_usd: LIVING_COSTS[key].tiers.comfortable.total,
      comfortable_converted: Math.round(LIVING_COSTS[key].tiers.comfortable.total * rate),
      currency,
      rate,
    }))
    .sort((a, b) => a.comfortable_usd - b.comfortable_usd)
}

/**
 * Convert any tier breakdown to a target currency.
 * @param {string} locationKey
 * @param {'bare_minimum'|'comfortable'|'premium'} tier
 * @param {'USD'|'AUD'} currency
 * @returns {Object|null} breakdown with converted values + total
 */
export function convertTierToCurrency(locationKey, tier, currency) {
  const rates = { USD: 1, AUD: 1.55 }
  const rate = rates[currency] || 1
  const location = LIVING_COSTS[locationKey]
  if (!location) return null
  const tierData = location.tiers[tier]
  if (!tierData) return null
  const converted = {}
  for (const [k, v] of Object.entries(tierData.breakdown)) {
    converted[k] = Math.round(v * rate)
  }
  return {
    breakdown: converted,
    total: Math.round(tierData.total * rate),
    currency,
    rate,
    original_total_usd: tierData.total,
  }
}
