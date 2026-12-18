// Paste this entire script into the browser console on /try/deb
// It injects dummy data to test the paths -> format refinement -> refined paths flow
var data = {
  screen: "paths",
  gameResults: {
    fun: [
      { id: "exp-baking", label: "Cooking / baking", branch: "nourishment" },
      { id: "exp-gardening", label: "Gardening / growing food", branch: "nourishment" },
      { id: "exp-club-dancing", label: "Dancing", branch: "movement" },
      { id: "sub-flexibility-1893", label: "Yoga / stretching", branch: "movement" },
      { id: "exp-coaching", label: "Coaching / mentoring someone", branch: "story" },
      { id: "media-1826", label: "Photography / visual storytelling", branch: "story" },
      { id: "exp-volunteering", label: "Volunteering / giving back", branch: "bonds" },
      { id: "exp-creative-writing", label: "Creative writing", branch: "story" }
    ],
    notFun: [],
    uncertain: []
  },
  reviewMap: {
    "exp-baking": "fun",
    "exp-gardening": "fun",
    "exp-club-dancing": "fun",
    "sub-flexibility-1893": "fun",
    "exp-coaching": "fun",
    "media-1826": "fun",
    "exp-volunteering": "fun",
    "exp-creative-writing": "fun"
  },
  selectedIds: [
    "exp-baking",
    "exp-gardening",
    "exp-club-dancing",
    "sub-flexibility-1893",
    "exp-coaching",
    "media-1826"
  ],
  customActivities: [],
  chosenProjects: [],
  formatSelections: {},
  aiProjects: [
    {
      name: "Seasonal Cooking and Gardening Workshops",
      description: "You teach small groups how to grow ingredients then cook with what they harvested.",
      draws_from: "Cooking/baking, Gardening/growing food, Coaching/mentoring",
      experiences: ["Cooking / baking", "Gardening / growing food", "Coaching / mentoring someone"]
    },
    {
      name: "Yoga and Dance Mornings",
      description: "You lead regular movement sessions combining gentle yoga stretching with freestyle dance.",
      draws_from: "Yoga/stretching, Dancing",
      experiences: ["Yoga / stretching", "Dancing"]
    },
    {
      name: "Photography Storytelling Mentorship",
      description: "You work one on one teaching people how to use photography to document their lives.",
      draws_from: "Photography/visual storytelling, Coaching/mentoring",
      experiences: ["Photography / visual storytelling", "Coaching / mentoring someone"]
    },
    {
      name: "Community Garden Creative Retreat",
      description: "Weekend retreats where people garden in the morning then write and photograph what they grew.",
      draws_from: "Gardening/growing food, Creative writing, Photography",
      experiences: ["Gardening / growing food", "Creative writing", "Photography / visual storytelling"]
    },
    {
      name: "Volunteer Coordination for Local Events",
      description: "You organise volunteer teams for community events using your coaching and gardening skills.",
      draws_from: "Volunteering/giving back, Coaching/mentoring, Gardening",
      experiences: ["Volunteering / giving back", "Coaching / mentoring someone", "Gardening / growing food"]
    }
  ],
  refinedProjects: null
};
localStorage.setItem("deb_flow_progress", JSON.stringify(data));
location.reload();
