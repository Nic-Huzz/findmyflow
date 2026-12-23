/**
 * franchiseComparison.js — Solopreneur vs Operator path comparison data
 *
 * Maps dome experience nodes to both paths where franchise equivalents exist.
 * Used by the UI to render a side-by-side comparison when a user is choosing
 * between the solopreneur path and the operator path.
 *
 * Key insight: franchise operators trade identity courage for financial courage.
 * They skip the "who am I?" question but face the "can I afford this?" question immediately.
 */

export const FRANCHISE_COMPARISONS = {
  'sub-bodywork-1960': {
    solopreneur: {
      career_id: 'massage-therapist',
      ladder: 'experience',
      startup_cost: '$500-2,500',
      time_to_first_dollar: 'weeks',
      year_1_income: '$20-40K',
      year_3_income: '$50-100K',
      identity_courage: 'HIGH — you are the brand',
      financial_courage: 'LOW — minimal upfront',
    },
    operator: {
      career_id: 'franchise-operator',
      industry_modifier: 'massage-therapist',
      franchise_examples: ['Massage Envy', 'Hand & Stone', 'Elements Massage'],
      ladder: 'operator',
      startup_cost: '$696K-1.05M',
      time_to_first_dollar: 'months',
      year_1_income: '$80-150K (repaying investment)',
      year_3_income: '$150-300K (multi-unit)',
      identity_courage: 'LOW — brand exists',
      financial_courage: 'VERY HIGH — $700K+ at risk',
    },
  },

  'exp-gym': {
    solopreneur: {
      career_id: 'personal-trainer',
      ladder: 'experience',
      startup_cost: '$500-3,000',
      time_to_first_dollar: 'weeks',
      year_1_income: '$30-60K',
      year_3_income: '$60-120K',
      identity_courage: 'HIGH — you are the product',
      financial_courage: 'LOW — minimal upfront',
    },
    operator: {
      career_id: 'franchise-operator',
      industry_modifier: 'personal-trainer',
      franchise_examples: ['F45 Fitness', 'Orangetheory', 'Anytime Fitness'],
      ladder: 'operator',
      startup_cost: '$362K-1.1M',
      time_to_first_dollar: 'months',
      year_1_income: '$0-80K (repaying investment)',
      year_3_income: '$100-250K (multi-unit)',
      identity_courage: 'LOW — brand and program exist',
      financial_courage: 'VERY HIGH — $400K-1M at risk',
    },
  },

  'sub-strength-2000': {
    solopreneur: {
      career_id: 'personal-trainer',
      ladder: 'experience',
      startup_cost: '$500-3,000',
      time_to_first_dollar: 'weeks',
      year_1_income: '$30-60K',
      year_3_income: '$60-120K',
      identity_courage: 'HIGH — your methods, your brand',
      financial_courage: 'LOW — minimal upfront',
    },
    operator: {
      career_id: 'franchise-operator',
      industry_modifier: 'personal-trainer',
      franchise_examples: ['F45 Fitness', 'Orangetheory', 'CrossFit affiliate'],
      ladder: 'operator',
      startup_cost: '$362K-1.1M',
      time_to_first_dollar: 'months',
      year_1_income: '$0-80K (repaying investment)',
      year_3_income: '$100-250K (multi-unit)',
      identity_courage: 'LOW — proven system',
      financial_courage: 'VERY HIGH — $400K-1M at risk',
    },
  },

  'exp-pets': {
    solopreneur: {
      career_id: 'animal-trainer',
      ladder: 'experience',
      startup_cost: '$500-2,000',
      time_to_first_dollar: 'weeks',
      year_1_income: '$20-40K',
      year_3_income: '$50-100K',
      identity_courage: 'HIGH — your training method is the brand',
      financial_courage: 'LOW — minimal upfront',
    },
    operator: {
      career_id: 'franchise-operator',
      industry_modifier: 'animal-trainer',
      franchise_examples: ['Tip Top K9', 'Camp Bow Wow', 'Dogtopia'],
      ladder: 'operator',
      startup_cost: '$150K-500K',
      time_to_first_dollar: 'months',
      year_1_income: '$50-100K (repaying investment)',
      year_3_income: '$100-200K',
      identity_courage: 'LOW — franchise system',
      financial_courage: 'HIGH — $150K-500K at risk',
    },
  },

  'exp-baking': {
    solopreneur: {
      career_id: 'chef-caterer',
      ladder: 'event',
      startup_cost: '$2,000-10,000',
      time_to_first_dollar: 'weeks',
      year_1_income: '$20-50K',
      year_3_income: '$50-120K',
      identity_courage: 'HIGH — your recipes, your reputation',
      financial_courage: 'MEDIUM — kitchen equipment, permits',
    },
    operator: {
      career_id: 'franchise-operator',
      industry_modifier: 'chef-caterer',
      franchise_examples: ['Crumbl Cookies', 'Nothing Bundt Cakes', 'Subway'],
      ladder: 'operator',
      startup_cost: '$263K-630K',
      time_to_first_dollar: 'months',
      year_1_income: '$0-60K (repaying investment)',
      year_3_income: '$80-200K (depends on brand)',
      identity_courage: 'LOW — brand and recipes exist',
      financial_courage: 'VERY HIGH — $300K+ at risk',
    },
  },

  'sub-flexibility-1893': {
    solopreneur: {
      career_id: 'yoga-instructor',
      ladder: 'experience',
      startup_cost: '$2,000-5,000 (200hr RYT)',
      time_to_first_dollar: 'months',
      year_1_income: '$15-35K',
      year_3_income: '$40-80K',
      identity_courage: 'HIGH — your teaching style is the product',
      financial_courage: 'LOW — cert + insurance only',
    },
    operator: {
      career_id: 'franchise-operator',
      industry_modifier: 'yoga-instructor',
      franchise_examples: ['CorePower Yoga', 'YogaSix', 'Yoga Joint'],
      ladder: 'operator',
      startup_cost: '$300K-700K',
      time_to_first_dollar: 'months',
      year_1_income: '$0-60K (repaying investment)',
      year_3_income: '$80-180K',
      identity_courage: 'LOW — franchise brand and class formats',
      financial_courage: 'VERY HIGH — $300K-700K at risk',
    },
  },

  'exp-new-cuisine': {
    solopreneur: {
      career_id: 'chef-caterer',
      ladder: 'event',
      startup_cost: '$2,000-10,000',
      time_to_first_dollar: 'weeks',
      year_1_income: '$20-50K',
      year_3_income: '$50-120K',
      identity_courage: 'HIGH — your food, your brand',
      financial_courage: 'MEDIUM — kitchen, permits',
    },
    operator: {
      career_id: 'franchise-operator',
      industry_modifier: 'chef-caterer',
      franchise_examples: ['Chick-fil-A', 'Wingstop', 'Jersey Mikes'],
      ladder: 'operator',
      startup_cost: '$10K (CFA) to $600K+ (most QSR)',
      time_to_first_dollar: 'months',
      year_1_income: '$50-150K (CFA operator) or $0-60K (most QSR, repaying)',
      year_3_income: '$150-400K (CFA) or $80-200K (most QSR)',
      identity_courage: 'LOW — brand exists',
      financial_courage: 'HIGH to VERY HIGH',
    },
  },
}

/**
 * Get the comparison for a dome node.
 * @param {string} domeId - Dome experience node ID
 * @returns {{ solopreneur: object, operator: object } | null}
 */
export function getFranchiseComparison(domeId) {
  return FRANCHISE_COMPARISONS[domeId] || null
}

/**
 * Get all dome IDs that have franchise comparisons.
 * @returns {string[]}
 */
export function getDomeIdsWithComparison() {
  return Object.keys(FRANCHISE_COMPARISONS)
}
