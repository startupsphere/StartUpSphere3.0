import { getBackendUrl } from "../config/apiConfig";
import { sendGroqChat } from "../services/groqService";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Send, Trash2, X, Bot, User, RotateCcw, ArrowLeft, Zap, WifiOff } from "lucide-react";

export default function GroqAiChat({ currentUser, onClose }) {
  // Get account-specific session storage key for privacy isolation
  const getStorageKey = (user) => {
    if (user && user.id) return `startupsphere_ai_chat_user_${user.id}`;
    if (user && user.email) return `startupsphere_ai_chat_user_${user.email}`;
    return "startupsphere_ai_chat_guest";
  };

  const getInitialMessages = (user) => {
    // Purge any legacy shared localStorage chat to protect account privacy
    try {
      localStorage.removeItem("startupsphere_ai_chat");
    } catch (e) {}

    const key = getStorageKey(user);
    try {
      const saved = sessionStorage.getItem(key);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn("Failed to parse saved session chat history", e);
    }

    const userName = user ? (user.firstname || user.name || "there") : "there";
    return [
      {
        role: "assistant",
        content: `Hello, ${userName}! Welcome to StartUpSphere AI Assistant. I am directly connected to the StartUpSphere live database.\n\nPlease feel free to ask me anything about:\n* **Approved Startups & Technologies** (descriptions, industries, locations)\n* **Technology Readiness Levels (TRL)** & maturity\n* **Registered Stakeholders** (incubators, universities, agencies)\n* **Ecosystem Index Insights (IDI, SI, EBS, EGS)**\n* **Business Compliance in the Philippines (SEC, DTI, BIR)**\n\nHow can I help you explore our startup ecosystem today?`
      }
    ];
  };

  const [messages, setMessages] = useState(() => getInitialMessages(currentUser));
  const prevUserIdRef = useRef(currentUser?.id || currentUser?.email || "guest");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const [dashboardMetrics, setDashboardMetrics] = useState(null);
  const [userStartups, setUserStartups] = useState([]);
  const [allStartups, setAllStartups] = useState([]);
  const [allStakeholders, setAllStakeholders] = useState([]);
  const [fetchingDb, setFetchingDb] = useState(true);
  const [isOffline, setIsOffline] = useState(() => typeof navigator !== "undefined" ? !navigator.onLine : false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Track online/offline status
  useEffect(() => {
    const goOnline = () => setIsOffline(false);
    const goOffline = () => setIsOffline(true);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
    };
  }, []);

  // Switch chat space immediately when switching accounts in the same browser
  useEffect(() => {
    const currentId = currentUser?.id || currentUser?.email || "guest";
    if (prevUserIdRef.current !== currentId) {
      prevUserIdRef.current = currentId;
      setMessages(getInitialMessages(currentUser));
    }
  }, [currentUser]);

  // Scroll to bottom whenever messages list changes
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Save chat history to sessionStorage (strictly tab-scoped and account-isolated)
  useEffect(() => {
    try {
      const key = getStorageKey(currentUser);
      sessionStorage.setItem(key, JSON.stringify(messages));
    } catch (e) {
      console.warn("Failed to save session chat", e);
    }
  }, [messages, currentUser]);

  // Auto-describe pinpointed startup from map heatmap
  useEffect(() => {
    const handleHeatmapClick = async (event) => {
      const startup = event?.detail;
      if (!startup) {
        // Try reading from sessionStorage as a fallback
        const pendingStr = sessionStorage.getItem("pending_ai_startup_desc") || localStorage.getItem("pending_ai_startup_desc");
        if (!pendingStr) return;
        sessionStorage.removeItem("pending_ai_startup_desc");
        localStorage.removeItem("pending_ai_startup_desc");
        try {
          describeStartup(JSON.parse(pendingStr));
        } catch (e) {
          console.error(e);
        }
      } else {
        sessionStorage.removeItem("pending_ai_startup_desc");
        localStorage.removeItem("pending_ai_startup_desc");
        describeStartup(startup);
      }
    };

    const describeStartup = async (startupInfo) => {
      const { id, companyName } = startupInfo;
      if (!id) return;

      try {
        // 1. Add the user's click message to the chat log
        const userMsgText = `Describe what the pinpointed startup "${companyName}" on the heatmap is all about.`;
        setMessages((prev) => [...prev, { role: "user", content: userMsgText }]);
        setLoading(true);

        const backendUrl = getBackendUrl() || "http://localhost:8080";

        // 2. Fetch the live database record for this startup
        let startupDetails = null;
        try {
          const detailRes = await fetch(`${backendUrl}/startups/${id}`, {
            credentials: "include"
          });
          if (detailRes.ok) {
            startupDetails = await detailRes.json();
          }
        } catch (e) {
          console.error("Groq AI failed to fetch pending startup details:", e);
        }

        // 3. Format dynamic system instructions and prompt
        const systemInstruction = 
          "You are the StartUpSphere AI Assistant, an expert startup advisor and data analyst strictly dedicated to the StartUpSphere platform. " +
          "You have direct, real-time read-only access to the platform's database and dashboard metrics. " +
          "Keep your tone sharp, engaging, highly professional, encouraging, and direct. Format your output nicely with clean bullet points and bold headers if needed.\n\n" +
          "**CRITICAL RESPONSE RULES:**\n" +
          "- The user has clicked on this startup's pinpoint on the live map.\n" +
          "- Respond DIRECTLY by introducing and describing the startup based STRICTLY on its database record provided below.\n" +
          "- Describe what they do, their industry, location, and potential in clear, accurate terms.\n" +
          "- Never hallucinate or invent features, metrics, or partnerships not present in the record.\n" +
          "- Avoid conversational pleasantries (e.g. do NOT say 'Sure! Here is the description...'). Start your response directly with the startup's name and description.\n" +
          "- Limit the answer to 2-3 concise paragraphs.";

        let detailContext = `\n\n=== LIVE STARTUP DATABASE RECORD ===\n`;
        if (startupDetails) {
          detailContext += JSON.stringify(startupDetails, null, 2);
        } else {
          detailContext += `Startup ID: ${id}\nCompany Name: ${companyName}\n(Detailed record could not be retrieved from database, describe what is known or encourage the user to explore the startup card.)`;
        }

        const prompt = `${detailContext}\n\nUser Question: Describe what the pinpointed startup "${companyName}" on the heatmap is all about.`;

        const aiText = await sendGroqChat({
          systemInstruction,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
        });

        setMessages((prev) => [...prev, { role: "assistant", content: aiText }]);
      } catch (err) {
        console.error("Failed to auto-describe startup from heatmap with Groq:", err);
        const isNetworkError =
          err.code === "NETWORK_OFFLINE" ||
          !navigator.onLine ||
          err.message?.toLowerCase().includes("failed to fetch") ||
          err.message?.toLowerCase().includes("network") ||
          err.message?.toLowerCase().includes("internet connection") ||
          err.message?.toLowerCase().includes("load failed");

        if (isNetworkError) {
          setIsOffline(true);
          setMessages((prev) => [
            ...prev,
            {
              role: "assistant",
              content: "⚠️ **Internet Connection Lost**\n\nIt looks like you're offline. Please check your internet connection and try again."
            }
          ]);
        } else {
          setMessages((prev) => [
            ...prev,
            { role: "assistant", content: `⚠️ Error loading map pinpoint description: ${err.message}` }
          ]);
        }
      } finally {
        setLoading(false);
      }
    };

    // Register listener for heatmap clicks while open
    window.addEventListener("open-ai-chat-with-startup", handleHeatmapClick);

    // Also check on mount if there is a pending startup description in sessionStorage
    const pendingStr = sessionStorage.getItem("pending_ai_startup_desc") || localStorage.getItem("pending_ai_startup_desc");
    if (pendingStr) {
      sessionStorage.removeItem("pending_ai_startup_desc");
      localStorage.removeItem("pending_ai_startup_desc");
      try {
        describeStartup(JSON.parse(pendingStr));
      } catch (e) {
        console.error(e);
      }
    }

    return () => {
      window.removeEventListener("open-ai-chat-with-startup", handleHeatmapClick);
    };
  }, []);

  // Fetch live database and dashboard metrics on mount
  useEffect(() => {
    const fetchDatabaseDetails = async () => {
      try {
        setFetchingDb(true);
        const backendUrl = getBackendUrl() || "http://localhost:8080";
        
        // 1. Fetch Global Ecosystem Metrics
        try {
          const metricsRes = await fetch(`${backendUrl}/api/metrics/dashboard`, {
            credentials: "include"
          });
          if (metricsRes.ok) {
            const metricsData = await metricsRes.json();
            setDashboardMetrics(metricsData);
          }
        } catch (e) {
          console.error("Groq AI chat failed to fetch global metrics:", e);
        }

        // 2. Fetch User's Startups & their details
        try {
          const startupsRes = await fetch(`${backendUrl}/startups/my-startups/details`, {
            credentials: "include"
          });
          if (startupsRes.ok) {
            const startupsList = await startupsRes.json();
            
            // For each user startup, fetch metrics
            const enrichedStartups = await Promise.all(
              startupsList.map(async (startup) => {
                try {
                  const [likesRes, bookmarksRes, viewsRes] = await Promise.all([
                    fetch(`${backendUrl}/api/likes/count/startup/${startup.id}`, { credentials: "include" }),
                    fetch(`${backendUrl}/api/bookmarks/count/startup/${startup.id}`, { credentials: "include" }),
                    fetch(`${backendUrl}/startups/${startup.id}/view-count`, { credentials: "include" })
                  ]);
                  const likes = likesRes.ok ? await likesRes.json() : 0;
                  const bookmarks = bookmarksRes.ok ? await bookmarksRes.json() : 0;
                  const views = viewsRes.ok ? await viewsRes.json() : 0;
                  return { ...startup, likes, bookmarks, views };
                } catch (err) {
                  console.error(`AI failed to fetch metrics for startup ${startup.id}:`, err);
                  return startup;
                }
              })
            );
            
            setUserStartups(enrichedStartups);
          }
        } catch (e) {
          console.error("Groq AI chat failed to fetch user startups:", e);
        }

        // 3. Fetch All Approved Startups in the platform directory
        try {
          const approvedRes = await fetch(
            `${backendUrl}/startups/approved?page=0&size=200&sortBy=companyName&sortDir=ASC`,
            { credentials: "include" }
          );
          if (approvedRes.ok) {
            const approvedData = await approvedRes.json();
            setAllStartups(approvedData.content || []);
          }
        } catch (e) {
          console.error("Groq AI chat failed to fetch approved startups:", e);
        }

        // 4. Fetch All Stakeholders in the platform directory
        try {
          const stakeholdersRes = await fetch(`${backendUrl}/stakeholders`, {
            credentials: "include"
          });
          if (stakeholdersRes.ok) {
            const stakeholdersData = await stakeholdersRes.json();
            setAllStakeholders(Array.isArray(stakeholdersData) ? stakeholdersData : []);
          }
        } catch (e) {
          console.error("Groq AI chat failed to fetch stakeholders:", e);
        }
      } catch (err) {
        console.error("Failed to load database context for Groq AI:", err);
      } finally {
        setFetchingDb(false);
      }
    };

    fetchDatabaseDetails();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      // Format system instructions with strict domain guardrails and database grounding
      let systemInstruction = 
        "You are the StartUpSphere AI Assistant, an expert startup advisor and data analyst strictly dedicated to the StartUpSphere platform. " +
        "You have direct, real-time read-only access to StartUpSphere's live database of approved startups, stakeholders, and ecosystem analytics.\n\n" +
        "**CRITICAL DOMAIN GUARDRAILS & DATABASE GROUNDING RULES:**\n" +
        "1. **STRICT DOMAIN BOUNDARY**: You are ONLY allowed to discuss StartUpSphere, its registered startups, stakeholders, ecosystem metrics (TRL, IDI, SI, EBS, EGS), Philippine startup compliance (BIR, SEC, DTI), and venture scaling. " +
        "If the user asks about ANYTHING unrelated to StartUpSphere, startups, or entrepreneurship (such as cooking recipes, celebrities, gaming, sports, general coding trivia, movies, weather, jokes, or random general knowledge), you MUST POLITELY AND FIRMLY REFUSE to answer. State clearly: \"I am specifically dedicated to the StartUpSphere ecosystem and its database. I can only assist with inquiries regarding our registered startups, stakeholders, ecosystem metrics, and venture development.\"\n" +
        "2. **GROUND ALL FACTUAL ANSWERS IN DATABASE**: When answering questions about startups, stakeholders, founders, industries, or locations, use ONLY the verified database records provided below. NEVER invent, fabricate, or hallucinate startups, figures, or partnerships not present in this database.\n" +
        "3. **IF NOT IN DATABASE**: If the user asks about a company, startup, or stakeholder that does not appear in the StartUpSphere database, clearly state that it is not registered in the StartUpSphere directory.\n" +
        "4. **COMMUNICATION STYLE**: Keep your tone professional, concise, and direct. Eliminate conversational filler or preambles (do NOT say 'Sure!', 'I would be happy to help', or 'Here is the data'). Start directly with the core summary or answer.\n" +
        "5. **METRICS DEFINITIONS**:\n" +
        "   - **TRL (Technology Readiness Level)**: 1-3 Concept, 4-6 Prototype/Validation, 7-9 Commercial/Market-Ready.\n" +
        "   - **IDI (Innovation Density Index)**: Concentration of active startups in a geographic or industry hub.\n" +
        "   - **SI (Support Index)**: Depth of incubation, accelerator, and academic lab backing.\n" +
        "   - **EBS (Ecosystem Balance Score)**: Health between startup demand and support resources (0-10 scale).\n" +
        "   - **EGS (Ecosystem Gap Score)**: Deficits in capital, mentorship, or regulatory backing (lower is better).\n" +
        "   - **Government Compliance**: State of BIR, SEC, and DTI registration.\n" +
        "- Keep structured data concise and vertical-friendly (avoid ultra-wide tables; prefer clean lists or compact 2-4 column summaries).";

      // Security & Privacy: Limit AI context strictly to name and platform role.
      if (currentUser) {
        const sanitizedName = `${currentUser.firstname || ""} ${currentUser.lastname || ""}`.trim();
        const sanitizedRole = currentUser.role || "USER";
        
        systemInstruction += `\nThe user you are talking to is logged in. Profile: Name: ${sanitizedName}, Platform Role: ${sanitizedRole}.`;
      }

      // Inject Live System Database Context into the prompt
      let dbContext = "\n\n=== LIVE SYSTEM DATABASE & DASHBOARD CONTEXT ===";
      if (dashboardMetrics) {
        dbContext += `\n**Global Platform Ecosystem Stats:**` +
          `\n- Total Registered Startups: ${dashboardMetrics.totalStartups}` +
          `\n- Total Registered SMEs: ${dashboardMetrics.totalSmes}` +
          `\n- Total Support Entities: ${dashboardMetrics.totalSupportEntities} (including ${dashboardMetrics.totalSupport} general support, ${dashboardMetrics.totalHei} Higher Education Institutions, ${dashboardMetrics.totalGov} Government units, ${dashboardMetrics.totalResearch} Research bodies)` +
          `\n- Innovation Density Index (IDI): ${dashboardMetrics.idi}` +
          `\n- Support Index (SI): ${dashboardMetrics.si}` +
          `\n- Ecosystem Balance Score (EBS): ${dashboardMetrics.ebs}` +
          `\n- Ecosystem Gap Score (EGS): ${dashboardMetrics.egs}`;
      } else {
        dbContext += `\nNo global platform metrics could be retrieved. Default to explaining the concept of IDI, SI, EBS, and EGS conceptually.`;
      }

      if (userStartups && userStartups.length > 0) {
        dbContext += `\n\n**The Logged-in User's Startups & Performance Metrics:**`;
        userStartups.forEach((startup, i) => {
          dbContext += `\n${i + 1}. "${startup.companyName}" (Industry: ${startup.industry || "N/A"}, Location: ${startup.locationName || "N/A"})` +
            `\n   - Views: ${startup.views || 0} | Likes: ${startup.likes || 0} | Bookmarks: ${startup.bookmarks || 0}`;
        });
      }

      // Inject Verified Database Directory of Approved Startups (compact summary for token efficiency)
      if (allStartups && allStartups.length > 0) {
        dbContext += `\n\n**Approved Startups in StartUpSphere Database (${allStartups.length} Total):**`;
        allStartups.forEach((s, i) => {
          dbContext += `\n${i + 1}. **${s.companyName || "Unnamed"}** (Industry: ${s.industry || "General"}, Location: ${s.locationName || s.city || "Cebu"}, TRL: ${s.trlLevel || "N/A"}${s.fundingStage ? `, Stage: ${s.fundingStage}` : ""})`;
        });
      }

      // Inject Verified Database Directory of Stakeholders
      if (allStakeholders && allStakeholders.length > 0) {
        dbContext += `\n\n**Registered Stakeholders in StartUpSphere Database (${allStakeholders.length} Total):**`;
        allStakeholders.forEach((st, i) => {
          dbContext += `\n${i + 1}. **${st.name || "Unnamed"}** (${st.locationName || st.city || "Cebu"}${st.email ? `, Email: ${st.email}` : ""})`;
        });
      }

      systemInstruction += dbContext;

      // Send chat history and prompt to Groq with low temperature for factual accuracy
      const historyToSend = messages.slice(-6); // Keep last 6 messages to stay well within TPM limits
      const aiText = await sendGroqChat({
        systemInstruction,
        messages: [...historyToSend, { role: "user", content: userMessage }],
        temperature: 0.2,
      });

      setMessages((prev) => [...prev, { role: "assistant", content: aiText }]);
    } catch (error) {
      console.error("Groq AI error:", error);
      const isNetworkError =
        error.code === "NETWORK_OFFLINE" ||
        !navigator.onLine ||
        error.message?.toLowerCase().includes("failed to fetch") ||
        error.message?.toLowerCase().includes("network") ||
        error.message?.toLowerCase().includes("internet connection") ||
        error.message?.toLowerCase().includes("load failed");

      if (isNetworkError) {
        setIsOffline(true);
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content: "⚠️ **Internet Connection Lost**\n\nIt looks like you're offline. Please check your internet connection and try again."
          }
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: `⚠️ Error: ${error.message}` }
        ]);
      }
    } finally {
      setLoading(false);
    }
  };

  const clearChat = () => {
    const initialMsg = [
      {
        role: "assistant",
        content: "Hello! Chat cleared. AI Agent is ready to advise you on your next big startup idea, finding partners, or platform mechanics on StartUpSphere!"
      }
    ];
    setMessages(initialMsg);
    try {
      const key = getStorageKey(currentUser);
      sessionStorage.removeItem(key);
      localStorage.removeItem("startupsphere_ai_chat");
    } catch (e) {}
  };

  return (
    <motion.div
      data-theme="light"
      initial={{ x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", damping: 25, stiffness: 200 }}
      className="fixed inset-x-0 top-14 bottom-16 md:top-0 md:bottom-0 md:right-0 md:left-auto z-[120] md:h-screen sidebar-drawer-420 border-l border-gray-200 bg-white text-gray-800 shadow-[-10px_0_30px_rgba(0,0,0,0.12)] flex flex-col"
      style={{
        width: isMobile ? "100%" : "420px",
        maxWidth: isMobile ? "100vw" : "420px",
      }}
    >
      {/* Uniform StartUpSphere Light Header */}
      <div className="px-4 py-3 bg-white border-b border-slate-200 flex items-center justify-between relative z-10 flex-shrink-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 hover:text-indigo-700 transition-colors cursor-pointer text-xs font-semibold border border-slate-200/90"
            aria-label="Back"
            title="Back"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back</span>
          </button>

          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center text-white shadow-xs flex-shrink-0"
            style={{ background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)" }}
          >
            <Sparkles className="h-4 w-4 text-white" />
          </div>

          <div className="min-w-0">
            <h3 className="font-bold text-sm text-slate-900 tracking-tight leading-tight truncate">
              AI Assistant
            </h3>
            <div className="flex items-center gap-1 mt-0.5">
              <span className={`w-1.5 h-1.5 rounded-full ${isOffline ? "bg-rose-500" : "bg-emerald-500"}`}></span>
              <span className={`text-[11px] font-semibold ${isOffline ? "text-rose-600" : "text-emerald-600"}`}>
                {isOffline ? "Offline" : "Online"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-1 flex-shrink-0">
          <button
            type="button"
            onClick={clearChat}
            className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            title="Clear Chat"
            aria-label="Clear Chat"
          >
            <Trash2 className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Offline Banner */}
      <AnimatePresence>
        {isOffline && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex items-center gap-2 px-4 py-2.5 bg-rose-50 border-b border-rose-200 text-rose-700 text-xs font-medium flex-shrink-0"
          >
            <WifiOff className="h-3.5 w-3.5 flex-shrink-0 text-rose-500" />
            <span>Internet connection lost. Reconnect to use AI Assistant.</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Message List Container — Strict Vertical Scroll Only */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-4 space-y-4 bg-slate-50/70">
        <AnimatePresence initial={false}>
          {messages.map((msg, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, y: 10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2 }}
              className={`flex min-w-0 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div className={`flex items-start min-w-0 max-w-[92%] gap-2 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}>
                {/* Avatar Icon */}
                {msg.role === "user" ? (
                  <div
                    className="h-8 w-8 rounded-full flex items-center justify-center shadow-xs flex-shrink-0 overflow-hidden text-white font-bold text-xs"
                    style={
                      currentUser?.profilePicture
                        ? { backgroundColor: "#f1f5f9" }
                        : { background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)" }
                    }
                  >
                    {currentUser?.profilePicture ? (
                      <img src={currentUser.profilePicture} alt="You" className="w-full h-full object-cover" />
                    ) : currentUser?.firstname ? (
                      `${currentUser.firstname?.[0] ?? ""}${currentUser.lastname?.[0] ?? ""}`.toUpperCase()
                    ) : (
                      <User className="h-4 w-4 text-white" />
                    )}
                  </div>
                ) : (
                  <div
                    className="h-8 w-8 rounded-full flex items-center justify-center shadow-xs flex-shrink-0 text-white ring-2 ring-indigo-500/15"
                    style={{ background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)" }}
                  >
                    <Sparkles className="h-4 w-4 text-white" />
                  </div>
                )}

                {/* Message Bubble — Vertical Wrap Only */}
                <div
                  className={`min-w-0 max-w-full overflow-x-hidden break-words [overflow-wrap:anywhere] px-3.5 py-3 rounded-2xl shadow-2xs text-[13px] leading-relaxed border ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white border-indigo-600 rounded-tr-sm"
                      : "bg-white text-slate-700 border-slate-200/80 rounded-tl-sm"
                  }`}
                >
                  <div className="space-y-1 min-w-0 max-w-full">
                    {renderFormattedContent(msg.content, msg.role)}
                  </div>
                </div>
              </div>
            </motion.div>
          ))}

          {/* Typing Loading State */}
          {loading && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex justify-start"
            >
              <div className="flex items-start max-w-[92%] gap-2">
                <div
                  className="h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 shadow-xs text-white ring-2 ring-indigo-500/15"
                  style={{ background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)" }}
                >
                  <Sparkles className="h-4 w-4 animate-pulse text-white" />
                </div>
                <div className="bg-white text-slate-500 border border-slate-200/80 px-3.5 py-3 rounded-2xl rounded-tl-sm shadow-2xs flex items-center space-x-2">
                  <span className="text-xs text-slate-500 font-medium">AI Assistant is thinking</span>
                  <div className="flex space-x-1">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Footer Input Area */}
      <form onSubmit={handleSend} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
        <button
          type="button"
          onClick={clearChat}
          className="h-10 w-10 flex items-center justify-center rounded-xl bg-slate-50 text-slate-500 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-all cursor-pointer border border-slate-200 flex-shrink-0"
          title="Reset Conversation"
        >
          <RotateCcw className="h-4 w-4 stroke-[2.2]" />
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={isOffline ? "No internet connection..." : "Ask AI Assistant..."}
          disabled={loading || isOffline}
          className="flex-1 min-w-0 px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white disabled:opacity-50 transition-all"
        />
        <button
          type="submit"
          disabled={!input.trim() || loading || isOffline}
          className={`h-10 w-10 flex items-center justify-center rounded-xl transition-all cursor-pointer flex-shrink-0 border ${
            !input.trim() || loading || isOffline
              ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
              : "bg-indigo-600 hover:bg-indigo-700 border-indigo-600 text-white shadow-xs"
          }`}
          title={isOffline ? "No internet connection" : "Send Message"}
        >
          {isOffline
            ? <WifiOff className="h-4 w-4 text-slate-400" />
            : <Send className={`h-4 w-4 stroke-[2.2] ${!input.trim() || loading ? "text-slate-400" : "text-white"}`} />
          }
        </button>
      </form>
    </motion.div>
  );
}

function renderFormattedContent(text, role) {
  if (!text) return null;

  const rawLines = text.split("\n");
  const isUser = role === "user";

  const textColor = isUser ? "text-white" : "text-gray-700";
  const headerColor = isUser ? "text-white" : "text-gray-900";
  const listDotColor = isUser ? "text-white" : "text-gray-700";

  const elements = [];
  let tableBuffer = [];

  const flushTable = (keyPrefix) => {
    if (tableBuffer.length === 0) return;

    // Parse markdown table rows (skipping separator row like |---|---|)
    const rows = tableBuffer
      .filter((r) => !r.match(/^\|\s*[-:]+[-| :]*\|$/))
      .map((r) => {
        const parts = r.split("|").map((c) => c.trim());
        return parts.slice(1, parts.length - 1);
      })
      .filter((r) => r.length > 0);

    if (rows.length > 0) {
      const headerRow = rows[0];
      const bodyRows = rows.slice(1);

      // Render as vertical stacked cards — ZERO horizontal scrolling!
      elements.push(
        <div key={`table-${keyPrefix}`} className="my-2.5 space-y-2 w-full max-w-full overflow-x-hidden">
          {bodyRows.length > 0 ? (
            bodyRows.map((row, rIdx) => {
              const titleLabel = headerRow[0] || "";
              const titleVal = row[0] || "";
              const detailCols = row.slice(1);

              return (
                <div
                  key={rIdx}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/70 overflow-hidden"
                >
                  {/* Card Top Bar (First Column) */}
                  <div className="px-3 py-2 bg-white border-b border-slate-200/70 flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1 break-words">
                      {titleLabel && (
                        <span className="block text-[10px] font-bold uppercase tracking-wider text-slate-400">
                          {parseInlineFormatting(titleLabel, false)}
                        </span>
                      )}
                      <span className="text-xs font-bold text-slate-900 break-words">
                        {parseInlineFormatting(titleVal, false)}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 shrink-0">
                      #{rIdx + 1}
                    </span>
                  </div>

                  {/* Remaining Columns Stacked Vertically */}
                  {detailCols.length > 0 && (
                    <div className="px-3 py-2 space-y-1.5">
                      {detailCols.map((cell, cIdx) => {
                        const colHeader = headerRow[cIdx + 1] || `Field ${cIdx + 2}`;
                        return (
                          <div
                            key={cIdx}
                            className="flex flex-col text-xs leading-snug break-words"
                          >
                            <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                              {parseInlineFormatting(colHeader, false)}
                            </span>
                            <span className="text-slate-700 font-medium break-words">
                              {parseInlineFormatting(cell || "—", false)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 space-y-1">
              {headerRow.map((cell, cIdx) => (
                <div key={cIdx} className="text-xs font-semibold text-slate-800 break-words">
                  {parseInlineFormatting(cell, false)}
                </div>
              ))}
            </div>
          )}
        </div>
      );
    }
    tableBuffer = [];
  };

  rawLines.forEach((line, lineIndex) => {
    const trimmed = line.trim();

    // Check if line is part of a markdown table
    if (trimmed.startsWith("|") && trimmed.endsWith("|")) {
      tableBuffer.push(trimmed);
      return;
    } else {
      flushTable(lineIndex);
    }

    // 1. Handle Headers
    if (line.startsWith("### ")) {
      elements.push(
        <h5 key={lineIndex} className={`font-bold text-sm mt-3 mb-1.5 ${headerColor}`}>
          {parseInlineFormatting(line.substring(4), isUser)}
        </h5>
      );
      return;
    }
    if (line.startsWith("## ") || line.startsWith("##")) {
      const cleanLine = line.startsWith("## ") ? line.substring(3) : line.substring(2);
      elements.push(
        <h4 key={lineIndex} className={`font-bold text-base mt-4 mb-2 ${headerColor}`}>
          {parseInlineFormatting(cleanLine, isUser)}
        </h4>
      );
      return;
    }
    if (line.startsWith("# ")) {
      elements.push(
        <h3 key={lineIndex} className={`font-bold text-lg mt-4 mb-2 ${headerColor} border-b ${isUser ? 'border-white/20' : 'border-gray-100'} pb-1`}>
          {parseInlineFormatting(line.substring(2), isUser)}
        </h3>
      );
      return;
    }

    // 2. Handle Blockquotes / Callout Highlights
    if (line.startsWith("> ")) {
      elements.push(
        <div key={lineIndex} className={`p-2.5 my-2 rounded-lg border-l-4 ${isUser ? 'bg-white/10 border-white text-white' : 'bg-indigo-50/70 border-indigo-500 text-indigo-900'} text-xs font-medium`}>
          {parseInlineFormatting(line.substring(2), isUser)}
        </div>
      );
      return;
    }

    // 3. Handle Bullet Lists (uniform dot alignment & consistent typography)
    if (trimmed.startsWith("* ") || trimmed.startsWith("- ")) {
      elements.push(
        <div key={lineIndex} className="flex items-start gap-2 my-1 pl-0.5 min-w-0">
          <span
            className={`w-1.5 h-1.5 rounded-full mt-2 flex-shrink-0 ${
              isUser ? "bg-white/80" : "bg-indigo-500"
            }`}
          />
          <span className={`${textColor} text-[13px] leading-relaxed min-w-0 break-words`}>
            {parseInlineFormatting(trimmed.substring(2), isUser)}
          </span>
        </div>
      );
      return;
    }

    // 4. Handle Numbered Lists
    const numMatch = trimmed.match(/^(\d+)\.\s+(.*)/);
    if (numMatch) {
      elements.push(
        <div key={lineIndex} className="flex items-start gap-2 my-1.5 min-w-0">
          <span className={`inline-flex items-center justify-center h-4.5 w-4.5 rounded-full text-[10px] font-bold flex-shrink-0 mt-0.5 ${isUser ? 'bg-white text-indigo-600' : 'bg-indigo-50 text-indigo-700 border border-indigo-200/80'}`}>
            {numMatch[1]}
          </span>
          <span className={`${textColor} text-[13px] leading-relaxed min-w-0 break-words`}>
            {parseInlineFormatting(numMatch[2], isUser)}
          </span>
        </div>
      );
      return;
    }

    // 5. Empty spacer
    if (trimmed === "") {
      elements.push(<div key={lineIndex} className="h-1.5" />);
      return;
    }

    // 6. Standard paragraphs
    elements.push(
      <p key={lineIndex} className={`my-1 ${textColor} leading-relaxed text-[13px] break-words`}>
        {parseInlineFormatting(line, isUser)}
      </p>
    );
  });

  flushTable("end");
  return elements;
}

function parseInlineFormatting(text, isUser) {
  const tokens = [];
  let remaining = text;

  while (remaining) {
    const boldMatch = remaining.match(/(\*\*|__)(.*?)\1/);
    const italicMatch = remaining.match(/(\*|_)(.*?)\1/);
    const underlineMatch = remaining.match(/<u>(.*?)<\/u>/i);

    let firstMatch = null;
    let type = null;

    if (boldMatch && (!firstMatch || boldMatch.index < firstMatch.index)) {
      firstMatch = boldMatch;
      type = "bold";
    }
    if (italicMatch && (!firstMatch || italicMatch.index < firstMatch.index)) {
      firstMatch = italicMatch;
      type = "italic";
    }
    if (underlineMatch && (!firstMatch || underlineMatch.index < firstMatch.index)) {
      firstMatch = underlineMatch;
      type = "underline";
    }

    if (!firstMatch) {
      tokens.push({ type: "text", content: remaining });
      break;
    }

    if (firstMatch.index > 0) {
      tokens.push({
        type: "text",
        content: remaining.substring(0, firstMatch.index),
      });
    }

    tokens.push({
      type: type,
      content: firstMatch[2] || firstMatch[1],
    });

    remaining = remaining.substring(firstMatch.index + firstMatch[0].length);
  }

  return tokens.map((token, index) => {
    switch (token.type) {
      case "bold":
        return <strong key={index} className={`font-semibold ${isUser ? "text-white" : "text-slate-900"}`}>{token.content}</strong>;
      case "italic":
        return <em key={index} className={`italic ${isUser ? "text-white" : "text-gray-800"}`}>{token.content}</em>;
      case "underline":
        return <span key={index} className={`underline ${isUser ? "decoration-white" : "decoration-indigo-400"} decoration-2`}>{token.content}</span>;
      default:
        return token.content;
    }
  });
}
