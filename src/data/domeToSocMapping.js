/**
 * domeToSocMapping.js
 *
 * Maps dome experience node IDs (from EXPERIENCE_ACTIVITIES in voiceStems.js)
 * to relevant O*NET SOC occupation codes.
 *
 * Each experience maps to 0-5 SOC codes representing careers someone could
 * pursue if they love that experience.
 *
 * Career vectors:
 *   do    = do it yourself (performer, practitioner)
 *   guide = teach / coach / facilitate others doing it
 *   build = build a business around it
 *
 * Sources:
 *   - occupationEducation.json (992 O*NET occupations with SOC codes)
 *   - independentEarningsData.json (onetProxy mappings for experiential roles)
 *   - roleExperienceFingerprints.json (10 roles mapped to dome nodes with SOC)
 *   - experienceIndustryMap.json (example roles per experience)
 *
 * Generated: 2026-12-05
 */

export const DOME_TO_SOC = {

  // ══════════════════════════════════════════════════════════════════
  // Movement (20)
  // ══════════════════════════════════════════════════════════════════

  'exp-surfing': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Surf instructor' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Surf school staff' },
    { soc: '27-2021.00', title: 'Athletes and Sports Competitors', vector: 'do', note: 'Professional surfer' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Surf school owner' },
  ],

  'exp-climbing': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Climbing instructor' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Climbing gym staff / route setter' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Climbing gym owner' },
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Mountain guide' },
  ],

  'exp-swimming': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Swim instructor' },
    { soc: '33-9092.00', title: 'Lifeguards, Ski Patrol, and Other Recreational Protective Service Workers', vector: 'do', note: 'Lifeguard / ocean safety' },
    { soc: '27-2022.00', title: 'Coaches and Scouts', vector: 'guide', note: 'Swim coach' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Swim school owner' },
  ],

  'exp-cycling': [
    { soc: '27-2021.00', title: 'Athletes and Sports Competitors', vector: 'do', note: 'Professional cyclist' },
    { soc: '27-2022.00', title: 'Coaches and Scouts', vector: 'guide', note: 'Cycling coach' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Spin class instructor' },
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'build', note: 'Cycling tour operator' },
  ],

  'exp-skiing': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Ski / snowboard instructor' },
    { soc: '33-9092.00', title: 'Lifeguards, Ski Patrol, and Other Recreational Protective Service Workers', vector: 'do', note: 'Ski patrol' },
    { soc: '27-2021.00', title: 'Athletes and Sports Competitors', vector: 'do', note: 'Professional skier' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Ski resort management' },
  ],

  'exp-fishing': [
    { soc: '45-3031.00', title: 'Fishing and Hunting Workers', vector: 'do', note: 'Commercial / charter fisher' },
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Fishing guide' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Fishing instructor' },
  ],

  'exp-horse-riding': [
    { soc: '39-2011.00', title: 'Animal Trainers', vector: 'do', note: 'Horse trainer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Riding instructor' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Riding school / stable owner' },
  ],

  'exp-club-dancing': [
    { soc: '27-2032.00', title: 'Choreographers', vector: 'do', note: 'Choreographer / professional dancer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Dance instructor' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Dance event producer' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Dance studio owner' },
  ],

  'exp-gym': [
    { soc: '39-9031.00', title: 'Exercise Trainers and Group Fitness Instructors', vector: 'guide', note: 'Personal trainer / group instructor' },
    { soc: '11-9179.01', title: 'Fitness and Wellness Coordinators', vector: 'build', note: 'Gym manager / wellness coordinator' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Gym owner' },
  ],

  'exp-walking': [
    { soc: '39-7011.00', title: 'Tour Guides and Escorts', vector: 'guide', note: 'Walking tour guide' },
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Hiking guide' },
  ],

  'sub-endurance-1962': [
    { soc: '27-2022.00', title: 'Coaches and Scouts', vector: 'guide', note: 'Running coach' },
    { soc: '27-2021.00', title: 'Athletes and Sports Competitors', vector: 'do', note: 'Professional runner' },
    { soc: '39-9031.00', title: 'Exercise Trainers and Group Fitness Instructors', vector: 'guide', note: 'Running group leader' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Race organiser' },
  ],

  'sub-strength-2000': [
    { soc: '39-9031.00', title: 'Exercise Trainers and Group Fitness Instructors', vector: 'guide', note: 'CrossFit / HIIT coach' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Box / studio owner' },
    { soc: '11-9179.01', title: 'Fitness and Wellness Coordinators', vector: 'build', note: 'Fitness program director' },
  ],

  'sub-strength-2010': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Hiking / nature guide' },
    { soc: '39-7011.00', title: 'Tour Guides and Escorts', vector: 'guide', note: 'Eco-tour guide' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Park ranger / outdoor recreation staff' },
  ],

  'sub-flexibility-1893': [
    { soc: '39-9031.00', title: 'Exercise Trainers and Group Fitness Instructors', vector: 'guide', note: 'Yoga teacher' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Yoga teacher trainer (RYT)' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Yoga studio owner' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Retreat yoga facilitator' },
  ],

  'sub-flexibility-1920': [
    { soc: '39-9031.00', title: 'Exercise Trainers and Group Fitness Instructors', vector: 'guide', note: 'Pilates / barre / spin instructor' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Boutique studio owner' },
    { soc: '11-9179.01', title: 'Fitness and Wellness Coordinators', vector: 'build', note: 'Wellness program manager' },
  ],

  'sub-temperature-2018': [
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Cold exposure facilitator' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Wim Hof Method instructor' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Plunge studio owner' },
  ],

  'sub-outdoor-1907': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Wilderness guide' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Outdoor educator / camp director' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Bushcraft instructor' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Adventure camp operator' },
  ],

  'sub-martial-1900': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Martial arts instructor' },
    { soc: '27-2021.00', title: 'Athletes and Sports Competitors', vector: 'do', note: 'MMA fighter / competitor' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Dojo / gym owner' },
    { soc: '27-2022.00', title: 'Coaches and Scouts', vector: 'guide', note: 'Combat sports coach' },
  ],

  'sub-taichi-2000': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Tai chi / qigong instructor' },
    { soc: '39-9031.00', title: 'Exercise Trainers and Group Fitness Instructors', vector: 'guide', note: 'Mind-body movement teacher' },
    { soc: '11-9179.01', title: 'Fitness and Wellness Coordinators', vector: 'build', note: 'Wellness center program lead' },
  ],

  'car-1886': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Road trip / driving tour guide' },
    { soc: '39-7011.00', title: 'Tour Guides and Escorts', vector: 'guide', note: 'Scenic tour operator' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Nourishment (4)
  // ══════════════════════════════════════════════════════════════════

  'exp-gardening': [
    { soc: '11-9013.00', title: 'Farmers, Ranchers, and Other Agricultural Managers', vector: 'build', note: 'Small farm / market garden owner' },
    { soc: '37-3011.00', title: 'Landscaping and Groundskeeping Workers', vector: 'do', note: 'Gardener / landscaper' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Gardening workshop facilitator' },
  ],

  'exp-farmers-market': [
    { soc: '11-9013.00', title: 'Farmers, Ranchers, and Other Agricultural Managers', vector: 'build', note: 'Market farmer / vendor' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Farmers market organiser' },
  ],

  'exp-new-cuisine': [],  // Purely personal: exploring food you eat

  'exp-baking': [
    { soc: '35-1011.00', title: 'Chefs and Head Cooks', vector: 'do', note: 'Chef / private cook' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Cooking class instructor' },
    { soc: '35-2014.00', title: 'Cooks, Restaurant', vector: 'do', note: 'Restaurant cook' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Supper club / pop-up host' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Status (5)
  // ══════════════════════════════════════════════════════════════════

  'exp-choosing-style': [
    { soc: '27-1022.00', title: 'Fashion Designers', vector: 'do', note: 'Personal stylist / image consultant' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Style coaching / personal branding educator' },
  ],

  'exp-tattoo': [
    { soc: '27-1012.00', title: 'Craft Artists', vector: 'do', note: 'Tattoo artist' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Tattoo apprenticeship mentor' },
  ],

  'exp-fashion-design': [
    { soc: '27-1022.00', title: 'Fashion Designers', vector: 'do', note: 'Fashion designer' },
    { soc: '27-1024.00', title: 'Graphic Designers', vector: 'do', note: 'Brand / product designer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Fashion design teacher' },
  ],

  'exp-sewing': [
    { soc: '51-6052.00', title: 'Tailors, Dressmakers, and Custom Sewers', vector: 'do', note: 'Tailor / dressmaker' },
    { soc: '27-1022.00', title: 'Fashion Designers', vector: 'do', note: 'Fashion designer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Sewing class instructor' },
  ],

  'exp-quilting': [
    { soc: '27-1012.00', title: 'Craft Artists', vector: 'do', note: 'Textile / quilting artist' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Quilting workshop host' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Bonds (10)
  // ══════════════════════════════════════════════════════════════════

  'exp-volunteering': [
    { soc: '11-9151.00', title: 'Social and Community Service Managers', vector: 'build', note: 'Nonprofit director / volunteer coordinator' },
    { soc: '21-1099.00', title: 'Community and Social Service Specialists, All Other', vector: 'do', note: 'Community service worker' },
    { soc: '13-1131.00', title: 'Fundraisers', vector: 'do', note: 'Fundraiser for causes' },
  ],

  'exp-pets': [
    { soc: '39-2011.00', title: 'Animal Trainers', vector: 'do', note: 'Dog trainer / animal behaviorist' },
    { soc: '39-2021.00', title: 'Animal Caretakers', vector: 'do', note: 'Pet sitter / dog walker / groomer' },
    { soc: '29-1131.00', title: 'Veterinarians', vector: 'do', note: 'Veterinarian (hard gate)' },
  ],

  'exp-drinks-friends': [],  // Purely personal: hanging out with friends

  'exp-vulnerable-convo': [
    { soc: '21-1014.00', title: 'Mental Health Counselors', vector: 'do', note: 'Counselor / therapist' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Vulnerability / connection workshop facilitator' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Circle facilitator / mens group leader' },
  ],

  'exp-caring-kids': [
    { soc: '39-9011.00', title: 'Childcare Workers', vector: 'do', note: 'Nanny / childcare worker' },
    { soc: '25-2011.00', title: 'Preschool Teachers, Except Special Education', vector: 'guide', note: 'Preschool teacher' },
    { soc: '11-9031.00', title: 'Education and Childcare Administrators, Preschool and Daycare', vector: 'build', note: 'Daycare / childcare center owner' },
  ],

  'exp-family-time': [],  // Purely personal: family outings

  'intimacy-2012': [
    { soc: '21-1014.00', title: 'Mental Health Counselors', vector: 'guide', note: 'Relationship counselor / dating coach' },
    { soc: '21-1013.00', title: 'Marriage and Family Therapists', vector: 'guide', note: 'Marriage / family therapist' },
  ],

  'sub-digital-2015': [
    { soc: '15-1254.00', title: 'Web Developers', vector: 'build', note: 'Community platform builder' },
    { soc: '11-9151.00', title: 'Social and Community Service Managers', vector: 'build', note: 'Online community manager' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Community-building educator' },
  ],

  'sub-coaching-1937': [
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Meetup / social group organiser' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Mastermind / group facilitator' },
    { soc: '11-9151.00', title: 'Social and Community Service Managers', vector: 'build', note: 'Community leader' },
  ],

  'sub-ordeal-2015': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Expedition / adventure guide' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Outdoor challenge facilitator' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Adventure retreat operator' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Shelter (6)
  // ══════════════════════════════════════════════════════════════════

  'exp-making': [
    { soc: '27-1012.00', title: 'Craft Artists', vector: 'do', note: 'Artisan / maker' },
    { soc: '51-7011.00', title: 'Cabinetmakers and Bench Carpenters', vector: 'do', note: 'Woodworker / furniture maker' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Maker workshop host' },
  ],

  'exp-hosting-home': [
    { soc: '11-9141.00', title: 'Property, Real Estate, and Community Association Managers', vector: 'build', note: 'Airbnb / short-term rental host' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Home event / supper club host' },
  ],

  'exp-interior-design': [
    { soc: '27-1025.00', title: 'Interior Designers', vector: 'do', note: 'Interior designer' },
    { soc: '27-1027.00', title: 'Set and Exhibit Designers', vector: 'do', note: 'Set / spatial designer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Interior design course creator' },
  ],

  'sub-alt-2011': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Van life / nomad trip guide' },
    { soc: '47-2031.00', title: 'Carpenters', vector: 'do', note: 'Van conversion builder' },
    { soc: '27-3043.00', title: 'Writers and Authors', vector: 'build', note: 'Van life content creator / author' },
  ],

  'sub-proptech-2020': [
    { soc: '47-2031.00', title: 'Carpenters', vector: 'do', note: 'Carpenter / renovator' },
    { soc: '11-9021.00', title: 'Construction Managers', vector: 'build', note: 'Renovation project manager' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'DIY renovation educator' },
  ],

  'sub-communal-2017': [
    { soc: '11-9141.00', title: 'Property, Real Estate, and Community Association Managers', vector: 'build', note: 'Co-living founder / property manager' },
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Expat relocation guide' },
    { soc: '11-9151.00', title: 'Social and Community Service Managers', vector: 'build', note: 'Remote work retreat / community builder' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Story (21)
  // ══════════════════════════════════════════════════════════════════

  'exp-attending-workshop': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Workshop facilitator' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Workshop event producer' },
  ],

  'exp-public-speaking': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Public speaking coach' },
    { soc: '27-3011.00', title: 'Broadcast Announcers and Radio Disc Jockeys', vector: 'do', note: 'Keynote speaker / MC' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Conference organiser' },
  ],

  'exp-selling': [
    { soc: '41-3091.00', title: 'Sales Representatives of Services, Except Advertising, Insurance, Financial Services, and Travel', vector: 'do', note: 'Sales rep' },
    { soc: '11-2022.00', title: 'Sales Managers', vector: 'build', note: 'Sales manager / director' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Sales trainer / coach' },
  ],

  'exp-coaching': [
    { soc: '13-1111.00', title: 'Management Analysts', vector: 'do', note: 'Life / career / business coach' },
    { soc: '21-1012.00', title: 'Educational, Guidance, and Career Counselors and Advisors', vector: 'do', note: 'Career advisor' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Coach trainer / mentor' },
  ],

  'exp-cinema': [],  // Purely personal: watching films

  'exp-research': [
    { soc: '13-1161.00', title: 'Market Research Analysts and Marketing Specialists', vector: 'do', note: 'Research analyst' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Research skills educator' },
    { soc: '27-3043.00', title: 'Writers and Authors', vector: 'do', note: 'Non-fiction writer / journalist' },
  ],

  'exp-singing': [
    { soc: '27-2041.00', title: 'Music Directors and Composers', vector: 'do', note: 'Singer / vocalist' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Vocal coach / singing teacher' },
    { soc: '29-1129.02', title: 'Music Therapists', vector: 'guide', note: 'Music therapist' },
  ],

  'exp-rapping': [
    { soc: '27-2041.00', title: 'Music Directors and Composers', vector: 'do', note: 'Rapper / hip-hop artist' },
    { soc: '27-3043.05', title: 'Poets, Lyricists and Creative Writers', vector: 'do', note: 'Lyricist / songwriter' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Rap / freestyle workshop leader' },
  ],

  'exp-teaching': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'do', note: 'Workshop facilitator' },
    { soc: '25-3099.00', title: 'Teachers and Instructors, All Other', vector: 'do', note: 'Teacher / instructor' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Workshop business owner' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Education experience producer' },
  ],

  'exp-acting': [
    { soc: '27-2012.00', title: 'Producers and Directors', vector: 'build', note: 'Theatre director / producer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Acting / improv teacher' },
    { soc: '25-1121.00', title: 'Art, Drama, and Music Teachers, Postsecondary', vector: 'guide', note: 'Drama teacher' },
  ],

  'exp-creative-writing': [
    { soc: '27-3043.00', title: 'Writers and Authors', vector: 'do', note: 'Author / novelist' },
    { soc: '27-3043.05', title: 'Poets, Lyricists and Creative Writers', vector: 'do', note: 'Poet / creative writer' },
    { soc: '27-3041.00', title: 'Editors', vector: 'do', note: 'Editor' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Creative writing workshop host' },
  ],

  'media-1826': [
    { soc: '27-4021.00', title: 'Photographers', vector: 'do', note: 'Photographer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Photography instructor' },
    { soc: '27-4031.00', title: 'Camera Operators, Television, Video, and Film', vector: 'do', note: 'Visual media operator' },
  ],

  'media-1954': [
    { soc: '27-2041.00', title: 'Music Directors and Composers', vector: 'do', note: 'Musician / composer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Music teacher' },
    { soc: '29-1129.02', title: 'Music Therapists', vector: 'guide', note: 'Music therapist' },
    { soc: '27-4014.00', title: 'Sound Engineering Technicians', vector: 'do', note: 'Sound engineer / producer' },
  ],

  'media-2018': [
    { soc: '27-4031.00', title: 'Camera Operators, Television, Video, and Film', vector: 'do', note: 'Short-form video creator' },
    { soc: '27-4032.00', title: 'Film and Video Editors', vector: 'do', note: 'Video editor' },
    { soc: '11-2011.00', title: 'Advertising and Promotions Managers', vector: 'build', note: 'UGC brand content manager' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Short-form content educator' },
  ],

  'sub-craft-1880': [
    { soc: '27-1013.00', title: 'Fine Artists, Including Painters, Sculptors, and Illustrators', vector: 'do', note: 'Painter / sculptor / potter' },
    { soc: '27-1012.00', title: 'Craft Artists', vector: 'do', note: 'Craft artist' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Art workshop facilitator' },
    { soc: '29-1129.01', title: 'Art Therapists', vector: 'guide', note: 'Art therapist' },
  ],

  'sub-oral-1860': [
    { soc: '27-2012.00', title: 'Producers and Directors', vector: 'build', note: 'Comedy show producer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Comedy / improv teacher' },
    { soc: '27-3043.05', title: 'Poets, Lyricists and Creative Writers', vector: 'do', note: 'Comedy writer' },
  ],

  'sub-oral-2015': [
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Concert / festival promoter' },
    { soc: '27-2012.00', title: 'Producers and Directors', vector: 'build', note: 'Music event producer' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Live venue manager' },
  ],

  'sub-written-1719': [
    { soc: '27-3043.00', title: 'Writers and Authors', vector: 'do', note: 'Author / book reviewer' },
    { soc: '27-3041.00', title: 'Editors', vector: 'do', note: 'Book editor / literary agent' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Book club host / reading educator' },
  ],

  'sub-written-1999': [
    { soc: '27-3043.00', title: 'Writers and Authors', vector: 'do', note: 'Author / memoirist' },
    { soc: '27-3043.05', title: 'Poets, Lyricists and Creative Writers', vector: 'do', note: 'Personal essayist' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Journaling workshop facilitator' },
  ],

  'sub-audio-2005': [
    { soc: '27-3011.00', title: 'Broadcast Announcers and Radio Disc Jockeys', vector: 'do', note: 'Podcast host' },
    { soc: '27-4014.00', title: 'Sound Engineering Technicians', vector: 'do', note: 'Podcast / audio producer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Podcasting educator' },
  ],

  'sub-video-2005': [
    { soc: '27-4031.00', title: 'Camera Operators, Television, Video, and Film', vector: 'do', note: 'Videographer / YouTuber' },
    { soc: '27-4032.00', title: 'Film and Video Editors', vector: 'do', note: 'Video editor' },
    { soc: '27-2012.00', title: 'Producers and Directors', vector: 'build', note: 'Video production company owner' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Video creation educator' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Play (11)
  // ══════════════════════════════════════════════════════════════════

  'exp-thrill': [
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Adrenaline experience operator (skydiving, bungee)' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Thrill sport instructor' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Adventure park owner' },
  ],

  'exp-djing-live': [
    { soc: '27-2041.00', title: 'Music Directors and Composers', vector: 'do', note: 'DJ / music performer' },
    { soc: '27-4014.00', title: 'Sound Engineering Technicians', vector: 'do', note: 'Live sound engineer' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Music event promoter' },
  ],

  'exp-travel': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Travel guide' },
    { soc: '41-3041.00', title: 'Travel Agents', vector: 'do', note: 'Travel agent / advisor' },
    { soc: '27-3043.00', title: 'Writers and Authors', vector: 'do', note: 'Travel writer / content creator' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Tour company owner' },
  ],

  'exp-puzzles': [
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Escape room owner' },
    { soc: '15-1255.01', title: 'Video Game Designers', vector: 'do', note: 'Puzzle / game designer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Puzzle / strategy educator' },
  ],

  'play-1972': [
    { soc: '15-1255.01', title: 'Video Game Designers', vector: 'do', note: 'Game designer' },
    { soc: '15-1252.00', title: 'Software Developers', vector: 'do', note: 'Game developer' },
    { soc: '27-2021.00', title: 'Athletes and Sports Competitors', vector: 'do', note: 'Esports player' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Game design educator / streaming coach' },
  ],

  'sub-board-1995': [
    { soc: '15-1255.01', title: 'Video Game Designers', vector: 'do', note: 'Board game designer' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Board game cafe owner' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Game night host / educator' },
  ],

  'sub-sport-1871': [
    { soc: '27-2022.00', title: 'Coaches and Scouts', vector: 'guide', note: 'Sports coach' },
    { soc: '27-2021.00', title: 'Athletes and Sports Competitors', vector: 'do', note: 'Athlete' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Recreation sports organiser' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Sports league / club manager' },
  ],

  'sub-sport-1936': [
    { soc: '27-3023.00', title: 'News Analysts, Reporters, and Journalists', vector: 'do', note: 'Sports journalist / commentator' },
    { soc: '27-2023.00', title: 'Umpires, Referees, and Other Sports Officials', vector: 'do', note: 'Referee / official' },
    { soc: '13-1011.00', title: 'Agents and Business Managers of Artists, Performers, and Athletes', vector: 'build', note: 'Sports agent' },
  ],

  'sub-chance-2003': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Poker strategy coach' },
    { soc: '39-3012.00', title: 'Gambling and Sports Book Writers and Runners', vector: 'do', note: 'Professional poker player' },
  ],

  'sub-toy-1932': [
    { soc: '27-1021.00', title: 'Commercial and Industrial Designers', vector: 'do', note: 'Toy / product designer' },
    { soc: '27-1012.00', title: 'Craft Artists', vector: 'do', note: 'LEGO professional / model builder' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'LEGO / model building educator' },
  ],

  'car-1952': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Backpacking / gap year guide' },
    { soc: '41-3041.00', title: 'Travel Agents', vector: 'build', note: 'Travel planning consultant' },
    { soc: '27-3043.00', title: 'Writers and Authors', vector: 'do', note: 'Travel writer / blogger' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Fire (1)
  // ══════════════════════════════════════════════════════════════════

  'sub-combustion-1400': [
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Camp host / fire ceremony facilitator' },
    { soc: '13-1121.00', title: 'Meeting, Convention, and Event Planners', vector: 'build', note: 'Outdoor gathering / event producer' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Healing (8)
  // ══════════════════════════════════════════════════════════════════

  'exp-spiritual': [
    { soc: '21-2011.00', title: 'Clergy', vector: 'do', note: 'Minister / spiritual leader' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Spiritual teacher / retreat leader' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Meditation / spiritual facilitator' },
  ],

  'sub-breathwork-2015': [
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Breathwork / meditation facilitator' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Breathwork teacher trainer' },
    { soc: '11-9179.01', title: 'Fitness and Wellness Coordinators', vector: 'build', note: 'Corporate mindfulness program director' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Meditation studio owner' },
  ],

  'sub-psychedelic-2018': [
    { soc: '21-1014.00', title: 'Mental Health Counselors', vector: 'do', note: 'Integration coach / psychedelic therapist' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Retreat / ceremony facilitator' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Retreat center operator' },
  ],

  'sub-somatic-2010': [
    { soc: '21-1014.00', title: 'Mental Health Counselors', vector: 'do', note: 'Somatic therapist / body-based healer' },
    { soc: '29-1129.00', title: 'Therapists, All Other', vector: 'do', note: 'Somatic experiencing practitioner' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Somatic healing educator' },
  ],

  'sub-bodywork-1960': [
    { soc: '31-9011.00', title: 'Massage Therapists', vector: 'do', note: 'Massage therapist' },
    { soc: '29-1291.00', title: 'Acupuncturists', vector: 'do', note: 'Acupuncturist (hard gate)' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Bodywork teacher / mentor' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Wellness clinic owner' },
  ],

  'sub-mental-1964': [
    { soc: '21-1014.00', title: 'Mental Health Counselors', vector: 'do', note: 'Therapist / counselor (hard gate for licensed)' },
    { soc: '19-3033.00', title: 'Clinical and Counseling Psychologists', vector: 'do', note: 'Psychologist' },
    { soc: '21-1023.00', title: 'Mental Health and Substance Abuse Social Workers', vector: 'do', note: 'Social worker' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Mental health awareness educator' },
  ],

  'sub-energy-2015': [
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Sound healer / gong bath facilitator' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Sound healing teacher' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Sound healing studio / retreat owner' },
  ],

  'sub-temperature-2019': [
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Sauna / hot springs attendant' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Bathhouse / sauna studio owner' },
    { soc: '11-9179.01', title: 'Fitness and Wellness Coordinators', vector: 'build', note: 'Wellness center manager' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Sleep (4)
  // ══════════════════════════════════════════════════════════════════

  'exp-nature-stillness': [
    { soc: '39-7012.00', title: 'Travel Guides', vector: 'guide', note: 'Nature immersion / forest bathing guide' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Nature therapy facilitator' },
  ],

  'sub-sleep-2017': [],  // Purely personal: rest and sleep

  'sub-dream-1975': [
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Lucid dreaming coach' },
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'guide', note: 'Dream workshop facilitator' },
  ],

  'sub-states-1954': [
    { soc: '39-9032.00', title: 'Recreation Workers', vector: 'do', note: 'Float therapist' },
    { soc: '11-9072.00', title: 'Entertainment and Recreation Managers, Except Gambling', vector: 'build', note: 'Float center owner' },
  ],

  // ══════════════════════════════════════════════════════════════════
  // Tools (5)
  // ══════════════════════════════════════════════════════════════════

  'exp-coding': [
    { soc: '15-1252.00', title: 'Software Developers', vector: 'do', note: 'Software developer / engineer' },
    { soc: '15-1254.00', title: 'Web Developers', vector: 'do', note: 'Web developer' },
    { soc: '15-1255.00', title: 'Web and Digital Interface Designers', vector: 'do', note: 'UX / product designer-developer' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Coding bootcamp instructor' },
  ],

  'exp-graphic-design': [
    { soc: '27-1024.00', title: 'Graphic Designers', vector: 'do', note: 'Graphic designer' },
    { soc: '15-1255.00', title: 'Web and Digital Interface Designers', vector: 'do', note: 'UI/UX designer' },
    { soc: '27-1011.00', title: 'Art Directors', vector: 'build', note: 'Art / creative director' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Design educator' },
  ],

  'exp-investing': [
    { soc: '13-2051.00', title: 'Financial and Investment Analysts', vector: 'do', note: 'Investment analyst' },
    { soc: '41-3031.00', title: 'Securities, Commodities, and Financial Services Sales Agents', vector: 'do', note: 'Trader / broker' },
    { soc: '11-3031.03', title: 'Investment Fund Managers', vector: 'build', note: 'Fund manager' },
    { soc: '13-2052.00', title: 'Personal Financial Advisors', vector: 'guide', note: 'Financial advisor' },
  ],

  'exp-spreadsheets': [
    { soc: '15-2051.00', title: 'Data Scientists', vector: 'do', note: 'Data analyst / scientist' },
    { soc: '15-2051.01', title: 'Business Intelligence Analysts', vector: 'do', note: 'BI analyst' },
    { soc: '13-2011.00', title: 'Accountants and Auditors', vector: 'do', note: 'Accountant / bookkeeper' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Spreadsheet / data skills educator' },
  ],

  'exp-learning-tech': [
    { soc: '15-1252.00', title: 'Software Developers', vector: 'do', note: 'Software developer' },
    { soc: '15-1212.00', title: 'Information Security Analysts', vector: 'do', note: 'Cybersecurity analyst' },
    { soc: '25-3021.00', title: 'Self-Enrichment Teachers', vector: 'guide', note: 'Tech skills educator' },
  ],
}


// ═══════════════════════════════════════════════════════════════════
// Helpers
// ═══════════════════════════════════════════════════════════════════

/**
 * Get the SOC code mappings for a dome experience node.
 * @param {string} nodeId - Experience node ID (e.g. 'exp-surfing')
 * @returns {Array<{soc: string, title: string, vector: string, note: string}>}
 */
export function getSocCodesForNode(nodeId) {
  return DOME_TO_SOC[nodeId] || []
}

/**
 * Get all unique SOC codes across all mapped experiences.
 * @returns {Set<string>}
 */
export function getAllMappedSocCodes() {
  const codes = new Set()
  for (const mappings of Object.values(DOME_TO_SOC)) {
    for (const m of mappings) {
      codes.add(m.soc)
    }
  }
  return codes
}

/**
 * Find all experiences that map to a given SOC code.
 * @param {string} socCode - e.g. '25-3021.00'
 * @returns {Array<{nodeId: string, vector: string, note: string}>}
 */
export function getNodesForSocCode(socCode) {
  const results = []
  for (const [nodeId, mappings] of Object.entries(DOME_TO_SOC)) {
    for (const m of mappings) {
      if (m.soc === socCode) {
        results.push({ nodeId, vector: m.vector, note: m.note })
      }
    }
  }
  return results
}
