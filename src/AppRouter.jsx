import React, { lazy, Suspense, useState, useEffect } from 'react'
import { BrowserRouter as Router, Routes, Route, useLocation, Navigate, useNavigationType, useParams } from 'react-router-dom'

// Retry wrapper for lazy imports — handles stale chunks after deploys
// When Vite rebuilds, old chunk hashes are invalidated. A full page reload
// fetches the new index.html with correct chunk references.
function lazyRetry(importFn) {
  return lazy(() =>
    importFn().catch((error) => {
      // Check if we already tried reloading for this deploy
      const reloadedKey = 'chunk_reload_' + window.location.pathname
      const alreadyReloaded = sessionStorage.getItem(reloadedKey)

      if (!alreadyReloaded) {
        // Mark that we're reloading so we don't loop
        sessionStorage.setItem(reloadedKey, '1')
        // Full reload fetches new index.html with correct chunk hashes
        window.location.reload()
        // Return a never-resolving promise to prevent rendering during reload
        return new Promise(() => {})
      }

      // Already reloaded once — clear the flag and let the error bubble
      // so the ErrorBoundary can show the fallback UI
      sessionStorage.removeItem(reloadedKey)
      throw error
    })
  )
}

// Static imports - Core infrastructure
import LandingPage from './pages/LandingPage'
const PreLaunch = lazyRetry(() => import('./pages/PreLaunch'))
import PersonaAssessment from './PersonaAssessment'
import CreatorLogin from './components/CreatorLogin'
import JourneyOnboarding from './components/onboarding/JourneyOnboarding'
import PlaySkillsOnboarding from './components/onboarding/PlaySkillsOnboarding'
const PlaySkillsIdentifier = lazy(() => import('./flows/PlaySkillsIdentifier'))
const RuleBreakTree = lazy(() => import('./pages/RuleBreakTree'))
const ExperienceDomeOnboarding = lazy(() => import('./flows/ExperienceDomeOnboarding'))
const ExperienceGameFlow = lazy(() => import('./flows/ExperienceGameFlow'))
const ScaleDiagnosticFlow = lazy(() => import('./flows/ScaleDiagnosticFlow'))
const AIDiagnostic = lazy(() => import('./pages/AIDiagnostic'))
const NarrativeBuilderFlow = lazyRetry(() => import('./flows/NarrativeBuilderFlow'))
const AccessArchitectureFlow = lazyRetry(() => import('./flows/AccessArchitectureFlow'))
const FacilitatorScore = lazy(() => import('./pages/FacilitatorScore'))
import IdentifyTopicsFlow from './flows/IdentifyTopicsFlow'
import PublicValidationFlow from './pages/PublicValidationFlow'
import EssenceIdentify from './pages/EssenceIdentify'
import Unsubscribe from './pages/Unsubscribe'
import ProtectiveIdentify from './pages/ProtectiveIdentify'

// Lazy-load heavy pages — preloaded after initial render (see useEffect below)
const MePage = lazyRetry(() => import('./pages/MePage'))
const Challenge = lazyRetry(() => import('./Challenge'))

import { preloadMePage, preloadChallenge, preloadFlowCompass, preloadProfileHub } from './lib/preloadRoutes'
import AuthGate from './AuthGate'
import AIConsentModal from './components/AIConsentModal'
import CreateGate from './components/CreateGate'
import { supabase } from './lib/supabaseClient'
import { AuthProvider, useAuth } from './auth/AuthProvider'
import LocationAwareErrorBoundary, { ErrorBoundary } from './components/ErrorBoundary'
import BottomToolbar from './components/BottomToolbar'
import { ZarloWidget } from './components/Zarlo'
import { OnboardingProvider } from './context/OnboardingContext'
import { CRMLayout } from './components/crm'
import { initVibeColor } from './hooks/useVibeColor'

// Initialize vibe color before first render (restores saved preference)
initVibeColor()

// Scroll to top on route changes (PUSH/REPLACE only, not browser back/forward)
function ScrollToTop() {
  const { pathname } = useLocation()
  const navigationType = useNavigationType()

  React.useEffect(() => {
    if (navigationType !== 'POP') {
      window.scrollTo(0, 0)
    }
  }, [pathname, navigationType])

  return null
}


// Preload core pages after initial render so they're ready when user navigates.
// All 4 bottom toolbar routes are preloaded so navigate() works instantly.
function PreloadCoreRoutes() {
  React.useEffect(() => {
    const preload = () => {
      preloadMePage()
      preloadChallenge()
      preloadFlowCompass()
      preloadProfileHub()
    }
    const id = typeof requestIdleCallback === 'function'
      ? requestIdleCallback(preload)
      : setTimeout(preload, 2000)
    return () => {
      typeof cancelIdleCallback === 'function'
        ? cancelIdleCallback(id)
        : clearTimeout(id)
    }
  }, [])
  return null
}

// Branded loading spinner (purple→gold ring, delayed fade-in)
function LoadingSpinner() {
  return (
    <div className="app-loading-spinner">
      <div className="app-spinner-ring" />
    </div>
  )
}

// Lazy-loaded flows - Money Model
const AttractionOfferFlow = lazyRetry(() => import('./flows/AttractionOfferFlow'))
const UpsellFlow = lazyRetry(() => import('./flows/UpsellFlow'))
const DownsellFlow = lazyRetry(() => import('./flows/DownsellFlow'))
const ContinuityFlow = lazyRetry(() => import('./flows/ContinuityFlow'))
const LeadsStrategyFlow = lazyRetry(() => import('./flows/LeadsStrategyFlow'))
const OfferBuilderFlow = lazyRetry(() => import('./flows/OfferBuilderFlow'))
const LeadMagnetSelectionFlow = lazyRetry(() => import('./flows/LeadMagnetSelectionFlow'))
const ProductSelectionFlow = lazyRetry(() => import('./flows/ProductSelectionFlow'))
const FunnelBuilderFlow = lazyRetry(() => import('./flows/FunnelBuilderFlow'))
const FunnelCalculator = lazyRetry(() => import('./flows/FunnelCalculator'))
const IncomeCalculator = lazyRetry(() => import('./flows/IncomeCalculator'))
const FunnelBaselineFlow = lazyRetry(() => import('./flows/FunnelBaselineFlow'))
const MVPReadinessFlow = lazyRetry(() => import('./flows/MVPReadinessFlow'))
const FeedbackAnalysisFlow = lazyRetry(() => import('./flows/FeedbackAnalysisFlow'))
const OfferChecklist = lazyRetry(() => import('./pages/OfferChecklist'))
const GrandSlamOfferFlow = lazyRetry(() => import('./flows/GrandSlamOfferFlow'))
const OfferStackBuilderFlow = lazyRetry(() => import('./flows/OfferStackBuilderFlow'))
const GrandSlamMatrix = lazyRetry(() => import('./flows/GrandSlamMatrix'))
const ProductSuiteMapFlow = lazyRetry(() => import('./flows/ProductSuiteMapFlow'))
const PersonaSelectionFlow = lazyRetry(() => import('./flows/PersonaSelectionFlow'))
const LaunchReadinessFlow = lazyRetry(() => import('./flows/LaunchReadinessFlow'))

// Lazy-loaded flows - FlowFinder
const FlowFinderSkills = lazyRetry(() => import('./flows/FlowFinderSkills'))
const FlowFinderProblems = lazyRetry(() => import('./flows/FlowFinderProblems'))
const FlowFinderPersona = lazyRetry(() => import('./flows/FlowFinderPersona'))
const FlowFinderIntegration = lazyRetry(() => import('./flows/FlowFinderIntegration'))
const MindSpace = lazyRetry(() => import('./flows/MindSpace'))
const PlayListFinderFlow = lazyRetry(() => import('./flows/PlayListFinderFlow'))
const PersonaIdentifierFlow = lazyRetry(() => import('./flows/PersonaIdentifierFlow'))
const FlowFinderExplainer = lazyRetry(() => import('./flows/FlowFinderExplainer'))
const PlayListExplainer = lazyRetry(() => import('./flows/PlayListExplainer'))
const ValidationExplainer = lazyRetry(() => import('./flows/ValidationExplainer'))
const ProductExplainer = lazyRetry(() => import('./flows/ProductExplainer'))
const TestingExplainer = lazyRetry(() => import('./flows/TestingExplainer'))
const OfferCreationExplainer = lazyRetry(() => import('./flows/OfferCreationExplainer'))
const CampaignExplainer = lazyRetry(() => import('./flows/CampaignExplainer'))
const LaunchExplainer = lazyRetry(() => import('./flows/LaunchExplainer'))
const WhatIsHealingExplainer = lazyRetry(() => import('./flows/WhatIsHealingExplainer'))
const HowDoWeHealExplainer = lazyRetry(() => import('./flows/HowDoWeHealExplainer'))
const EmotionalSplinterExplainer = lazyRetry(() => import('./flows/EmotionalSplinterExplainer'))
const LetsPlayFlow = lazyRetry(() => import('./flows/LetsPlayFlow'))
const LetsPlayReviewFlow = lazyRetry(() => import('./flows/LetsPlayReviewFlow'))
const SelfTestFlow = lazyRetry(() => import('./flows/SelfTestFlow'))
const SelfTestReviewFlow = lazyRetry(() => import('./flows/SelfTestReviewFlow'))
const PlayProfileFlow = lazyRetry(() => import('./flows/PlayProfileFlow'))

// Lazy-loaded flows - Healing & Nervous System
const HealingCompass = lazyRetry(() => import('./flows/HealingCompass'))
const ZoneDiagnosisFlow = lazyRetry(() => import('./flows/ZoneDiagnosisFlow'))
const LimitingBeliefRewire = lazyRetry(() => import('./flows/LimitingBeliefRewire'))
const ShadowWorkFlow = lazyRetry(() => import('./flows/ShadowWorkFlow'))
const LifeMapFlow = lazyRetry(() => import('./flows/LifeMapFlow'))
const MirrorPage = lazyRetry(() => import('./pages/MirrorPage'))
const PlayListUpdateFlow = lazyRetry(() => import('./flows/PlayListUpdateFlow'))
const EssenceMirrorFlow = lazyRetry(() => import('./flows/EssenceMirrorFlow'))
const WoundMapFlow = lazyRetry(() => import('./flows/WoundMapFlow'))
const CuriosityCompassFlow = lazyRetry(() => import('./flows/CuriosityCompassFlow'))
const CuriosityMapFlow = lazyRetry(() => import('./flows/CuriosityMapFlow'))
const CareerAlignmentFlow = lazyRetry(() => import('./flows/CareerAlignmentFlow'))
const QuestMapPage = lazyRetry(() => import('./pages/QuestMapPage'))
const NervousSystemFlow = lazyRetry(() => import('./flows/NervousSystemFlow'))
// const NervousSystemMap = lazyRetry(() => import('./pages/NervousSystemMap')) // archived

// Lazy-loaded flows - Public Lead Magnets (no auth required)
const VoiceStemFlow = lazyRetry(() => import('./flows/VoiceStemFlow'))
const PublicMoneyModelFlow = lazyRetry(() => import('./flows/PublicMoneyModelFlow'))
const PublicNervousSystemFlow = lazyRetry(() => import('./flows/PublicNervousSystemFlow'))
const PublicOfferAuditFlow = lazyRetry(() => import('./flows/PublicOfferAuditFlow'))
const CareerClarityQuiz = lazyRetry(() => import('./flows/CareerClarityQuiz'))
const EarthquakeQuiz = lazyRetry(() => import('./flows/EarthquakeQuiz'))
const AlivenessQuiz = lazyRetry(() => import('./flows/AlivenessQuiz'))
const AmbitionRadar = lazyRetry(() => import('./flows/AmbitionRadar'))
const VibeRiseRadar = lazyRetry(() => import('./flows/VibeRiseRadar'))
const ZoneCalRadar = lazyRetry(() => import('./flows/ZoneCalRadar'))
const EventRadar = lazyRetry(() => import('./flows/EventRadar'))
const PathDefinitionFlow = lazyRetry(() => import('./flows/PathDefinitionFlow'))
const TryPlayProfile = lazyRetry(() => import('./flows/TryPlayProfile'))
const DebFlow = lazyRetry(() => import('./flows/DebFlow'))
const TryEssenceMirror = lazyRetry(() => import('./flows/TryEssenceMirror'))
const ShiftScorecard = lazyRetry(() => import('./flows/ShiftScorecard'))
const OldLandingPage = lazyRetry(() => import('./pages/OldLandingPage'))
const OAuthConsent = lazyRetry(() => import('./pages/OAuthConsent'))
const ScaleConnectPage = lazyRetry(() => import('./pages/ScaleConnectPage'))
import { OAuthAuthorize, OAuthToken } from './pages/OAuthRedirect'
const FantasyLeagueLanding = lazyRetry(() => import('./pages/FantasyLeagueLanding'))
const HealingCompassLanding = lazyRetry(() => import('./pages/HealingCompassLanding'))
const BreathworkLanding = lazyRetry(() => import('./pages/BreathworkLanding'))
const WhyICreatedThis = lazyRetry(() => import('./pages/WhyICreatedThis'))

const MoneyMapFlow = lazyRetry(() => import('./flows/MoneyMapFlow'))

// Lazy-loaded flows - Setup & Training
const BusinessBaselineFlow = lazyRetry(() => import('./flows/BusinessBaselineFlow'))
const CustomerSegmentsFlow = lazyRetry(() => import('./flows/CustomerSegmentsFlow'))
const CompetitorSnapshotFlow = lazyRetry(() => import('./flows/CompetitorSnapshotFlow'))
const VoiceTraining = lazyRetry(() => import('./flows/VoiceTraining'))

// Lazy-loaded pages - CRM
const CEODashboard = lazyRetry(() => import('./pages/crm/CEODashboard'))
const Dashboard = lazyRetry(() => import('./pages/crm/Dashboard'))
const Marketing = lazyRetry(() => import('./pages/crm/Marketing'))
const Sales = lazyRetry(() => import('./pages/crm/Sales'))
const Analytics = lazyRetry(() => import('./pages/crm/Analytics'))
const Reports = lazyRetry(() => import('./pages/crm/Reports'))
const Calculators = lazyRetry(() => import('./pages/crm/Calculators'))
const Execute = lazyRetry(() => import('./pages/crm/Execute'))
const Attract = lazyRetry(() => import('./pages/crm/Attract'))
const Nurture = lazyRetry(() => import('./pages/crm/Nurture'))
const Tools = lazyRetry(() => import('./pages/crm/Tools'))
const ContentHistory = lazyRetry(() => import('./pages/crm/ContentHistory'))
const ContentQueue = lazyRetry(() => import('./pages/crm/ContentQueue'))
const PerformanceDashboard = lazyRetry(() => import('./pages/crm/PerformanceDashboard'))
const ImplementationTracker = lazyRetry(() => import('./pages/crm/ImplementationTracker'))
const GeneratedAssetsLibrary = lazyRetry(() => import('./pages/crm/GeneratedAssetsLibrary'))
const AutonomousSetup = lazyRetry(() => import('./pages/crm/AutonomousSetup'))
const PTUFCalculator = lazyRetry(() => import('./pages/crm/PTUFCalculator'))
const LTVCalculator = lazyRetry(() => import('./pages/crm/LTVCalculator'))
const CACTracker = lazyRetry(() => import('./pages/crm/CACTracker'))
const SalesScripts = lazyRetry(() => import('./pages/crm/SalesScripts'))
const SmartAlerts = lazyRetry(() => import('./pages/crm/SmartAlerts'))
const ContentCreate = lazyRetry(() => import('./pages/crm/ContentCreate'))
const AscensionEngine = lazyRetry(() => import('./pages/crm/AscensionEngine'))
const ObjectionPatterns = lazyRetry(() => import('./pages/crm/ObjectionPatterns'))
const Pages = lazyRetry(() => import('./pages/crm/Pages'))
const Contacts = lazyRetry(() => import('./pages/crm/Contacts'))
const EmailSequences = lazyRetry(() => import('./pages/crm/EmailSequences'))
const WarmOutreach = lazyRetry(() => import('./pages/crm/WarmOutreach'))
const BusinessSystems = lazyRetry(() => import('./pages/crm/BusinessSystems'))
const DataImport = lazyRetry(() => import('./pages/crm/DataImport'))
const SalesPlaybook = lazyRetry(() => import('./pages/crm/SalesPlaybook'))
const Expenses = lazyRetry(() => import('./pages/crm/Expenses'))

// Lazy-loaded pages - Other
const MoneyModelGuide = lazyRetry(() => import('./MoneyModelGuide'))
const ArchetypeSelection = lazyRetry(() => import('./ArchetypeSelection'))
const EssenceProfile = lazyRetry(() => import('./profiles/EssenceProfile'))
const Feedback = lazyRetry(() => import('./Feedback'))
const NotificationSettings = lazyRetry(() => import('./components/NotificationSettings'))
const LibraryOfAnswers = lazyRetry(() => import('./pages/LibraryOfAnswers'))
const FlowReportCard = lazyRetry(() => import('./pages/FlowReportCard'))
const FlowCompassPage = lazyRetry(() => import('./pages/FlowCompassPage'))
const BusinessPage = lazyRetry(() => import('./pages/BusinessPage'))
const ExperienceCatalog = lazyRetry(() => import('./pages/ExperienceCatalog'))
const CreatorHome = lazyRetry(() => import('./components/CreatorHome/CreatorHomeV2'))
const ExperienceCreate = lazyRetry(() => import('./pages/ExperienceCreate'))
const ExperienceDetail = lazyRetry(() => import('./pages/ExperienceDetail'))
const NodeWorkspace = lazyRetry(() => import('./pages/NodeWorkspace'))
const SolPage = lazyRetry(() => import('./pages/SolPage'))
const FlowMapMockups = lazyRetry(() => import('./components/FlowMapMockups'))
const ValidationFlowsManager = lazyRetry(() => import('./pages/ValidationFlowsManager'))
const VoiceOfCustomerPage = lazyRetry(() => import('./pages/VoiceOfCustomerPage'))
const WheelDemo = lazyRetry(() => import('./pages/WheelDemo'))
const GroanMatrix = lazyRetry(() => import('./components/GroanMatrix'))
const HeroCommandCenter = lazyRetry(() => import('./components/HeroProfile/HeroCommandCenter'))
const Codex = lazyRetry(() => import('./pages/Codex'))
const CodexEntry = lazyRetry(() => import('./pages/CodexEntry'))
const ProfileHub = lazyRetry(() => import('./pages/ProfileHub'))
const UserSettings = lazyRetry(() => import('./pages/UserSettings'))
const AgentAccess = lazyRetry(() => import('./pages/AgentAccess'))
const BrandToneDemo = lazyRetry(() => import('./pages/BrandToneDemo'))
const MatrixCodeDeepDive = lazyRetry(() => import('./flows/MatrixCodeDeepDive'))
const AdminDashboard = lazyRetry(() => import('./pages/AdminDashboard'))
const ContentReview = lazyRetry(() => import('./pages/ContentReview'))

// Lazy-loaded pages - Fantasy League (Ghost Mode)
const GhostDashboard = lazyRetry(() => import('./pages/league/GhostDashboard'))
const LeagueGuide = lazyRetry(() => import('./flows/LeagueGuide'))
// PvP league pages (kept for reference, routes redirected to ghost)
const LeagueOverview = lazyRetry(() => import('./pages/league/LeagueOverview'))
const WeekMatchups = lazyRetry(() => import('./pages/league/WeekMatchups'))
const MatchupDetails = lazyRetry(() => import('./pages/league/MatchupDetails'))
const ContentSubmit = lazyRetry(() => import('./pages/league/ContentSubmit'))
const LeagueAdmin = lazyRetry(() => import('./pages/league/LeagueAdmin'))
const NewsfeedPage = lazyRetry(() => import('./pages/league/NewsfeedPage'))

// Lazy-loaded - People Matching + Experience Creator + Movement Makers
const PeopleMatching = lazyRetry(() => import('./pages/PeopleMatching'))
const MovementMakers = lazyRetry(() => import('./pages/MovementMakers'))
const ExperienceCreatorFlow = lazyRetry(() => import('./flows/ExperienceCreatorFlow'))
const EventCheckin = lazyRetry(() => import('./pages/EventCheckin'))
const PayRentFlow = lazyRetry(() => import('./flows/PayRentFlow'))
const RemarkableFlow = lazyRetry(() => import('./flows/RemarkableFlow'))
const StrikeDesignFlow = lazyRetry(() => import('./flows/StrikeDesignFlow'))
const BridgeFlow = lazyRetry(() => import('./flows/BridgeFlow'))
const ScaleIncomeFlow = lazyRetry(() => import('./flows/ScaleIncomeFlow'))
const ExperienceAttractionStack = lazyRetry(() => import('./flows/ExperienceAttractionStack'))
const ExperienceMarketingCampaign = lazyRetry(() => import('./flows/ExperienceMarketingCampaign'))
const ScopeMapFlow = lazyRetry(() => import('./flows/ScopeMapFlow'))
const ExperienceInspiration = lazyRetry(() => import('./flows/ExperienceInspiration'))
const AppBuildDashboard = lazyRetry(() => import('./components/AppBuild/AppBuildDashboard'))
const AppBuildChallenge = lazyRetry(() => import('./components/AppBuild/AppBuildChallenge'))
const AppBuildPrework = lazyRetry(() => import('./components/AppBuild/AppBuildPrework'))
const AppBuildInterest = lazyRetry(() => import('./components/AppBuild/AppBuildInterest'))


// Life Path States
const LifePathTest = lazyRetry(() => import('./pages/LifePathTest'))
const FacilitateLifePaths = lazyRetry(() => import('./pages/FacilitateLifePaths'))
const TryLifePaths = lazyRetry(() => import('./flows/TryLifePaths'))
const LifePathWidgetTest = lazyRetry(() => import('./pages/LifePathWidgetTest'))
const ChooseQuestsFlow = lazyRetry(() => import('./flows/ChooseQuestsFlow'))
const GamePage = lazyRetry(() => import('./pages/GamePage'))
const DiscoveryPage = lazyRetry(() => import('./pages/DiscoveryPage'))
const DirectionPage = lazyRetry(() => import('./pages/DirectionPage'))

// Lazy-loaded - Public Play-List Feed
const PlaylistFeed = lazyRetry(() => import('./pages/PlaylistFeed'))
const PlaylistFeedAdmin = lazyRetry(() => import('./pages/PlaylistFeedAdmin'))

// Community Feed
const CommunityFeed = lazyRetry(() => import('./pages/CommunityFeed'))

import './App.css'
import './PersonaAssessment.css'
import './flows/AttractionOfferFlow.css'
import './flows/UpsellFlow.css'
import './flows/DownsellFlow.css'
import './flows/ContinuityFlow.css'
import './flows/LeadsStrategyFlow.css'
import './flows/PersonaSelectionFlow.css'
import './MoneyModelGuide.css'
import './flows/ProductSuiteMapFlow.css'
import './Auth.css'
// HybridEssenceFlow.css removed - component is archived, was causing style leaks
import './Challenge.css'
import './Feedback.css'
import './flows/FlowFinder.css'
import './flows/LeadMagnetSelectionFlow.css'
import './flows/ProductSelectionFlow.css'
import './flows/FunnelBuilderFlow.css'
import './flows/FunnelCalculator.css'
import './flows/FunnelBaselineFlow.css'
import './flows/MVPReadinessFlow.css'
import './flows/FeedbackAnalysisFlow.css'
import './flows/GrandSlamOfferFlow.css'
import './flows/OfferStackBuilderFlow.css'
import './flows/LaunchReadinessFlow.css'
import './flows/BusinessBaselineFlow.css'
import './flows/CustomerSegmentsFlow.css'
import './flows/CompetitorSnapshotFlow.css'
import './pages/crm/AutonomousSetup.css'
import './pages/crm/AscensionEngine.css'
import './pages/crm/ObjectionPatterns.css'
import './pages/crm/Contacts.css'
import './pages/crm/EmailSequences.css'
import './pages/crm/WarmOutreach.css'
import './pages/crm/BusinessSystems.css'
import './pages/crm/Execute.css'
import './pages/crm/Attract.css'
import './pages/crm/Nurture.css'
import './pages/crm/Tools.css'
import './pages/crm/Reports.css'
import './pages/crm/Calculators.css'
import './pages/BrandToneDemo.css'
import './pages/VoiceOfCustomerPage.css'
import './components/BottomToolbar.css'
import './components/AIConsentModal.css'
import './components/GroanMatrix.css'
import './components/HeroProfile/HeroProfile.css'
import './components/VibeColorPicker.css'
import './pages/Codex.css'
import './pages/LandingPage.css'
import './flows/CareerClarityQuiz.css'
import './flows/EarthquakeQuiz.css'
import './pages/FantasyLeagueLanding.css'
import './pages/HealingCompassLanding.css'
import './flows/MindSpace.css'
import './flows/PlayListFinderFlow.css'
import './flows/PersonaIdentifierFlow.css'
import './components/crm/CSVImport/CSVImportWizard.css'
import './pages/crm/SalesPlaybook.css'
import './pages/crm/Expenses.css'
import './pages/AgentAccess.css'
import './pages/AdminDashboard.css'
import './pages/ContentReview.css'
import './pages/league/GhostDashboard.css'
import './pages/league/LeagueOverview.css'
import './pages/league/WeekMatchups.css'
import './pages/league/MatchupDetails.css'
import './pages/league/ContentSubmit.css'
import './pages/league/LeagueAdmin.css'
import './pages/league/NewsfeedPage.css'
import './pages/PlaylistFeed.css'
import './pages/PlaylistFeedAdmin.css'
import './pages/CommunityFeed.css'
import './flows/PayRentFlow.css'
import './flows/ScaleIncomeFlow.css'

// Conditionally render widgets (hide on some public routes)
function ConditionalZarlo() {
  const location = useLocation()
  const { user } = useAuth()
  if (!user) return null
  // Hide Zarlo on /try/ routes, landing page, career clarity quiz, and fantasy LP
  const isTryRoute = location.pathname.startsWith('/try/')
  const isLandingPage = location.pathname === '/' || location.pathname === '/old-landing-page'
  const isCareerClarity = location.pathname === '/career-clarity'
  const isFantasyLP = location.pathname === '/fantasy'
  const isHealingWorkshopLP = location.pathname === '/healing-compass-workshop'
  const isBreathworkLP = location.pathname === '/breathwork'
  const isWhyPage = location.pathname === '/why-i-created-this'
  const isShiftScorecard = location.pathname === '/shift-scorecard'

  const isEssenceIdentify = location.pathname === '/essence-identify'
  const isProtectiveIdentify = location.pathname === '/protective-identify'
  const isMatrixCodeDeepDive = location.pathname === '/matrix-code-deep-dive'
  const isExperienceCreators = location.pathname === '/experience-creators' || location.pathname === '/try/experience-creators' || location.pathname === '/movement-makers'
  const isScopeMap = location.pathname === '/scope-map'

  const isPreLaunch = location.pathname === '/pre-launch'
  const isRemarkableFlow = location.pathname === '/create/remarkable'
  const isCreateFlow = location.pathname.startsWith('/create/') && location.pathname !== '/create'
  const isFacilitate = location.pathname.startsWith('/facilitate/')
  const isLifePaths = location.pathname === '/life-paths'
  const isRuleBreakTree = location.pathname === '/rule-break-tree'
  const isDomeOnboarding = location.pathname === '/dome-onboarding'
  const isGame = location.pathname.startsWith('/game')
  if (isTryRoute || isLandingPage || isCareerClarity || isFantasyLP || isHealingWorkshopLP || isBreathworkLP || isWhyPage || isShiftScorecard || isEssenceIdentify || isProtectiveIdentify || isMatrixCodeDeepDive || isExperienceCreators || isScopeMap || isPreLaunch || isRemarkableFlow || isCreateFlow || isFacilitate || isLifePaths || isRuleBreakTree || isDomeOnboarding || isGame) return null
  return <ZarloWidget />
}

function ConditionalBottomToolbar() {
  const location = useLocation()
  const { user } = useAuth()
  if (!user) return null
  const isPublicRoute = location.pathname.startsWith('/v/') ||
                        location.pathname.startsWith('/try/') ||
                        location.pathname.startsWith('/guidebook') ||
                        location.pathname === '/' ||
                        location.pathname === '/career-clarity' ||
                        location.pathname === '/launch-readiness' ||
                        location.pathname === '/funnel-baseline' ||
                        location.pathname === '/income-calculator' ||
                        location.pathname === '/mind-space' ||
                        location.pathname === '/play-list-finder' ||
                        location.pathname === '/persona-identifier' ||
                        location.pathname === '/play-profile' ||
                        location.pathname === '/lets-play' ||
                        location.pathname === '/lets-play-review' ||
                        location.pathname === '/self-test' ||
                        location.pathname === '/self-test-review' ||
                        location.pathname === '/validation-explainer' ||
                        location.pathname === '/product-explainer' ||
                        location.pathname === '/testing-explainer' ||
                        location.pathname === '/offer-creation-explainer' ||
                        location.pathname === '/campaign-explainer' ||
                        location.pathname === '/launch-explainer' ||
                        location.pathname === '/flow-finder-explainer' ||
                        location.pathname === '/play-list-explainer' ||
                        location.pathname === '/fantasy' ||
                        location.pathname === '/league/guide' ||
                        location.pathname === '/healing-compass-workshop' ||
                        location.pathname === '/breathwork' ||
                        location.pathname === '/why-i-created-this' ||
                        location.pathname.startsWith('/play-list-feed') ||
                        location.pathname === '/content-review' ||
                        location.pathname === '/product-suite-map' ||
                        location.pathname === '/essence-identify' ||
                        location.pathname === '/protective-identify' ||
                        location.pathname === '/matrix-code-deep-dive' ||
                        location.pathname === '/shadow-work' ||
                        location.pathname === '/life-map' ||
                        location.pathname === '/playlist-update' ||
                        location.pathname === '/essence-mirror' ||
                        location.pathname === '/wound-map' ||
                        location.pathname === '/curiosity-compass' ||
                        location.pathname.startsWith('/zone-diagnosis') ||
                        location.pathname === '/get-started' ||
                        location.pathname === '/shift-scorecard' ||
                        location.pathname === '/movement-makers' ||
                        location.pathname === '/pre-launch' ||
                        location.pathname.startsWith('/facilitate/') ||
                        location.pathname === '/life-paths' ||
                        location.pathname === '/experience-game' ||
                        location.pathname === '/dome-onboarding' ||
                        location.pathname.startsWith('/game') ||
                        (location.pathname.startsWith('/create/') &&
                         location.pathname !== '/create/' &&
                         location.pathname !== '/create/experiences' &&
                         location.pathname !== '/create/growth' &&
                         location.pathname !== '/create/terminal' &&
                         location.pathname !== '/create/profile')

  if (isPublicRoute) return null
  return <BottomToolbar />
}

// AI data disclosure gate (Apple 5.1.1(i) / 5.1.2(i))
// Shows once per user before any AI features are reachable
function AIConsentGate() {
  const { user, loading: authLoading } = useAuth()
  const location = useLocation()
  const [show, setShow] = useState(false)
  const [checked, setChecked] = useState(false)

  // Skip consent gate on /try/* routes — these are public lead magnets
  const isTryRoute = location.pathname.startsWith('/try/')

  useEffect(() => {
    if (authLoading || isTryRoute) return

    // Fast local check first
    if (localStorage.getItem('ai_consent_given') === 'true') {
      setChecked(true)
      return
    }

    // DB check for logged-in users
    if (user?.id) {
      supabase
        .from('user_stage_progress')
        .select('ai_consent_given')
        .eq('user_id', user.id)
        .maybeSingle()
        .then(({ data }) => {
          if (data?.ai_consent_given) {
            localStorage.setItem('ai_consent_given', 'true')
          } else {
            setShow(true)
          }
          setChecked(true)
        })
    } else {
      // Not logged in — skip consent, only show for authenticated users
      setChecked(true)
    }
  }, [user?.id, authLoading, isTryRoute])

  if (!checked || !show) return null

  return <AIConsentModal userId={user?.id} onContinue={() => setShow(false)} />
}

// Wrapper that adds key={location.key} to Suspense so lazy routes
// show the loading spinner instead of freezing on the old page.
// Without this, navigate() uses startTransition which suppresses
// Suspense fallbacks during lazy chunk loading.
function SuspenseRoutes({ children }) {
  const location = useLocation()
  return (
    <Suspense key={location.key} fallback={<LoadingSpinner />}>
      {children}
    </Suspense>
  )
}

// Build mode — controls which routes are available
// No flag (local dev): all routes available
// Consumer build (VITE_APP_MODE=consumer): /create/* redirects to /league
// Creator build (VITE_APP_MODE=creator): consumer routes redirect to /create
const APP_MODE = import.meta.env.VITE_APP_MODE
const IS_CREATOR = APP_MODE === 'creator'
const IS_CONSUMER = APP_MODE === 'consumer'

// Set document title for creator build
if (IS_CREATOR && typeof document !== 'undefined') {
  document.title = 'Find My Flow – Where Experience Creators Grow'
}

function RedirectWithParam({ to }) {
  const { id } = useParams()
  return <Navigate to={`${to}/${id}`} replace />
}

function AppRouter() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <OnboardingProvider>
        <Router>
          <ScrollToTop />
          <PreloadCoreRoutes />
          <AIConsentGate />
          <LocationAwareErrorBoundary>
          <SuspenseRoutes>
            <Routes>
              {/* Mode-specific redirects — matched first by React Router */}
              {IS_CONSUMER && <Route path="/create/*" element={<Navigate to="/league" replace />} />}
              {IS_CONSUMER && <Route path="/business/*" element={<Navigate to="/league" replace />} />}
              {IS_CONSUMER && <Route path="/crm/*" element={<Navigate to="/me" replace />} />}
              {IS_CREATOR && <Route path="/" element={<Navigate to="/create" replace />} />}
              {IS_CREATOR && <Route path="/7-day-challenge" element={<Navigate to="/create" replace />} />}
              {IS_CREATOR && <Route path="/league/*" element={<Navigate to="/create" replace />} />}

              {/* Home - Onboarding */}
              <Route path="/" element={<PlaySkillsOnboarding />} />
              <Route path="/get-started" element={<PlaySkillsOnboarding />} />
              <Route path="/landing-page" element={<LandingPage />} />
              <Route path="/pre-launch" element={<PreLaunch />} />
              <Route path="/old-landing-page" element={<Suspense fallback={<LoadingSpinner />}><OldLandingPage /></Suspense>} />
              <Route path="/essence-identify" element={<EssenceIdentify />} />
              <Route path="/protective-identify" element={<ProtectiveIdentify />} />
              <Route path="/authorize" element={<OAuthAuthorize />} />
              <Route path="/token" element={<OAuthToken />} />
              <Route path="/oauth/consent" element={<Suspense fallback={<LoadingSpinner />}><OAuthConsent /></Suspense>} />
              <Route path="/log-in" element={IS_CREATOR ? <CreatorLogin /> : <PersonaAssessment />} />
              <Route path="/login" element={<Navigate to="/log-in" replace />} />
              <Route path="/unsubscribe" element={<Unsubscribe />} />
              <Route path="/rule-break-tree" element={<Suspense fallback={<LoadingSpinner />}><RuleBreakTree /></Suspense>} />
              <Route path="/dome-onboarding" element={<Suspense fallback={<LoadingSpinner />}><ExperienceDomeOnboarding /></Suspense>} />
              <Route path="/experience-game" element={<Suspense fallback={<LoadingSpinner />}><ExperienceGameFlow /></Suspense>} />
              <Route path="/try/experience-game" element={<Suspense fallback={<LoadingSpinner />}><ExperienceGameFlow /></Suspense>} />
              <Route path="/create/scale" element={<Suspense fallback={<LoadingSpinner />}><ScaleConnectPage /></Suspense>} />
              <Route path="/create/scale-diagnostic" element={<Suspense fallback={<LoadingSpinner />}><FacilitatorScore /></Suspense>} />
              <Route path="/scale-diagnostic" element={<Navigate to="/create/scale-diagnostic" replace />} />

              {/* Play-Skills Identifier - Standalone */}
              <Route path="/play-skills-identifier" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><PlaySkillsIdentifier /></Suspense></AuthGate>} />

              {/* Career Clarity Quiz - Public */}
              <Route path="/career-clarity" element={<CareerClarityQuiz />} />

            {/* Attraction Offer Assessment - In-App Challenge */}
            <Route path="/attraction-offer" element={
              <AuthGate>
                <AttractionOfferFlow />
              </AuthGate>
            } />

            {/* Upsell Offer Assessment - In-App Challenge */}
            <Route path="/upsell-offer" element={
              <AuthGate>
                <UpsellFlow />
              </AuthGate>
            } />

            {/* Downsell Offer Assessment - In-App Challenge */}
            <Route path="/downsell-offer" element={
              <AuthGate>
                <DownsellFlow />
              </AuthGate>
            } />

            {/* Continuity Offer Assessment - In-App Challenge */}
            <Route path="/continuity-offer" element={
              <AuthGate>
                <ContinuityFlow />
              </AuthGate>
            } />

            {/* Leads Strategy Assessment - In-App Challenge */}
            <Route path="/leads-strategy" element={
              <AuthGate>
                <LeadsStrategyFlow />
              </AuthGate>
            } />

            {/* Funnel Builder - Stage 6 Campaign */}
            <Route path="/funnel-builder" element={
              <AuthGate>
                <FunnelBuilderFlow />
              </AuthGate>
            } />

            {/* Launch Readiness Check - Stage 6 Campaign */}
            <Route path="/launch-readiness" element={
              <AuthGate>
                <LaunchReadinessFlow />
              </AuthGate>
            } />

            {/* $100M Offer Builder - Product Creation Stage */}
            <Route path="/offer-builder" element={
              <AuthGate>
                <OfferBuilderFlow />
              </AuthGate>
            } />

            {/* Grand Slam Offer - Evaluation Flow (Proof, Speed, Ease, Obstacles, Score) */}
            <Route path="/offer-builder-v2" element={
              <AuthGate>
                <GrandSlamOfferFlow />
              </AuthGate>
            } />

            {/* Offer Stack Builder - Packaging Flow (Lead Magnet, Bonuses, Guarantee, Scarcity, Naming) */}
            <Route path="/offer-stack-builder" element={
              <AuthGate>
                <OfferStackBuilderFlow />
              </AuthGate>
            } />

            {/* Lead Magnet Selection - Follows Offer Builder */}
            <Route path="/lead-magnet-selection" element={
              <AuthGate>
                <LeadMagnetSelectionFlow />
              </AuthGate>
            } />

            {/* Product Selection - Follows Offer Builder */}
            <Route path="/product-selection" element={
              <AuthGate>
                <ProductSelectionFlow />
              </AuthGate>
            } />

            {/* MVP Readiness - Stage 3 Testing */}
            <Route path="/mvp-readiness" element={
              <AuthGate>
                <MVPReadinessFlow />
              </AuthGate>
            } />

            {/* Feedback Analysis - Stage 3 Testing */}
            <Route path="/feedback-analysis" element={
              <AuthGate>
                <FeedbackAnalysisFlow />
              </AuthGate>
            } />

            {/* Persona Selection Flow - In-App Challenge */}
            <Route path="/persona-selection" element={
              <AuthGate>
                <PersonaSelectionFlow />
              </AuthGate>
            } />

            {/* Money Model Guide - Educational Overview */}
            <Route path="/money-model-guide" element={<MoneyModelGuide />} />

            {/* FlowMap Style Mockups - For Review */}
            <Route path="/flow-mockups" element={<FlowMapMockups />} />
            <Route path="/wheel-demo" element={<WheelDemo />} />
            <Route path="/brand-tone-demo" element={<BrandToneDemo />} />

            {/* Public Validation Flow - No Auth Required */}
            <Route path="/v/:shareToken" element={<PublicValidationFlow />} />

            {/* Public Play-List Feed (anon-readable for 100-day challenge virality) */}
            <Route path="/play-list-feed" element={<PlaylistFeed />} />
            <Route path="/play-list-feed/:postId" element={<PlaylistFeed />} />
            <Route path="/admin/play-list-feed" element={
              <AuthGate><PlaylistFeedAdmin /></AuthGate>
            } />
            <Route path="/admin/playlist-feed" element={
              <AuthGate><PlaylistFeedAdmin /></AuthGate>
            } />

            {/* Public Lead Magnet Flows - No Auth Required */}
            <Route path="/try/offer/:flowType" element={<PublicMoneyModelFlow />} />
            <Route path="/try/nervous-system" element={<PublicNervousSystemFlow />} />
            <Route path="/try/flow-audit" element={<PublicOfferAuditFlow />} />
            <Route path="/try/earthquake" element={<EarthquakeQuiz />} />
            <Route path="/try/aliveness" element={<AlivenessQuiz />} />
            <Route path="/try/ambition-radar" element={<AmbitionRadar />} />
            <Route path="/try/vibe-rise-radar" element={<VibeRiseRadar />} />
            <Route path="/try/zone-cal-radar" element={<ZoneCalRadar />} />
            <Route path="/try/event-radar" element={<EventRadar />} />
            <Route path="/try/play-profile" element={<TryPlayProfile />} />
            <Route path="/try/essence-mirror" element={<TryEssenceMirror />} />
            <Route path="/try/career-clarity" element={<CareerClarityQuiz />} />
            <Route path="/try/facilitator-score" element={<Suspense fallback={<LoadingSpinner />}><FacilitatorScore /></Suspense>} />
            <Route path="/try/ai-diagnostic" element={<Suspense fallback={<LoadingSpinner />}><AIDiagnostic /></Suspense>} />
            <Route path="/try/voice-stems" element={<Suspense fallback={<LoadingSpinner />}><VoiceStemFlow mode="workshop" /></Suspense>} />
            <Route path="/try/onboarding" element={<Suspense fallback={<LoadingSpinner />}><VoiceStemFlow mode="onboarding" /></Suspense>} />
            <Route path="/try/deb" element={<Suspense fallback={<LoadingSpinner />}><DebFlow /></Suspense>} />
            <Route path="/try/life-paths-test" element={<LifePathTest />} />
            <Route path="/try/life-paths" element={<TryLifePaths />} />
            <Route path="/life-paths" element={<AuthGate><LifePathWidgetTest /></AuthGate>} />
            <Route path="/choose-quests" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><ChooseQuestsFlow /></Suspense></AuthGate>} />
            <Route path="/game" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><GamePage /></Suspense></AuthGate>} />
            <Route path="/game/:tab" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><GamePage /></Suspense></AuthGate>} />
            <Route path="/discovery" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><DiscoveryPage /></Suspense></AuthGate>} />
            <Route path="/direction" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><DirectionPage /></Suspense></AuthGate>} />
            <Route path="/path-definition/:questId" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><PathDefinitionFlow /></Suspense></AuthGate>} />
            <Route path="/money-map" element={<AuthGate><Suspense fallback={<LoadingSpinner />}><MoneyMapFlow /></Suspense></AuthGate>} />
            <Route path="/quest-map" element={<AuthGate><QuestMapPage /></AuthGate>} />
            <Route path="/facilitate/life-paths" element={<FacilitateLifePaths />} />
            <Route path="/shift-scorecard" element={<ShiftScorecard />} />

            {/* Fantasy League Landing Page - Public */}
            <Route path="/fantasy" element={<FantasyLeagueLanding />} />

            {/* Healing Compass Workshop Landing - Public */}
            <Route path="/healing-compass-workshop" element={<HealingCompassLanding />} />

            {/* Breathwork Session Landing - Public */}
            <Route path="/breathwork" element={<BreathworkLanding />} />

            {/* Why I Created This - Public explainer slides */}
            <Route path="/why-i-created-this" element={<WhyICreatedThis />} />

            <Route path="/me" element={
              <AuthGate>
                <MePage />
              </AuthGate>
            } />

            {/* Hero Profile Dashboard */}
            <Route path="/hero-profile" element={
              <AuthGate>
                <HeroCommandCenter />
              </AuthGate>
            } />
            <Route path="/hero-profile/:projectId" element={
              <AuthGate>
                <HeroCommandCenter />
              </AuthGate>
            } />

            {/* Guidebook - Lore Library */}
            <Route path="/guidebook" element={
              <AuthGate>
                <Codex />
              </AuthGate>
            } />
            <Route path="/guidebook/:entryId" element={
              <AuthGate>
                <CodexEntry />
              </AuthGate>
            } />
            <Route path="/healing-compass" element={
              <AuthGate>
                <HealingCompass />
              </AuthGate>
            } />
            <Route path="/zone-diagnosis/:levelNumber" element={
              <AuthGate>
                <ZoneDiagnosisFlow />
              </AuthGate>
            } />
            <Route path="/limiting-belief-rewire" element={
              <AuthGate>
                <LimitingBeliefRewire />
              </AuthGate>
            } />
            <Route path="/curiosity-map" element={
              <AuthGate>
                <CuriosityMapFlow />
              </AuthGate>
            } />
            <Route path="/career-alignment" element={
              <AuthGate>
                <CareerAlignmentFlow />
              </AuthGate>
            } />
            <Route path="/life-map" element={
              <AuthGate>
                <LifeMapFlow />
              </AuthGate>
            } />
            <Route path="/mirror" element={
              <AuthGate>
                <MirrorPage />
              </AuthGate>
            } />
            <Route path="/playlist-update" element={
              <AuthGate>
                <PlayListUpdateFlow />
              </AuthGate>
            } />
            <Route path="/shadow-work" element={<Navigate to="/life-map" replace />} />
            <Route path="/essence-mirror" element={
              <AuthGate>
                <EssenceMirrorFlow />
              </AuthGate>
            } />
            <Route path="/wound-map" element={
              <AuthGate>
                <WoundMapFlow />
              </AuthGate>
            } />
            <Route path="/curiosity-compass" element={
              <AuthGate>
                <CuriosityCompassFlow />
              </AuthGate>
            } />
            <Route path="/identify-topics" element={
              <AuthGate>
                <IdentifyTopicsFlow />
              </AuthGate>
            } />
            <Route path="/nervous-system" element={
              <AuthGate>
                <NervousSystemFlow />
              </AuthGate>
            } />
            {/* /nervous-system-map archived — component at src/archive/NervousSystemMap.jsx */}
            <Route path="/matrix-code-deep-dive" element={
              <AuthGate>
                <MatrixCodeDeepDive />
              </AuthGate>
            } />
            <Route path="/7-day-challenge" element={
              <AuthGate>
                <Challenge />
              </AuthGate>
            } />
            <Route path="/groan-matrix" element={
              <AuthGate>
                <GroanMatrix />
              </AuthGate>
            } />
            <Route path="/archetypes" element={
              <AuthGate>
                <ArchetypeSelection />
              </AuthGate>
            } />
            <Route path="/archetypes/essence" element={
              <AuthGate>
                <EssenceProfile />
              </AuthGate>
            } />
            <Route path="/archetypes/protective" element={
              <AuthGate>
                <EssenceProfile />
              </AuthGate>
            } />
            <Route path="/feedback" element={
              <AuthGate>
                <Feedback />
              </AuthGate>
            } />
            <Route path="/nikigai/skills" element={<Navigate to="/life-map" replace />} />
            <Route path="/nikigai/problems" element={<Navigate to="/life-map" replace />} />
            <Route path="/nikigai/persona" element={<Navigate to="/life-map" replace />} />
            <Route path="/nikigai/integration" element={
              <AuthGate>
                <FlowFinderIntegration />
              </AuthGate>
            } />
            <Route path="/mind-space" element={
              <AuthGate>
                <MindSpace />
              </AuthGate>
            } />
            <Route path="/self-test" element={
              <AuthGate>
                <SelfTestFlow />
              </AuthGate>
            } />
            <Route path="/self-test-review" element={
              <AuthGate>
                <SelfTestReviewFlow />
              </AuthGate>
            } />
            <Route path="/lets-play" element={
              <AuthGate>
                <LetsPlayFlow />
              </AuthGate>
            } />
            <Route path="/lets-play-review" element={
              <AuthGate>
                <LetsPlayReviewFlow />
              </AuthGate>
            } />
            <Route path="/play-list-finder" element={
              <AuthGate>
                <PlayListFinderFlow />
              </AuthGate>
            } />
            <Route path="/persona-identifier" element={
              <AuthGate>
                <PersonaIdentifierFlow />
              </AuthGate>
            } />
            <Route path="/play-profile" element={
              <AuthGate>
                <PlayProfileFlow />
              </AuthGate>
            } />
            <Route path="/people" element={
              <AuthGate>
                <PeopleMatching />
              </AuthGate>
            } />
            <Route path="/experience-creators" element={
              <AuthGate>
                <ExperienceCreatorFlow />
              </AuthGate>
            } />
            <Route path="/try/experience-creators" element={<ExperienceCreatorFlow />} />
            <Route path="/movement-makers" element={<MovementMakers />} />
            <Route path="/event/:experienceId/checkin" element={
              <AuthGate>
                <EventCheckin />
              </AuthGate>
            } />
            <Route path="/flow-finder-explainer" element={
              <AuthGate>
                <FlowFinderExplainer />
              </AuthGate>
            } />
            <Route path="/play-list-explainer" element={
              <AuthGate>
                <PlayListExplainer />
              </AuthGate>
            } />
            <Route path="/validation-explainer" element={
              <AuthGate>
                <ValidationExplainer />
              </AuthGate>
            } />
            <Route path="/product-explainer" element={
              <AuthGate>
                <ProductExplainer />
              </AuthGate>
            } />
            <Route path="/testing-explainer" element={
              <AuthGate>
                <TestingExplainer />
              </AuthGate>
            } />
            <Route path="/offer-creation-explainer" element={
              <AuthGate>
                <OfferCreationExplainer />
              </AuthGate>
            } />
            <Route path="/campaign-explainer" element={
              <AuthGate>
                <CampaignExplainer />
              </AuthGate>
            } />
            <Route path="/launch-explainer" element={
              <AuthGate>
                <LaunchExplainer />
              </AuthGate>
            } />
            <Route path="/what-is-healing-explainer" element={
              <AuthGate>
                <WhatIsHealingExplainer />
              </AuthGate>
            } />
            <Route path="/emotional-splinter-explainer" element={
              <AuthGate>
                <EmotionalSplinterExplainer />
              </AuthGate>
            } />
            <Route path="/how-do-we-heal-explainer" element={
              <AuthGate>
                <HowDoWeHealExplainer />
              </AuthGate>
            } />
            <Route path="/settings/notifications" element={
              <AuthGate>
                <NotificationSettings />
              </AuthGate>
            } />
            <Route path="/profile-hub" element={
              <AuthGate>
                <ProfileHub />
              </AuthGate>
            } />
            <Route path="/user-settings" element={
              <AuthGate>
                <UserSettings />
              </AuthGate>
            } />
            <Route path="/agent-access" element={
              <AuthGate>
                <AgentAccess />
              </AuthGate>
            } />
            <Route path="/library" element={
              <AuthGate>
                <LibraryOfAnswers />
              </AuthGate>
            } />
            <Route path="/report-card" element={
              <AuthGate>
                <FlowReportCard />
              </AuthGate>
            } />

            {/* Scope Map diagnostic — standalone route */}
            <Route path="/scope-map" element={
              <AuthGate>
                <ScopeMapFlow onComplete={() => {}} />
              </AuthGate>
            } />

            {/* Create — Experience Creator Portal */}
            <Route path="/create" element={
              <CreateGate>
                <AuthGate>
                  <CreatorHome />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/inspiration" element={
              <CreateGate>
                <AuthGate>
                  <ExperienceInspiration />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/experience/new" element={
              <CreateGate>
                <AuthGate>
                  <ExperienceCreate />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/experience/:id" element={
              <CreateGate>
                <AuthGate>
                  <ExperienceDetail />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/experience/:id/:nodeKey" element={
              <CreateGate>
                <AuthGate>
                  <NodeWorkspace />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/pay-rent" element={
              <CreateGate>
                <AuthGate>
                  <PayRentFlow />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/remarkable" element={
              <CreateGate>
                <AuthGate>
                  <RemarkableFlow />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/narrative-builder" element={
              <CreateGate>
                <AuthGate>
                  <Suspense fallback={<LoadingSpinner />}><NarrativeBuilderFlow /></Suspense>
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/access-architecture" element={
              <CreateGate>
                <AuthGate>
                  <Suspense fallback={<LoadingSpinner />}><AccessArchitectureFlow /></Suspense>
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/attraction-stack" element={
              <CreateGate>
                <AuthGate>
                  <ExperienceAttractionStack />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/marketing-campaign" element={
              <CreateGate>
                <AuthGate>
                  <ExperienceMarketingCampaign />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/scale-income" element={
              <CreateGate>
                <AuthGate>
                  <ScaleIncomeFlow />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/plays" element={
              <CreateGate>
                <AuthGate>
                  <StrikeDesignFlow />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/bridge" element={
              <CreateGate>
                <AuthGate>
                  <BridgeFlow />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/build-app/interest" element={
              <AuthGate>
                <AppBuildInterest />
              </AuthGate>
            } />
            <Route path="/create/build-app" element={
              <AuthGate>
                <AppBuildDashboard />
              </AuthGate>
            } />
            <Route path="/create/build-app/prework" element={
              <AuthGate>
                <AppBuildPrework />
              </AuthGate>
            } />
            <Route path="/create/build-app/challenge/:number" element={
              <AuthGate>
                <AppBuildChallenge />
              </AuthGate>
            } />
            <Route path="/create/experiences" element={
              <CreateGate>
                <AuthGate>
                  <CreatorHome defaultTab="experiences" />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/growth" element={
              <CreateGate>
                <AuthGate>
                  <CreatorHome defaultTab="growth" />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/terminal" element={
              <CreateGate>
                <AuthGate>
                  <CreatorHome defaultTab="ai-portal" />
                </AuthGate>
              </CreateGate>
            } />
            <Route path="/create/profile" element={
              <AuthGate>
                <ProfileHub />
              </AuthGate>
            } />
            <Route path="/create/strike" element={<Navigate to="/create/plays" replace />} />
            <Route path="/business" element={<Navigate to="/create" replace />} />
            <Route path="/business/experience/new" element={<Navigate to="/create/experience/new" replace />} />
            <Route path="/business/experience/:id" element={<RedirectWithParam to="/create/experience" />} />
            <Route path="/business/app" element={
              <AuthGate>
                <BusinessPage />
              </AuthGate>
            } />

            {/* Sol — AI Co-Founder */}
            <Route path="/sol" element={
              <AuthGate>
                <SolPage />
              </AuthGate>
            } />

            {/* Phase 4: Flow Compass */}
            <Route path="/flow-compass" element={
              <AuthGate>
                <FlowCompassPage />
              </AuthGate>
            } />

            {/* Validation Flows Manager */}
            <Route path="/validation-flows" element={
              <AuthGate>
                <ValidationFlowsManager />
              </AuthGate>
            } />

            {/* Offer Checklist */}
            <Route path="/offer-checklist/:category" element={
              <AuthGate>
                <Suspense fallback={<LoadingSpinner />}>
                  <OfferChecklist />
                </Suspense>
              </AuthGate>
            } />

            {/* Voice of Customer Database */}
            <Route path="/voice-of-customer" element={
              <AuthGate>
                <VoiceOfCustomerPage />
              </AuthGate>
            } />

            {/* Income Calculator - Public & Logged-in */}
            <Route path="/income-calculator" element={
              <IncomeCalculator />
            } />

            {/* Funnel Calculator - Stage 8 Tracking */}
            <Route path="/funnel-calculator" element={
              <AuthGate>
                <FunnelCalculator />
              </AuthGate>
            } />

            {/* Funnel Baseline - Weekly Tracking Quest */}
            <Route path="/funnel-baseline" element={
              <AuthGate>
                <FunnelBaselineFlow />
              </AuthGate>
            } />

            {/* Grand Slam Matrix - Solution to Tier Assignment */}
            <Route path="/grand-slam-matrix" element={
              <AuthGate>
                <GrandSlamMatrix />
              </AuthGate>
            } />

            {/* Product Suite Map - Visual Money Model Builder */}
            <Route path="/product-suite-map" element={
              <AuthGate>
                <ProductSuiteMapFlow />
              </AuthGate>
            } />

            {/* CRM Tower - Command Center */}
            <Route path="/crm/ceo" element={
              <AuthGate>
                <CEODashboard />
              </AuthGate>
            } />
            <Route path="/crm" element={
              <AuthGate>
                <CRMLayout><Dashboard /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/marketing" element={
              <AuthGate>
                <CRMLayout><Marketing /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/sales" element={
              <AuthGate>
                <CRMLayout><Sales /></CRMLayout>
              </AuthGate>
            } />
            {/* Reports - Replaces Analytics with enhanced features */}
            <Route path="/crm/reports" element={
              <AuthGate>
                <CRMLayout><Reports /></CRMLayout>
              </AuthGate>
            } />
            {/* Redirect old analytics route to reports */}
            <Route path="/crm/analytics" element={<Navigate to="/crm/reports" replace />} />
            <Route path="/crm/execute" element={
              <AuthGate>
                <CRMLayout><Execute /></CRMLayout>
              </AuthGate>
            } />

            {/* CRM Tower Landing Pages */}
            <Route path="/crm/attract" element={
              <AuthGate>
                <CRMLayout><Attract /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/pages" element={
              <AuthGate>
                <CRMLayout><Pages /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/nurture" element={
              <AuthGate>
                <CRMLayout><Nurture /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/contacts" element={
              <AuthGate>
                <CRMLayout><Contacts /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/email-sequences" element={
              <AuthGate>
                <CRMLayout><EmailSequences /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/warm-outreach" element={
              <AuthGate>
                <CRMLayout><WarmOutreach /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/tools" element={
              <AuthGate>
                <CRMLayout><Tools /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/tools/calculators" element={
              <AuthGate>
                <CRMLayout><Calculators /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/tools/systems" element={
              <AuthGate>
                <CRMLayout><BusinessSystems /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/tools/expenses" element={
              <AuthGate>
                <CRMLayout><Expenses /></CRMLayout>
              </AuthGate>
            } />
            <Route path="/crm/import" element={
              <AuthGate>
                <DataImport />
              </AuthGate>
            } />

            <Route path="/crm/content-history" element={
              <AuthGate>
                <ContentHistory />
              </AuthGate>
            } />
            <Route path="/crm/content-queue" element={
              <AuthGate>
                <ContentQueue />
              </AuthGate>
            } />
            <Route path="/crm/performance" element={
              <AuthGate>
                <PerformanceDashboard />
              </AuthGate>
            } />

            {/* Hormozi Features */}
            <Route path="/crm/ptuf" element={
              <AuthGate>
                <PTUFCalculator />
              </AuthGate>
            } />
            <Route path="/crm/ltv" element={
              <AuthGate>
                <LTVCalculator />
              </AuthGate>
            } />
            <Route path="/crm/cac" element={
              <AuthGate>
                <CACTracker />
              </AuthGate>
            } />
            <Route path="/crm/scripts" element={
              <AuthGate>
                <SalesScripts />
              </AuthGate>
            } />
            <Route path="/crm/alerts" element={
              <AuthGate>
                <SmartAlerts />
              </AuthGate>
            } />
            <Route path="/crm/content-create" element={
              <AuthGate>
                <ContentCreate />
              </AuthGate>
            } />
            <Route path="/crm/implementations" element={
              <AuthGate>
                <ImplementationTracker />
              </AuthGate>
            } />
            <Route path="/crm/assets" element={
              <AuthGate>
                <GeneratedAssetsLibrary />
              </AuthGate>
            } />

            {/* Autonomous Setup - Tier 4 Data Collection */}
            <Route path="/crm/setup" element={
              <AuthGate>
                <AutonomousSetup />
              </AuthGate>
            } />
            <Route path="/crm/setup/business-baseline" element={
              <AuthGate>
                <BusinessBaselineFlow />
              </AuthGate>
            } />
            <Route path="/crm/setup/customer-segments" element={
              <AuthGate>
                <CustomerSegmentsFlow />
              </AuthGate>
            } />
            <Route path="/crm/setup/competitor-snapshot" element={
              <AuthGate>
                <CompetitorSnapshotFlow />
              </AuthGate>
            } />

            {/* Voice Training Studio */}
            <Route path="/voice-training" element={
              <AuthGate>
                <VoiceTraining />
              </AuthGate>
            } />

            {/* Ascension Engine & Retention */}
            <Route path="/crm/ascension" element={
              <AuthGate>
                <AscensionEngine />
              </AuthGate>
            } />
            <Route path="/crm/objections" element={
              <AuthGate>
                <ObjectionPatterns />
              </AuthGate>
            } />
            <Route path="/crm/sales-playbook" element={
              <AuthGate>
                <CRMLayout>
                  <SalesPlaybook />
                </CRMLayout>
              </AuthGate>
            } />

            {/* Fantasy League */}
            <Route path="/league/week" element={
              <AuthGate>
                <WeekMatchups />
              </AuthGate>
            } />
            <Route path="/league/matchup" element={<Navigate to="/league" replace />} />
            <Route path="/league" element={
              <AuthGate>
                <GhostDashboard />
              </AuthGate>
            } />
            <Route path="/league/submit" element={
              <AuthGate>
                <ContentSubmit />
              </AuthGate>
            } />
            <Route path="/league/admin" element={
              <AuthGate>
                <LeagueAdmin />
              </AuthGate>
            } />
            <Route path="/league/guide" element={
              <AuthGate>
                <LeagueGuide />
              </AuthGate>
            } />

            {/* League Newsfeed */}
            <Route path="/newsfeed" element={
              <AuthGate>
                <NewsfeedPage />
              </AuthGate>
            } />

            {/* Community Feed */}
            <Route path="/community" element={
              <AuthGate>
                <CommunityFeed />
              </AuthGate>
            } />

            {/* Admin Dashboard */}
            <Route path="/admin-dashboard" element={
              <AuthGate>
                <AdminDashboard />
              </AuthGate>
            } />

            {/* Content Review */}
            <Route path="/content-review" element={
              <AuthGate>
                <ContentReview />
              </AuthGate>
            } />
            </Routes>
          </SuspenseRoutes>
          <ConditionalBottomToolbar />
          <ConditionalZarlo />
          </LocationAwareErrorBoundary>
        </Router>
        </OnboardingProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default AppRouter
