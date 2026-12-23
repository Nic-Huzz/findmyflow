/**
 * Rung Playbooks — actionable progression advice per career per rung transition.
 * Extracted from top educators at Rung 4-6 (Dec 2026).
 *
 * 44 careers covered across all 5 ladder types:
 * - 18 service careers (web dev, copywriter, designer, etc.)
 * - 7 experience careers (yoga, PT, dance, massage, retreat, sports, animal)
 * - 4 event careers (event producer, DJ, travel guide, chef/caterer)
 * - 2 new careers (permaculture-farmer, ecommerce-maker)
 * - 13 creator careers (shared playbook) + 1 childcare-provider (no playbook)
 *
 * Each playbook has transitions with:
 *   - rung_from / rung_to (maps to careerLadders.js rung IDs)
 *   - actions (3-8 specific steps)
 *   - time_estimate
 *   - common_mistakes
 *   - acquisition (how to find clients/audience at that stage)
 *
 * Service ladder rungs: employed → freelance_project → retainer → productized → content → digital_product → agency
 * Experience ladder rungs: employed → per_session → coaching_package → group_program → content → membership → certification
 * Creator ladder rungs: content → digital_product → coaching_package → membership → certification
 */

import webDev from './freelance-web-developer.json'
import copywriter from './freelance-copywriter.json'
import smm from './social-media-manager.json'
import videoEditor from './video-editor.json'
import bookkeeper from './virtual-bookkeeper.json'
import designer from './graphic-designer.json'
import automation from './automation-consultant.json'
import financialAnalyst from './financial-analyst.json'
import uxUi from './ux-ui-designer.json'
import onlineTutor from './online-tutor.json'
import marketResearch from './market-research-analyst.json'
import contentCreator from './general-content-creator.json'
import contentStrategist from './content-strategist.json'
import dataAnalyst from './data-analyst.json'
import gameDesigner from './game-designer.json'

// Experience ladder careers
import yogaInstructor from './yoga-instructor.json'
import personalTrainer from './personal-trainer.json'
import danceInstructor from './dance-instructor.json'
import massageTherapist from './massage-therapist.json'
import retreatFacilitator from './retreat-facilitator.json'
import sportsCoach from './sports-coach.json'
import animalTrainer from './animal-trainer.json'

// Event ladder careers
import eventProducer from './event-producer.json'
import dj from './dj.json'
import travelGuide from './travel-guide.json'
import chefCaterer from './chef-caterer.json'

// Remaining service ladder careers
import photographer from './photographer.json'
import interiorDesigner from './interior-designer.json'
import carpenterBuilder from './carpenter-builder.json'
import talkTherapist from './talk-therapist.json'
import clinicalPsychologist from './clinical-psychologist.json'
import permacultureFarmer from './permaculture-farmer.json'
import ecommerceMaker from './ecommerce-maker.json'

// Operator ladder careers
import franchiseOperator from './franchise-operator.json'

// All 13 creator careers share the same creator ladder playbook
const CREATOR_CAREER_IDS = [
  'general-content-creator',
  'sleep-content-creator',
  'film-movie-content-creator',
  'food-nutrition-content-creator',
  'dating-advice-content-creator',
  'book-literary-content-creator',
  'sports-commentary-creator',
  'nature-wellness-content-creator',
  'travel-nomad-content-creator',
  'family-parenting-content-creator',
  'social-skills-content-creator',
  'self-published-author',
  'music-producer',
]

const PLAYBOOKS = {
  'freelance-web-developer': webDev,
  'freelance-copywriter': copywriter,
  'social-media-manager': smm,
  'video-editor': videoEditor,
  'virtual-bookkeeper': bookkeeper,
  'graphic-designer': designer,
  'automation-consultant': automation,
  'financial-analyst': financialAnalyst,
  'ux-ui-designer': uxUi,
  'online-tutor': onlineTutor,
  'market-research-analyst': marketResearch,
  'content-strategist': contentStrategist,
  'data-analyst': dataAnalyst,
  'game-designer': gameDesigner,
  // Experience ladder
  'yoga-instructor': yogaInstructor,
  'personal-trainer': personalTrainer,
  'dance-instructor': danceInstructor,
  'massage-therapist': massageTherapist,
  'retreat-facilitator': retreatFacilitator,
  'sports-coach': sportsCoach,
  'animal-trainer': animalTrainer,
  // Event ladder
  'event-producer': eventProducer,
  'dj': dj,
  'travel-guide': travelGuide,
  'chef-caterer': chefCaterer,
  // Remaining service
  'photographer': photographer,
  'interior-designer': interiorDesigner,
  'carpenter-builder': carpenterBuilder,
  'talk-therapist': talkTherapist,
  'clinical-psychologist': clinicalPsychologist,
  'permaculture-farmer': permacultureFarmer,
  'ecommerce-maker': ecommerceMaker,
  // Operator ladder
  'franchise-operator': franchiseOperator,
  // All creator careers share the same playbook
  ...Object.fromEntries(CREATOR_CAREER_IDS.map(id => [id, contentCreator])),
}

/**
 * Get the rung playbook for a career.
 * @param {string} careerId - Career ID from career_paths.json
 * @returns {object|null} The full playbook, or null if not yet extracted
 */
export function getPlaybook(careerId) {
  return PLAYBOOKS[careerId] || null
}

/**
 * Get a specific rung transition's advice for a career.
 * @param {string} careerId
 * @param {string} transition - e.g. '0_to_1', '1_to_2'
 * @returns {object|null} { rung_from, rung_to, actions, time_estimate, common_mistakes, acquisition }
 */
export function getTransition(careerId, transition) {
  const playbook = PLAYBOOKS[careerId]
  if (!playbook) return null
  return playbook.rung_transitions?.[transition] || null
}

/**
 * Check if a career has an extracted playbook.
 * @param {string} careerId
 * @returns {boolean}
 */
export function hasPlaybook(careerId) {
  return careerId in PLAYBOOKS
}

/** All career IDs that have playbooks */
export const PLAYBOOK_CAREER_IDS = Object.keys(PLAYBOOKS)

export default PLAYBOOKS
