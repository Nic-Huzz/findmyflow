/**
 * livingCosts.js — Monthly living costs by location, 3 tiers (USD equivalent).
 *
 * Used by:
 *  - DreamLocationPicker (step 0 of Choose Quests)
 *  - earningBandEngine.js (threshold calculations)
 *
 * Tiers:
 *   budget     — shared room, local food, minimal transport
 *   comfortable — private room/studio, eat out sometimes, coworking, transport
 *   premium    — 1-bed apartment, full lifestyle, gym, social budget
 *
 * Sources: Numbeo 2026, Nomad List, local cost of living aggregators.
 * All values in USD/month. Updated Dec 2026.
 */

export const LIVING_COSTS = {
  // ── Nomad Hubs ──
  bali: {
    label: 'Bali',
    region: 'nomad_hub',
    country: 'IDN',
    tiers: {
      budget:      { total: 800 },
      comfortable: { total: 1500 },
      premium:     { total: 2800 },
    },
  },
  chiang_mai: {
    label: 'Chiang Mai',
    region: 'nomad_hub',
    country: 'THA',
    tiers: {
      budget:      { total: 700 },
      comfortable: { total: 1200 },
      premium:     { total: 2200 },
    },
  },
  da_nang: {
    label: 'Da Nang',
    region: 'nomad_hub',
    country: 'VNM',
    tiers: {
      budget:      { total: 600 },
      comfortable: { total: 1100 },
      premium:     { total: 2000 },
    },
  },
  kuala_lumpur: {
    label: 'Kuala Lumpur',
    region: 'nomad_hub',
    country: 'MYS',
    tiers: {
      budget:      { total: 800 },
      comfortable: { total: 1400 },
      premium:     { total: 2600 },
    },
  },
  medellin: {
    label: 'Medellín',
    region: 'nomad_hub',
    country: 'COL',
    tiers: {
      budget:      { total: 800 },
      comfortable: { total: 1400 },
      premium:     { total: 2500 },
    },
  },
  mexico_city: {
    label: 'Mexico City',
    region: 'nomad_hub',
    country: 'MEX',
    tiers: {
      budget:      { total: 900 },
      comfortable: { total: 1600 },
      premium:     { total: 3000 },
    },
  },
  lisbon: {
    label: 'Lisbon',
    region: 'nomad_hub',
    country: 'PRT',
    tiers: {
      budget:      { total: 1200 },
      comfortable: { total: 2000 },
      premium:     { total: 3500 },
    },
  },
  budapest: {
    label: 'Budapest',
    region: 'nomad_hub',
    country: 'HUN',
    tiers: {
      budget:      { total: 900 },
      comfortable: { total: 1500 },
      premium:     { total: 2800 },
    },
  },
  tbilisi: {
    label: 'Tbilisi',
    region: 'nomad_hub',
    country: 'GEO',
    tiers: {
      budget:      { total: 600 },
      comfortable: { total: 1000 },
      premium:     { total: 1800 },
    },
  },
  cape_town: {
    label: 'Cape Town',
    region: 'nomad_hub',
    country: 'ZAF',
    tiers: {
      budget:      { total: 800 },
      comfortable: { total: 1400 },
      premium:     { total: 2600 },
    },
  },
  bangkok: {
    label: 'Bangkok',
    region: 'nomad_hub',
    country: 'THA',
    tiers: {
      budget:      { total: 800 },
      comfortable: { total: 1400 },
      premium:     { total: 2800 },
    },
  },

  // ── Home Countries ──
  australia: {
    label: 'Australia',
    region: 'home_country',
    country: 'AUS',
    tiers: {
      budget:      { total: 1800 },
      comfortable: { total: 3200 },
      premium:     { total: 5000 },
    },
  },
  uk: {
    label: 'United Kingdom',
    region: 'home_country',
    country: 'GBR',
    tiers: {
      budget:      { total: 1600 },
      comfortable: { total: 2800 },
      premium:     { total: 4500 },
    },
  },
  usa: {
    label: 'United States',
    region: 'home_country',
    country: 'USA',
    tiers: {
      budget:      { total: 1800 },
      comfortable: { total: 3200 },
      premium:     { total: 5500 },
    },
  },
  canada: {
    label: 'Canada',
    region: 'home_country',
    country: 'CAN',
    tiers: {
      budget:      { total: 1600 },
      comfortable: { total: 2800 },
      premium:     { total: 4500 },
    },
  },
  new_zealand: {
    label: 'New Zealand',
    region: 'home_country',
    country: 'NZL',
    tiers: {
      budget:      { total: 1500 },
      comfortable: { total: 2600 },
      premium:     { total: 4200 },
    },
  },
  netherlands: {
    label: 'Netherlands',
    region: 'home_country',
    country: 'NLD',
    tiers: {
      budget:      { total: 1600 },
      comfortable: { total: 2800 },
      premium:     { total: 4500 },
    },
  },
  germany: {
    label: 'Germany',
    region: 'home_country',
    country: 'DEU',
    tiers: {
      budget:      { total: 1400 },
      comfortable: { total: 2400 },
      premium:     { total: 4000 },
    },
  },
  france: {
    label: 'France',
    region: 'home_country',
    country: 'FRA',
    tiers: {
      budget:      { total: 1400 },
      comfortable: { total: 2400 },
      premium:     { total: 4200 },
    },
  },
  spain: {
    label: 'Spain',
    region: 'home_country',
    country: 'ESP',
    tiers: {
      budget:      { total: 1200 },
      comfortable: { total: 2000 },
      premium:     { total: 3500 },
    },
  },
  singapore: {
    label: 'Singapore',
    region: 'home_country',
    country: 'SGP',
    tiers: {
      budget:      { total: 2000 },
      comfortable: { total: 3500 },
      premium:     { total: 6000 },
    },
  },
  japan: {
    label: 'Japan',
    region: 'home_country',
    country: 'JPN',
    tiers: {
      budget:      { total: 1200 },
      comfortable: { total: 2200 },
      premium:     { total: 3800 },
    },
  },
  south_korea: {
    label: 'South Korea',
    region: 'home_country',
    country: 'KOR',
    tiers: {
      budget:      { total: 1200 },
      comfortable: { total: 2200 },
      premium:     { total: 3800 },
    },
  },
}
