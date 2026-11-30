import React, { useState, useRef, useEffect, useId } from "react";
import { createPortal } from "react-dom";
import {
  HelpCircle,
  Info,
  ChevronRight,
  X,
  Check,
  ExternalLink,
  Layers,
  Sparkles,
  TrendingUp,
  MapPin,
  BarChart3,
  ShieldCheck,
  CheckCircle2,
  Award,
  Building2,
  Calendar,
} from "lucide-react";

export const TOOLTIP_PRESETS = {
  TRL: {
    title: "Technology Readiness Level (TRL)",
    badge: "Scale 1 to 9",
    summary:
      "TRL is a practical 9-level scale used globally to measure how mature a technology or product is — from an initial napkin idea (Level 1) to a fully deployed commercial product with paying customers (Level 9).",
    guidance:
      "Select the level that matches your technology's CURRENT tested capability. If you are between levels, pick the highest level where testing is already completed.",
    sections: [
      {
        stage: "TRL 1–3: Research & Ideation",
        color: "bg-emerald-500",
        badge: "Concept Phase",
        desc: "Basic principles explored, practical concept designed, and proof of concept verified in lab or test scripts.",
      },
      {
        stage: "TRL 4–6: Prototype & Validation",
        color: "bg-amber-500",
        badge: "Development Phase",
        desc: "Lab prototype built, integrated system tested in realistic conditions, and full prototype demonstrated to users or partners.",
      },
      {
        stage: "TRL 7–9: Commercial & Deployed",
        color: "bg-blue-500",
        badge: "Market Phase",
        desc: "Tested in live daily operations, fully qualified and certified solution, and actively operating at scale in the commercial market.",
      },
    ],
    levels: [
      {
        level: 1,
        code: "TRL 1",
        name: "Basic Idea & Principles",
        stage: "Research Phase",
        phase: "1-3",
        color: "emerald",
        badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        pillBg: "bg-emerald-500",
        plainExplanation:
          "You have an initial idea based on scientific discoveries, technical concepts, or market observation. Nothing has been built or coded yet.",
        example:
          "Concept notes, scientific papers, whiteboard sketches, or early problem exploration.",
      },
      {
        level: 2,
        code: "TRL 2",
        name: "Practical Concept Formulated",
        stage: "Research Phase",
        phase: "1-3",
        color: "emerald",
        badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        pillBg: "bg-emerald-500",
        plainExplanation:
          "You have outlined how your idea can solve a real-world problem. The technical concept, system architecture, or basic feature set has been planned.",
        example:
          "Technical specifications, system architecture flowcharts, wireframe drafts, or preliminary patent claims.",
      },
      {
        level: 3,
        code: "TRL 3",
        name: "Proof of Concept (PoC)",
        stage: "Research Phase",
        phase: "1-3",
        color: "emerald",
        badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
        pillBg: "bg-emerald-500",
        plainExplanation:
          "You built an early experiment, simple test script, or lab test that proves the core technology is technically feasible and can actually work.",
        example:
          "A crude algorithm test, sample lab test, or bench experiment showing the core feature works.",
      },
      {
        level: 4,
        code: "TRL 4",
        name: "Lab / Development Prototype",
        stage: "Prototype Phase",
        phase: "4-6",
        color: "amber",
        badgeBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        pillBg: "bg-amber-500",
        plainExplanation:
          "Basic components of your solution are connected and tested together in a controlled lab or local development environment (Alpha version).",
        example:
          "Local software prototype running on developer computers, or assembled hardware parts tested in a workshop.",
      },
      {
        level: 5,
        code: "TRL 5",
        name: "Realistic Prototype Testing",
        stage: "Prototype Phase",
        phase: "4-6",
        color: "amber",
        badgeBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        pillBg: "bg-amber-500",
        plainExplanation:
          "The prototype is tested under realistic conditions that closely mirror the real world, using simulated datasets, real devices, or staging servers.",
        example:
          "Beta software deployed to a staging server tested with realistic loads, or hardware tested under simulated temperatures/weather.",
      },
      {
        level: 6,
        code: "TRL 6",
        name: "Working Prototype Demonstration",
        stage: "Prototype Phase",
        phase: "4-6",
        color: "amber",
        badgeBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
        pillBg: "bg-amber-500",
        plainExplanation:
          "A fully functional prototype or Minimum Viable Product (MVP) has been successfully demonstrated to prospective customers, partners, or investors in a realistic operational setting.",
        example:
          "A working MVP tested in a private closed pilot with early design partners.",
      },
      {
        level: 7,
        code: "TRL 7",
        name: "Real-World Field Demonstration",
        stage: "Commercial Phase",
        phase: "7-9",
        color: "blue",
        badgeBg: "bg-blue-500/15 text-blue-300 border-blue-500/30",
        pillBg: "bg-blue-500",
        plainExplanation:
          "The complete system is deployed and operated by actual end users or client organizations in real daily operational conditions (Public Beta / Live Pilot).",
        example:
          "A live customer pilot project operating in a real client's business, or public beta with real active users.",
      },
      {
        level: 8,
        code: "TRL 8",
        name: "Complete & Qualified Solution",
        stage: "Commercial Phase",
        phase: "7-9",
        color: "blue",
        badgeBg: "bg-blue-500/15 text-blue-300 border-blue-500/30",
        pillBg: "bg-blue-500",
        plainExplanation:
          "The product is thoroughly tested, certified, bug-fixed, and fully integrated with third-party tools, payment systems, and operational hardware.",
        example:
          "Commercially launched solution ready for off-the-shelf purchase or general subscription signups.",
      },
      {
        level: 9,
        code: "TRL 9",
        name: "Commercially Operating at Scale",
        stage: "Commercial Phase",
        phase: "7-9",
        color: "blue",
        badgeBg: "bg-indigo-500/20 text-indigo-300 border-indigo-500/30",
        pillBg: "bg-indigo-500",
        plainExplanation:
          "The product is commercially launched, operating at scale in the market with active paying customers, regular sales, and continuous support.",
        example:
          "Commercially active product with recurring paying customers and stable ongoing operations.",
      },
    ],
  },
  IDI: {
    title: "Innovation Density Index (IDI)",
    badge: "Regional Innovation Density",
    scale: "Cumulative Venture Count",
    summary:
      "Measures the geographical density and concentration of active startups, research spin-offs, and commercial ventures within the regional ecosystem.",
    formula: "Total Registered Startups + Total Active SMEs",
    interpretation:
      "Higher counts indicate a dense, fertile cluster of innovation where startups can collaborate, attract investment, and access local talent.",
    sections: [
      {
        stage: "Startups & Spin-Offs",
        desc: "High-growth tech companies and university research ventures",
        color: "bg-indigo-600",
      },
      {
        stage: "SMEs & Enterprises",
        desc: "Commercial small-to-medium businesses integrated in the innovation network",
        color: "bg-indigo-400",
      },
    ],
    guidance:
      "Use IDI to evaluate regional innovation activity and compare startup density across provinces or cities.",
  },
  SI: {
    title: "Support Index (SI)",
    badge: "Institutional Enablers",
    scale: "Total Active Enablers",
    summary:
      "Assesses the availability and capacity of institutional support bodies dedicated to accelerating, incubating, funding, and mentoring founders.",
    formula: "Incubators (TBIs) + HEI Labs + Government Agencies + Research Institutes",
    interpretation:
      "A higher Support Index signals strong backing infrastructure, ensuring founders have access to prototyping facilities, mentorship, and grants.",
    sections: [
      {
        stage: "Incubators & Accelerators",
        desc: "TBIs providing incubation, office space, mentorship, and investor demo days",
        color: "bg-sky-500",
      },
      {
        stage: "Higher Education (HEI) Labs",
        desc: "University research labs, fabrication labs, and intellectual property offices",
        color: "bg-sky-400",
      },
      {
        stage: "Government Agencies",
        desc: "Public grant providers and regulatory bodies (DOST, DTI, DICT, R&D institutes)",
        color: "bg-sky-300",
      },
    ],
    guidance:
      "Track SI to ensure the regional ecosystem has adequate support organizations relative to growing startup demand.",
  },
  EBS: {
    title: "Ecosystem Balance Score (EBS)",
    badge: "Supply vs Demand Equilibrium",
    scale: "Scale 0–10 Ratio",
    summary:
      "Evaluates structural harmony between startup demand (ventures needing assistance) and available institutional support resources.",
    formula: "Total Startups ÷ Total Support Entities",
    interpretation:
      "Reflects the load ratio: how many startups each support organization handles. Scores between 1.0 and 4.0 indicate optimal balance without bottlenecks.",
    sections: [
      {
        stage: "1.0 – 4.0 (Optimal Equilibrium)",
        desc: "Healthy balance; support organizations have sufficient capacity for dedicated mentorship",
        color: "bg-emerald-500",
      },
      {
        stage: "4.0 – 7.0 (Moderate Strain)",
        desc: "High startup demand; incubators and labs are nearing full operational capacity",
        color: "bg-amber-500",
      },
      {
        stage: "> 7.0 (Support Bottleneck)",
        desc: "Too many startups per enabler; founders may face delays accessing facilities and grants",
        color: "bg-rose-500",
      },
    ],
    guidance:
      "A balanced score (3.0–4.0) means founders get meaningful support without incubators being overloaded.",
  },
  EGS: {
    title: "Growth Gap / Ecosystem Gap (EGS)",
    badge: "Support Coverage Ratio",
    scale: "Scale 0–10 Ratio",
    summary:
      "Measures the support coverage per venture (the inverse of EBS), identifying whether enabler capacity matches new venture formation.",
    formula: "Total Support Entities ÷ Total Startups (= 1 ÷ EBS)",
    interpretation:
      "Measures coverage density. A score of 0.25 to 0.33 indicates approximately 1 support enabler for every 3 to 4 startups in the ecosystem.",
    sections: [
      {
        stage: "0.25 – 0.50 (Healthy Coverage)",
        desc: "Sufficient enabler bandwidth, mentor hours, and incubation seats per venture",
        color: "bg-amber-500",
      },
      {
        stage: "< 0.15 (Coverage Deficit)",
        desc: "Critical deficit in incubators and seed funding relative to venture creation volume",
        color: "bg-rose-500",
      },
      {
        stage: "> 0.50 (High Support Surplus)",
        desc: "Abundant enabler infrastructure with immediate capacity for incoming founders",
        color: "bg-emerald-500",
      },
    ],
    guidance:
      "Higher values represent readily accessible support resources for any newly registered venture.",
  },
  BIR: {
    title: "Government Certified",
    badge: "Government Certified",
    summary:
      "Official government certification and regulatory compliance verification in the Philippines.",
    guidance: "Essential for legitimate commercial operations, public procurement, and institutional investor due diligence.",
  },
  SEC: {
    title: "SEC Registration (Securities & Exchange Commission)",
    badge: "Corporate Legal Entity",
    summary:
      "Formal incorporation with the SEC as a Corporation (Stock/Non-stock) or One-Person Corporation (OPC) in the Philippines.",
  },
  DTI: {
    title: "DTI Registration (Department of Trade & Industry)",
    badge: "Sole Proprietorship",
    summary:
      "Official business name registration with the Department of Trade and Industry for individual founders and sole proprietors.",
  },
  GOV_REG: {
    title: "Government Registration Status",
    badge: "Legal Compliance",
    summary:
      "Verification that the entity is officially registered with Philippine regulatory agencies (BIR for taxes, SEC for corporations, DTI for sole proprietorships, or CDA for cooperatives).",
  },
  CHART_MONTHLY_GROWTH: {
    title: "Monthly Startup Growth & Growth Averaging",
    badge: "Growth Velocity & Averaging",
    summary:
      "Tracks the monthly onboarding rate of new startups, businesses, and research initiatives alongside their cumulative trajectory and growth score moving average.",
    purpose:
      "To provide administrative oversight into ecosystem expansion velocity, identifying seasonal incubation influxes, registration momentum, and underlying performance trends across calendar months.",
    breakdown: [
      {
        name: "New Startups (Monthly Bars / Line)",
        badge: "Discrete Additions",
        desc: "The exact count of ventures registered within that calendar month, capturing direct onboarding bursts from incubators, demo days, and academic graduations.",
      },
      {
        name: "Cumulative Total (Trajectory Line)",
        badge: "Total Portfolio",
        desc: "The cumulative sum of all startups across the ecosystem over time, illustrating long-term adoption and overall portfolio scaling.",
      },
      {
        name: "Average Growth Score % (Moving Trend)",
        badge: "TRL Readiness Average",
        desc: "A trailing growth index measuring the average technological readiness (TRL 1–9) of newly registered cohorts to show whether venture quality is rising over time.",
      },
    ],
    guidance:
      "Look for periods where the Average Growth Score rises alongside New Startups — this signals high-quality, research-backed venture formation rather than purely conceptual ideation.",
  },
  CHART_GEOGRAPHICAL: {
    title: "Geographical Distribution",
    badge: "Regional Footprint & Hubs",
    summary:
      "Visualizes the geographic dispersion of active startups and research initiatives across Philippine cities, provinces, and innovation clusters.",
    purpose:
      "To highlight spatial innovation density, identify dominant regional economic hubs, and reveal provincial areas that require targeted decentralization and incubation support.",
    breakdown: [
      {
        name: "Ranked City Concentration",
        badge: "Cluster Density",
        desc: "Displays the top municipalities (e.g. Cebu City, Manila, Carranglan) by total registered ventures, identifying primary tech hubs and active startup corridors.",
      },
      {
        name: "Dual Visualization Modes",
        badge: "Bar vs. Donut Share",
        desc: "Switch seamlessly between a ranked Bar chart (viewing top 8 or all cities) and a Donut chart showing overall market share percentage by territory.",
      },
      {
        name: "Provincial & Rural Coverage",
        badge: "Regional Inclusivity",
        desc: "Tracks the percentage of businesses emerging outside major metropolitan centers, supporting nationwide regional development goals.",
      },
    ],
    guidance:
      "Use the 'All / Top 8' toggle to distinguish primary metropolitan innovation capitals from emerging rural startup communities.",
  },
  CHART_AVERAGE_SCORES: {
    title: "Average Scores by Industry",
    badge: "Sector Benchmark (0–100)",
    summary:
      "Compares overall ecosystem readiness and composite performance benchmarks across distinct industry sectors.",
    purpose:
      "To benchmark industrial sectors against one another, revealing which domains (FinTech, AgriTech, HealthTech, EdTech) lead the nation in holistic readiness and market viability.",
    breakdown: [
      {
        name: "Composite Score (0–100 Scale)",
        badge: "Weighted Algorithm",
        desc: "Harmonizes Growth (TRL), Total Capital Deployed, Ecosystem Enablers, and Community Engagement into a single standardized index.",
      },
      {
        name: "Industry Sector Ranking",
        badge: "Cross-Sector Analysis",
        desc: "Industries are sorted by average performance, allowing policymakers and investors to identify mature verticals versus nascent sectors.",
      },
      {
        name: "Sample Distribution Volume",
        badge: "Data Reliability",
        desc: "Indicates the number of active enterprises backing each industry's average, preventing small outlier sample sizes from distorting rankings.",
      },
    ],
    guidance:
      "Sectors averaging 70+ points exhibit well-rounded maturity with certified legal standing, active capital investments, and high technology readiness.",
  },
  CHART_GROWTH_SCORE: {
    title: "Growth Score by Industry",
    badge: "TRL Maturity & Scaling",
    summary:
      "Measures technology maturity and expansion capability across industries, rooted directly in the 9-stage Technology Readiness Level (TRL).",
    purpose:
      "To evaluate how close an industry vertical's technologies are to commercialization and real-world industrial deployment rather than theoretical lab research.",
    breakdown: [
      {
        name: "Technology Readiness Level Basis",
        badge: "NASA / DOST Standard",
        desc: "Each venture's readiness level (TRL 1 to 9) is mathematically mapped to a growth score: Growth = (TRL / 9) × 100.",
      },
      {
        name: "Prototype vs. Commercial Separation",
        badge: "R&D Stage Filter",
        desc: "Highlights sectors dominated by early prototypes (TRL 4–6) versus mature solutions already operating with paying enterprise customers (TRL 7–9).",
      },
      {
        name: "Commercialization Pathway",
        badge: "R&D Translation",
        desc: "Guides grants and accelerator resources toward sectors with high ideation but lower prototype testing validation.",
      },
    ],
    guidance:
      "An industry growth score above 66% signifies that the average business in that vertical is operating in real-world beta testing or full commercial deployment.",
  },
  CHART_ECOSYSTEM_SCORE: {
    title: "Ecosystem Score by Industry",
    badge: "Partnerships & Investor Backing",
    summary:
      "Evaluates institutional integration, public-private partnerships (PPPs), and investor connections per industry sector.",
    purpose:
      "To gauge how well-connected each sector is to external support systems, funding pipelines, research universities, and state agencies.",
    breakdown: [
      {
        name: "Public-Private Partnerships (PPP)",
        badge: "Institutional Ties",
        desc: "Measures active memoranda of agreement, collaborative research grants, and formal joint initiatives with government bodies and higher education institutions.",
      },
      {
        name: "Investor Network Participation",
        badge: "Capital Backing",
        desc: "Accounts for the number of certified angel investors, venture funds, and corporate sponsors actively participating in deals within that sector.",
      },
      {
        name: "Ecosystem Resilience",
        badge: "Survival Enabler",
        desc: "Sectors with high ecosystem scores show stronger longevity due to mentorship, shared incubation labs, and structured deal flow channels.",
      },
    ],
    guidance:
      "Prioritize funding matchmaking and networking events for sectors with low ecosystem scores to connect them with active investors.",
  },
  CHART_GOV_COMPLIANCE: {
    title: "Government Certified & Compliance Status",
    badge: "Regulatory Legitimacy & Grants",
    summary:
      "Displays the number of startups, businesses, and research initiatives that are officially registered with regulatory agencies or funded by public grants.",
    purpose:
      "To audit the formal legal foundation of the ecosystem, verifying that ventures comply with Philippine corporate, tax, and commercial laws.",
    breakdown: [
      {
        name: "BIR Certified (Bureau of Internal Revenue)",
        badge: "Tax Compliance",
        desc: "Verifies official tax identification numbers (TIN) and authority to issue official receipts, essential for B2B contracts and procurement.",
      },
      {
        name: "SEC Registered (Securities & Exchange Commission)",
        badge: "Corporate Entities",
        desc: "Legally incorporated domestic corporations, One-Person Corporations (OPC), and partnerships with distinct legal personality.",
      },
      {
        name: "DTI Registered (Dept. of Trade & Industry)",
        badge: "Sole Proprietors",
        desc: "Registered business names for individual founders and micro-enterprises operating commercial services.",
      },
      {
        name: "Government Grants & Subsidies",
        badge: "Non-Dilutive R&D Funding",
        desc: "Tracks financial innovation assistance received from public agencies like DOST (PCIEERD), DTI, and DICT.",
      },
    ],
    guidance:
      "Businesses with both SEC/BIR registration and Government Grants carry the highest institutional due-diligence credibility for private venture capital.",
  },
  CHART_TRL_STAGES: {
    title: "Technology Readiness (TRL) Stages",
    badge: "9-Level Maturity Spectrum",
    summary:
      "Detailed breakdown of startups, businesses, and research spin-offs across all 9 Technology Readiness Levels (from TRL 1 Concept to TRL 9 Commercial Deployment).",
    purpose:
      "To give administrators, investors, and mentors instant visibility into where the ecosystem's intellectual property resides along the R&D-to-commercialization continuum.",
    breakdown: [
      {
        name: "TRL 1–3: Research & Ideation",
        badge: "Concept Phase",
        desc: "Basic scientific principles formulated, practical concept designed, and early laboratory proof of concept verified.",
      },
      {
        name: "TRL 4–6: Prototype & Validation",
        badge: "Development Phase",
        desc: "Component integration, alpha prototype testing in simulated conditions, and working prototype demonstrations.",
      },
      {
        name: "TRL 7–9: Commercial & Deployed",
        badge: "Market Phase",
        desc: "Operational system field trials, certified commercial product, and sustained deployment at scale with active paying customers.",
      },
      {
        name: "Interactive Bar Inspection",
        badge: "Clickable Drilldown",
        desc: "Clicking any stage bar in the chart immediately triggers a pop-up modal showing the exact businesses and research ventures active at that level.",
      },
    ],
    guidance:
      "Click directly on any bar in the TRL chart to open an interactive modal listing all ventures categorized under that stage.",
  },
};

export default function TooltipInfo({
  type,
  title,
  content,
  description,
  children,
  className = "",
  size = "sm",
  position = "top",
  onSelect,
  currentValue = "",
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("all"); // 'all' | '1-3' | '4-6' | '7-9'
  const containerRef = useRef(null);
  const modalRef = useRef(null);
  const dialogId = useId();

  const preset = type && TOOLTIP_PRESETS[type] ? TOOLTIP_PRESETS[type] : null;
  const resolvedTitle = title || preset?.title || "Information";
  const resolvedSummary = content || description || preset?.summary;
  const hasLevels = Boolean(preset?.levels);

  // Close when pressing Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const iconSizes = {
    xs: "h-3.5 w-3.5",
    sm: "h-4 w-4",
    md: "h-5 w-5",
  };

  const buttonPadSizes = {
    xs: "p-0.5",
    sm: "p-1",
    md: "p-1.5",
  };

  const filteredLevels = preset?.levels
    ? preset.levels.filter((lvl) => {
        if (activeTab === "all") return true;
        return lvl.phase === activeTab;
      })
    : [];

  const handleSelectLevel = (lvlCode) => {
    if (onSelect) {
      onSelect(lvlCode);
    }
    setIsOpen(false);
  };

  // Helper to pick a contextual header icon
  const getHeaderIcon = () => {
    if (type === "CHART_MONTHLY_GROWTH") return <TrendingUp className="w-5 h-5 text-blue-200" />;
    if (type === "CHART_GEOGRAPHICAL") return <MapPin className="w-5 h-5 text-blue-200" />;
    if (type === "CHART_AVERAGE_SCORES") return <BarChart3 className="w-5 h-5 text-blue-200" />;
    if (type === "CHART_GROWTH_SCORE") return <TrendingUp className="w-5 h-5 text-blue-200" />;
    if (type === "CHART_ECOSYSTEM_SCORE") return <Award className="w-5 h-5 text-blue-200" />;
    if (type === "CHART_GOV_COMPLIANCE" || type === "BIR" || type === "SEC" || type === "DTI" || type === "GOV_REG")
      return <ShieldCheck className="w-5 h-5 text-blue-200" />;
    if (type === "CHART_TRL_STAGES" || type === "TRL") return <Layers className="w-5 h-5 text-blue-200" />;
    return <Info className="w-5 h-5 text-blue-200" />;
  };

  return (
    <div
      ref={containerRef}
      className={`relative inline-flex items-center align-middle ${className}`}
    >
      {/* Clickable Help Button with Question-Mark Icon */}
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`inline-flex items-center justify-center ${
          buttonPadSizes[size] || buttonPadSizes.sm
        } text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-200 ${
          size === "xs"
            ? "bg-transparent hover:bg-blue-50 dark:hover:bg-blue-950/50"
            : "bg-blue-50/80 hover:bg-blue-100 dark:bg-blue-950/40 dark:hover:bg-blue-900/50 shadow-xs"
        } rounded-full transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 cursor-pointer`}
        aria-label={resolvedTitle || "More information"}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        title={`Click to view purpose & breakdown: ${resolvedTitle}`}
      >
        <HelpCircle
          className={`${
            iconSizes[size] || iconSizes.sm
          } transition-transform hover:scale-110 text-blue-600`}
          strokeWidth={2.2}
        />
      </button>

      {/* RENDER MODE 1: Full-Featured Responsive Modal for TRL Scale (Levels 1-9) */}
      {isOpen && hasLevels && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
              style={{
                position: "fixed",
                inset: 0,
                width: "100vw",
                height: "100dvh",
                zIndex: 99999,
              }}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${dialogId}-title`}
              onClick={() => setIsOpen(false)}
            >
              <div
                ref={modalRef}
                className="relative w-full bg-white text-gray-900 rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92dvh] sm:max-h-[85vh] overflow-hidden my-auto animate-in zoom-in-95 duration-200"
                style={{
                  width: "min(680px, calc(100vw - 16px))",
                  maxWidth: "680px",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header in Blue Theme */}
                <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-950 text-white p-5 sm:p-6 relative flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="absolute top-5 right-5 text-blue-200 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Close guide"
                  >
                    <X className="h-5 w-5" />
                  </button>

                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="p-1.5 rounded-lg bg-blue-500/20 text-blue-200 border border-blue-400/30">
                      <Layers className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
                      {preset?.badge || "Maturity Framework"}
                    </span>
                  </div>

                  <h3
                    id={`${dialogId}-title`}
                    className="font-black text-white text-lg sm:text-2xl tracking-tight"
                  >
                    {resolvedTitle}
                  </h3>
                  <p className="text-blue-100/90 text-xs sm:text-sm mt-1 max-w-xl">
                    Technology maturity scale from basic principles (TRL 1) to market deployment (TRL 9).
                  </p>
                </div>

                {/* Minimal Segmented Tabs */}
                <div className="px-4 sm:px-6 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar">
                  {[
                    { id: "all", label: "All Levels (1–9)" },
                    { id: "1-3", label: "1–3 Concept" },
                    { id: "4-6", label: "4–6 Prototype" },
                    { id: "7-9", label: "7–9 Market" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${
                        activeTab === tab.id
                          ? "bg-blue-600 text-white shadow-xs"
                          : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Scrollable Levels List */}
                <div
                  className="flex-1 overflow-y-auto px-4 sm:px-6 py-3 divide-y divide-slate-100 max-h-[58vh]"
                  style={{
                    scrollbarWidth: "thin",
                    scrollbarColor: "#cbd5e1 transparent",
                  }}
                >
                  {filteredLevels.map((lvl) => {
                    const isCurrent =
                      currentValue &&
                      (currentValue === lvl.code ||
                        currentValue === String(lvl.level) ||
                        currentValue.startsWith(lvl.code));

                    return (
                      <div
                        key={lvl.level}
                        className={`py-3 transition-colors ${
                          isCurrent
                            ? "bg-blue-50/70 px-3 -mx-3 rounded-xl border border-blue-200/80"
                            : "hover:bg-slate-50/70 px-3 -mx-3 rounded-xl"
                        }`}
                      >
                        <div className="flex flex-wrap sm:flex-nowrap items-start sm:items-center justify-between gap-2">
                          <div className="flex items-baseline gap-2 min-w-0">
                            <span className="font-mono text-xs font-bold text-blue-700 bg-blue-100 px-2 py-0.5 rounded-md flex-shrink-0">
                              {lvl.code}
                            </span>
                            <span className="text-slate-300 text-xs">·</span>
                            <h4 className="font-bold text-slate-900 text-sm">
                              {lvl.name}
                            </h4>
                          </div>

                          {/* Action button if onSelect provided */}
                          <div className="flex items-center gap-2 flex-shrink-0 self-end sm:self-auto">
                            {isCurrent && (
                              <span className="text-[11px] font-semibold text-blue-700 flex items-center gap-1">
                                <Check className="h-3.5 w-3.5 text-blue-600" />
                                Selected
                              </span>
                            )}
                            {onSelect && (
                              <button
                                type="button"
                                onClick={() => handleSelectLevel(lvl.code)}
                                className={`px-3 py-1 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                                  isCurrent
                                    ? "bg-blue-600 text-white shadow-xs"
                                    : "text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 shadow-2xs"
                                }`}
                              >
                                {isCurrent ? "Keep" : "Select"}
                              </button>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          {lvl.plainExplanation}
                        </p>
                        {lvl.example && (
                          <p className="text-[11.5px] text-slate-500 mt-1 bg-slate-50 p-2 rounded-lg border border-slate-100">
                            <span className="text-slate-700 font-semibold">Typical Indicator: </span>
                            {lvl.example}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Footer in Blue Accent */}
                <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span>NASA / DOST Standard Technology Readiness Framework</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm shadow-blue-500/20 active:scale-95"
                  >
                    Close Guide
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {/* RENDER MODE 2: Comprehensive Blue-Themed Pop-Up Card for Analytics Charts & Ecosystem Metrics */}
      {isOpen && !hasLevels && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
              style={{
                position: "fixed",
                inset: 0,
                width: "100vw",
                height: "100dvh",
                zIndex: 99999,
              }}
              role="dialog"
              aria-modal="true"
              aria-labelledby={`${dialogId}-modal-title`}
              onClick={() => setIsOpen(false)}
            >
              <div
                className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header in Blue Theme */}
                <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-950 text-white p-5 sm:p-6 relative flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="absolute top-5 right-5 text-blue-200 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
                    aria-label="Close explanation"
                  >
                    <X className="w-5 h-5" />
                  </button>

                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="p-1.5 rounded-lg bg-blue-500/20 text-blue-200 border border-blue-400/30">
                      {getHeaderIcon()}
                    </span>
                    <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
                      {preset?.badge || "Ecosystem Analytics Intelligence"}
                    </span>
                  </div>

                  <h2
                    id={`${dialogId}-modal-title`}
                    className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2"
                  >
                    <span>{resolvedTitle}</span>
                  </h2>
                  {preset?.scale && (
                    <span className="text-xs font-medium text-blue-200/80 block mt-0.5">
                      Measurement Scale: {preset.scale}
                    </span>
                  )}
                  <p className="text-xs sm:text-sm text-blue-100/90 mt-1 max-w-xl leading-relaxed">
                    {preset?.summary || resolvedSummary}
                  </p>
                </div>

                {/* Modal Body with Purpose and Breakdown */}
                <div className="p-5 sm:p-6 overflow-y-auto space-y-4 max-h-[62vh] flex-1">
                  {/* Current Value if provided */}
                  {currentValue && (
                    <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-blue-50/80 border border-blue-100 text-xs">
                      <span className="font-semibold text-blue-950">Current Value:</span>
                      <span className="font-bold text-blue-700 text-sm">{currentValue}</span>
                    </div>
                  )}

                  {/* Formula Box if present */}
                  {preset?.formula && (
                    <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                        Calculation Formula
                      </span>
                      <p className="font-mono text-xs font-semibold text-blue-700 leading-snug">
                        {preset.formula}
                      </p>
                    </div>
                  )}

                  {/* Purpose & Objective Box */}
                  <div className="bg-gradient-to-br from-blue-50/80 to-indigo-50/50 border border-blue-100 rounded-xl p-4">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600 flex-shrink-0" />
                      <h4 className="text-xs font-bold text-blue-900 uppercase tracking-wide">
                        Purpose & Strategic Objective
                      </h4>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                      {preset?.purpose || preset?.summary || resolvedSummary}
                    </p>
                  </div>

                  {/* Chart Breakdown Section */}
                  {preset?.breakdown && preset.breakdown.length > 0 && (
                    <div className="pt-1 space-y-2.5">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-indigo-600" />
                        Chart Components & Data Breakdown
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {preset.breakdown.map((item, idx) => (
                          <div
                            key={idx}
                            className="bg-slate-50 hover:bg-slate-100/80 transition-colors border border-slate-200/80 rounded-xl p-3.5 flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="text-xs font-bold text-slate-900">
                                  {item.name}
                                </span>
                                {item.badge && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 border border-blue-200 flex-shrink-0">
                                    {item.badge}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 leading-relaxed">
                                {item.desc}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Standard Sections (if present and no custom breakdown) */}
                  {!preset?.breakdown && preset?.sections && (
                    <div className="space-y-2">
                      <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-indigo-600" />
                        Component Classification
                      </h4>
                      <div className="grid grid-cols-1 gap-2">
                        {preset.sections.map((sec, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2.5 bg-slate-50 p-3 rounded-xl border border-slate-200"
                          >
                            <span className={`h-2.5 w-2.5 rounded-full mt-1 flex-shrink-0 ${sec.color}`} />
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-slate-900 text-xs">
                                {sec.stage}
                              </p>
                              <p className="text-slate-600 text-xs leading-relaxed mt-0.5">
                                {sec.desc}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* How to Interpret / Guidance Box */}
                  {(preset?.guidance || preset?.interpretation) && (
                    <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5">
                      <Info className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                      <div>
                        <h5 className="text-xs font-bold text-amber-900 uppercase tracking-wide">
                          How to Interpret & Actionable Insights
                        </h5>
                        <p className="text-xs text-amber-900/90 mt-0.5 leading-relaxed">
                          {preset.guidance || preset.interpretation}
                        </p>
                      </div>
                    </div>
                  )}

                  {children && (
                    <div className="pt-2 border-t border-slate-100 text-xs text-slate-700">
                      {children}
                    </div>
                  )}
                </div>

                {/* Modal Footer in Blue Theme */}
                <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <CheckCircle2 className="w-4 h-4 text-blue-600" />
                    <span>StartUpSphere Analytics Standard • Verified Methodology</span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsOpen(false)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm shadow-blue-500/20 active:scale-95"
                  >
                    Close Explanation
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
