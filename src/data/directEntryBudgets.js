/**
 * Direct entry startup budgets for experiential careers.
 * Used by Path Economics tool to show "what your degree money buys instead."
 *
 * Prices in USD. All estimates for 2026.
 *
 * Sources:
 *   - Breathwork: breathskills.com, lokayogaschool.com, resident.com, liquidbreathwork.com
 *   - Yoga: brettlarkin.com, heartbeat.chat, hotyogaforlife.com
 *   - Massage: startcosts.com, vagaro.com, thervo.com, findmassagetherapist.net
 *   - Life Coach: tandemcoach.co, delenta.com, lifecoachingcertification.net
 *   - Meditation: thepath.com, meditationmag.com, mindfulnessexercises.com
 *   - Sound Healing: soundmedicineacademy.com, ravensounds.com, darknessretreats.org
 *   - Surf: surf-jobs.com, surfyx.com, startupscost.com
 *   - Hiking/Adventure: nols.edu, wildwork.io, exploroff.com
 *   - Climbing: climbingschoolusa.com, rock-about.com, chockstoneclimbing.com
 *   - Fitness/CrossFit: coachway.io, fitness-jobs.com, gymdesk.com
 *   - Ski/Snowboard: snowtrainers.com, chairliftcareers.com, skigoat.app
 *   - Photography: photographylaunchpad.com, startcosts.com, startupcosthub.com
 *   - Videography: obsbot.com, starterstory.com, influenceflow.io
 *   - Podcast: thepodcastconsultant.com, ausha.co, markstudios.com
 *   - DJ/Music: digitaldjpool.com, djwillgill.com, hyperbits.com, jamzard.com
 *   - Writer: peakfreelance.com, starterstory.com, bizzby.ai
 *   - Retreat: dojobusiness.com, microbiz365.com, entrepreneurs.ng
 *   - Workshop: voltagecontrol.com, mentorcruise.com, facilitator.school
 *   - Event: startcosts.com, businessplanfirm.com, truicbusinessideas.com
 *   - Community Manager: indeed.com, payscale.com, hirekit.co
 *   - Web Dev: scrimba.com, skillscouter.com, spiderdesign.me.uk
 *   - Interior Design: zarla.com, startcosts.com, dojobusiness.com, startpermit.com
 *   - Fashion: dojobusiness.com, llcforge.com, adstronaut.net
 *   - Graphic Design: startcosts.com, dojobusiness.com, businessho.com
 */

export const DIRECT_ENTRY_BUDGETS = {

  // ═══════════════════════════════════════════════════════════════════
  // HEALING / WELLNESS
  // ═══════════════════════════════════════════════════════════════════

  'breathwork-facilitator': {
    title: 'Breathwork Facilitator',
    category: 'healing',
    equipment: [
      { item: 'Bluetooth speaker (JBL Charge or similar)', cost: 150, essential: true },
      { item: 'Yoga mats for group sessions (10)', cost: 300, essential: false },
      { item: 'Eye masks (20 pack)', cost: 40, essential: true },
      { item: 'Blankets for participants (10)', cost: 200, essential: false },
      { item: 'Simple website + booking tool (Calendly/Square)', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 150, essential: true },
    ],
    certifications: [
      { item: 'Breathwork facilitator training (mid-range, e.g. Liquid Breathwork, SOMA)', cost: 2000, duration: '4-8 weeks', required: false, note: 'Not legally required anywhere but adds credibility. Budget programs from $500, premium from $4,500+' },
      { item: 'First aid / CPR certification', cost: 150, duration: '1 day', required: false, note: 'Recommended for insurance and participant safety' },
    ],
    experiences: [
      { item: 'Attend 10+ breathwork sessions as participant (various styles)', cost: 500 },
      { item: 'Attend 1 breathwork retreat', cost: 1500 },
      { item: 'Apprentice with experienced facilitator (5+ sessions)', cost: 0 },
    ],
    months_to_first_gig: 2,
    first_gig_rate: '$50-150/session',
    budget_minimum: 1500,
    budget_comfortable: 5500,
    degree_comparison: {
      field: 'Master in Wellness / Health Science',
      cost: 60000,
      duration_years: 2,
    },
    dome_nodes: ['sub-breathwork-2015', 'exp-spiritual'],
    notes: 'No license required anywhere. One of the lowest-cost wellness careers to start. Many successful facilitators are self-taught through deep personal practice. 9D Breathwork requires proprietary equipment kit ($2,000+) but standard facilitation does not.',
  },

  'yoga-teacher': {
    title: 'Yoga Teacher',
    category: 'healing',
    equipment: [
      { item: 'Personal yoga mat (premium)', cost: 120, essential: true },
      { item: 'Props set (blocks, straps, bolster)', cost: 150, essential: true },
      { item: 'Bluetooth speaker', cost: 100, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 200, essential: true },
      { item: 'Required textbooks (3-5 books)', cost: 200, essential: true },
    ],
    certifications: [
      { item: '200-hour Yoga Teacher Training (RYT-200)', cost: 3000, duration: '3-6 months', required: false, note: 'Not legally required but industry standard. Online $2,500-4,500, in-person US $3,000-8,000, India/Nepal $450-1,350 all-inclusive' },
      { item: 'Yoga Alliance registration (first year)', cost: 115, duration: 'Annual', required: false, note: '$50 application + $65/year. Not legally required but expected by studios' },
      { item: 'First aid / CPR', cost: 100, duration: '1 day', required: false },
    ],
    experiences: [
      { item: 'Regular personal practice (1+ year recommended)', cost: 1200 },
      { item: 'Attend classes across multiple yoga styles', cost: 500 },
      { item: 'Volunteer teaching (community classes, friends)', cost: 0 },
    ],
    months_to_first_gig: 4,
    first_gig_rate: '$25-75/class (studio), $50-100/private',
    budget_minimum: 3000,
    budget_comfortable: 6500,
    degree_comparison: {
      field: 'Bachelor of Kinesiology / Exercise Science',
      cost: 80000,
      duration_years: 4,
    },
    dome_nodes: ['sub-flexibility-1893', 'exp-spiritual', 'sub-breathwork-2015'],
    notes: 'Yoga Alliance RYT-200 is the industry standard but not legally required. India/Nepal trainings are significantly cheaper and often higher quality. Most studios require RYT-200 to teach. Sub-styles (Yin, Vinyasa, Hot) can be added as continuing education ($500-2,000 each).',
  },

  'massage-therapist': {
    title: 'Massage Therapist',
    category: 'healing',
    equipment: [
      { item: 'Portable massage table', cost: 400, essential: true },
      { item: 'Massage oils and lotions (starter kit)', cost: 100, essential: true },
      { item: 'Linens and face cradle covers (10 sets)', cost: 300, essential: true },
      { item: 'Carrying case for table', cost: 80, essential: true },
      { item: 'Hand sanitizer, cleaning supplies', cost: 50, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 300, essential: true },
    ],
    certifications: [
      { item: 'Massage therapy school (500-1,000 hours)', cost: 8000, duration: '6-12 months', required: true, note: 'Required in 46 states + DC. Community college programs $3,000-5,000, private schools $5,000-15,000' },
      { item: 'MBLEx licensing exam', cost: 265, duration: '1 day', required: true, note: 'Massage & Bodywork Licensing Examination' },
      { item: 'State license application', cost: 250, duration: 'Varies', required: true, note: '$100-500 depending on state' },
      { item: 'Continuing education (annual)', cost: 200, duration: '12-24 hours/year', required: true, note: 'Required for license renewal' },
    ],
    experiences: [
      { item: 'Receive 10+ professional massages (study different styles)', cost: 800 },
      { item: 'Practice sessions during school (included in training)', cost: 0 },
    ],
    months_to_first_gig: 8,
    first_gig_rate: '$60-100/session (mobile), $30-50/hour (spa employee)',
    budget_minimum: 8000,
    budget_comfortable: 12000,
    degree_comparison: {
      field: 'Bachelor of Health Science / Pre-Med',
      cost: 100000,
      duration_years: 4,
    },
    dome_nodes: ['sub-bodywork-1960', 'sub-somatic-2010'],
    notes: 'One of the few careers on this list that DOES require formal schooling and licensing in most states. However, it is a certificate program (6-12 months), not a degree. Mobile massage is the cheapest way to start. Some states have lower hour requirements (500 vs 1,000).',
  },

  'life-coach': {
    title: 'Life Coach / Wellness Coach',
    category: 'healing',
    equipment: [
      { item: 'Laptop/computer (if not owned)', cost: 800, essential: true },
      { item: 'Webcam + microphone for video calls', cost: 150, essential: true },
      { item: 'Zoom Pro subscription (annual)', cost: 160, essential: true },
      { item: 'Coaching platform/CRM (e.g. Practice, Paperbell)', cost: 300, essential: false },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 300, essential: true },
    ],
    certifications: [
      { item: 'ICF-accredited coaching program (ACC level)', cost: 4500, duration: '3-6 months', required: false, note: 'ICF ACC requires 60+ training hours. Programs range $3,500-8,000. No degree required by ICF' },
      { item: 'ICF membership (annual)', cost: 270, duration: 'Annual', required: false },
      { item: 'ICF ACC application fee', cost: 175, duration: 'One-time', required: false },
    ],
    experiences: [
      { item: 'Work with your own coach (10+ sessions)', cost: 1500 },
      { item: 'Pro bono coaching (25+ hours for ICF credential)', cost: 0 },
      { item: 'Attend coaching workshops/conferences', cost: 500 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$75-150/session (beginner), $150-300/session (certified)',
    budget_minimum: 2000,
    budget_comfortable: 8000,
    degree_comparison: {
      field: 'Master of Psychology / Counseling',
      cost: 80000,
      duration_years: 2,
    },
    dome_nodes: ['exp-coaching', 'exp-vulnerable-convo', 'exp-attending-workshop'],
    notes: 'Life coaching is completely unregulated. You can legally coach without any certification. ICF credential adds significant credibility and allows higher rates. Budget programs under $500 exist but lack ICF accreditation. The PCC level ($10,000-20,000 total) is where most full-time coaches land.',
  },

  'meditation-teacher': {
    title: 'Meditation Teacher',
    category: 'healing',
    equipment: [
      { item: 'Meditation cushion (zafu + zabuton)', cost: 120, essential: true },
      { item: 'Bluetooth speaker for ambient music', cost: 100, essential: true },
      { item: 'Singing bowl (small, for session opening/closing)', cost: 80, essential: false },
      { item: 'Timer/bell app or physical bell', cost: 30, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 150, essential: true },
    ],
    certifications: [
      { item: 'Meditation teacher training (100-200 hour)', cost: 2500, duration: '2-6 months', required: false, note: 'Programs range $500-8,700. Mid-range quality programs $1,500-3,500. Chopra certification $2,295-2,495' },
      { item: 'Mindfulness certification (MBSR or similar)', cost: 1500, duration: '8 weeks', required: false, note: 'Adds credibility for corporate/clinical settings' },
    ],
    experiences: [
      { item: 'Sustained personal practice (1-2 years)', cost: 0 },
      { item: 'Attend 2+ silent meditation retreats', cost: 2000 },
      { item: 'Study with established teacher', cost: 500 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$30-80/group class, $75-150/private session',
    budget_minimum: 1500,
    budget_comfortable: 5500,
    degree_comparison: {
      field: 'Master of Contemplative Studies / Psychology',
      cost: 70000,
      duration_years: 2,
    },
    dome_nodes: ['sub-breathwork-2015', 'exp-spiritual'],
    notes: 'No license or certification required. Personal practice depth matters more than credentials in this field. Corporate mindfulness is the highest-paying niche ($200-500/session). Apps like Insight Timer let you teach globally for free to build audience.',
  },

  'sound-healer': {
    title: 'Sound Healer',
    category: 'healing',
    equipment: [
      { item: 'Crystal singing bowls starter set (3 bowls + mallets)', cost: 1000, essential: true },
      { item: 'Carrying cases for bowls', cost: 200, essential: true },
      { item: 'Tuning forks (set of 3-5)', cost: 150, essential: false },
      { item: 'Blankets and eye masks for participants', cost: 200, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 200, essential: true },
    ],
    certifications: [
      { item: 'Sound healing certification program', cost: 1200, duration: '2-6 months', required: false, note: 'Programs range $300-4,500. Mid-range quality $450-2,000. No licensing board exists' },
      { item: 'First aid / CPR', cost: 100, duration: '1 day', required: false },
    ],
    experiences: [
      { item: 'Attend 10+ sound baths as participant', cost: 400 },
      { item: 'Attend 1 sound healing retreat', cost: 1500 },
      { item: 'Practice sessions with friends/community', cost: 0 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$50-150/group session, $80-200/private',
    budget_minimum: 2500,
    budget_comfortable: 5500,
    degree_comparison: {
      field: 'Music Therapy degree (Bachelor)',
      cost: 100000,
      duration_years: 4,
    },
    dome_nodes: ['sub-energy-2015', 'exp-spiritual', 'media-1954'],
    notes: 'No government certification or licensing exists. Equipment is the main cost. Crystal bowls are the most popular instrument. Alchemy crystal bowls ($1,000+ each) are premium but not necessary to start. A full gong bath rig costs $4,000-12,000 but is not needed to begin.',
  },

  // ═══════════════════════════════════════════════════════════════════
  // ADVENTURE / OUTDOORS
  // ═══════════════════════════════════════════════════════════════════

  'surf-instructor': {
    title: 'Surf Instructor',
    category: 'adventure',
    equipment: [
      { item: 'Softboard quiver for students (5 boards)', cost: 1500, essential: true },
      { item: 'Personal surfboard', cost: 500, essential: true },
      { item: 'Wetsuits for students (5)', cost: 750, essential: false },
      { item: 'Rash guards / sun protection', cost: 200, essential: true },
      { item: 'First aid kit (waterproof)', cost: 80, essential: true },
      { item: 'Dry bag + transport rack', cost: 200, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 500, essential: true },
    ],
    certifications: [
      { item: 'ISA Level 1 Surf Instructor certification', cost: 800, duration: '5-7 days', required: false, note: 'Cost varies by location: $350-500 in Bali/Portugal, $500-1,200 in US/Australia. Renewed annually' },
      { item: 'Surf lifesaving / water safety certificate', cost: 300, duration: '2-3 days', required: true, note: 'Required for ISA certification and most employers' },
      { item: 'First aid / CPR', cost: 150, duration: '1 day', required: true },
    ],
    experiences: [
      { item: 'Intermediate+ surfing ability (1-3 years personal surfing)', cost: 0 },
      { item: 'Work at surf camp as assistant (1 season)', cost: 0 },
    ],
    months_to_first_gig: 2,
    first_gig_rate: '$25-50/hour (employed), $60-120/lesson (freelance)',
    budget_minimum: 2000,
    budget_comfortable: 5500,
    degree_comparison: {
      field: 'Bachelor of Sport Science / Recreation Management',
      cost: 80000,
      duration_years: 4,
    },
    dome_nodes: ['exp-surfing', 'exp-swimming'],
    notes: 'ISA certification is the global standard but not legally required everywhere. Many surf schools hire based on surfing ability first. Bali and Portugal are cheapest places to get certified. Seasonal work is very common. Equipment can be shared/rented initially.',
  },

  'adventure-guide': {
    title: 'Hiking / Adventure Guide',
    category: 'adventure',
    equipment: [
      { item: 'Quality hiking boots', cost: 200, essential: true },
      { item: 'Backpack (65L for multi-day)', cost: 250, essential: true },
      { item: 'Navigation tools (GPS device + compass)', cost: 300, essential: true },
      { item: 'First aid kit (wilderness-grade)', cost: 150, essential: true },
      { item: 'Communication device (satellite messenger, e.g. Garmin inReach)', cost: 350, essential: true },
      { item: 'Weather-appropriate layering system', cost: 400, essential: true },
      { item: 'Headlamp, water filter, emergency shelter', cost: 150, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual, guide-specific)', cost: 600, essential: true },
    ],
    certifications: [
      { item: 'Wilderness First Responder (NOLS WFR)', cost: 1000, duration: '9-10 days (80 hours)', required: true, note: 'Required by most employers. NOLS $745-1,350 depending on location. Alternative: Survival Med online $349' },
      { item: 'CPR / AED certification', cost: 100, duration: '1 day', required: true },
      { item: 'Leave No Trace Trainer certification', cost: 300, duration: '2 days', required: false, note: 'Adds credibility for eco-tourism guiding' },
    ],
    experiences: [
      { item: 'Extensive personal hiking/backpacking (100+ days)', cost: 2000 },
      { item: 'Volunteer trail maintenance or search & rescue', cost: 0 },
      { item: 'Assistant guide season with outfitter', cost: 0 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$150-300/day (employed), $200-500/day (freelance)',
    budget_minimum: 2500,
    budget_comfortable: 5500,
    degree_comparison: {
      field: 'Bachelor of Outdoor Recreation / Adventure Education',
      cost: 80000,
      duration_years: 4,
    },
    dome_nodes: ['sub-strength-2010', 'sub-outdoor-1907', 'sub-ordeal-2015', 'car-1952'],
    notes: 'WFR certification is the industry standard and required by most guiding companies (REI, NOLS, Outward Bound). No degree required. Many guides start as seasonal employees. Location matters significantly for earning potential. National Park guiding often requires concession permits.',
  },

  'climbing-instructor': {
    title: 'Climbing Instructor',
    category: 'adventure',
    equipment: [
      { item: 'Climbing harness (personal)', cost: 80, essential: true },
      { item: 'Helmet', cost: 70, essential: true },
      { item: 'Belay devices (2-3 for students)', cost: 100, essential: true },
      { item: 'Climbing shoes (personal)', cost: 150, essential: true },
      { item: 'Rope (60m dynamic)', cost: 250, essential: true },
      { item: 'Quickdraws, slings, carabiners set', cost: 400, essential: true },
      { item: 'Anchor-building gear', cost: 200, essential: true },
      { item: 'Student harnesses (5)', cost: 400, essential: false },
      { item: 'Liability insurance (annual)', cost: 500, essential: true },
    ],
    certifications: [
      { item: 'AMGA Single Pitch Instructor (SPI) course', cost: 700, duration: '4 days', required: false, note: 'Industry standard for outdoor instruction' },
      { item: 'AMGA SPI assessment (exam)', cost: 500, duration: '2 days', required: false, note: 'Must pass after completing SPI course' },
      { item: 'Wilderness First Responder (WFR)', cost: 1000, duration: '9-10 days', required: true, note: 'Required by most outdoor guiding employers' },
      { item: 'CPR / AED', cost: 100, duration: '1 day', required: true },
    ],
    experiences: [
      { item: 'Years of personal climbing experience (trad + sport)', cost: 3000 },
      { item: 'Indoor gym instructor experience (many gyms train in-house)', cost: 0 },
    ],
    months_to_first_gig: 4,
    first_gig_rate: '$150-300/day (guiding), $20-30/hour (gym)',
    budget_minimum: 3000,
    budget_comfortable: 6500,
    degree_comparison: {
      field: 'Bachelor of Outdoor Education / Recreation',
      cost: 80000,
      duration_years: 4,
    },
    dome_nodes: ['exp-climbing'],
    notes: 'Indoor gym instruction is the easiest entry point and gyms often provide free in-house training. Outdoor guiding requires AMGA SPI + WFR. AMGA membership included with SPI course for 1 year. Certification valid for 3 years. Many climbing gyms hire based on experience, not formal certs.',
  },

  'fitness-trainer': {
    title: 'Fitness Trainer / CrossFit Coach',
    category: 'adventure',
    equipment: [
      { item: 'Resistance bands set', cost: 50, essential: true },
      { item: 'TRX suspension trainer', cost: 150, essential: false },
      { item: 'Yoga mat', cost: 30, essential: true },
      { item: 'Adjustable dumbbells (if mobile training)', cost: 300, essential: false },
      { item: 'Timer / interval app', cost: 0, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 500, essential: true },
    ],
    certifications: [
      { item: 'NASM-CPT or ACE-CPT certification', cost: 700, duration: '2-4 months self-study', required: false, note: 'NASM $600-2,000 (packages vary), ACE $600-1,750, NFPT $300 exam only. NCCA-accredited cert expected by most gyms' },
      { item: 'CrossFit Level 1 (if CrossFit coaching)', cost: 1150, duration: '2 days', required: false, note: 'Required to coach at CrossFit affiliates. Online option $1,000' },
      { item: 'CPR / AED', cost: 100, duration: '1 day', required: true, note: 'Required by all major certification bodies' },
    ],
    experiences: [
      { item: 'Consistent personal training (1+ year)', cost: 0 },
      { item: 'Shadow experienced trainers (gym floor hours)', cost: 0 },
    ],
    months_to_first_gig: 2,
    first_gig_rate: '$30-60/session (gym floor), $50-100/session (independent)',
    budget_minimum: 1500,
    budget_comfortable: 3500,
    degree_comparison: {
      field: 'Bachelor of Exercise Science / Kinesiology',
      cost: 80000,
      duration_years: 4,
    },
    dome_nodes: ['exp-gym', 'sub-strength-2000', 'sub-endurance-1962'],
    notes: 'No degree required. NCCA-accredited certification (NASM, ACE, NSCA, NFPT) is the industry standard. Most gyms require a CPT cert to hire. CrossFit L1 is separate and only needed for CrossFit boxes. Many trainers start as gym employees (guaranteed clients) before going independent. Revalidation every 2 years ($100-200 + CEUs).',
  },

  'ski-instructor': {
    title: 'Ski / Snowboard Instructor',
    category: 'adventure',
    equipment: [
      { item: 'Skis or snowboard (personal, good condition)', cost: 600, essential: true },
      { item: 'Boots (properly fitted)', cost: 400, essential: true },
      { item: 'Helmet', cost: 100, essential: true },
      { item: 'Goggles', cost: 100, essential: true },
      { item: 'Instructor jacket/uniform (often provided by resort)', cost: 0, essential: true },
      { item: 'Base layers and outerwear', cost: 400, essential: true },
    ],
    certifications: [
      { item: 'PSIA/AASI Level 1 exam', cost: 350, duration: '2 days', required: false, note: 'Exam fee $275-350. Must be employed at a PSIA-member resort to take exams. Many resorts hire then certify' },
      { item: 'PSIA/AASI membership (annual)', cost: 70, duration: 'Annual', required: false },
      { item: 'Full prep course (optional, intensive)', cost: 7900, duration: '4 weeks', required: false, note: 'Programs like SnowTrainers $7,900 for Level 1 intensive. Only needed if you want fast-track preparation' },
    ],
    experiences: [
      { item: 'Strong intermediate-to-advanced skiing/riding ability', cost: 0 },
      { item: 'Season pass or lift tickets for practice', cost: 800 },
    ],
    months_to_first_gig: 1,
    first_gig_rate: '$15-25/hour (resort employee), tips on top',
    budget_minimum: 1500,
    budget_comfortable: 3000,
    degree_comparison: {
      field: 'Bachelor of Sport Management / Recreation',
      cost: 80000,
      duration_years: 4,
    },
    dome_nodes: ['exp-skiing'],
    notes: 'Most resorts hire first and certify after. PSIA Level 1 is the entry standard but many resorts run their own hiring clinics. Seasonal work (Nov-Apr in Northern Hemisphere). Housing is the biggest hidden cost at ski resorts. Level 2 and 3 unlock higher pay ($20-40/hour). International certifications (CSIA, BASI) also recognized.',
  },

  // ═══════════════════════════════════════════════════════════════════
  // CREATIVE / STORY
  // ═══════════════════════════════════════════════════════════════════

  'photographer': {
    title: 'Photographer',
    category: 'creative',
    equipment: [
      { item: 'Camera body (used full-frame mirrorless, e.g. Sony A7III)', cost: 1200, essential: true },
      { item: 'Versatile lens (24-70mm f/2.8 or 50mm f/1.8 prime)', cost: 400, essential: true },
      { item: 'Memory cards (2x 128GB)', cost: 50, essential: true },
      { item: 'Camera bag', cost: 80, essential: true },
      { item: 'Basic lighting kit (speedlight + modifier)', cost: 300, essential: false },
      { item: 'Editing software (Lightroom/Photoshop, annual)', cost: 120, essential: true },
      { item: 'External hard drive for backups (2TB)', cost: 80, essential: true },
      { item: 'Portfolio website (Squarespace/Format)', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 300, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Photography is completely unregulated. Portfolio is everything' },
      { item: 'Online photography course (optional)', cost: 300, duration: '4-8 weeks', required: false, note: 'Platforms like CreativeLive, Skillshare, YouTube are free alternatives' },
    ],
    experiences: [
      { item: 'Personal portfolio building (3-6 months shooting)', cost: 200 },
      { item: 'Second-shoot for established photographer (5+ events)', cost: 0 },
      { item: 'Free/discounted shoots to build portfolio (10+)', cost: 100 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$150-500/session (portraits), $500-1,500/event',
    budget_minimum: 2000,
    budget_comfortable: 4500,
    degree_comparison: {
      field: 'Bachelor of Fine Arts in Photography',
      cost: 120000,
      duration_years: 4,
    },
    dome_nodes: ['media-1826', 'exp-travel'],
    notes: 'No degree, license, or certification required. Portfolio quality is the only thing that matters. Used camera gear is an excellent way to save 40-60%. Natural-light outdoor photography requires the least equipment investment. Second-shooting weddings/events is the best apprenticeship path.',
  },

  'videographer': {
    title: 'Videographer / Content Creator',
    category: 'creative',
    equipment: [
      { item: 'Camera body (mirrorless with 4K, e.g. Sony A6700 or used A7III)', cost: 1200, essential: true },
      { item: 'Versatile lens (kit lens or 24-70mm)', cost: 400, essential: true },
      { item: 'Shotgun microphone (Rode VideoMic)', cost: 150, essential: true },
      { item: 'Wireless lavalier mic (Rode Wireless GO II)', cost: 250, essential: true },
      { item: 'Tripod + small gimbal (DJI RS3 Mini or similar)', cost: 400, essential: true },
      { item: 'Basic LED light panel', cost: 100, essential: false },
      { item: 'Memory cards (2x 256GB)', cost: 80, essential: true },
      { item: 'Editing software (DaVinci Resolve free or Premiere Pro $22/mo)', cost: 0, essential: true },
      { item: 'External SSD for editing (1TB)', cost: 100, essential: true },
      { item: 'Portfolio website', cost: 200, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Completely portfolio-driven career' },
      { item: 'Online filmmaking course (optional)', cost: 300, duration: '4-8 weeks', required: false },
    ],
    experiences: [
      { item: 'Personal project portfolio (3-6 months)', cost: 100 },
      { item: 'Free projects for local businesses (5+)', cost: 50 },
      { item: 'Build YouTube/social presence as practice', cost: 0 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$200-500/video (social content), $500-2,000/project',
    budget_minimum: 2000,
    budget_comfortable: 4500,
    degree_comparison: {
      field: 'Bachelor of Film / Media Production',
      cost: 120000,
      duration_years: 4,
    },
    dome_nodes: ['sub-video-2005', 'media-2018', 'media-1826'],
    notes: 'DaVinci Resolve is free and professional-grade. Smartphones can produce professional content (iPhone 15/16 Pro). Content creator path (YouTube, TikTok) requires near-zero startup cost. Client videography requires better gear but entry is still much cheaper than film school. Audio quality matters more than video quality for perceived professionalism.',
  },

  'podcast-host': {
    title: 'Podcast Host',
    category: 'creative',
    equipment: [
      { item: 'USB microphone (Audio-Technica ATR2100x or Samson Q2U)', cost: 80, essential: true },
      { item: 'Closed-back headphones (Audio-Technica ATH-M20x)', cost: 50, essential: true },
      { item: 'Boom arm / desk stand', cost: 30, essential: true },
      { item: 'Pop filter', cost: 15, essential: true },
      { item: 'Podcast hosting platform (Spotify for Podcasters = free, Buzzsprout $12/mo)', cost: 0, essential: true },
      { item: 'Recording software (Audacity = free, Riverside for remote guests $15/mo)', cost: 0, essential: true },
      { item: 'Basic acoustic treatment (foam panels or blankets)', cost: 50, essential: false },
      { item: 'Podcast artwork (Canva free or designer $50-200)', cost: 50, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'No barrier to entry. Consistency and content quality are everything' },
    ],
    experiences: [
      { item: 'Listen to 50+ episodes of top podcasts in your niche', cost: 0 },
      { item: 'Practice episodes (record and discard 5+)', cost: 0 },
      { item: 'Guest on other podcasts to learn format', cost: 0 },
    ],
    months_to_first_gig: 1,
    first_gig_rate: '$0 initially (advertising revenue comes at 1,000+ downloads/episode)',
    budget_minimum: 200,
    budget_comfortable: 600,
    degree_comparison: {
      field: 'Bachelor of Journalism / Communications',
      cost: 100000,
      duration_years: 4,
    },
    dome_nodes: ['sub-audio-2005', 'exp-vulnerable-convo', 'exp-public-speaking'],
    notes: 'One of the cheapest careers to start. Revenue comes from sponsorships (typically at 1,000+ downloads/episode), audience-funded (Patreon), or as a lead-generation tool for other services. Most podcasts never reach profitability on ad revenue alone. The real value is building authority and audience for other offerings. Video podcasting adds cost but increases discovery on YouTube.',
  },

  'dj-producer': {
    title: 'DJ / Music Producer',
    category: 'creative',
    equipment: [
      { item: 'DJ controller (Pioneer DDJ-FLX4 or similar)', cost: 330, essential: true },
      { item: 'Headphones (Audio-Technica ATH-M50x)', cost: 150, essential: true },
      { item: 'DJ software (rekordbox/Serato Lite = free with controller)', cost: 0, essential: true },
      { item: 'Portable speaker for small gigs (JBL PartyBox)', cost: 350, essential: false },
      { item: 'Audio interface (Focusrite Scarlett Solo, for production)', cost: 130, essential: false },
      { item: 'DAW for music production (Ableton Intro $99 / Logic Pro $200)', cost: 150, essential: false },
      { item: 'MIDI keyboard (25-key)', cost: 100, essential: false },
      { item: 'Studio monitor headphones', cost: 100, essential: false },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Skill and track record are everything. No licensing required' },
      { item: 'Online DJ/production course (optional)', cost: 200, duration: '4-12 weeks', required: false, note: 'YouTube tutorials are free. Courses like Point Blank, Noiselab, Hyperbits for production' },
    ],
    experiences: [
      { item: 'Practice mixing (200+ hours minimum)', cost: 0 },
      { item: 'Play free gigs (house parties, bars, community events)', cost: 0 },
      { item: 'Build SoundCloud/Mixcloud presence', cost: 0 },
      { item: 'Attend club nights and network with promoters', cost: 300 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$100-300/gig (bar/lounge), $200-500/gig (events)',
    budget_minimum: 500,
    budget_comfortable: 1500,
    degree_comparison: {
      field: 'Bachelor of Music Production / Audio Engineering',
      cost: 100000,
      duration_years: 4,
    },
    dome_nodes: ['exp-djing-live', 'media-1954', 'sub-oral-2015'],
    notes: 'DJing and music production are separate skills that overlap. DJing has lower entry cost (controller + laptop). Production requires a DAW and audio interface. Free software (rekordbox, Serato Lite, GarageBand) is genuinely capable. Most DJs start by playing free gigs to build reputation. PA system rental ($100-300/night) avoids the need to buy speakers initially.',
  },

  'writer': {
    title: 'Writer / Journalist',
    category: 'creative',
    equipment: [
      { item: 'Laptop/computer (if not owned)', cost: 800, essential: true },
      { item: 'Writing software (Google Docs = free, Notion = free)', cost: 0, essential: true },
      { item: 'Grammar tool (Grammarly free tier or Pro $12/mo)', cost: 0, essential: true },
      { item: 'Portfolio website (simple, Contently = free, or WordPress)', cost: 100, essential: true },
      { item: 'Note-taking/research tool', cost: 0, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Portfolio and clips are everything. No degree or license required' },
      { item: 'Freelance writing course (optional)', cost: 300, duration: '4-8 weeks', required: false, note: 'Ship30for30, Write of Passage, or similar. Free resources widely available' },
    ],
    experiences: [
      { item: 'Write 5+ spec pieces for portfolio', cost: 0 },
      { item: 'Publish on Medium/Substack (free)', cost: 0 },
      { item: 'Guest post for established publications', cost: 0 },
    ],
    months_to_first_gig: 1,
    first_gig_rate: '$75-200/blog post (beginner), $0.08-0.15/word',
    budget_minimum: 200,
    budget_comfortable: 500,
    degree_comparison: {
      field: 'Bachelor of Journalism / English / Communications',
      cost: 100000,
      duration_years: 4,
    },
    dome_nodes: ['exp-creative-writing', 'sub-written-1999', 'exp-research'],
    notes: 'The lowest-cost career on this list if you already own a computer. No credentials needed. Portfolio of 5+ strong pieces is your resume. Niche specialization (tech, health, finance) commands higher rates faster. Intermediate writers ($0.20-0.50/word) can earn $4,000-8,000/month. Substack newsletters can generate direct income from subscribers.',
  },

  // ═══════════════════════════════════════════════════════════════════
  // FACILITATION / COMMUNITY
  // ═══════════════════════════════════════════════════════════════════

  'retreat-facilitator': {
    title: 'Retreat Facilitator / Organizer',
    category: 'facilitation',
    equipment: [
      { item: 'Bluetooth speaker', cost: 100, essential: true },
      { item: 'Facilitation supplies (markers, flip charts, journals)', cost: 150, essential: true },
      { item: 'Decoration / ambiance items (candles, fabrics)', cost: 200, essential: false },
      { item: 'Simple website + booking/payment system', cost: 300, essential: true },
      { item: 'Email marketing tool (Mailchimp free tier)', cost: 0, essential: true },
      { item: 'Liability insurance (event-specific)', cost: 400, essential: true },
      { item: 'Registration/waiver software', cost: 100, essential: true },
    ],
    certifications: [
      { item: 'Facilitation certification (optional but adds credibility)', cost: 1500, duration: '2-4 months', required: false, note: 'Programs range $800-3,500. Not required. Many successful retreat leaders have no formal cert' },
      { item: 'First aid / CPR', cost: 150, duration: '1 day', required: false, note: 'Recommended for safety and insurance requirements' },
    ],
    experiences: [
      { item: 'Attend 5+ retreats as participant (different styles)', cost: 5000 },
      { item: 'Assist at 2+ retreats as volunteer/helper', cost: 500 },
      { item: 'Run 1 pilot retreat (small group, low cost)', cost: 1000 },
      { item: 'Build network of practitioners (healers, yoga teachers, chefs)', cost: 200 },
    ],
    months_to_first_gig: 4,
    first_gig_rate: '$200-500/person for a weekend retreat (8-15 people)',
    budget_minimum: 3000,
    budget_comfortable: 8000,
    degree_comparison: {
      field: 'Master of Hospitality Management / Event Management',
      cost: 60000,
      duration_years: 2,
    },
    dome_nodes: ['exp-attending-workshop', 'exp-teaching', 'exp-hosting-home', 'exp-spiritual'],
    notes: 'The main cost is venue rental and catering for the first retreat, which you recoup through ticket sales. Start with day retreats ($300 venue cost) before multi-day residential retreats. The lean approach: rent an Airbnb, partner with practitioners, charge attendees. Venue deposits are your biggest cash flow challenge. No credentials required but personal retreat experience is essential.',
  },

  'workshop-facilitator': {
    title: 'Workshop Facilitator',
    category: 'facilitation',
    equipment: [
      { item: 'Presentation tools (portable projector or use venue)', cost: 300, essential: false },
      { item: 'Facilitation kit (sticky notes, markers, timer, flip chart)', cost: 100, essential: true },
      { item: 'Bluetooth speaker (for exercises)', cost: 100, essential: false },
      { item: 'Participant workbooks/handouts (printing)', cost: 50, essential: true },
      { item: 'Simple website + booking', cost: 200, essential: true },
      { item: 'Video conferencing (Zoom Pro for virtual workshops)', cost: 160, essential: true },
      { item: 'Liability insurance (annual)', cost: 300, essential: true },
    ],
    certifications: [
      { item: 'Facilitation certification (e.g. IAF, Voltage Control)', cost: 2000, duration: '2-6 months', required: false, note: 'Programs range $800-10,000. Not required. Experience and results matter more than credentials' },
      { item: 'Specialized methodology cert (Design Thinking, DiSC, etc.)', cost: 1500, duration: '1-4 weeks', required: false, note: 'Adds a specific framework to sell. DiSC, MBTI, Lego Serious Play, etc.' },
    ],
    experiences: [
      { item: 'Attend 10+ workshops/trainings as participant', cost: 2000 },
      { item: 'Facilitate free community workshops (5+)', cost: 0 },
      { item: 'Co-facilitate with experienced facilitator', cost: 0 },
    ],
    months_to_first_gig: 2,
    first_gig_rate: '$500-2,000/half-day workshop, $1,000-5,000/full day (corporate)',
    budget_minimum: 1000,
    budget_comfortable: 4000,
    degree_comparison: {
      field: 'Master of Education / Organizational Development',
      cost: 60000,
      duration_years: 2,
    },
    dome_nodes: ['exp-teaching', 'exp-attending-workshop', 'exp-public-speaking'],
    notes: 'Corporate facilitation is the highest-paying niche ($2,000-10,000/day). No certification required. Building a methodology or framework you own is the key differentiator. Virtual facilitation (Zoom + Miro/MURAL) has expanded the market significantly. Many facilitators start by running free sessions at co-working spaces, meetups, or online communities.',
  },

  'event-producer': {
    title: 'Event Producer',
    category: 'facilitation',
    equipment: [
      { item: 'Laptop with event management software', cost: 0, essential: true },
      { item: 'Event planning software (Eventbrite free tier, or Luma)', cost: 0, essential: true },
      { item: 'Communication tools (Slack, WhatsApp Business)', cost: 0, essential: true },
      { item: 'Walkie-talkies for event day (set of 4)', cost: 100, essential: false },
      { item: 'Simple website + portfolio', cost: 200, essential: true },
      { item: 'General liability insurance (annual)', cost: 500, essential: true },
      { item: 'Event-specific insurance (per event)', cost: 200, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Event planning is unregulated. No license required in any state' },
      { item: 'CMP (Certified Meeting Professional) - optional', cost: 500, duration: '3-6 months study + exam', required: false, note: 'Industry credential for corporate events. Adds credibility but not required' },
    ],
    experiences: [
      { item: 'Volunteer at 5+ events (different types)', cost: 0 },
      { item: 'Plan 3+ free/low-cost community events', cost: 500 },
      { item: 'Build vendor/supplier network', cost: 200 },
    ],
    months_to_first_gig: 2,
    first_gig_rate: '$500-2,000/event (small), 10-20% of event budget (larger)',
    budget_minimum: 1500,
    budget_comfortable: 3500,
    degree_comparison: {
      field: 'Bachelor of Hospitality / Event Management',
      cost: 80000,
      duration_years: 4,
    },
    dome_nodes: ['exp-hosting-home', 'sub-oral-2015', 'exp-teaching'],
    notes: 'No equipment or inventory needed. Primarily a service and coordination business. Start with small community events and build portfolio. Cash flow management is the biggest challenge (vendor deposits before client payment). Silent disco events, pop-up dinners, and experiential events are growing niches with high margins.',
  },

  'community-manager': {
    title: 'Community Manager',
    category: 'facilitation',
    equipment: [
      { item: 'Laptop/computer (if not owned)', cost: 800, essential: true },
      { item: 'Community platform (Discord free, Circle $89/mo, Slack free)', cost: 0, essential: true },
      { item: 'Social media management tool (Buffer free tier)', cost: 0, essential: true },
      { item: 'Canva (free tier) for content creation', cost: 0, essential: true },
      { item: 'Video conferencing (Zoom free tier)', cost: 0, essential: true },
      { item: 'Portfolio/case study website', cost: 100, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Skills-based role. Portfolio and demonstrated community growth matter most' },
      { item: 'CMX community management course (optional)', cost: 500, duration: '4-8 weeks', required: false, note: 'Industry-recognized community management training' },
    ],
    experiences: [
      { item: 'Build/manage a free community (Discord, Reddit, Facebook Group)', cost: 0 },
      { item: 'Volunteer moderating online communities', cost: 0 },
      { item: 'Document community metrics and growth for portfolio', cost: 0 },
    ],
    months_to_first_gig: 2,
    first_gig_rate: '$40,000-55,000/year (junior full-time), $25-50/hour (freelance)',
    budget_minimum: 200,
    budget_comfortable: 800,
    degree_comparison: {
      field: 'Bachelor of Communications / Marketing',
      cost: 100000,
      duration_years: 4,
    },
    dome_nodes: ['sub-digital-2015', 'sub-coaching-1937', 'exp-drinks-friends'],
    notes: 'One of the most accessible remote careers. No degree required. AI tool proficiency (ChatGPT, content tools) is now a baseline skill. The best proof of competence is a community you have actually built or grown. Freelance rates range $50-150/hour for specialized community managers. Most community manager roles are remote.',
  },

  // ═══════════════════════════════════════════════════════════════════
  // DESIGN / TECH
  // ═══════════════════════════════════════════════════════════════════

  'web-developer': {
    title: 'Web Developer (Self-Taught)',
    category: 'tech',
    equipment: [
      { item: 'Laptop/computer suitable for development (if not owned)', cost: 1000, essential: true },
      { item: 'Second monitor (productivity boost)', cost: 200, essential: false },
      { item: 'Code editor (VS Code = free)', cost: 0, essential: true },
      { item: 'Domain + hosting for portfolio (annual)', cost: 50, essential: true },
      { item: 'GitHub Pro (free for students, $4/mo otherwise)', cost: 0, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Portfolio and GitHub profile are your resume. No license or cert needed' },
      { item: 'Self-study resources (The Odin Project, freeCodeCamp = free)', cost: 0, duration: '6-18 months', required: false, note: 'Completely free, comprehensive curricula' },
      { item: 'Coding bootcamp (optional, for structure)', cost: 12000, duration: '3-6 months', required: false, note: 'Range $7,000-20,000. Only worthwhile if you need accountability and job placement support' },
      { item: 'Paid course subscription (Scrimba, Udemy, etc.)', cost: 200, duration: 'Self-paced', required: false, note: 'AI tools ($10-20/mo) now accelerate learning significantly' },
    ],
    experiences: [
      { item: 'Build 5+ portfolio projects (personal, open-source contributions)', cost: 0 },
      { item: 'Freelance projects for friends/local businesses', cost: 0 },
      { item: 'Contribute to open source (GitHub visibility)', cost: 0 },
    ],
    months_to_first_gig: 6,
    first_gig_rate: '$500-2,000/website (freelance), $50,000-70,000/year (junior full-time)',
    budget_minimum: 300,
    budget_comfortable: 1500,
    degree_comparison: {
      field: 'Bachelor of Computer Science',
      cost: 120000,
      duration_years: 4,
    },
    dome_nodes: ['exp-coding', 'exp-learning-tech'],
    notes: 'Highest earning potential on this list relative to startup cost. Self-taught path is $0-600 versus $120K for a CS degree. AI tools (Cursor, Claude, GitHub Copilot) have dramatically accelerated the learning curve. Bootcamps average $12K and have mixed outcomes. The Odin Project and freeCodeCamp are genuinely free and comprehensive. Portfolio projects matter infinitely more than credentials.',
  },

  'interior-designer': {
    title: 'Interior Designer',
    category: 'tech',
    equipment: [
      { item: 'Design software (SketchUp Free or Canva, paid: AutoCAD $230/mo)', cost: 300, essential: true },
      { item: 'Measuring tools (laser measure, tape measure)', cost: 80, essential: true },
      { item: 'Sample materials library (fabric swatches, paint chips)', cost: 200, essential: true },
      { item: 'Camera/phone for site documentation', cost: 0, essential: true },
      { item: 'Portfolio website', cost: 200, essential: true },
      { item: 'Liability insurance (annual)', cost: 500, essential: true },
      { item: 'Business cards and presentation materials', cost: 100, essential: true },
    ],
    certifications: [
      { item: 'No required certification for residential design (most states)', cost: 0, duration: 'N/A', required: false, note: 'Most states do not require any credential for residential interior design' },
      { item: 'NCIDQ exam (for commercial/title protection, some states)', cost: 700, duration: '3 exam sections', required: false, note: 'Only required in some states (FL, NV) for commercial work or to use "interior designer" title. Fees $465-935' },
      { item: 'Online interior design course (optional)', cost: 500, duration: '3-6 months', required: false, note: 'Platforms like Domestika, Coursera, or specialized programs. Not required but builds skills' },
    ],
    experiences: [
      { item: 'Design your own space + friends/family spaces as portfolio', cost: 500 },
      { item: 'Photograph before/after transformations', cost: 0 },
      { item: 'Build social media presence (Instagram/Pinterest)', cost: 0 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$500-2,000/room (consultation + design plan)',
    budget_minimum: 1500,
    budget_comfortable: 3500,
    degree_comparison: {
      field: 'Bachelor of Interior Design',
      cost: 100000,
      duration_years: 4,
    },
    dome_nodes: ['exp-interior-design', 'exp-making'],
    notes: 'Residential design requires no degree or certification in most states. Commercial interior design may require NCIDQ certification depending on state. Digital-first approach (3D renders, mood boards) can launch for under $1,000. AI tools (AI room planners, rendering software) are reducing the technical barrier significantly. Build a strong Instagram/Pinterest presence as free marketing.',
  },

  'fashion-designer': {
    title: 'Fashion Designer',
    category: 'tech',
    equipment: [
      { item: 'Sewing machine (reliable home model)', cost: 400, essential: false },
      { item: 'Basic sewing supplies (thread, needles, scissors, pins)', cost: 100, essential: false },
      { item: 'Dress form / mannequin', cost: 150, essential: false },
      { item: 'Fabric for first collection (small run)', cost: 500, essential: true },
      { item: 'Design software (free: Canva, paid: CLO3D, Adobe Illustrator)', cost: 200, essential: false },
      { item: 'E-commerce website (Shopify $39/mo or Etsy)', cost: 300, essential: true },
      { item: 'Product photography setup', cost: 200, essential: true },
      { item: 'Packaging and labels (first batch)', cost: 200, essential: true },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'No degree or certification required. Fashion school credential does not predict success' },
      { item: 'Online fashion design course (optional)', cost: 300, duration: '4-12 weeks', required: false, note: 'Skillshare, Domestika, or Parsons online courses' },
    ],
    experiences: [
      { item: 'Develop and test first mini-collection (5-10 pieces)', cost: 500 },
      { item: 'Attend local markets/pop-ups to test demand', cost: 200 },
      { item: 'Build Instagram/TikTok following around your designs', cost: 0 },
    ],
    months_to_first_gig: 4,
    first_gig_rate: '$30-100/piece (custom), $20-80/piece (small batch retail)',
    budget_minimum: 2000,
    budget_comfortable: 5000,
    degree_comparison: {
      field: 'Bachelor of Fashion Design (e.g. Parsons, FIT)',
      cost: 160000,
      duration_years: 4,
    },
    dome_nodes: ['exp-fashion-design', 'exp-choosing-style', 'exp-sewing'],
    notes: 'Three paths: (1) Print-on-demand ($500-2,000, lowest risk), (2) Custom/made-to-order ($2,000-5,000), (3) Cut-and-sew manufacturing ($10,000-30,000+). You can outsource technical design ($500-2,000/style) if you lack sewing skills. Instagram and TikTok are the primary marketing channels. Local markets are the best validation before scaling. Freelance technical designers charge $30-100/hour.',
  },

  'graphic-designer': {
    title: 'Graphic Designer',
    category: 'tech',
    equipment: [
      { item: 'Computer suitable for design work (Mac/PC)', cost: 1500, essential: true },
      { item: 'Design software (Adobe Creative Cloud $55/mo or Figma free tier)', cost: 660, essential: true },
      { item: 'Drawing tablet (Wacom Intuos)', cost: 80, essential: false },
      { item: 'Premium fonts and stock assets subscription', cost: 200, essential: false },
      { item: 'Portfolio website (Behance free, or custom)', cost: 100, essential: true },
      { item: 'Color-calibrated monitor (or calibration tool)', cost: 200, essential: false },
    ],
    certifications: [
      { item: 'No required certifications', cost: 0, duration: 'N/A', required: false, note: 'Portfolio quality is everything. No degree or license required' },
      { item: 'Online design course (optional)', cost: 300, duration: '4-12 weeks', required: false, note: 'Google UX Design Certificate ($39/mo), Coursera Graphic Design specialization, Domestika, Skillshare' },
    ],
    experiences: [
      { item: 'Build portfolio (10+ projects, real or spec)', cost: 0 },
      { item: 'Freelance projects for friends/local businesses', cost: 0 },
      { item: 'Daily design challenges (36 Days of Type, Dribbble)', cost: 0 },
    ],
    months_to_first_gig: 3,
    first_gig_rate: '$200-500/project (logo), $20-45/hour (freelance entry)',
    budget_minimum: 1000,
    budget_comfortable: 3000,
    degree_comparison: {
      field: 'Bachelor of Graphic Design / Visual Communication',
      cost: 120000,
      duration_years: 4,
    },
    dome_nodes: ['exp-graphic-design', 'exp-coding'],
    notes: 'Figma (free) and Canva (free) have significantly lowered the entry barrier. Adobe CC is the industry standard but alternatives exist (Affinity Suite one-time $170). AI tools (Midjourney, Adobe Firefly) are changing the landscape but design thinking and client communication remain human skills. Behance and Dribbble are free portfolio platforms. Niching (branding, UI/UX, packaging) commands higher rates faster.',
  },
}

/**
 * Helper: Get all careers in a category.
 * @param {'healing'|'adventure'|'creative'|'facilitation'|'tech'} category
 * @returns {Array<[string, object]>} Array of [slug, career] pairs
 */
export function getCareersByCategory(category) {
  return Object.entries(DIRECT_ENTRY_BUDGETS).filter(([, c]) => c.category === category)
}

/**
 * Helper: Get total equipment cost for a career (essential only or all).
 * @param {string} slug - Career slug (e.g. 'breathwork-facilitator')
 * @param {boolean} essentialOnly - If true, only count essential items
 * @returns {number} Total cost in USD
 */
export function getEquipmentCost(slug, essentialOnly = false) {
  const career = DIRECT_ENTRY_BUDGETS[slug]
  if (!career) return 0
  return career.equipment
    .filter(item => !essentialOnly || item.essential)
    .reduce((sum, item) => sum + item.cost, 0)
}

/**
 * Helper: Get total certification cost for a career.
 * @param {string} slug - Career slug
 * @param {boolean} requiredOnly - If true, only count required certs
 * @returns {number} Total cost in USD
 */
export function getCertificationCost(slug, requiredOnly = false) {
  const career = DIRECT_ENTRY_BUDGETS[slug]
  if (!career) return 0
  return career.certifications
    .filter(cert => !requiredOnly || cert.required)
    .reduce((sum, cert) => sum + cert.cost, 0)
}

/**
 * Helper: Get the degree savings for a career (degree cost - comfortable budget).
 * @param {string} slug - Career slug
 * @returns {{ savings: number, degreeCost: number, directCost: number, ratio: string }}
 */
export function getDegreeSavings(slug) {
  const career = DIRECT_ENTRY_BUDGETS[slug]
  if (!career) return null
  const savings = career.degree_comparison.cost - career.budget_comfortable
  return {
    savings,
    degreeCost: career.degree_comparison.cost,
    directCost: career.budget_comfortable,
    ratio: `${Math.round(career.degree_comparison.cost / career.budget_comfortable)}x`,
  }
}

/**
 * Helper: Get careers sorted by minimum budget (cheapest first).
 * @returns {Array<[string, object]>}
 */
export function getCareersByBudget() {
  return Object.entries(DIRECT_ENTRY_BUDGETS).sort(
    ([, a], [, b]) => a.budget_minimum - b.budget_minimum
  )
}

/**
 * Helper: Find careers linked to specific dome nodes.
 * @param {string[]} nodeIds - Array of dome node IDs from user's profile
 * @returns {Array<[string, object]>} Matching careers, sorted by overlap count (desc)
 */
export function getCareersByDomeNodes(nodeIds) {
  const nodeSet = new Set(nodeIds)
  return Object.entries(DIRECT_ENTRY_BUDGETS)
    .map(([slug, career]) => {
      const overlap = career.dome_nodes.filter(n => nodeSet.has(n)).length
      return [slug, career, overlap]
    })
    .filter(([, , overlap]) => overlap > 0)
    .sort((a, b) => b[2] - a[2])
    .map(([slug, career]) => [slug, career])
}
