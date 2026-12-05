import { useState, useEffect, memo, useRef } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { getBackendUrl, getAuthHeaders } from "../config/apiConfig";
import Login from "../modals/Login";
import Signup from "../modals/Signup";
import { motion, AnimatePresence } from "framer-motion";
import { CiLocationOn } from "react-icons/ci";
import { FaGlobe } from "react-icons/fa";
import { FaBookmark } from "react-icons/fa6";
import { MdKeyboardReturn } from "react-icons/md";
import Bookmarks from "./Bookmarks"; // Import the Bookmarks component
import { FaHeart } from "react-icons/fa";
import { RiLoginBoxFill } from "react-icons/ri";
import { LuLayoutDashboard } from "react-icons/lu";
import { FaRegEye } from "react-icons/fa";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Award, Trophy, Sparkles, User, RotateCcw, DollarSign, FileCheck, FileX, Clock, Users, Coins, Briefcase } from "lucide-react";
import InvestmentInterestModal from "../modals/InvestmentInterestModal";
import FindInvestorsModal from "../modals/FindInvestorsModal";
import GroqAiChat from "../components/GroqAiChat";
import { MdClose, MdOutlineLink, MdLocationOn } from "react-icons/md";
import { FaRegHeart, FaRegBookmark, FaPhone, FaFacebook } from "react-icons/fa";
import { BsCalendarEvent, BsPeople, BsBriefcase } from "react-icons/bs";
import { HiOutlineMail } from "react-icons/hi";
import { FaBell } from "react-icons/fa";
import TooltipInfo from "../components/TooltipInfo";

// Helper to format operating hours compactly and cleanly
export const formatOperatingHours = (hoursStr) => {
  if (!hoursStr || typeof hoursStr !== "string" || hoursStr.trim() === "") {
    return { days: "N/A", times: null, full: "N/A" };
  }

  const raw = hoursStr.trim();
  const colonIndex = raw.indexOf(":");

  const formatTime = (t) => {
    if (!t) return "";
    const clean = t.trim();
    const match = clean.match(/^(\d{1,2}):(\d{2})$/);
    if (!match) return clean;
    let hour = parseInt(match[1], 10);
    const minute = match[2];
    const ampm = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return `${hour}:${minute} ${ampm}`;
  };

  if (colonIndex === -1) {
    if (raw.includes("-")) {
      const parts = raw.split("-");
      if (parts.length === 2 && (parts[0].includes(":") || parts[1].includes(":"))) {
        return {
          days: "Schedule",
          times: `${formatTime(parts[0])} – ${formatTime(parts[1])}`,
          full: `${formatTime(parts[0])} – ${formatTime(parts[1])}`
        };
      }
    }
    return { days: raw, times: null, full: raw };
  }

  const daysPart = raw.substring(0, colonIndex).trim();
  const timesPart = raw.substring(colonIndex + 1).trim();

  let formattedTimes = timesPart;
  if (timesPart.includes("-")) {
    const parts = timesPart.split("-");
    if (parts.length === 2) {
      formattedTimes = `${formatTime(parts[0])} – ${formatTime(parts[1])}`;
    }
  }

  const dayAbbr = {
    monday: "Mon",
    tuesday: "Tue",
    wednesday: "Wed",
    thursday: "Thu",
    friday: "Fri",
    saturday: "Sat",
    sunday: "Sun",
  };

  const rawDays = daysPart.toLowerCase();
  const hasMon = rawDays.includes("monday");
  const hasTue = rawDays.includes("tuesday");
  const hasWed = rawDays.includes("wednesday");
  const hasThu = rawDays.includes("thursday");
  const hasFri = rawDays.includes("friday");
  const hasSat = rawDays.includes("saturday");
  const hasSun = rawDays.includes("sunday");

  let formattedDays = daysPart;

  if (hasMon && hasTue && hasWed && hasThu && hasFri && hasSat && hasSun) {
    formattedDays = "Mon – Sun";
  } else if (hasMon && hasTue && hasWed && hasThu && hasFri && !hasSat && !hasSun) {
    formattedDays = "Mon – Fri";
  } else if (!hasMon && !hasTue && !hasWed && !hasThu && !hasFri && hasSat && hasSun) {
    formattedDays = "Sat – Sun";
  } else {
    const tokens = daysPart.split(/[,\s]+/).filter(Boolean);
    const abbrList = tokens.map((t) => {
      const clean = t.toLowerCase().replace(/[^a-z]/g, "");
      return dayAbbr[clean] || t;
    });
    const uniqueAbbr = [...new Set(abbrList)];
    formattedDays = uniqueAbbr.join(", ");
  }

  return {
    days: formattedDays,
    times: formattedTimes,
    full: `${formattedDays}: ${formattedTimes}`
  };
};

// Modern StartupLogo helper with robust fallback avatar
const StartupLogo = memo(({ startup }) => {
  const [imageError, setImageError] = useState(false);
  const initials = startup?.companyName
    ? startup.companyName
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase()
    : "S";

  if (!imageError && startup?.id) {
    return (
      <img
        src={`${getBackendUrl()}/startups/${startup.id}/photo`}
        alt={startup.companyName}
        className="h-11 w-11 rounded-xl object-cover border border-gray-100 shadow-xs group-hover:scale-105 transition-transform"
        onError={() => setImageError(true)}
      />
    );
  }

  return (
    <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-xs uppercase tracking-wider group-hover:scale-105 transition-transform flex-shrink-0">
      {initials}
    </div>
  );
});

// Memoized StakeholderCard component with modern elevated aesthetics
const StakeholderCard = memo(({ stakeholder, onClick }) => {
  // Extract first letter of first and last name for avatar
  const getInitials = (name) => {
    if (!name) return "S";
    const names = name.split(" ").filter(Boolean);
    if (names.length === 1) return names[0].charAt(0).toUpperCase();
    return `${names[0].charAt(0)}${names[names.length - 1].charAt(0)}`.toUpperCase();
  };

  // Format location with fallbacks
  const getLocation = () => {
    if (stakeholder.region) return stakeholder.region;
    const city = stakeholder.city || "";
    const province = stakeholder.province || "";
    if (city && province) return `${city}, ${province}`;
    if (city) return city;
    if (province) return province;
    if (stakeholder.locationName) return stakeholder.locationName;
    return "Location N/A";
  };

  return (
    <div
      onClick={() => onClick(stakeholder)}
      className="bg-white rounded-xl border border-gray-100 hover:border-indigo-200 hover:shadow-md transition-all duration-200 p-3.5 cursor-pointer group hover:-translate-y-0.5"
    >
      <div className="flex items-start gap-3">
        {/* Stakeholder Avatar with gradient initials */}
        <div className="flex-shrink-0">
          <div className="h-11 w-11 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center border border-indigo-100 text-white font-bold text-xs uppercase shadow-xs group-hover:scale-105 transition-transform">
            {getInitials(stakeholder.name)}
          </div>
        </div>

        {/* Stakeholder Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1 mb-1">
            <h3 className="text-sm font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors truncate">
              {stakeholder.name || "Unnamed Stakeholder"}
            </h3>
            {stakeholder.sector && (
              <span className={`flex-shrink-0 text-[10px] font-medium px-1.5 py-0.5 rounded border truncate max-w-[90px] ${
                stakeholder.isInvestor
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-indigo-50 text-indigo-700 border-indigo-100/60"
              }`}>
                {stakeholder.sector}
              </span>
            )}
          </div>

          {stakeholder.organization && (
            <div className="mb-1.5">
              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium text-blue-700 bg-blue-50/80 rounded-md border border-blue-100/60 truncate max-w-[200px]">
                {stakeholder.organization}
              </span>
            </div>
          )}

          {/* Email */}
          <p className="text-xs text-gray-500 mb-2 truncate flex items-center">
            <HiOutlineMail className="mr-1.5 h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
            <span className="truncate">{stakeholder.email || "Email not provided"}</span>
          </p>

          <div className="flex items-center justify-between pt-1.5 border-t border-gray-50 text-[11px] text-gray-400">
            {/* Location */}
            <div className="flex items-center min-w-0 pr-2">
              <MdLocationOn className="mr-1 h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
              <span className="truncate max-w-[130px]">{getLocation()}</span>
            </div>

            {/* Phone */}
            {stakeholder.phoneNumber && (
              <div className="flex items-center flex-shrink-0">
                <FaPhone className="mr-1 h-3 w-3 text-gray-400" />
                <span className="truncate max-w-[90px]">
                  {stakeholder.phoneNumber}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});


export default function Sidebar({
  mapInstanceRef,
  setUserDetails,
  highlightStakeholderRef,
  handleStartupClickRef,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const [openLogin, setOpenLogin] = useState(false);
  const [openRegister, setOpenRegister] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [showLogoutSuccess, setShowLogoutSuccess] = useState(false);
  const [showSearchContainer, setShowSearchContainer] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const [showRecents, setShowRecents] = useState(false);
  const [showBookmarks, setShowBookmarks] = useState(false);
  const [notificationActiveIndex, setNotificationActiveIndex] = useState("All");

  const [startups, setStartups] = useState([]);
  const [notificationsCount, setNotificationsCount] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchInputLoading, setSearchInputLoading] = useState(false);
  const [startup, setStartup] = useState(null);
  const [stakeholders, setStakeholders] = useState([]);
  const [newNotifications, setNewNotifications] = useState([]);
  const [stakeholder, setStakeholder] = useState(null); // For viewing a stakeholder
  const [applyInvestorTarget, setApplyInvestorTarget] = useState(null);
  const [userOwnedStartups, setUserOwnedStartups] = useState([]);
  const [viewingType, setViewingType] = useState("startups"); // Toggle between startups and stakeholders
  const [viewingStartup, setViewingStartup] = useState(null); // New state for viewing mode
  const [viewingStakeholder, setViewingStakeholder] = useState(null);
  const [searchQuery, setSearchQuery] = useState(""); // New state for search query
  const [containerMode, setContainerMode] = useState(null); // "search" or "recents"
  const [bookmarkedStartups, setBookmarkedStartups] = useState([]); // For bookmarked startups
  const [bookmarkedStakeholders, setBookmarkedStakeholders] = useState([]);
  const [likedStakeholders, setLikedStakeholders] = useState([]);
  const [likedStartups, setLikedStartups] = useState([]); // For liked startups
  const [user, setUser] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const handleProfileUpdated = (event) => {
      if (event?.detail) {
        setCurrentUser((prev) => ({ ...(prev || {}), ...event.detail }));
        try {
          const safeUser = { ...(event.detail || {}) };
          if (safeUser.profilePicture && safeUser.profilePicture.length > 50000) {
            delete safeUser.profilePicture;
          }
          localStorage.setItem("user", JSON.stringify(safeUser));
        } catch (storageErr) {
          console.warn("Could not cache updated profile in localStorage:", storageErr);
        }
      }
    };
    window.addEventListener("user-profile-updated", handleProfileUpdated);
    return () => window.removeEventListener("user-profile-updated", handleProfileUpdated);
  }, []);
  const [loadingImage, setLoadingImage] = useState(false); // New state for image loading
  const [isCurrentItemBookmarked, setIsCurrentItemBookmarked] = useState(false);
  const [notificationTooltip, setNotificationTooltip] = useState(false);
  const notificationTabs = ["All", "New"];
  const [loadingNotification, setLoadingNotification] = useState(false);
  const [adminSubmissions, setAdminSubmissions] = useState([]);
  const [adminSubmissionsCount, setAdminSubmissionsCount] = useState(0);
  const [notificationAdminTab, setNotificationAdminTab] = useState(false);
  const [showGeminiAi, setShowGeminiAi] = useState(false);
  const [isInvestmentModalOpen, setIsInvestmentModalOpen] = useState(false);
  const [investmentTargetStartup, setInvestmentTargetStartup] = useState(null);
  const [userOwnedStartupIds, setUserOwnedStartupIds] = useState([]);

  // Fetch logged-in user's owned startup IDs to prevent self-investment
  useEffect(() => {
    const fetchMyStartupIds = async () => {
      const token = localStorage.getItem("token");
      if (!token) {
        setUserOwnedStartupIds([]);
        return;
      }
      try {
        const res = await fetch(`${getBackendUrl()}/startups/my-startups`, {
          headers: getAuthHeaders(),
          credentials: "include",
        });
        if (res.ok) {
          const ids = await res.json();
          setUserOwnedStartupIds(Array.isArray(ids) ? ids.map(id => Number(id)) : []);
        } else {
          setUserOwnedStartupIds([]);
        }
      } catch (err) {
        console.error("Error fetching user owned startup IDs:", err);
        setUserOwnedStartupIds([]);
      }
    };

    if (isAuthenticated) {
      fetchMyStartupIds();
    } else {
      setUserOwnedStartupIds([]);
    }
  }, [isAuthenticated, currentUser?.id]);

  // Helper to determine if the active user owns a given startup
  const isBusinessOwnerOfStartup = (targetStartup) => {
    if (!targetStartup) return false;
    const targetId = Number(targetStartup.id);
    if (userOwnedStartupIds.includes(targetId)) return true;

    const activeUser = currentUser || user;
    if (!activeUser) return false;

    if (targetStartup.user?.id && activeUser.id && Number(targetStartup.user.id) === Number(activeUser.id)) {
      return true;
    }
    if (targetStartup.user?.email && activeUser.email && targetStartup.user.email.toLowerCase() === activeUser.email.toLowerCase()) {
      return true;
    }
    if (targetStartup.contactEmail && activeUser.email && targetStartup.contactEmail.toLowerCase() === activeUser.email.toLowerCase()) {
      return true;
    }
    return false;
  };

  // Helper to check if a startup is eligible for investment (must be verified and accepted, not rejected)
  const isStartupEligibleForInvestment = (targetStartup) => {
    if (!targetStartup) return false;
    const status = targetStartup.status?.trim() || "";
    const isApproved = status.toLowerCase() === "approved" || status.toLowerCase() === "accepted";
    const isRejected = status.toLowerCase() === "rejected";
    const isVerified = Boolean(targetStartup.emailVerified);
    return isApproved && isVerified && !isRejected;
  };

  // Certificate Modal State
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [selectedCertStartup, setSelectedCertStartup] = useState(null);
  const [certificateBlobUrl, setCertificateBlobUrl] = useState(null);
  const [isCertPdf, setIsCertPdf] = useState(false);
  const [loadingCert, setLoadingCert] = useState(false);
  const [certError, setCertError] = useState(null);
  const [certAvailability, setCertAvailability] = useState({});

  // Check if current startup has a submitted registration certificate
  useEffect(() => {
    if (!startup?.id) return;

    if (startup.hasRegistrationCertificate !== undefined) {
      setCertAvailability((prev) => ({
        ...prev,
        [startup.id]: Boolean(startup.hasRegistrationCertificate),
      }));
      return;
    }

    if (startup.isGovernmentRegistered === false) {
      setCertAvailability((prev) => ({
        ...prev,
        [startup.id]: false,
      }));
      return;
    }

    if (certAvailability[startup.id] !== undefined) {
      return;
    }

    let isMounted = true;
    fetch(`${getBackendUrl()}/startups/${startup.id}/registration-certificate`, {
      method: "HEAD",
      credentials: "include",
    })
      .then((res) => {
        if (isMounted) {
          setCertAvailability((prev) => ({
            ...prev,
            [startup.id]: res.ok,
          }));
        }
      })
      .catch(() => {
        if (isMounted) {
          setCertAvailability((prev) => ({
            ...prev,
            [startup.id]: false,
          }));
        }
      });

    return () => {
      isMounted = false;
    };
  }, [startup?.id, startup?.hasRegistrationCertificate, startup?.isGovernmentRegistered]);

  const handleOpenCertificateModal = async (s) => {
    if (!s || !s.id) return;
    setSelectedCertStartup(s);
    setCertModalOpen(true);
    setLoadingCert(true);
    setCertError(null);

    if (certificateBlobUrl) {
      try {
        URL.revokeObjectURL(certificateBlobUrl);
      } catch (e) { }
      setCertificateBlobUrl(null);
    }

    try {
      const res = await fetch(`${getBackendUrl()}/startups/${s.id}/registration-certificate`, {
        method: "GET",
        credentials: "include",
      });

      if (res.ok) {
        const blob = await res.blob();
        if (!blob || blob.size === 0) {
          setCertAvailability((prev) => ({ ...prev, [s.id]: false }));
          setCertError("No certificate document has been submitted for this startup.");
          return;
        }

        setCertAvailability((prev) => ({ ...prev, [s.id]: true }));

        const slice = await blob.slice(0, 4).arrayBuffer();
        const bytes = new Uint8Array(slice);
        const isPdfHeader = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF

        if (blob.type === "application/pdf" || isPdfHeader) {
          setIsCertPdf(true);
          const pdfBlob = new Blob([blob], { type: "application/pdf" });
          setCertificateBlobUrl(URL.createObjectURL(pdfBlob));
        } else {
          setIsCertPdf(false);
          let imgType = "image/jpeg";
          if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) {
            imgType = "image/png";
          } else if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
            imgType = "image/webp";
          }
          const imgBlob = new Blob([blob], { type: imgType });
          setCertificateBlobUrl(URL.createObjectURL(imgBlob));
        }
      } else {
        setCertAvailability((prev) => ({ ...prev, [s.id]: false }));
        setCertError("No verified certificate has been submitted for this startup yet.");
      }
    } catch (err) {
      console.error("Error loading certificate:", err);
      setCertError("Could not retrieve certificate document. Please try again later.");
    } finally {
      setLoadingCert(false);
    }
  };

  const handleCloseCertModal = () => {
    setCertModalOpen(false);
    if (certificateBlobUrl) {
      try {
        URL.revokeObjectURL(certificateBlobUrl);
      } catch (e) { }
      setCertificateBlobUrl(null);
    }
  };

  // Screen resize detection for responsive mobile layout
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth < 768 : false
  );

  const initialFilters = {
    startups: {
      query: "",
      searchField: "All",
      industry: "",
      customIndustry: "",
      foundedDate: "",
      teamSize: "",
      fundingStage: "",
      actorType: "All",
      govReg: "All",
    },
    stakeholders: {
      query: "",
      searchField: "All",
      actorType: "All",
    },
  };
  const [filters, setFilters] = useState(initialFilters);

  const resetAllFilters = () => {
    setFilters(initialFilters);
    if (mapInstanceRef && mapInstanceRef.current) {
      try {
        const map = mapInstanceRef.current;
        if (map.isStyleLoaded() && map.getLayer("startups-layer")) {
          if (showSearchContainer) {
            map.setFilter("startups-layer", null);
          } else {
            map.setFilter("startups-layer", ["==", "id", ""]);
          }
        }
      } catch (e) { }
    }
  };

  const isFilterActive =
    viewingType === "startups"
      ? Boolean(
        (filters.startups.query && filters.startups.query.trim() !== "") ||
        (filters.startups.actorType && filters.startups.actorType !== "All") ||
        (filters.startups.searchField && filters.startups.searchField !== "All") ||
        (filters.startups.industry && filters.startups.industry !== "" && filters.startups.industry !== "All") ||
        (filters.startups.govReg && filters.startups.govReg !== "All")
      )
      : Boolean(
        (filters.stakeholders.query && filters.stakeholders.query.trim() !== "") ||
        (filters.stakeholders.actorType && filters.stakeholders.actorType !== "All") ||
        (filters.stakeholders.searchField && filters.stakeholders.searchField !== "All")
      );

  const handleCloseBrowseDirectory = () => {
    resetAllFilters();
    if (mapInstanceRef && mapInstanceRef.current) {
      try {
        const map = mapInstanceRef.current;
        if (map.isStyleLoaded() && map.getLayer("startups-layer")) {
          map.setFilter("startups-layer", ["==", "id", ""]);
        }
      } catch (e) { }
    }
    const container = document.querySelector(".animate-slide-in");
    if (container) {
      container.classList.add("animate-slide-out");
      setTimeout(() => {
        setShowSearchContainer(false);
        setContainerMode(null);
      }, 300);
    } else {
      setShowSearchContainer(false);
      setContainerMode(null);
    }
  };

  // Listen to custom window events to open the Gemini AI Chat panel automatically
  useEffect(() => {
    const handleOpenAiChat = () => {
      setShowGeminiAi(true);
    };
    window.addEventListener("open-ai-chat-with-startup", handleOpenAiChat);
    return () => {
      window.removeEventListener("open-ai-chat-with-startup", handleOpenAiChat);
    };
  }, []);

  // Screen resize detection for responsive mobile layout
  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Calculate dynamic margins to resize map / dashboard layout when sidebars slide open
  const isBrowseActive = showSearchContainer && (containerMode === "search" || !containerMode);
  const isRecentsActive = showRecents && containerMode === "recents";
  const isBookmarksActive = showBookmarks && containerMode === "bookmarks";

  const hasLeftPanel420 = (stakeholder && !viewingStartup) || (startup && !viewingStartup);
  const hasLeftPanel384 = isBrowseActive || isRecentsActive || isBookmarksActive;

  const isMapRoute = location.pathname === "/";

  let marginLeft = "0px";
  if (!isMobile && !isMapRoute) {
    if (hasLeftPanel420) {
      marginLeft = "420px";
    } else if (hasLeftPanel384) {
      marginLeft = "384px";
    }
  }

  let marginRight = "0px";
  if (!isMobile && !isMapRoute && showGeminiAi) {
    marginRight = "420px";
  }

  // Smoothly animate map camera padding when side panels open/close on the map route.
  // Using Mapbox's built-in padding pans the camera smoothly without resizing the WebGL canvas,
  // completely eliminating any white background exposure or canvas re-initialization flickering.
  useEffect(() => {
    if (isMapRoute && mapInstanceRef && mapInstanceRef.current) {
      try {
        const map = mapInstanceRef.current;
        if (typeof map.easeTo === "function" && (!map.isStyleLoaded || map.isStyleLoaded())) {
          const leftPad = !isMobile ? (hasLeftPanel420 ? 420 : hasLeftPanel384 ? 384 : 0) : 0;
          const rightPad = !isMobile && showGeminiAi ? 420 : 0;
          map.easeTo({
            padding: { left: leftPad, right: rightPad, top: 0, bottom: 0 },
            duration: 300,
            essential: true,
          });
        }
      } catch (err) {
        console.warn("Map padding transition deferred or failed:", err);
      }
    }
  }, [isMapRoute, hasLeftPanel420, hasLeftPanel384, showGeminiAi, isMobile, mapInstanceRef]);

  // Trigger Mapbox resize only when non-map layout margins shift
  useEffect(() => {
    if (!isMapRoute && mapInstanceRef && mapInstanceRef.current) {
      try {
        mapInstanceRef.current.resize();
      } catch (e) { }
    }
  }, [isMapRoute, marginLeft, marginRight, mapInstanceRef]);

  const markAsViewed = async (id) => {
    try {
      const response = await fetch(
        `${getBackendUrl()}/notifications/${id}/view`,
        {
          method: "PUT",
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const data = await response.json();
      if (response.ok) {
        console.log("marked as viewed: ", data.data);
      } else {
        console.log(data);
      }
    } catch (error) {
      console.log(error);
    }
  };

  const fetchAdminSubmissions = async () => {
    const role = currentUser?.role;
    if (!currentUser || (role !== "ROLE_ADMIN" && role !== "ADMIN")) return;

    try {
      setLoadingNotification(true);
      const response = await fetch(
        `${getBackendUrl()}/startups/submitted`,
        {
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      if (response.ok) {
        const responseData = await response.json();
        // Extract submissions from paginated response
        const data = responseData.content || responseData || [];
        setAdminSubmissions(data);
        setAdminSubmissionsCount(responseData.totalElements || data.length);
      } else {
        console.error("Failed to fetch admin submissions");
      }
    } catch (error) {
      console.error("Error fetching admin submissions:", error);
    } finally {
      setLoadingNotification(false);
    }
  };

  // Fetch notifications and admin submissions when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const token = localStorage.getItem("token");
      if (!token) return;
      fetchNewNotifications();
      fetchNotificationsCount();
      fetchNotifications();

      // Only fetch admin submissions if the user is an admin
      const role = currentUser?.role;
      if (role === "ROLE_ADMIN" || role === "ADMIN") {
        fetchAdminSubmissions();
      }
    }
  }, [isAuthenticated, currentUser?.role]);

  // Sync notification badges when notifications change anywhere in the app
  useEffect(() => {
    const handleNotificationsUpdated = () => {
      fetchNotificationsCount();
      fetchNewNotifications();
      fetchNotifications();
    };
    window.addEventListener("notifications-updated", handleNotificationsUpdated);
    return () => {
      window.removeEventListener("notifications-updated", handleNotificationsUpdated);
    };
  }, []);

  // Register startup click handler from map
  useEffect(() => {
    if (handleStartupClickRef) {
      handleStartupClickRef.current = (startupData) => {
        handleStartupClick(startupData);
      };
    }
  }, [handleStartupClickRef]);

  const fetchNewNotifications = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    setLoadingNotification(true);
    try {
      const response = await fetch(
        `${getBackendUrl()}/notifications/my/new`,
        {
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const data = await response.json();
      if (response.ok) {
        console.log(data.data);
        setNewNotifications(data.data);
      } else {
        console.log(data);
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoadingNotification(false);
    }
  };

  const fetchNotificationsCount = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await fetch(
        `${getBackendUrl()}/notifications/new/count`,
        {
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      if (response.ok) {
        const data = await response.json();
        setNotificationsCount(data.data);
        console.log(data.data);
      } else {
        console.log("Failed fetching notifications count");
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => { }, []);

  // Close all sidebar panels and the sidebar itself when navigating to a different page
  // Only close sidebar panels if the route actually changes
  // Around line 289-309
  const prevPathnameRef = useRef(location.pathname);
  useEffect(() => {
    const prev = prevPathnameRef.current;
    prevPathnameRef.current = location.pathname;
    if (prev !== location.pathname) {
      const wasViewingDetails =
        viewingStartup !== null || viewingStakeholder !== null;

      // DON'T close search container if we just navigated to home AND it was intentionally opened
      const navigatedToHome = location.pathname === "/" && prev !== "/";

      if (!navigatedToHome) {
        setShowSearchContainer(false);
      }

      setShowRecents(false);
      setShowBookmarks(false);
      setShowGeminiAi(false);
      setContainerMode(null);
      setViewingStartup(null);
      setViewingStakeholder(null);
      setStartup(null);
      setStakeholder(null);

      if (!navigatedToHome) {
        setContainerMode(null);
      }

      setShowTooltip(false);
      setNotificationTooltip(false);
    }
  }, [location.pathname]);

  const fetchNotifications = async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const response = await fetch(
        `${getBackendUrl()}/notifications/my`,
        {
          headers: getAuthHeaders(),
          credentials: "include",
        }
      );

      const data = await response.json();
      if (response.ok) {
        console.log("Notifications: ", data);
        setNotifications(data.data);
      } else {
        console.log(data);
      }
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        const token = localStorage.getItem("token");
        if (!token) {
          setCurrentUser(null);
          setIsAuthenticated(false);
          return;
        }
        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        const response = await fetch(
          `${getBackendUrl()}/users/me`,
          {
            method: "GET",
            headers: headers,
            credentials: "include",
          }
        );

        if (response.ok) {
          const data = await response.json();
          console.log("Current user:", data);
          setCurrentUser(data);
          setUser(data);
          setUserDetails(data); // Update parent state
          try {
            const safeUser = { ...data };
            if (safeUser.profilePicture && safeUser.profilePicture.length > 50000) {
              delete safeUser.profilePicture;
            }
            localStorage.setItem("user", JSON.stringify(safeUser)); // Persist user details safely
          } catch (storageErr) {
            console.warn("Could not cache user in localStorage:", storageErr);
          }
          setIsAuthenticated(true);
        } else if (response.status === 401 || response.status === 403) {
          console.error("Session expired or unauthorized");
          setCurrentUser(null);
          setUser(null);
          setIsAuthenticated(false);
          localStorage.removeItem("user");
          localStorage.removeItem("token");
        } else {
          console.warn("Non-fatal response while fetching current user:", response.status);
          // Do not log user out on 500 or temporary server hiccups
        }
      } catch (error) {
        console.error("Error fetching current user:", error);
        // Do not force logout on network drop or transient errors
      }
    };

    fetchCurrentUser();
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        setUser(parsed); // Restore user details
        setCurrentUser(parsed);
        setIsAuthenticated(true); // Set authentication state
      } catch (error) {
        console.error("Error parsing user data from localStorage:", error);
        setIsAuthenticated(false);
      }
    } else {
      setIsAuthenticated(false);
    }
  }, []);

  const addToRecents = async (type, id) => {
    const token = localStorage.getItem("token");
    if (!isAuthenticated || !token) return;
    try {
      const response = await fetch(`${getBackendUrl()}/recents/${type}/${id}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include'
      })
      const data = await response.json();
      if (response.ok) {
        console.log(`Startup with an id ${id} has successfully added to recents: `, data)
      } else {
        console.log(`Error adding startup with an id ${id}: `, data)
      }
    } catch (error) {
      console.log(error)
    }
  }

  const getRecents = async (type) => {
    const token = localStorage.getItem("token");
    if (!isAuthenticated || !token) return;
    try {
      const response = await fetch(`${getBackendUrl()}/recents/${type}`, {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        credentials: 'include'
      })

      const data = await response.json();
      if (response.ok) {
        console.log(`Fetched ${type} recents: `, data)
        if (type === "stakeholders") {
          setRecentStakeholders(data)
        } else if (type === "startups") {
          setRecentStartups(data);
        }
      } else {
        console.log(`Error fetching ${type}: `, data)
      }
    } catch (error) {
      console.log(error)
    }
  };

  const [recentStartups, setRecentStartups] = useState([]);
  const [recentStakeholders, setRecentStakeholders] = useState([]);

  const logout = async () => {
    try {
      const token = localStorage.getItem("token");
      await fetch(
        `${getBackendUrl()}/auth/logout`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            ...(token && { Authorization: `Bearer ${token}` }),
          },
        }
      ).catch(() => { });
    } catch (error) {
      console.error("Error during logout:", error);
    } finally {
      setShowLogoutConfirm(false);
      setShowLogoutSuccess(true);

      setTimeout(() => {
        setIsAuthenticated(false);
        setUser(null);
        setCurrentUser(null);
        setLikedStartups([]);
        setLikedStakeholders([]);

        localStorage.removeItem("likedStartups");
        localStorage.removeItem("likedStakeholders");
        localStorage.removeItem("user");
        localStorage.removeItem("isAuthenticated");
        localStorage.removeItem("token");
        localStorage.removeItem("startupsphere_ai_chat");
        localStorage.removeItem("pending_ai_startup_desc");
        try {
          sessionStorage.clear();
        } catch (e) { }
        document.cookie =
          "session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
        document.cookie =
          "token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
        setUserDetails(null);
        navigate("/");
        setShowLogoutSuccess(false);
      }, 800);
    }
  };

  const checkAuthentication = async () => {
    try {
      const token = localStorage.getItem("token");
      const headers = {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      };
      const response = await fetch(
        `${getBackendUrl()}/auth/check`,
        {
          method: "GET",
          headers,
          credentials: "include",
        }
      );
      const data = await response.json();
      if (response.ok && data) {
        console.log("User is authenticated: ", data);
        setIsAuthenticated(true);
        localStorage.setItem("isAuthenticated", "true"); // Persist state
      } else {
        console.log("User is not authenticated");
        setIsAuthenticated(false);
        localStorage.removeItem("isAuthenticated"); // Clear state
      }
    } catch (error) {
      console.error("Error checking authentication:", error);
      setIsAuthenticated(false);
      localStorage.removeItem("isAuthenticated"); // Clear state
    }
  };

  const fetchStartups = async () => {
    setLoading(true);
    try {
      // Fetch with pagination params - get large page size for sidebar
      const params = new URLSearchParams({
        page: "0",
        size: "100",
        sortBy: "companyName",
        sortDir: "ASC",
      });

      const response = await fetch(
        `${getBackendUrl()
        }/startups/approved?${params.toString()}`,
        {
          credentials: "include",
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error("Network response was not ok: ", data);
      }

      // Extract startups from paginated response (exclude ROLE_INVESTOR which is shown under Stakeholders)
      const startups = (data.content || []).filter((s) => s.role !== "ROLE_INVESTOR");
      console.log("Fetched startups:", startups); // Debug log
      setStartups(startups);
    } catch (error) {
      console.error("Fetch error:", error);
      toast.error("Failed to fetch startups");
    } finally {
      setLoading(false);
    }
  };

  const fetchStakeholders = async () => {
    setLoading(true);
    try {
      const [stakeholdersRes, investorsRes, approvedStartupsRes] = await Promise.all([
        fetch(`${getBackendUrl()}/stakeholders`, { credentials: "include" }),
        fetch(`${getBackendUrl()}/investors/directory`, { credentials: "include" }).catch(() => null),
        fetch(`${getBackendUrl()}/startups/approved?page=0&size=500`, { credentials: "include" }).catch(() => null),
      ]);

      const stakeholdersData = stakeholdersRes.ok ? await stakeholdersRes.json() : [];
      const investorsData = investorsRes && investorsRes.ok ? await investorsRes.json() : [];
      const approvedStartupsJson = approvedStartupsRes && approvedStartupsRes.ok ? await approvedStartupsRes.json() : {};
      const approvedInvestorStartups = (approvedStartupsJson.content || []).filter(
        (s) => s.role === "ROLE_INVESTOR"
      );

      const normalizedStandaloneInvestors = (Array.isArray(investorsData) ? investorsData : []).map((inv) => ({
        id: `investor-${inv.investorId}`,
        investorId: inv.investorId,
        isInvestor: true,
        role: "ROLE_INVESTOR",
        firstname: inv.firstname,
        lastname: inv.lastname,
        name: `${inv.firstname || ""} ${inv.lastname || ""}`.trim() || inv.emailAddress || "Investor",
        email: inv.emailAddress,
        emailAddress: inv.emailAddress,
        phoneNumber: inv.contactInformation,
        locationName: inv.locationName,
        locationLat: inv.locationLat,
        locationLng: inv.locationLang,
        biography: inv.biography,
        website: inv.website,
        facebook: inv.facebook,
        linkedIn: inv.linkedin,
        sector: "Investor",
        organization: "Registered Investor",
        status: inv.status,
      }));

      const normalizedStartupInvestors = approvedInvestorStartups.map((s) => ({
        id: `startup-investor-${s.id}`,
        startupInvestorId: s.id,
        isInvestor: true,
        role: "ROLE_INVESTOR",
        name: s.companyName || "Investor",
        email: s.contactEmail,
        phoneNumber: s.phoneNumber,
        region: s.region,
        city: s.city,
        province: s.province,
        locationName: s.locationName,
        locationLat: s.locationLat,
        locationLng: s.locationLng,
        biography: s.companyDescription || s.businessActivity,
        website: s.website,
        facebook: s.facebook,
        linkedIn: s.linkedIn,
        sector: "Investor",
        organization: s.typeOfCompany || "Registered Investor",
        status: s.status,
      }));

      const combined = [
        ...normalizedStartupInvestors,
        ...normalizedStandaloneInvestors,
        ...(Array.isArray(stakeholdersData) ? stakeholdersData : []),
      ];

      setStakeholders(combined);
    } catch (error) {
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async () => {
    const currentQuery =
      viewingType === "startups"
        ? filters.startups.query
        : filters.stakeholders.query;

    if (!currentQuery.trim()) return; // Do nothing if the search query is empty

    setSearchInputLoading(true); // Show the loading animation in input
    setLoading(true);
    try {
      const endpoint =
        viewingType === "startups"
          ? `${getBackendUrl()}/startups/search`
          : `${getBackendUrl()}/stakeholders/search`;

      const response = await fetch(
        `${endpoint}?query=${encodeURIComponent(currentQuery)}`,
        {
          credentials: "include",
        }
      );
      const data = await response.json();
      if (!response.ok) {
        throw new Error("Network response was not ok: ", data);
      }

      if (viewingType === "startups") {
        // Extract startups from paginated response
        const startups = data.content || [];
        setStartups(startups);
      } else {
        setStakeholders(data);
      }
    } catch (error) {
      console.error("Search error:", error);
      toast.error("Failed to search. Please try again.");
    } finally {
      setLoading(false);
      setSearchInputLoading(false); // Hide the loading animation
    }
  };

  // Fetch the bookmarked items from localStorage
  useEffect(() => {
    const storedBookmarkedStartups =
      JSON.parse(localStorage.getItem("bookmarkedStartups")) || [];
    const storedBookmarkedStakeholders =
      JSON.parse(localStorage.getItem("bookmarkedStakeholders")) || [];
    setBookmarkedStartups(storedBookmarkedStartups);
    setBookmarkedStakeholders(storedBookmarkedStakeholders);
  }, []);

  useEffect(() => {
    const storedAuthState = localStorage.getItem("isAuthenticated");
    if (storedAuthState === "true") {
      setIsAuthenticated(true);
    } else {
      setIsAuthenticated(false);
      setLikedStartups([]); // Clear likes
      setLikedStakeholders([]); // Clear likes
    }
    checkAuthentication();
  }, []);

  const toggleTooltip = () => {
    setShowTooltip((prev) => !prev);
  };

  const addView = async (id) => {
    try {
      const response = await fetch(
        `${getBackendUrl()}/api/views`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ id: id }),
          credentials: "include",
        }
      );

      if (response.ok) {
        console.log("View added successfully");
      } else if (response.status === 400) {
        // Handle 400 Bad Request
        const contentType = response.headers.get("Content-Type");
        if (contentType && contentType.includes("application/json")) {
          const errorData = await response.json();
          console.log("Bad Request (JSON): ", errorData.message);
        } else {
          const errorText = await response.text();
          console.log("Bad Request (Text): ", errorText);
        }
      } else {
        const errorData = await response.json().catch(() => null); // Handle non-JSON responses
        console.log("Error adding view: ", errorData || response.statusText);
      }
    } catch (error) {
      console.log("Error: ", error);
    }
  };

  const handleStartupClick = (startup, type) => {
    setStakeholder(null);
    setViewingStartup(null);
    setViewingStakeholder(null);
    setContainerMode(null);
    addView(startup.id);

    setLoadingImage(true); // Start loading animation

    // Fetch the startup image
    fetch(`${getBackendUrl()}/startups/${startup.id}/photo`, {
      method: "GET",
      credentials: "include",
    })
      .then((response) => {
        if (response.ok) {
          return response.blob(); // Convert the response to a Blob
        } else {
          console.error("Failed to fetch startup image");
          return null;
        }
      })
      .then((blob) => {
        if (blob) {
          const imageUrl = URL.createObjectURL(blob); // Create a URL for the image
          setStartup((prevStartup) => ({
            ...prevStartup,
            imageUrl, // Add the image URL to the startup object
          }));
        } else {
          setStartup((prevStartup) => ({
            ...prevStartup,
            imageUrl: null, // Set to null if no image is available
          }));
        }
      })
      .catch((error) => {
        console.error("Error fetching startup image:", error);
        setStartup((prevStartup) => ({
          ...prevStartup,
          imageUrl: null, // Set to null if an error occurs
        }));
      })
      .finally(() => {
        setLoadingImage(false); // Stop loading animation
      });

    // Increment views and other logic
    fetch(
      `${getBackendUrl()}/startups/${startup.id
      }/increment-views`,
      {
        method: "PUT",
        credentials: "include",
      }
    )
      .then((response) => {
        if (response.ok) {
          console.log("Views incremented successfully");
        } else {
          console.error("Failed to increment views");
        }
      })
      .catch((error) => {
        console.error("Error incrementing views:", error);
      });

    // Zoom into the startup's location on the map if valid location data exists
    if (startup.locationLng && startup.locationLat) {
      mapInstanceRef.current.flyTo({
        center: [
          parseFloat(startup.locationLng),
          parseFloat(startup.locationLat),
        ],
        zoom: 18,
        essential: true,
      });
    }

    // Add the startup to recents and update the UI
    addToRecents("startup", startup.id);
    setStartup(startup);
    setShowSearchContainer(false);
  };

  useEffect(() => {
    if (mapInstanceRef && mapInstanceRef.current) {
      const map = mapInstanceRef.current;
      try {
        if (map.isStyleLoaded() && map.getLayer("startups-layer")) {
          if (startup) {
            map.setFilter("startups-layer", ["==", "id", startup.id]);
          } else {
            map.setFilter("startups-layer", ["==", "id", ""]);
          }
        }
      } catch (e) {
        console.warn("Map style not fully loaded yet for filtering.", e);
      }
    }
  }, [startup, mapInstanceRef]);

  const handleStakeholderClick = (stakeholder) => {
    if (!stakeholder || !stakeholder.id) {
      console.error("Invalid stakeholder object:", stakeholder);
      return;
    }

    // Close other sidebars
    setStartup(null);
    setViewingStartup(null);
    setViewingStakeholder(null);
    setContainerMode(null);

    // Increment views on the backend by sending a PUT request
    const viewEndpoint = stakeholder.isInvestor
      ? `${getBackendUrl()}/investors/${stakeholder.investorId}/increment-views`
      : `${getBackendUrl()}/stakeholders/${stakeholder.id}/increment-views`;

    fetch(viewEndpoint, {
      method: "PUT",
      credentials: "include",
    })
      .then((response) => {
        if (response.ok) {
          console.log("Views incremented successfully");
        } else {
          console.error("Failed to increment views");
        }
      })
      .catch((error) => {
        console.error("Error incrementing views:", error);
      });

    // Check for location data and handle map centering
    const hasLocationData = stakeholder.locationLat && stakeholder.locationLng;

    // Zoom into the stakeholder's location on the map if valid location data exists
    if (hasLocationData) {
      // First highlight the stakeholder before moving the map
      // This ensures the marker is created before any animation starts
      if (highlightStakeholderRef && highlightStakeholderRef.current) {
        console.log(
          "Highlighting stakeholder before map movement:",
          stakeholder.id
        );
        highlightStakeholderRef.current(stakeholder.id);
      }

      // Then fly to the stakeholder's location
      mapInstanceRef.current.flyTo({
        center: [
          parseFloat(stakeholder.locationLng),
          parseFloat(stakeholder.locationLat),
        ],
        zoom: 14,
        essential: true,
      });

      // After map movement completes, highlight again to ensure visibility
      mapInstanceRef.current.once("moveend", () => {
        if (highlightStakeholderRef && highlightStakeholderRef.current) {
          console.log(
            "Re-highlighting stakeholder after map movement:",
            stakeholder.id
          );
          highlightStakeholderRef.current(stakeholder.id);
        }
      });

      toast.success(`Centered map on ${stakeholder.name}'s location`);
    } else {
      // Notify the user that location data is missing
      toast.info(`${stakeholder.name} doesn't have location data on the map`, {
        position: "bottom-right",
      });
    }

    // Add the stakeholder to recents and update the UI
    if (!stakeholder.isInvestor) {
      addToRecents("stakeholder", stakeholder.id);
    }
    setStakeholder(stakeholder);
    setShowSearchContainer(false);
  };

  const handleApplyToInvestor = async (investorItem) => {
    if (!isAuthenticated) {
      toast.info("Please log in to apply for investment.");
      setShowLogin(true);
      return;
    }
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${getBackendUrl()}/startups/my-startups/details`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: "include",
      });
      const data = res.ok ? await res.json() : [];
      const myStartups = Array.isArray(data) ? data : [];
      if (myStartups.length === 0) {
        toast.warning("You need at least one registered startup to apply for investment.");
        return;
      }
      setUserOwnedStartups(myStartups);
      setApplyInvestorTarget(investorItem);
    } catch (err) {
      console.error("Error loading user startups:", err);
      toast.error("Could not load your startups. Please try again.");
    }
  };

  useEffect(() => {
    if (containerMode === "recents") {
      (async () => {
        console.log("Fetching recents...");
        getRecents("startups")
        getRecents("stakeholders")
      })();
    }
  }, [containerMode]);

  useEffect(() => {
    const fetchLikesOnLoad = async () => {
      console.log("useEffect triggered for fetchUserLikes"); // Debugging log
      if (user && user.id) {
        await fetchUserLikes();
      } else {
        console.log("User is not authenticated or does not have an ID");
      }
    };

    fetchLikesOnLoad();
  }, [user?.id]);

  const fetchUserLikes = async () => {
    if (!user || !user.id) return;
    const token = localStorage.getItem("token");

    try {
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const response = await fetch(
        `${getBackendUrl()}/api/likes`,
        {
          method: "GET",
          headers: headers,
          credentials: "include",
        }
      );

      if (response.ok) {
        const responseData = await response.json();
        // Extract likes from paginated response
        const likesData = responseData.content || responseData || [];

        const userLikedStartups = likesData
          .filter((like) => like.startupId !== null && like.userId === user.id)
          .map((like) => like.startupId);

        const userLikedStakeholders = likesData
          .filter((like) => like.investorId !== null && like.userId === user.id)
          .map((like) => like.investorId);

        console.log("Updated liked startups:", userLikedStartups);
        console.log("Updated liked investors:", userLikedStakeholders);

        setLikedStartups(userLikedStartups);
        setLikedStakeholders(userLikedStakeholders);
      } else {
        console.error("Failed to fetch likes for the user");
      }
    } catch (error) {
      console.error("Error fetching user likes:", error);
    }
  };

  const toggleLike = async (userId, startupId, investorId) => {
    const activeUserId = userId || user?.id || currentUser?.id;
    if (!activeUserId) {
      toast.error("Please log in to like.");
      return;
    }

    const payload = { userId: activeUserId, startupId, investorId };
    const token = localStorage.getItem("token");
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    try {
      const response = await fetch(
        `${getBackendUrl()}/api/likes`,
        {
          method: "POST",
          headers: headers,
          credentials: "include",
          body: JSON.stringify(payload),
        }
      );

      if (response.ok) {
        const result = await response.json();

        if (result.message === "Like removed") {
          if (startupId) {
            setLikedStartups((prev) => prev.filter((id) => id !== startupId));
            setStartupLikeCounts((prev) => ({
              ...prev,
              [startupId]: Math.max((prev[startupId] || 1) - 1, 0),
            }));
          } else if (investorId) {
            setLikedStakeholders((prev) =>
              prev.filter((id) => id !== investorId)
            );
            setStakeholderLikeCounts((prev) => ({
              ...prev,
              [investorId]: Math.max((prev[investorId] || 1) - 1, 0),
            }));
          }
        } else {
          if (startupId) {
            setLikedStartups((prev) => [...prev, startupId]);
            setStartupLikeCounts((prev) => ({
              ...prev,
              [startupId]: (prev[startupId] || 0) + 1,
            }));
          } else if (investorId) {
            setLikedStakeholders((prev) => [...prev, investorId]);
            setStakeholderLikeCounts((prev) => ({
              ...prev,
              [investorId]: (prev[investorId] || 0) + 1,
            }));
          }
        }
      } else {
        console.error("Error toggling like");
      }
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  const checkIfBookmarked = async () => {
    const activeUser = user || currentUser;
    if (!activeUser || (!startup && !stakeholder)) return;

    const token = localStorage.getItem("token");
    const headers = {};
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(
        `${getBackendUrl()}/api/bookmarks`,
        {
          method: "GET",
          headers: headers,
          credentials: "include",
        }
      );

      if (response.ok) {
        const responseData = await response.json();
        // Extract bookmarks from paginated response
        const bookmarks = Array.isArray(responseData)
          ? responseData
          : (responseData.content || []);

        const targetStakeholderId = stakeholder ? (stakeholder.investorId || stakeholder.id) : null;

        const isBookmarked = bookmarks.some(
          (bookmark) =>
            (startup && bookmark.startup?.id === startup.id) ||
            (targetStakeholderId &&
              ((bookmark.investor?.investorId && bookmark.investor.investorId === targetStakeholderId) ||
                (bookmark.investor?.id && bookmark.investor.id === targetStakeholderId)))
        );
        setIsCurrentItemBookmarked(isBookmarked);
      }
    } catch (error) {
      console.error("Error checking bookmark status:", error);
    }
  };

  useEffect(() => {
    checkIfBookmarked();
  }, [startup, stakeholder, user, currentUser]);

  const toggleBookmark = async () => {
    const activeUser = user || currentUser;
    if (!activeUser) {
      toast.error("Please log in to bookmark.");
      return;
    }

    const targetStartupId = startup ? startup.id : null;
    const targetInvestorId = stakeholder ? (stakeholder.investorId || stakeholder.id) : null;

    const payload = {
      startupId: targetStartupId,
      investorId: targetInvestorId,
    };

    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
    };
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }

    try {
      if (isCurrentItemBookmarked) {
        // If already bookmarked, remove it
        const checkResponse = await fetch(
          `${getBackendUrl()}/api/bookmarks`,
          {
            method: "GET",
            headers: headers,
            credentials: "include",
          }
        );

        if (checkResponse.ok) {
          const responseData = await checkResponse.json();
          const bookmarks = Array.isArray(responseData)
            ? responseData
            : (responseData.content || []);

          const matchingBookmarks = bookmarks.filter(
            (bookmark) =>
              (targetStartupId && bookmark.startup?.id === targetStartupId) ||
              (targetInvestorId &&
                ((bookmark.investor?.investorId && bookmark.investor.investorId === targetInvestorId) ||
                  (bookmark.investor?.id && bookmark.investor.id === targetInvestorId)))
          );

          if (matchingBookmarks.length > 0) {
            // Delete all matching bookmarks to clear any duplicates
            const deletePromises = matchingBookmarks.map((b) =>
              fetch(`${getBackendUrl()}/api/bookmarks/${b.id}`, {
                method: "DELETE",
                headers: headers,
                credentials: "include",
              })
            );
            await Promise.all(deletePromises);

            if (startup) {
              setBookmarkedStartups((prev) =>
                prev.filter((id) => id !== startup.id)
              );
            } else if (stakeholder) {
              setBookmarkedStakeholders((prev) =>
                prev.filter((id) => id !== targetInvestorId)
              );
            }
            setIsCurrentItemBookmarked(false);
            toast.success("Bookmark removed successfully!");
          }
        }
      } else {
        // If not bookmarked, add it
        const addResponse = await fetch(
          `${getBackendUrl()}/api/bookmarks`,
          {
            method: "POST",
            headers: headers,
            credentials: "include",
            body: JSON.stringify(payload),
          }
        );

        if (addResponse.ok) {
          const result = await addResponse.json();
          if (startup) {
            setBookmarkedStartups((prev) => [...prev, startup.id]);
          } else if (stakeholder) {
            setBookmarkedStakeholders((prev) => [...prev, targetInvestorId]);
          }
          setIsCurrentItemBookmarked(true);
          toast.success("Bookmark added successfully!");
        } else {
          toast.error("Failed to add bookmark");
        }
      }
    } catch (error) {
      console.error("Error toggling bookmark:", error);
      toast.error("An error occurred while toggling bookmark.");
    }
  };

  const [startupLikeCounts, setStartupLikeCounts] = useState({});
  const [stakeholderLikeCounts, setStakeholderLikeCounts] = useState({});

  useEffect(() => {
    fetch(`${getBackendUrl()}/api/likes`, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((responseData) => {
        // Extract likes from paginated response
        const likes = responseData.content || responseData || [];
        const startupCounts = {};
        const investorCounts = {};

        likes.forEach((like) => {
          if (like.startupId !== null) {
            startupCounts[like.startupId] =
              (startupCounts[like.startupId] || 0) + 1;
          }
          if (like.investorId !== null) {
            investorCounts[like.investorId] =
              (investorCounts[like.investorId] || 0) + 1;
          }
        });

        setStartupLikeCounts(startupCounts);
        setStakeholderLikeCounts(investorCounts);
      })
      .catch((err) => console.error("Failed to fetch likes:", err));
  }, []);

  // Add useEffect to fetch startups when component mounts
  useEffect(() => {
    fetchStartups();
  }, []);

  // Dynamic search effect - triggers search while typing
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const currentQuery =
        viewingType === "startups"
          ? filters.startups.query
          : filters.stakeholders.query;

      if (currentQuery && currentQuery.trim()) {
        handleSearch();
      } else if (currentQuery === "") {
        // If query is empty, reload all items
        if (viewingType === "startups") {
          fetchStartups();
        } else {
          fetchStakeholders();
        }
      }
    }, 500); // 500ms debounce delay

    return () => clearTimeout(timeoutId);
  }, [filters.startups.query, filters.stakeholders.query, viewingType]);

  const applyFilters = (items) => {
    if (!items || items.length === 0) return items;

    const currentFilters =
      viewingType === "startups" ? filters.startups : filters.stakeholders;

    // If no filters active, return all items
    if (
      !currentFilters.query &&
      currentFilters.actorType === "All" &&
      (!currentFilters.industry || currentFilters.industry === "" || currentFilters.industry === "All") &&
      (!currentFilters.govReg || currentFilters.govReg === "All")
    ) return items;

    // Helper function to safely check if a field contains the query (with robust date & year matching)
    const safeFieldCheck = (fieldValue, query) => {
      try {
        if (fieldValue === null || fieldValue === undefined) return false;
        const queryLower = query.trim().toLowerCase();
        if (!queryLower) return true;

        // Direct string or numeric check
        const rawStr = String(fieldValue).toLowerCase();
        if (rawStr.includes(queryLower)) return true;

        // Enhanced Date & Year Parsing: match exact year (e.g. "2024"), ISO date ("2024-05"), or formatted date
        const parsedDate = new Date(fieldValue);
        if (!isNaN(parsedDate.getTime()) && (typeof fieldValue === "string" || fieldValue instanceof Date || typeof fieldValue === "number")) {
          const year = parsedDate.getFullYear().toString();
          const monthNum = (parsedDate.getMonth() + 1).toString();
          const monthPadded = monthNum.padStart(2, "0");
          const dayNum = parsedDate.getDate().toString();
          const dayPadded = dayNum.padStart(2, "0");

          const monthLong = parsedDate.toLocaleString("en-US", { month: "long" }).toLowerCase();
          const monthShort = parsedDate.toLocaleString("en-US", { month: "short" }).toLowerCase();

          const dateVariants = [
            year,
            `${year}-${monthPadded}-${dayPadded}`,
            `${year}-${monthPadded}`,
            `${monthPadded}/${dayPadded}/${year}`,
            `${dayPadded}/${monthPadded}/${year}`,
            `${monthNum}/${dayNum}/${year}`,
            `${monthLong} ${dayNum}, ${year}`,
            `${monthLong} ${year}`,
            `${monthShort} ${dayNum}, ${year}`,
            `${monthShort} ${year}`,
            `${monthLong}`,
            `${monthShort}`
          ];

          if (dateVariants.some((variant) => variant.includes(queryLower))) {
            return true;
          }
        }

        return false;
      } catch (error) {
        console.warn("Error checking field:", error);
        return false;
      }
    };

    return items.filter((item) => {
      try {
        if (!item || typeof item !== "object") {
          console.warn("Invalid item in search:", item);
          return false;
        }

        const query = currentFilters.query.trim();
        const searchField = currentFilters.searchField || "All";

        const startupFields = [
          "companyName",
          "industry",
          "companyDescription",
          "city",
          "status",
          "businessActivity",
          "foundedDate",
          "registrationDate"
        ];
        const stakeholderFields = [
          "name",
          "email",
          "region",
          "organization",
          "city",
          "province",
          "locationName",
          "sector",
          "biography",
          "phoneNumber",
          "linkedIn",
          "facebook"
        ];

        let fieldsToCheck;
        if (searchField === "All") {
          fieldsToCheck = viewingType === "startups" ? startupFields : stakeholderFields;
        } else if (searchField === "foundedDate") {
          fieldsToCheck = ["foundedDate"];
        } else if (searchField === "registrationDate") {
          fieldsToCheck = ["registrationDate"];
        } else {
          fieldsToCheck = [searchField];
        }

        const matchesQuery = !query || fieldsToCheck.some(f => safeFieldCheck(item[f], query));

        const matchesActorType =
          currentFilters.actorType === "All" ||
          (currentFilters.actorType === "OTHER"
            ? item.role !== "ROLE_INVESTOR"
            : (item.role || "ROLE_STARTUP") === currentFilters.actorType);

        const agencyStr = String(item.registrationAgency || "").toUpperCase();
        const matchesGovReg =
          !currentFilters.govReg ||
          currentFilters.govReg === "All" ||
          (currentFilters.govReg === "REGISTERED" && Boolean(item.isGovernmentRegistered)) ||
          (currentFilters.govReg === "BIR" && Boolean(item.isGovernmentRegistered) && agencyStr.includes("BIR")) ||
          (currentFilters.govReg === "SEC" && Boolean(item.isGovernmentRegistered) && agencyStr.includes("SEC")) ||
          (currentFilters.govReg === "DTI" && Boolean(item.isGovernmentRegistered) && agencyStr.includes("DTI"));

        const matchesIndustry =
          !currentFilters.industry ||
          currentFilters.industry === "" ||
          currentFilters.industry === "All" ||
          (item.industry &&
            item.industry.toLowerCase().includes(currentFilters.industry.toLowerCase()));

        return matchesQuery && matchesActorType && matchesGovReg && matchesIndustry;
      } catch (error) {
        console.error("Error in applyFilters:", error);
        return false;
      }
    });
  };

  return (
    <div className="relative flex h-screen w-screen overflow-hidden bg-gray-50">
      <ToastContainer
        position={isMobile ? "top-center" : "bottom-right"}
        autoClose={2000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="colored"
        style={{ marginTop: isMobile ? "50px" : "0px" }}
      />

      {/* Viewing Mode Indicators */}
      {viewingStartup && (
        <div className="absolute w-fit max-w-[calc(100vw-32px)] top-16 md:top-14 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur-md shadow-lg rounded-full px-4 py-1.5 z-30 flex items-center space-x-2 border border-gray-200/90">
          <button
            className="text-blue-600 hover:text-blue-700 transition-colors flex items-center cursor-pointer"
            onClick={() => {
              setViewingStartup(null);
              setStartup(viewingStartup);
            }}
          >
            <MdKeyboardReturn className="mr-1 cursor-pointer text-xl" />
          </button>
          <span className="text-gray-700 text-xs sm:text-sm flex items-center truncate">
            Viewing{" "}
            <p className="font-semibold ml-1.5 text-gray-900 truncate">
              {viewingStartup.companyName}
            </p>
          </span>
        </div>
      )}

      {viewingStakeholder && (
        <div className="absolute w-fit max-w-[calc(100vw-32px)] top-16 md:top-14 left-1/2 transform -translate-x-1/2 bg-white/95 backdrop-blur-md shadow-lg rounded-full px-4 py-1.5 z-30 flex items-center space-x-2 border border-gray-200/90">
          <button
            className="text-blue-600 hover:text-blue-700 transition-colors flex items-center cursor-pointer"
            onClick={() => {
              setViewingStakeholder(null);
              setStakeholder(viewingStakeholder);
            }}
          >
            <MdKeyboardReturn className="mr-1 cursor-pointer text-xl" />
          </button>
          <span className="text-gray-700 text-xs sm:text-sm flex items-center truncate">
            Viewing{" "}
            <p className="font-semibold ml-1.5 text-gray-900 truncate">
              {viewingStakeholder.firstname} {viewingStakeholder.lastname}
            </p>
          </span>
        </div>
      )}

      {/* Mobile Top Header Bar */}
      <header className="flex md:hidden fixed top-0 left-0 right-0 h-14 bg-white/95 backdrop-blur-md border-b border-gray-200/90 px-4 items-center justify-between z-40 shadow-sm text-slate-800">
        {/* Left: Logo & Brand */}
        <div
          className="flex items-center space-x-2.5 cursor-pointer"
          onClick={() => {
            navigate("/");
            setShowSearchContainer(false);
            setShowRecents(false);
            setShowBookmarks(false);
            setViewingStartup(null);
            setViewingStakeholder(null);
            setStartup(null);
            setStakeholder(null);
            setContainerMode(null);
            setShowGeminiAi(false);
          }}
        >
          <img
            src="/StartUpSphere_logo.png"
            alt="StartUpSphere Logo"
            className="h-7 w-7 object-contain drop-shadow-xs"
          />
          <span className="font-bold text-slate-900 text-base tracking-tight">
            StartUp<span className="text-blue-600">Sphere</span>
          </span>
        </div>

        {/* Right: Quick Action Controls */}
        <div className="flex items-center space-x-1.5">
          {/* AI Chat Button */}
          <button
            onClick={() => {
              setShowSearchContainer(false);
              setShowRecents(false);
              setShowBookmarks(false);
              setViewingStartup(null);
              setViewingStakeholder(null);
              setStartup(null);
              setStakeholder(null);
              setShowGeminiAi(!showGeminiAi);
            }}
            className={`p-2 rounded-full transition-colors relative ${showGeminiAi ? "bg-indigo-100 text-indigo-700" : "text-gray-600 hover:bg-gray-100"
              }`}
            aria-label="AI Assistant"
          >
            <Sparkles className="h-5 w-5" />
            <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-indigo-600 animate-ping"></span>
          </button>

          {/* Notifications Bell */}
          {isAuthenticated && currentUser?.role !== "ROLE_ADMIN" && (
            <button
              onClick={() => {
                setShowGeminiAi(false);
                navigate("/notifications");
              }}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-colors relative"
              aria-label="Notifications"
            >
              <FaBell className="h-5 w-5" />
              {notificationsCount > 0 && (
                <span className="absolute top-1 right-1 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">
                  {notificationsCount}
                </span>
              )}
            </button>
          )}

          {/* Profile Dropdown Toggle */}
          <button
            onClick={() => {
              setShowTooltip((prev) => !prev);
              setNotificationTooltip(false);
            }}
            className="flex items-center justify-center h-8 w-8 rounded-full bg-blue-600 text-white text-xs font-bold shadow-md cursor-pointer hover:ring-2 hover:ring-blue-400 transition-all"
            style={{
              background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)",
              color: "#ffffff"
            }}
            aria-label="Profile Menu"
          >
            {isAuthenticated && currentUser
              ? `${currentUser.firstname?.[0] ?? ""}${currentUser.lastname?.[0] ?? ""}`.toUpperCase()
              : "G"}
          </button>
        </div>
      </header>

      {/* Mobile Profile Dropdown Overlay */}
      {showTooltip && (
        <div className="md:hidden">
          <div
            className="fixed inset-0 z-[99990] bg-black/10 backdrop-blur-[1px]"
            onClick={() => setShowTooltip(false)}
          />
          <div className="fixed top-14 right-3 w-64 bg-white border border-gray-200/90 rounded-xl shadow-2xl z-[99999] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {isAuthenticated ? (
              <>
                <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-100 bg-gradient-to-r from-blue-50/80 to-white">
                  <div
                    className="h-9 w-9 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-sm"
                    style={{
                      background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)",
                      color: "#ffffff"
                    }}
                  >
                    {currentUser
                      ? `${currentUser.firstname?.[0] ?? ""}${currentUser.lastname?.[0] ?? ""}`.toUpperCase()
                      : "U"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-gray-900 truncate">
                      {currentUser?.firstname} {currentUser?.lastname}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5 truncate max-w-[150px]">
                      {currentUser?.email}
                    </div>
                    {currentUser?.role && (
                      <div className="mt-1.5">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide ${currentUser.role === 'ROLE_ADMIN' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                          currentUser.role === 'ROLE_STARTUP' ? 'bg-blue-100 text-blue-800 border border-blue-200' :
                            currentUser.role === 'ROLE_HEI' ? 'bg-indigo-100 text-indigo-800 border border-indigo-200' :
                              currentUser.role === 'ROLE_SME' ? 'bg-green-100 text-green-800 border border-green-200' :
                                currentUser.role === 'ROLE_RESEARCH' ? 'bg-purple-100 text-purple-800 border border-purple-200' :
                                  currentUser.role === 'ROLE_INNOVATION' ? 'bg-pink-100 text-pink-800 border border-pink-200' :
                                    currentUser.role === 'ROLE_SUPPORT' ? 'bg-teal-100 text-teal-800 border border-teal-200' :
                                      currentUser.role === 'ROLE_GOVERNMENT' ? 'bg-orange-100 text-orange-800 border border-orange-200' :
                                        'bg-gray-100 text-gray-800 border border-gray-200'
                          }`}>
                          {
                            currentUser.role === 'ROLE_ADMIN' ? 'Admin' :
                              currentUser.role === 'ROLE_STARTUP' ? 'Startup' :
                                currentUser.role === 'ROLE_HEI' ? 'University / HEI' :
                                  currentUser.role === 'ROLE_SME' ? 'SME / Business' :
                                    currentUser.role === 'ROLE_RESEARCH' ? 'Research Institution' :
                                      currentUser.role === 'ROLE_INNOVATION' ? 'Innovation Output' :
                                        currentUser.role === 'ROLE_SUPPORT' ? 'Support Organization' :
                                          currentUser.role === 'ROLE_GOVERNMENT' ? 'Government / Funding' :
                                            'Standard User'
                          }
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="relative">
                    <FaBell
                      onClick={() => {
                        setShowTooltip(false);
                        navigate("/notifications");
                      }}
                      className="text-gray-600 hover:text-blue-600 text-xl cursor-pointer transition-colors"
                    />
                    {notificationsCount > 0 && (
                      <div className="absolute -top-2 -right-2 bg-red-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">
                        {notificationsCount}
                      </div>
                    )}
                  </div>
                </div>
                <div className="p-1.5 space-y-1">
                  <button
                    onClick={() => {
                      setShowTooltip(false);
                      if (currentUser?.role === "ROLE_ADMIN") {
                        navigate("/all-startup-dashboard");
                      } else {
                        navigate("/startup-dashboard");
                      }
                    }}
                    className="cursor-pointer flex items-center w-full px-3 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                  >
                    <LuLayoutDashboard className="mr-2 h-4 w-4" />
                    Dashboard
                  </button>
                  <button
                    onClick={() => {
                      setShowTooltip(false);
                      navigate("/venture-rankings");
                    }}
                    className="cursor-pointer flex items-center w-full px-3 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                  >
                    <Trophy className="mr-2 h-4 w-4 text-indigo-600" />
                    Your Venture Rankings
                  </button>
                  <button
                    onClick={() => {
                      setShowTooltip(false);
                      navigate("/investments");
                    }}
                    className="cursor-pointer flex items-center w-full px-3 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                  >
                    <Coins className="mr-2 h-4 w-4 text-blue-600" />
                    Investment Inquiries (Deal Flow)
                  </button>
                  <button
                    onClick={() => {
                      setShowTooltip(false);
                      navigate("/investor-portfolio");
                    }}
                    className="cursor-pointer flex items-center w-full px-3 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                  >
                    <Briefcase className="mr-2 h-4 w-4 text-blue-600" />
                    Interested Ventures (Pipeline)
                  </button>
                  <button
                    onClick={() => {
                      setShowLogoutConfirm(true);
                      setShowTooltip(false);
                    }}
                    className="cursor-pointer flex items-center w-full px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <svg className="mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Logout
                  </button>
                </div>
              </>
            ) : (
              <div className="p-2 space-y-1">
                <button
                  onClick={() => {
                    setShowTooltip(false);
                    setOpenLogin(true);
                  }}
                  className="cursor-pointer flex items-center w-full px-3 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                >
                  <RiLoginBoxFill className="mr-2 h-4 w-4 text-blue-600" />
                  Login
                </button>
                <button
                  onClick={() => {
                    setShowTooltip(false);
                    setOpenRegister(true);
                  }}
                  className="cursor-pointer flex items-center w-full px-3 py-2 text-xs font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600 rounded-lg transition-colors"
                >
                  <User className="mr-2 h-4 w-4 text-indigo-600" />
                  Register Account
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Desktop Sidebar with Polished Modern Theme */}
      <aside
        className="hidden md:flex relative h-screen w-20 flex-col justify-between border-r border-slate-200/90 bg-white/95 backdrop-blur-xl shadow-[4px_0_24px_rgba(0,0,0,0.03)] z-50 sidebar-container select-none"
        style={{ zIndex: 50 }}
      >
        <div className="flex flex-col h-full justify-between">
          <div className="flex flex-col">
            {/* Logo */}
            <div className="flex justify-center items-center py-4 border-b border-slate-100 flex-shrink-0">
              <button
                onClick={() => {
                  navigate("/");
                  setShowSearchContainer(false);
                  setShowRecents(false);
                  setShowBookmarks(false);
                  setViewingStartup(null);
                  setViewingStakeholder(null);
                  setStartup(null);
                  setStakeholder(null);
                  setContainerMode(null);
                  setShowGeminiAi(false);
                }}
                className="group relative flex flex-col items-center justify-center cursor-pointer transition-transform hover:scale-105 active:scale-95 duration-200"
                aria-label="Home"
              >
                <div className="p-2.5 rounded-2xl bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-cyan-500/10 border border-blue-200/70 shadow-xs group-hover:shadow-md group-hover:border-blue-400/80 transition-all duration-200">
                  <img
                    src="/StartUpSphere_logo.png"
                    alt="StartUpSphere Logo"
                    className="h-7 w-7 object-contain drop-shadow-xs"
                  />
                </div>
                <span
                  className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                  style={{ zIndex: 99999 }}
                >
                  Home
                </span>
              </button>
            </div>

            {/* Navigation Items */}
            <div className="py-2.5 px-2">
              <ul className="space-y-1.5">
                {/* Browse Icon */}
                <li className="flex justify-center relative">
                  {isBrowseActive && (
                    <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                  )}
                  <button
                    className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${isBrowseActive
                      ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                      : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                      }`}
                    onClick={() => {
                      if (location.pathname !== "/") {
                        navigate("/");
                      }
                      fetchStartups();
                      fetchStakeholders();
                      fetchUserLikes();
                      setShowRecents(false);
                      setShowBookmarks(false);
                      setShowGeminiAi(false);
                      setViewingStartup(null);
                      setViewingStakeholder(null);
                      if (showSearchContainer && (containerMode === "search" || !containerMode)) {
                        handleCloseBrowseDirectory();
                      } else {
                        setContainerMode("search");
                        setShowSearchContainer(true);
                      }
                    }}
                    aria-label="Browse"
                  >
                    <FaGlobe className="h-5.5 w-5.5" />
                    <span
                      className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                      style={{ zIndex: 99999 }}
                    >
                      Browse Directory
                    </span>
                  </button>
                </li>

                {/* Recents and Bookmarks Icons (Only if Authenticated) */}
                {isAuthenticated && (
                  <>
                    {/* Recents Icon */}
                    <li className="flex justify-center relative">
                      {isRecentsActive && (
                        <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                      )}
                      <button
                        className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${isRecentsActive
                          ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                          : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                          }`}
                        onClick={() => {
                          if (location.pathname !== "/") {
                            navigate("/");
                          }
                          setShowSearchContainer(false);
                          setShowBookmarks(false);
                          setShowGeminiAi(false);
                          setStartup(null);
                          setStakeholder(null);
                          setViewingStartup(null);
                          setViewingStakeholder(null);
                          if (showRecents && containerMode === "recents") {
                            setShowRecents(false);
                            setContainerMode(null);
                          } else {
                            setContainerMode("recents");
                            setShowRecents(true);
                          }
                        }}
                        aria-label="Recents"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5.5 w-5.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        <span
                          className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                          style={{ zIndex: 99999 }}
                        >
                          Recents
                        </span>
                      </button>
                    </li>

                    {/* Bookmarks Icon */}
                    <li className="flex justify-center relative">
                      {isBookmarksActive && (
                        <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                      )}
                      <button
                        className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${isBookmarksActive
                          ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                          : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                          }`}
                        onClick={() => {
                          if (location.pathname !== "/") {
                            navigate("/");
                          }
                          setShowSearchContainer(false);
                          setShowRecents(false);
                          setShowGeminiAi(false);
                          setStartup(null);
                          setStakeholder(null);
                          setViewingStartup(null);
                          setViewingStakeholder(null);
                          if (showBookmarks && containerMode === "bookmarks") {
                            setShowBookmarks(false);
                            setContainerMode(null);
                          } else {
                            setContainerMode("bookmarks");
                            setShowBookmarks(true);
                          }
                        }}
                        aria-label="Bookmarks"
                      >
                        <svg
                          xmlns="http://www.w3.org/2000/svg"
                          className="h-5.5 w-5.5"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth="2"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M5 3v18l7-5 7 5V3H5z"
                          />
                        </svg>
                        <span
                          className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                          style={{ zIndex: 99999 }}
                        >
                          Bookmarks
                        </span>
                      </button>
                    </li>

                    {/* Dashboard Icon */}
                    <li className="flex justify-center relative">
                      {(location.pathname === "/startup-dashboard" ||
                        location.pathname === "/all-startup-dashboard") && (
                          <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                        )}
                      <button
                        onClick={() => {
                          setShowRecents(false);
                          setShowSearchContainer(false);
                          setShowBookmarks(false);
                          setShowGeminiAi(false);
                          if (!isAuthenticated) {
                            setOpenLogin(true);
                          } else if (currentUser?.role === "ROLE_ADMIN") {
                            window.dispatchEvent(
                              new CustomEvent("switch-startup-dashboard-tab", {
                                detail: { tab: "overview" },
                              })
                            );
                            navigate("/all-startup-dashboard", {
                              state: { activeTab: "overview" },
                            });
                          } else {
                            navigate("/startup-dashboard");
                          }
                        }}
                        className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${location.pathname === "/startup-dashboard" ||
                          location.pathname === "/all-startup-dashboard"
                          ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                          : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                          }`}
                        aria-label="Dashboard"
                      >
                        <LuLayoutDashboard className="h-5.5 w-5.5" />
                        <span
                          className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                          style={{ zIndex: 99999 }}
                        >
                          Dashboard
                        </span>
                      </button>
                    </li>

                    {/* Notifications Bell - Only show for non-admin users */}
                    {currentUser?.role !== "ROLE_ADMIN" && (
                      <li className="flex justify-center relative">
                        {location.pathname === "/notifications" && (
                          <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                        )}
                        <button
                          className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${location.pathname === "/notifications"
                            ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                            : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                            }`}
                          onClick={() => { setShowGeminiAi(false); navigate("/notifications"); }}
                          aria-label="Notifications"
                        >
                          <div className="relative">
                            <FaBell className="h-5.5 w-5.5" />
                            {notificationsCount > 0 && (
                              <span className="absolute -top-1.5 -right-1.5 bg-rose-500 text-white text-[10px] w-4.5 h-4.5 flex items-center justify-center rounded-full font-bold shadow-xs">
                                {notificationsCount > 9 ? "9+" : notificationsCount}
                              </span>
                            )}
                          </div>
                          <span
                            className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                            style={{ zIndex: 99999 }}
                          >
                            Notifications
                          </span>
                        </button>
                      </li>
                    )}

                    {/* Your Venture Leaderboard Ranking Icon */}
                    {currentUser?.role !== "ROLE_ADMIN" && (
                      <li className="flex justify-center relative">
                        {location.pathname === "/venture-rankings" && (
                          <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                        )}
                        <button
                          className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${location.pathname === "/venture-rankings"
                              ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                              : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                            }`}
                          onClick={() => {
                            setShowRecents(false);
                            setShowSearchContainer(false);
                            setShowBookmarks(false);
                            setShowGeminiAi(false);
                            navigate("/venture-rankings");
                          }}
                          aria-label="Your Venture Leaderboard Ranking"
                        >
                          <Trophy className="h-5.5 w-5.5 stroke-[2]" />
                          <span
                            className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                            style={{ zIndex: 99999 }}
                          >
                            Your Venture Leaderboard Ranking
                          </span>
                        </button>
                      </li>
                    )}

                    {/* Investment Inquiries (Deal Flow) Icon */}
                    {currentUser?.role !== "ROLE_ADMIN" && (
                      <li className="flex justify-center relative">
                        {location.pathname === "/investments" && (
                          <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                        )}
                        <button
                          className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${location.pathname === "/investments"
                              ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                              : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                            }`}
                          onClick={() => {
                            setShowGeminiAi(false);
                            navigate("/investments");
                          }}
                          aria-label="Investment Inquiries"
                        >
                          <Coins className="h-5.5 w-5.5 stroke-[2]" />
                          <span
                            className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                            style={{ zIndex: 99999 }}
                          >
                            Investment Inquiries (Deal Flow)
                          </span>
                        </button>
                      </li>
                    )}

                    {/* Interested Ventures (Investor Pipeline) Icon */}
                    {currentUser?.role !== "ROLE_ADMIN" && (
                      <li className="flex justify-center relative">
                        {location.pathname === "/investor-portfolio" && (
                          <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-blue-600 rounded-r-full" />
                        )}
                        <button
                          className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${location.pathname === "/investor-portfolio"
                              ? "bg-gradient-to-tr from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/25 scale-105"
                              : "text-slate-600 hover:text-blue-600 hover:bg-slate-100/80 hover:scale-105 active:scale-95"
                            }`}
                          onClick={() => {
                            setShowGeminiAi(false);
                            navigate("/investor-portfolio");
                          }}
                          aria-label="Interested Ventures"
                        >
                          <Briefcase className="h-5.5 w-5.5 stroke-[2]" />
                          <span
                            className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                            style={{ zIndex: 99999 }}
                          >
                            Interested Ventures (Investor Pipeline)
                          </span>
                        </button>
                      </li>
                    )}
                  </>
                )}

                {/* Gemini AI Sparkles Icon */}
                <li className="flex justify-center relative">
                  {showGeminiAi && (
                    <span className="absolute -left-2 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-indigo-600 rounded-r-full" />
                  )}
                  <button
                    className={`group relative flex flex-col items-center justify-center rounded-2xl p-2.5 transition-all duration-200 cursor-pointer ${showGeminiAi
                      ? "bg-gradient-to-tr from-indigo-600 via-indigo-600 to-violet-600 text-white shadow-md shadow-indigo-500/30 scale-105"
                      : "text-slate-600 hover:text-indigo-600 hover:bg-indigo-50/80 hover:scale-105 active:scale-95"
                      }`}
                    onClick={() => {
                      setShowSearchContainer(false);
                      setShowRecents(false);
                      setShowBookmarks(false);
                      setViewingStartup(null);
                      setViewingStakeholder(null);
                      setStartup(null);
                      setStakeholder(null);
                      setContainerMode(null);
                      setShowGeminiAi(!showGeminiAi);
                    }}
                    aria-label="AI Assistant"
                  >
                    <Sparkles className="h-5.5 w-5.5" />
                    <span
                      className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                      style={{ zIndex: 99999 }}
                    >
                      AI Agent
                    </span>
                  </button>
                </li>
              </ul>
            </div>
          </div>

          {/* Sidebar Footer */}
          <div className="border-t border-slate-100 bg-slate-50/60 p-2.5 flex-shrink-0 relative">
            {isAuthenticated ? (
              <div className="relative flex justify-center">
                <button
                  className="group relative flex items-center justify-center rounded-full cursor-pointer hover:ring-2 hover:ring-blue-500/50 hover:scale-105 active:scale-95 transition-all duration-200"
                  onClick={() => {
                    setShowTooltip((prev) => !prev);
                    setNotificationTooltip(false);
                    setNotificationActiveIndex("All");
                    fetchNotificationsCount();
                  }}
                  aria-label="Profile"
                >
                  <div
                    className="h-10 w-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shadow-md ring-2 ring-blue-500/20 overflow-hidden"
                    style={
                      currentUser?.profilePicture
                        ? { backgroundColor: "#f1f5f9" }
                        : {
                            background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)",
                            color: "#ffffff"
                          }
                    }
                  >
                    {currentUser?.profilePicture ? (
                      <img
                        src={currentUser.profilePicture}
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    ) : currentUser ? (
                      `${currentUser.firstname?.[0] ?? ""}${currentUser.lastname?.[0] ?? ""}`.toUpperCase()
                    ) : (
                      "U"
                    )}
                  </div>
                  <span
                    className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                    style={{ zIndex: 99999 }}
                  >
                    {currentUser?.firstname ? `${currentUser.firstname} ${currentUser.lastname || ""} (Profile)` : "Profile"}
                  </span>
                </button>
              </div>
            ) : (
              <div className="relative flex justify-center">
                <button
                  className="group relative flex flex-col items-center justify-center rounded-2xl p-2.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600 hover:scale-105 active:scale-95 transition-all duration-200 cursor-pointer"
                  onClick={() => {
                    setShowTooltip((prev) => !prev);
                    setNotificationTooltip(false);
                  }}
                  aria-label="Login / Register"
                >
                  <RiLoginBoxFill className="h-5.5 w-5.5" />
                  <span
                    className="absolute left-full top-1/2 -translate-y-1/2 ml-3.5 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-blue-300 opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-xl border border-slate-800 pointer-events-none z-50"
                    style={{ zIndex: 99999 }}
                  >
                    Login / Register
                  </span>
                </button>
              </div>
            )}

            {/* Profile Dropdown Menu for Authenticated Users */}
            {isAuthenticated && showTooltip && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-transparent"
                  onClick={() => setShowTooltip(false)}
                />
                <div className="absolute bottom-2 left-full ml-3.5 w-72 bg-white border border-slate-200/90 rounded-2xl shadow-2xl z-[60] overflow-hidden animate-fade-in">
                  <div className="flex items-center gap-3 p-3.5 border-b border-slate-100 bg-gradient-to-r from-blue-50/80 via-indigo-50/40 to-white">
                    <div
                      className="h-10 w-10 rounded-full bg-blue-600 text-white font-bold text-sm flex items-center justify-center shrink-0 shadow-sm overflow-hidden"
                      style={
                        currentUser?.profilePicture
                          ? { backgroundColor: "#f1f5f9" }
                          : {
                              background: "linear-gradient(135deg, #2563eb 0%, #4338ca 100%)",
                              color: "#ffffff"
                            }
                      }
                    >
                      {currentUser?.profilePicture ? (
                        <img
                          src={currentUser.profilePicture}
                          alt="Profile"
                          className="w-full h-full object-cover"
                        />
                      ) : currentUser ? (
                        `${currentUser.firstname?.[0] ?? ""}${currentUser.lastname?.[0] ?? ""}`.toUpperCase()
                      ) : (
                        "U"
                      )}
                    </div>
                    <div className="min-w-0 flex-1 pr-1">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {currentUser?.firstname} {currentUser?.lastname}
                      </div>
                      <div className="text-xs text-slate-500 truncate mt-0.5">
                        {currentUser?.email}
                      </div>
                      {currentUser?.role && (
                        <div className="mt-1.5">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wide ${currentUser.role === "ROLE_ADMIN"
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : currentUser.role === "ROLE_STARTUP"
                                ? "bg-blue-100 text-blue-800 border border-blue-200"
                                : currentUser.role === "ROLE_HEI"
                                  ? "bg-indigo-100 text-indigo-800 border border-indigo-200"
                                  : currentUser.role === "ROLE_SME"
                                    ? "bg-green-100 text-green-800 border border-green-200"
                                    : currentUser.role === "ROLE_RESEARCH"
                                      ? "bg-purple-100 text-purple-800 border border-purple-200"
                                      : currentUser.role === "ROLE_INNOVATION"
                                        ? "bg-pink-100 text-pink-800 border border-pink-200"
                                        : currentUser.role === "ROLE_SUPPORT"
                                          ? "bg-teal-100 text-teal-800 border border-teal-200"
                                          : currentUser.role === "ROLE_GOVERNMENT"
                                            ? "bg-orange-100 text-orange-800 border border-orange-200"
                                            : "bg-gray-100 text-gray-800 border border-gray-200"
                              }`}
                          >
                            {currentUser.role === "ROLE_ADMIN"
                              ? "Admin"
                              : currentUser.role === "ROLE_STARTUP"
                                ? "Startup"
                                : currentUser.role === "ROLE_HEI"
                                  ? "University / HEI"
                                  : currentUser.role === "ROLE_SME"
                                    ? "SME / Business"
                                    : currentUser.role === "ROLE_RESEARCH"
                                      ? "Research Institution"
                                      : currentUser.role === "ROLE_INNOVATION"
                                        ? "Innovation Output"
                                        : currentUser.role === "ROLE_SUPPORT"
                                          ? "Support Organization"
                                          : currentUser.role === "ROLE_GOVERNMENT"
                                            ? "Government / Funding"
                                            : "Standard User"}
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="relative flex-shrink-0">
                      <button
                        onClick={() => {
                          setNotificationTooltip((prev) => !prev);
                          setShowTooltip(false);
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white transition-colors relative cursor-pointer"
                        aria-label="Notifications"
                        title="Notifications"
                      >
                        <FaBell className="text-lg" />
                        {notificationsCount > 0 && (
                          <div className="absolute -top-1 -right-1 bg-rose-500 text-white text-[10px] w-4 h-4 flex items-center justify-center rounded-full font-bold">
                            {notificationsCount}
                          </div>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="p-1.5 space-y-0.5">
                    <button
                      onClick={() => {
                        setShowTooltip(false);
                        navigate("/profile");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 rounded-xl transition-colors cursor-pointer"
                    >
                      <User className="h-4 w-4 text-indigo-600" />
                      <span>My Profile & Credentials</span>
                    </button>
                    {currentUser?.role === "ROLE_ADMIN" ? (
                      <>
                        <button
                          onClick={() => {
                            setShowTooltip(false);
                            window.dispatchEvent(
                              new CustomEvent("switch-startup-dashboard-tab", {
                                detail: { tab: "overview" },
                              })
                            );
                            navigate("/all-startup-dashboard", {
                              state: { activeTab: "overview" },
                            });
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-xl transition-colors cursor-pointer"
                        >
                          <LuLayoutDashboard className="h-4 w-4 text-amber-600" />
                          <span>Admin Dashboard</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowTooltip(false);
                            window.dispatchEvent(
                              new CustomEvent("switch-startup-dashboard-tab", {
                                detail: { tab: "rankings" },
                              })
                            );
                            navigate("/all-startup-dashboard", {
                              state: { activeTab: "rankings" },
                            });
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-xl transition-colors cursor-pointer"
                        >
                          <Award className="h-4 w-4 text-indigo-600" />
                          <span>All Startups & Rankings</span>
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => {
                          setShowTooltip(false);
                          navigate("/venture-rankings");
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trophy className="h-4 w-4 text-indigo-600" />
                        <span>Your Venture Rankings</span>
                      </button>
                    )}
                    <button
                      onClick={() => {
                        setShowTooltip(false);
                        navigate("/notifications");
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-blue-700 rounded-xl transition-colors cursor-pointer"
                    >
                      <FaBell className="h-4 w-4 text-blue-600" />
                      <span>Notifications</span>
                      {notificationsCount > 0 && (
                        <span className="ml-auto bg-blue-100 text-blue-700 text-[10px] font-bold px-1.5 py-0.5 rounded-full">
                          {notificationsCount}
                        </span>
                      )}
                    </button>
                  </div>

                  <div className="border-t border-slate-100 p-1.5">
                    <button
                      onClick={() => {
                        setShowTooltip(false);
                        setShowLogoutConfirm(true);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors cursor-pointer"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      <span>Logout</span>
                    </button>
                  </div>
                </div>
              </>
            )}

            {/* Login / Register Dropdown Menu for Unauthenticated Users */}
            {!isAuthenticated && showTooltip && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-transparent"
                  onClick={() => setShowTooltip(false)}
                />
                <div className="absolute bottom-2 left-full ml-3.5 w-56 bg-white border border-slate-200/90 rounded-2xl shadow-2xl z-[60] p-3 space-y-2 animate-in fade-in zoom-in-95 duration-150">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider px-1">
                    Welcome to StartUpSphere
                  </div>
                  <button
                    onClick={() => {
                      setShowTooltip(false);
                      setOpenLogin(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-xl transition-all shadow-xs cursor-pointer"
                  >
                    <RiLoginBoxFill className="h-4 w-4" />
                    <span>Login</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowTooltip(false);
                      setOpenRegister(true);
                    }}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 rounded-xl transition-all border border-slate-200 cursor-pointer"
                  >
                    <User className="h-4 w-4 text-slate-500" />
                    <span>Register</span>
                  </button>
                </div>
              </>
            )}

            {/* Notification Dropdown Panel */}
            {notificationTooltip && (
              <>
                <div
                  className="fixed inset-0 z-40 bg-transparent"
                  onClick={() => setNotificationTooltip(false)}
                />
                <div className="absolute bottom-2 left-full ml-3.5 w-96 bg-white border border-slate-200/90 rounded-2xl shadow-2xl z-[60] overflow-hidden flex flex-col max-h-[480px]">
                  {/* Header - Different for admin vs regular users */}
                  <div
                    className={`px-4 py-3 border-b border-gray-100 ${currentUser?.role === "ROLE_ADMIN"
                      ? "bg-gradient-to-r from-amber-50 to-white"
                      : "bg-gradient-to-r from-blue-50 to-white"
                      } flex justify-between items-center`}
                  >
                    <h3 className="text-sm font-semibold text-gray-900">
                      {currentUser?.role === "ROLE_ADMIN"
                        ? "Admin Dashboard"
                        : "Notifications"}
                    </h3>
                    <button
                      onClick={() =>
                        currentUser?.role === "ROLE_ADMIN"
                          ? navigate("/all-startup-dashboard", {
                            state: { activeTab: "review" },
                          })
                          : navigate("/notifications")
                      }
                      className={`text-xs ${currentUser?.role === "ROLE_ADMIN"
                        ? "text-amber-600 hover:text-amber-800"
                        : "text-blue-600 hover:text-blue-800"
                        } hover:underline`}
                    >
                      {currentUser?.role === "ROLE_ADMIN"
                        ? "View all submissions"
                        : "View all notifications"}
                    </button>
                  </div>

                  {/* Content - Show different tabs based on role */}
                  {currentUser?.role === "ROLE_ADMIN" ? (
                    /* Admin-only content */
                    <div className="max-h-[400px] overflow-y-auto">
                      {loadingNotification ? (
                        <div className="flex justify-center p-4">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-amber-600"></div>
                        </div>
                      ) : adminSubmissions && adminSubmissions.length > 0 ? (
                        <div className="divide-y divide-gray-100">
                          {adminSubmissions.map((startup) => (
                            <div
                              key={startup.id}
                              className="p-4 flex items-start hover:bg-amber-50 transition-colors cursor-pointer"
                              onClick={() =>
                                navigate("/all-startup-dashboard", {
                                  state: {
                                    activeTab: "review",
                                    reviewStartupId: startup.id,
                                    startupName: startup.companyName,
                                    actorFilter:
                                      startup.role === "ROLE_INVESTOR"
                                        ? "ROLE_INVESTOR"
                                        : "all",
                                    isInvestor:
                                      startup.role === "ROLE_INVESTOR",
                                  },
                                })
                              }
                            >
                              {/* Startup avatar */}
                              <div className="flex-shrink-0 mr-3">
                                <div className="relative">
                                  {startup.photo ? (
                                    <img
                                      src={`${getBackendUrl()}/startups/${startup.id
                                        }/photo`}
                                      alt={startup.companyName}
                                      className="h-12 w-12 rounded-lg object-cover border border-gray-200"
                                      onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = `https://ui-avatars.com/api/?name=${startup.companyName}&background=amber&color=fff`;
                                      }}
                                    />
                                  ) : (
                                    <div className="h-12 w-12 bg-amber-100 rounded-lg flex items-center justify-center text-amber-700 font-medium">
                                      {startup.companyName
                                        ?.charAt(0)
                                        ?.toUpperCase() || "?"}
                                    </div>
                                  )}
                                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-amber-500 rounded-full border-2 border-white"></span>
                                </div>
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex justify-between">
                                  <p className="text-sm font-medium text-gray-900">
                                    {startup.companyName}
                                  </p>
                                  {startup.role === "ROLE_INVESTOR" ? (
                                    <span className="inline-flex items-center px-2 py-0.5 text-xs font-semibold rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                                      Investor Review
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center px-2 py-0.5 text-xs rounded-full bg-amber-100 text-amber-800">
                                      Review
                                    </span>
                                  )}
                                </div>

                                <p className="mt-1 text-xs text-gray-600 line-clamp-2">
                                  {startup.companyDescription ||
                                    (startup.role === "ROLE_INVESTOR"
                                      ? "New investor submission awaiting review"
                                      : "New startup submission awaiting review")}
                                </p>

                                <div className="mt-2 flex items-center text-xs text-gray-500">
                                  <div className="flex items-center">
                                    <svg
                                      className="mr-1 h-3 w-3"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                      />
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                      />
                                    </svg>
                                    <span>
                                      {startup.locationName || "Unknown location"}
                                    </span>
                                  </div>
                                  <span className="mx-2">•</span>
                                  <span className="flex items-center">
                                    <svg
                                      className="mr-1 h-3 w-3"
                                      fill="none"
                                      stroke="currentColor"
                                      viewBox="0 0 24 24"
                                      strokeWidth="2"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 012 2z"
                                      />
                                    </svg>
                                    {new Date(
                                      startup.createdAt
                                    ).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                    })}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="py-10 text-center">
                          <div className="mx-auto h-14 w-14 text-amber-400 mb-4 flex items-center justify-center rounded-full bg-amber-100">
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              className="h-7 w-7"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M5 13l4 4L19 7"
                              />
                            </svg>
                          </div>
                          <h3 className="text-sm font-medium text-gray-900">
                            No pending submissions
                          </h3>
                          <p className="text-xs text-gray-500 mt-1">
                            All startup submissions have been reviewed
                          </p>
                        </div>
                      )}

                      {/* Admin footer */}
                      <div className="border-t border-gray-100 p-3 bg-amber-50">
                        <div className="flex justify-between items-center">
                          <span className="text-xs text-gray-500">
                            {adminSubmissionsCount > 0
                              ? `${adminSubmissionsCount} submission${adminSubmissionsCount !== 1 ? "s" : ""
                              } awaiting review`
                              : "No pending submissions"}
                          </span>
                          <button
                            onClick={() =>
                              navigate("/all-startup-dashboard", {
                                state: { activeTab: "review" },
                              })
                            }
                            className="px-3 py-1.5 text-xs font-medium text-white bg-amber-600 rounded hover:bg-amber-700 transition-colors"
                          >
                            Review All
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* Regular user content - Existing notification tabs and content */
                    <>
                      {/* Notification Tabs */}
                      <div className="flex border-b border-gray-100">
                        {notificationTabs.map((tab, index) => (
                          <button
                            key={index}
                            onClick={() => {
                              setNotificationActiveIndex(tab);
                              setNotificationAdminTab(false);
                              if (tab === "New") {
                                fetchNewNotifications();
                              }
                            }}
                            className={`flex-1 py-2 text-sm font-medium text-center ${notificationActiveIndex === tab &&
                              !notificationAdminTab
                              ? "text-blue-600 border-b-2 border-blue-600"
                              : "text-gray-500 hover:text-gray-700"
                              }`}
                          >
                            {tab}
                            {tab === "New" && notificationsCount > 0 && (
                              <span className="ml-1.5 inline-flex items-center justify-center px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-600">
                                {notificationsCount}
                              </span>
                            )}
                          </button>
                        ))}
                      </div>

                      {/* Regular notification content - existing code */}
                      <div className="max-h-[400px] overflow-y-auto">
                        {/* Loading state */}
                        {loadingNotification && (
                          <div className="flex justify-center p-4">
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                          </div>
                        )}

                        {/* All Notifications Tab */}
                        {!loadingNotification &&
                          notificationActiveIndex === "All" && (
                            <>
                              {Array.isArray(notifications) &&
                                notifications.length > 0 ? (
                                <div className="divide-y divide-gray-100">
                                  {/* Existing notification mapping code */}
                                  {notifications.map((noti, index) => (
                                    <div
                                      onClick={() => {
                                        fetchNotificationsCount();
                                        if (!noti.viewed) markAsViewed(noti.id);
                                      }}
                                      key={index}
                                      className={`p-3 flex items-start hover:bg-gray-50 transition-colors cursor-pointer ${!noti.viewed ? "bg-blue-50" : ""
                                        }`}
                                    >
                                      {/* Avatar/Icon */}
                                      <div className="flex-shrink-0 mr-3">
                                        {noti.startup?.photo ? (
                                          <div className="relative">
                                            <img
                                              src={`${getBackendUrl()}/startups/${noti.startup.id
                                                }/photo`}
                                              alt={noti.startup.companyName}
                                              className="h-10 w-10 rounded-full object-cover border border-gray-200"
                                              onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = `https://ui-avatars.com/api/?name=${noti.startup.companyName}&background=random`;
                                              }}
                                            />
                                            {!noti.viewed && (
                                              <span className="absolute -top-1 -right-1 h-3 w-3 bg-blue-600 rounded-full border-2 border-white"></span>
                                            )}
                                          </div>
                                        ) : (
                                          <div className="relative">
                                            <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                                              <span className="text-sm font-medium">
                                                {noti.startup?.companyName
                                                  ?.charAt(0)
                                                  ?.toUpperCase() || "?"}
                                              </span>
                                            </div>
                                            {!noti.viewed && (
                                              <span className="absolute -top-1 -right-1 h-3 w-3 bg-blue-600 rounded-full border-2 border-white"></span>
                                            )}
                                          </div>
                                        )}
                                      </div>

                                      {/* Content */}
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm text-gray-900 font-medium mb-0.5">
                                          {noti.startup?.companyName || "Unknown"}
                                        </p>
                                        <p className="text-xs text-gray-600 line-clamp-2">
                                          {noti.remarks}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1">
                                          {new Date(
                                            noti.createdAt
                                          ).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="py-8 text-center">
                                  <div className="mx-auto h-12 w-12 text-gray-400 mb-3 flex items-center justify-center rounded-full bg-gray-100">
                                    <FaBell className="h-6 w-6" />
                                  </div>
                                  <p className="text-sm text-gray-500">
                                    No notifications
                                  </p>
                                  <p className="text-xs text-gray-400 mt-1">
                                    We'll notify you when something arrives
                                  </p>
                                </div>
                              )}
                            </>
                          )}

                        {/* New Notifications Tab - existing code */}
                        {!loadingNotification &&
                          notificationActiveIndex === "New" && (
                            <>
                              {/* Existing new notifications code */}
                              {newNotifications.length > 0 ? (
                                <div className="divide-y divide-gray-100">
                                  {newNotifications.map((noti, index) => (
                                    <div
                                      key={index}
                                      className="p-3 flex items-start hover:bg-gray-50 transition-colors cursor-pointer bg-blue-50"
                                      onClick={() => {
                                        markAsViewed(noti.id);
                                        fetchNotificationsCount();
                                      }}
                                    >
                                      {/* Avatar/Icon */}
                                      <div className="flex-shrink-0 mr-3">
                                        {noti.startup?.photo ? (
                                          <div className="relative">
                                            <img
                                              src={`${getBackendUrl()}/startups/${noti.startup.id
                                                }/photo`}
                                              alt={noti.startup.companyName}
                                              className="h-10 w-10 rounded-full object-cover border border-gray-200"
                                              onError={(e) => {
                                                e.target.onerror = null;
                                                e.target.src = `https://ui-avatars.com/api/?name=${noti.startup.companyName}&background=random`;
                                              }}
                                            />
                                            <span className="absolute -top-1 -right-1 h-3 w-3 bg-blue-600 rounded-full border-2 border-white"></span>
                                          </div>
                                        ) : (
                                          <div className="relative">
                                            <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                                              <span className="text-sm font-medium">
                                                {noti.startup?.companyName
                                                  ?.charAt(0)
                                                  ?.toUpperCase() || "?"}
                                              </span>
                                            </div>
                                            <span className="absolute -top-1 -right-1 h-3 w-3 bg-blue-600 rounded-full border-2 border-white"></span>
                                          </div>
                                        )}
                                      </div>

                                      {/* Content */}
                                      <div className="flex-1 min-w-0">
                                        <p className="text-sm text-gray-900 font-medium mb-0.5">
                                          {noti.startup?.companyName || "Unknown"}
                                        </p>
                                        <p className="text-xs text-gray-600 line-clamp-2">
                                          {noti.remarks}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-1">
                                          {new Date(
                                            noti.createdAt
                                          ).toLocaleDateString("en-US", {
                                            month: "short",
                                            day: "numeric",
                                            hour: "2-digit",
                                            minute: "2-digit",
                                          })}
                                        </p>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <div className="py-8 text-center">
                                  <div className="mx-auto h-12 w-12 text-gray-400 mb-3 flex items-center justify-center rounded-full bg-gray-100">
                                    <svg
                                      xmlns="http://www.w3.org/2000/svg"
                                      className="h-6 w-6"
                                      fill="none"
                                      viewBox="0 0 24 24"
                                      stroke="currentColor"
                                    >
                                      <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth="2"
                                        d="M5 13l4 4L19 7"
                                      />
                                    </svg>
                                  </div>
                                  <p className="text-sm text-gray-500">
                                    You're all caught up!
                                  </p>
                                  <p className="text-xs text-gray-400 mt-1">
                                    No new notifications
                                  </p>
                                </div>
                              )}
                            </>
                          )}
                      </div>

                      {/* Regular user footer */}
                      <div className="border-t border-gray-100 p-2 text-center">
                        <button
                          onClick={() => navigate("/notifications")}
                          className="text-xs text-blue-600 hover:text-blue-800 hover:underline"
                        >
                          See all notifications
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </aside>

      {showSearchContainer && (
        <div
          className="fixed md:absolute inset-x-0 top-14 bottom-16 md:top-0 md:bottom-0 md:left-20 md:right-auto sidebar-drawer-384 bg-white shadow-2xl border-r border-gray-200/80 z-30 md:z-20 flex flex-col transform transition-all duration-300 ease-in-out animate-slide-in overflow-hidden"
          style={{ width: isMobile ? "100%" : "384px" }}
        >
          {/* Search Header */}
          <div
            className="p-4 pb-3.5 bg-blue-600 bg-linear-to-br from-blue-600 via-indigo-600 to-blue-700 relative flex-shrink-0 shadow-md"
            style={{ background: "linear-gradient(135deg, #2563eb 0%, #4f46e5 50%, #1d4ed8 100%)" }}
          >
            {/* Mobile Drag Indicator */}
            <div className="md:hidden flex justify-center pb-2">
              <div className="w-10 h-1 bg-white/40 rounded-full"></div>
            </div>

            {/* Header Title & Close Button */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2.5">
                <div className="h-8.5 w-8.5 rounded-lg bg-white/20 backdrop-blur-md flex items-center justify-center text-white shadow-inner border border-white/25">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4.5 w-4.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2.2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-base font-bold text-white tracking-tight leading-none flex items-center gap-1.5 drop-shadow-xs">
                    Browse Directory
                  </h2>
                  <p className="text-[11.5px] text-blue-100 font-medium mt-0.5">
                    Explore innovations & stakeholders
                  </p>
                </div>
              </div>

              <button
                className="h-7 w-7 rounded-full bg-white/15 hover:bg-white/25 active:scale-95 text-white flex items-center justify-center transition-all duration-150 focus:outline-none border border-white/20 cursor-pointer shadow-xs"
                onClick={handleCloseBrowseDirectory}
                aria-label="Close"
              >
                <MdClose className="h-4 w-4" />
              </button>
            </div>

            {/* Search Input Box */}
            <div className="relative mb-2.5">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-gray-400">
                <svg
                  className="w-4 h-4"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>

              <input
                type="text"
                value={
                  (viewingType === "startups"
                    ? filters.startups.query
                    : filters.stakeholders.query) || ""
                }
                onChange={(e) => {
                  const value = e.target.value;
                  setFilters((prev) => ({
                    ...prev,
                    [viewingType]: { ...prev[viewingType], query: value },
                  }));
                }}
                className="bg-white text-gray-900 placeholder:text-gray-400 text-xs sm:text-sm rounded-xl block w-full pl-9 pr-8 py-2 shadow-sm border border-white/20 focus:ring-2 focus:ring-blue-300 focus:outline-none transition-all"
                placeholder={
                  viewingType === "startups"
                    ? "Search company, industry, city..."
                    : "Search stakeholders by name, org..."
                }
              />

              {Boolean(
                viewingType === "startups"
                  ? filters.startups.query
                  : filters.stakeholders.query
              ) && (
                  <button
                    onClick={() =>
                      setFilters((prev) => ({
                        ...prev,
                        [viewingType]: { ...prev[viewingType], query: "" },
                      }))
                    }
                    className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-gray-400 hover:text-gray-600 transition-colors"
                    aria-label="Clear search"
                  >
                    <MdClose className="h-4 w-4 bg-gray-100 hover:bg-gray-200 rounded-full p-0.5" />
                  </button>
                )}
            </div>

            {/* Type Selector - Innovations vs Stakeholders */}
            <div className="flex gap-1 p-1 bg-black/25 backdrop-blur-md rounded-xl border border-white/15">
              <button
                onClick={() => setViewingType("startups")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${viewingType === "startups"
                  ? "bg-white text-blue-700 shadow-sm font-bold"
                  : "text-white/90 hover:text-white hover:bg-white/15 font-medium"
                  }`}
              >
                <BsBriefcase className="h-3.5 w-3.5" />
                <span>Innovations</span>
                {startups && startups.length > 0 && (
                  <span
                    className={`ml-0.5 text-[10px] px-1.5 py-0.2 rounded-full font-bold ${viewingType === "startups"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-white/25 text-white"
                      }`}
                  >
                    {startups.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setViewingType("stakeholders")}
                className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-semibold transition-all duration-200 flex items-center justify-center gap-1.5 cursor-pointer ${viewingType === "stakeholders"
                  ? "bg-white text-blue-700 shadow-sm font-bold"
                  : "text-white/90 hover:text-white hover:bg-white/15 font-medium"
                  }`}
              >
                <BsPeople className="h-3.5 w-3.5" />
                <span>Stakeholders</span>
                {stakeholders && stakeholders.length > 0 && (
                  <span
                    className={`ml-0.5 text-[10px] px-1.5 py-0.2 rounded-full font-bold ${viewingType === "stakeholders"
                      ? "bg-blue-100 text-blue-700"
                      : "bg-white/25 text-white"
                      }`}
                  >
                    {stakeholders.length}
                  </span>
                )}
              </button>
            </div>

            {/* Filters Row - Consolidated & Visible */}
            <div className="grid grid-cols-2 gap-1.5 mt-2.5">
              {viewingType === "startups" ? (
                <>
                  <div className="relative">
                    <label className="sr-only">Filter by Actor Type</label>
                    <select
                      value={filters.startups.actorType || "All"}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFilters((prev) => ({
                          ...prev,
                          startups: { ...prev.startups, actorType: value },
                        }));
                      }}
                      className="bg-white text-gray-900 text-[11.5px] font-semibold rounded-lg pl-2 pr-6 py-2 border border-blue-200/60 shadow-xs focus:ring-2 focus:ring-blue-400 focus:outline-none w-full cursor-pointer truncate"
                      title="Filter by stakeholder type"
                    >
                      <option value="All">All Types</option>
                      <option value="ROLE_STARTUP">Startup</option>
                      <option value="ROLE_HEI">University / HEI</option>
                      <option value="ROLE_RESEARCH">Research Body</option>
                    </select>
                  </div>

                  <div className="relative">
                    <label className="sr-only">Filter by Industry/Sector</label>
                    <select
                      value={filters.startups.industry || ""}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFilters((prev) => ({
                          ...prev,
                          startups: { ...prev.startups, industry: value },
                        }));
                      }}
                      className="bg-white text-gray-900 text-[11.5px] font-semibold rounded-lg pl-2 pr-6 py-2 border border-blue-200/60 shadow-xs focus:ring-2 focus:ring-blue-400 focus:outline-none w-full cursor-pointer truncate"
                      title="Filter by industry/sector"
                    >
                      <option value="">All Industries</option>
                      {[...new Set((startups || []).map((s) => s.industry).filter(Boolean))].sort().map((ind) => (
                        <option key={ind} value={ind}>{ind}</option>
                      ))}
                    </select>
                  </div>

                  <div className="relative">
                    <label className="sr-only">Filter by Government Registration</label>
                    <select
                      value={filters.startups.govReg || "All"}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFilters((prev) => ({
                          ...prev,
                          startups: { ...prev.startups, govReg: value },
                        }));
                      }}
                      className="bg-white text-gray-900 text-[11.5px] font-semibold rounded-lg pl-2 pr-6 py-2 border border-blue-200/60 shadow-xs focus:ring-2 focus:ring-blue-400 focus:outline-none w-full cursor-pointer truncate"
                      title="Filter by government registration agency"
                    >
                      <option value="All">All Regs</option>
                      <option value="BIR">Government Certified</option>
                      <option value="SEC">SEC Registered</option>
                      <option value="DTI">DTI Registered</option>
                      <option value="REGISTERED">Gov Registered</option>
                    </select>
                  </div>

                  <div className="relative">
                    <label className="sr-only">Search In Field</label>
                    <select
                      value={filters.startups.searchField || "All"}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFilters((prev) => ({
                          ...prev,
                          startups: { ...prev.startups, searchField: value },
                        }));
                      }}
                      className="bg-white text-gray-900 text-[11.5px] font-semibold rounded-lg pl-2 pr-6 py-2 border border-blue-200/60 shadow-xs focus:ring-2 focus:ring-blue-400 focus:outline-none w-full cursor-pointer truncate"
                      title="Search in specific field"
                    >
                      <option value="All">All Fields</option>
                      <option value="companyName">Company Name</option>
                      <option value="industry">Industry</option>
                      <option value="companyDescription">Description</option>
                      <option value="city">City</option>
                      <option value="foundedDate">Founded Date</option>
                      <option value="registrationDate">Registration Date</option>
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="relative">
                    <select
                      value={filters.stakeholders.actorType || "All"}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFilters((prev) => ({
                          ...prev,
                          stakeholders: { ...prev.stakeholders, actorType: value },
                        }));
                      }}
                      className="bg-white text-gray-900 text-[11.5px] font-semibold rounded-lg pl-2 pr-6 py-2 border border-blue-200/60 shadow-xs focus:ring-2 focus:ring-blue-400 focus:outline-none w-full cursor-pointer truncate"
                      title="Filter by stakeholder type"
                    >
                      <option value="All">All Stakeholders</option>
                      <option value="ROLE_INVESTOR">Investors</option>
                      <option value="OTHER">Other Stakeholders</option>
                    </select>
                  </div>
                  <div className="relative">
                    <select
                      value={filters.stakeholders.searchField || "All"}
                      onChange={(e) => {
                        const value = e.target.value;
                        setFilters((prev) => ({
                          ...prev,
                          stakeholders: { ...prev.stakeholders, searchField: value },
                        }));
                      }}
                      className="bg-white text-gray-900 text-[11.5px] font-semibold rounded-lg pl-3 pr-7 py-2 border border-blue-200/60 shadow-xs focus:ring-2 focus:ring-blue-400 focus:outline-none w-full cursor-pointer truncate"
                    >
                      <option value="All">Search In: All Fields</option>
                      <option value="name">Name</option>
                      <option value="organization">Organization</option>
                      <option value="sector">Sector</option>
                      <option value="biography">Biography</option>
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Results Status Subheader */}
          <div className="px-4 py-2 bg-gray-50/90 border-b border-gray-100 flex items-center justify-between text-xs text-gray-500 flex-shrink-0">
            <span className="font-medium text-slate-600">
              {viewingType === "startups" ? (
                startups ? (
                  `${applyFilters(startups).length} innovation${applyFilters(startups).length === 1 ? "" : "s"
                  } found`
                ) : (
                  "Loading..."
                )
              ) : (
                stakeholders ? (
                  `${applyFilters(stakeholders).length} stakeholder${applyFilters(stakeholders).length === 1 ? "" : "s"
                  } found`
                ) : (
                  "Loading..."
                )
              )}
            </span>

            {/* Clear Filter button that resets to original state */}
            <button
              onClick={resetAllFilters}
              disabled={!isFilterActive}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-md transition-all duration-150 ${isFilterActive
                ? "text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 active:scale-95 cursor-pointer shadow-xs"
                : "text-gray-400 bg-gray-100 border border-gray-200 cursor-not-allowed opacity-50"
                }`}
              title={isFilterActive ? "Reset all filters to original state" : "Filters are at default state"}
            >
              <RotateCcw className={`w-3 h-3 ${isFilterActive ? "text-blue-600" : "text-gray-400"}`} />
              <span>Clear Filter</span>
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3 pb-32 overscroll-contain">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                <div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-600 border-t-transparent mb-3"></div>
                <p className="text-xs text-gray-500">Loading directory...</p>
              </div>
            ) : viewingType === "startups" ? (
              startups && startups.length > 0 ? (
                applyFilters(startups).length > 0 ? (
                  applyFilters(startups).map((startup) => (
                    <div
                      key={startup.id}
                      onClick={() => handleStartupClick(startup, 'startup')}
                      className="bg-white rounded-xl border border-gray-100 hover:border-blue-200 hover:shadow-md transition-all duration-200 p-3.5 cursor-pointer group hover:-translate-y-0.5"
                    >
                      <div className="flex items-start gap-3">
                        {/* Startup Logo */}
                        <div className="flex-shrink-0">
                          <StartupLogo startup={startup} />
                        </div>

                        {/* Startup Details */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-1 mb-1">
                            <h3 className="text-sm font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                              {startup.companyName}
                            </h3>
                            {startup.role && startup.role !== "ROLE_STARTUP" && (
                              <span className="flex-shrink-0 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-100">
                                {startup.role === "ROLE_HEI"
                                  ? "HEI"
                                  : startup.role === "ROLE_RESEARCH"
                                    ? "Research"
                                    : "Org"}
                              </span>
                            )}
                          </div>

                          {startup.industry && (
                            <div className="mb-1.5">
                              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-medium text-blue-700 bg-blue-50/80 rounded-md border border-blue-100/60 max-w-[200px] truncate">
                                {startup.industry}
                              </span>
                            </div>
                          )}

                          <p className="text-xs text-gray-600 line-clamp-2 mb-2 leading-relaxed">
                            {startup.companyDescription ||
                              "No description available"}
                          </p>

                          <div className="flex items-center justify-between pt-1.5 border-t border-gray-50 text-[11px] text-gray-400">
                            <div className="flex items-center min-w-0 pr-2">
                              <MdLocationOn className="mr-1 h-3.5 w-3.5 text-gray-400 flex-shrink-0" />
                              <span className="truncate max-w-[130px]">
                                {startup.locationName ||
                                  startup.city ||
                                  "Location not specified"}
                              </span>
                            </div>
                            {startup.foundedDate && (
                              <div className="flex items-center flex-shrink-0">
                                <BsCalendarEvent className="mr-1 h-3 w-3 text-gray-400" />
                                <span>
                                  {new Date(startup.foundedDate).getFullYear()}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-16 px-4 text-center">
                    <div className="mx-auto h-12 w-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-6 w-6"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                          d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                        />
                      </svg>
                    </div>
                    <h3 className="text-gray-800 font-semibold text-sm mb-1">
                      No matching innovations
                    </h3>
                    <p className="text-gray-500 text-xs max-w-xs mx-auto mb-4">
                      Try adjusting your keywords or clearing current filters.
                    </p>
                    <button
                      onClick={resetAllFilters}
                      className="px-3.5 py-1.5 text-xs font-medium text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
                    >
                      Clear search & filters
                    </button>
                  </div>
                )
              ) : (
                <div className="text-center py-16 px-4 text-gray-500 text-xs">
                  No startups available.
                </div>
              )
            ) : stakeholders && stakeholders.length > 0 ? (
              applyFilters(stakeholders).length > 0 ? (
                applyFilters(stakeholders).map((stakeholder) => (
                  <StakeholderCard
                    key={stakeholder.id}
                    stakeholder={stakeholder}
                    onClick={handleStakeholderClick}
                  />
                ))
              ) : (
                <div className="py-16 px-4 text-center">
                  <div className="mx-auto h-12 w-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      className="h-6 w-6"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="1.5"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-gray-800 font-semibold text-sm mb-1">
                    No matching stakeholders
                  </h3>
                  <p className="text-gray-500 text-xs max-w-xs mx-auto mb-4">
                    Try different keywords or search in all fields.
                  </p>
                  <button
                    onClick={resetAllFilters}
                    className="px-3.5 py-1.5 text-xs font-medium text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors cursor-pointer"
                  >
                    Clear search & filters
                  </button>
                </div>
              )
            ) : (
              <div className="text-center py-16 px-4 text-gray-500 text-xs">
                No stakeholders available.
              </div>
            )}
          </div>
        </div>
      )}

      {containerMode === "recents" && showRecents && (
        <div
          className="fixed md:absolute inset-x-0 top-14 bottom-16 md:top-0 md:bottom-0 md:left-20 md:right-auto w-full md:w-96 sidebar-drawer-384 bg-white shadow-xl z-30 md:z-5 transform transition-all duration-300 ease-in-out animate-slide-in overflow-hidden flex flex-col"
          style={{ width: isMobile ? "100%" : "384px" }}
        >

          <div
            className="p-4 bg-blue-600 bg-linear-to-b from-blue-600 to-blue-500 relative"
            style={{ background: "linear-gradient(180deg, #2563eb 0%, #3b82f6 100%)" }}
          >
            {/* Mobile Drag Indicator */}
            <div className="md:hidden flex justify-center pb-2">
              <div className="w-12 h-1 bg-white/40 rounded-full"></div>
            </div>
            <button
              className="absolute top-2 right-2 text-white hover:text-gray-200 transition-colors"
              onClick={() => {
                const container = document.querySelector(".animate-slide-in");
                if (container) {
                  container.classList.add("animate-slide-out");
                  setTimeout(() => {
                    setShowRecents(false);
                    setContainerMode(null);
                  }, 300);
                } else {
                  setShowRecents(false);
                  setContainerMode(null);
                }
              }}
              aria-label="Close"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-6 w-6"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>

            <h2 className="text-lg text-white font-semibold mb-4">
              Recent Activity
            </h2>

            <div className="flex gap-2">
              <button
                onClick={() => setViewingType("startups")}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${viewingType === "startups"
                  ? "bg-white text-blue-600"
                  : "bg-white/20 text-white hover:bg-white/30"
                  }`}
              >
                Startups
              </button>
              <button
                onClick={() => setViewingType("stakeholders")}
                className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-colors ${viewingType === "stakeholders"
                  ? "bg-white text-blue-600"
                  : "bg-white/20 text-white hover:bg-white/30"
                  }`}
              >
                Stakeholders
              </button>
            </div>
          </div>

          <div className="h-[calc(100vh-200px)] overflow-y-auto p-4 space-y-4">
            {viewingType === "startups" ? (
              recentStartups.length > 0 ? (
                recentStartups.map((item) => {
                  const startup = item.startup;
                  return (
                    <div
                      key={item.id}
                      onClick={() => startup && handleStartupClick(startup)}
                      className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-4 cursor-pointer border border-gray-100"
                    >
                      <div className="flex items-center mb-2">
                        {/* Add startup image */}
                        <img
                          src={`${getBackendUrl()}/startups/${startup?.id
                            }/photo`}
                          alt={startup?.companyName}
                          className="h-10 w-10 rounded-lg object-cover border border-gray-200 mr-3"
                          onError={(e) => {
                            e.target.onerror = null;
                            e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                              startup?.companyName || "Startup"
                            )}&background=0D8ABC&color=fff`;
                          }}
                        />
                        <div>
                          <h3 className="text-md font-semibold text-gray-900">
                            {startup?.companyName}
                          </h3>
                          <span className="text-xs text-gray-500">
                            {startup?.locationName}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 line-clamp-2">
                        {startup?.companyDescription}
                      </p>
                    </div>
                  );
                })
              ) : (
                <div className="text-center text-gray-500 mt-4">
                  No recent startups found.
                </div>
              )
            ) : recentStakeholders.length > 0 ? (
              recentStakeholders.map((item) => {
                const stakeholder = item.stakeholder;
                return (
                  <div
                    key={item.id}
                    onClick={() => stakeholder && handleStakeholderClick(stakeholder)}
                    className="bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow p-4 cursor-pointer border border-gray-100"
                  >
                    <div className="flex items-center mb-2">
                      {/* Stakeholder Avatar */}
                      <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center border border-gray-100 text-blue-700 font-semibold uppercase shadow-sm mr-3">
                        {stakeholder?.name ? stakeholder.name.charAt(0) : "S"}
                      </div>
                      <div>
                        <h3 className="text-md font-semibold text-gray-900">
                          {stakeholder?.name || "Unnamed Stakeholder"}
                        </h3>
                        <span className="text-xs text-gray-500">
                          {stakeholder?.region ||
                            stakeholder?.city ||
                            "Location N/A"}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {stakeholder?.biography || "No biography provided"}
                    </p>
                  </div>
                );
              })
            ) : (
              <div className="text-center text-gray-500 mt-4">
                No recent stakeholders found.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bookmarks Container */}
      {containerMode === "bookmarks" && showBookmarks && (
        <Bookmarks
          userId={user || currentUser}
          mapInstanceRef={mapInstanceRef}
          setViewingStartup={setViewingStartup}
          setViewingStakeholder={setViewingStakeholder}
          setContainerMode={setContainerMode}
          setShowBookmarks={setShowBookmarks}
        />
      )}

      {/* Stakeholder Details Container */}
      {stakeholder && !viewingStartup && (
        <div
          className="fixed md:absolute inset-x-0 top-14 bottom-16 md:top-0 md:bottom-0 md:left-20 md:right-auto w-full md:w-[420px] sidebar-drawer-420 bg-white shadow-xl z-30 md:z-20 transform transition-all duration-300 ease-in-out animate-slide-in overflow-y-auto"
          style={{ width: isMobile ? "100%" : "420px" }}
        >
          {/* Header with Back Button and Actions */}
          <div className="sticky top-0 z-30 bg-white border-b border-gray-200 flex justify-between items-center px-4 py-3">
            <button
              type="button"
              className="flex items-center text-gray-600 hover:text-blue-600 transition-colors cursor-pointer"
              onClick={() => {
                const container = document.querySelector(".animate-slide-in");
                if (container) {
                  container.classList.add("animate-slide-out");
                  setTimeout(() => {
                    setStakeholder(null);
                    setShowSearchContainer(true);
                  }, 300);
                } else {
                  setStakeholder(null);
                  setShowSearchContainer(true);
                }
              }}
            >
              <MdKeyboardReturn className="h-5 w-5 mr-1" />
              <span className="text-sm font-medium">Back to Search</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleBookmark}
                className={`p-2.5 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer touch-manipulation flex items-center justify-center ${isCurrentItemBookmarked ? "text-blue-600" : "text-gray-500"
                  }`}
                title={
                  isCurrentItemBookmarked ? "Remove Bookmark" : "Add Bookmark"
                }
                aria-label={
                  isCurrentItemBookmarked ? "Remove Bookmark" : "Add Bookmark"
                }
              >
                {isCurrentItemBookmarked ? (
                  <FaBookmark className="h-5 w-5" />
                ) : (
                  <FaRegBookmark className="h-5 w-5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => toggleLike(user?.id || currentUser?.id, null, stakeholder.investorId || stakeholder.id)}
                className={`p-2.5 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer touch-manipulation flex items-center justify-center ${likedStakeholders?.includes(stakeholder.investorId || stakeholder.id)
                  ? "text-red-500"
                  : "text-gray-500"
                  }`}
                title={
                  likedStakeholders?.includes(stakeholder.investorId || stakeholder.id)
                    ? "Unlike"
                    : "Like"
                }
                aria-label={
                  likedStakeholders?.includes(stakeholder.investorId || stakeholder.id)
                    ? "Unlike"
                    : "Like"
                }
              >
                {likedStakeholders?.includes(stakeholder.investorId || stakeholder.id) ? (
                  <FaHeart className="h-5 w-5" />
                ) : (
                  <FaRegHeart className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Stakeholder Header - Enhanced with modern design */}
          <div
            className="bg-blue-600 bg-linear-to-r from-blue-600 to-blue-700 text-white py-8 px-6 relative overflow-hidden"
            style={{ background: "linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%)" }}
          >
            {/* Background pattern */}
            <div className="absolute inset-0 opacity-10">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="100%"
                height="100%"
              >
                <defs>
                  <pattern
                    id="dots"
                    width="20"
                    height="20"
                    patternUnits="userSpaceOnUse"
                  >
                    <circle cx="10" cy="10" r="2" fill="currentColor" />
                  </pattern>
                </defs>
                <rect width="100%" height="100%" fill="url(#dots)" />
              </svg>
            </div>

            <div className="flex items-center mb-4 relative z-10">
              {/* Modern Avatar with first letter or first+last initial */}
              <div className="h-20 w-20 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white text-3xl font-medium mr-4 border-2 border-white/50 shadow-lg">
                {stakeholder.name
                  ? (() => {
                    const names = stakeholder.name.split(" ");
                    if (names.length === 1)
                      return names[0].charAt(0).toUpperCase();
                    return `${names[0].charAt(0)}${names[
                      names.length - 1
                    ].charAt(0)}`.toUpperCase();
                  })()
                  : "S"}
              </div>

              <div>
                <h1 className="text-xl font-semibold tracking-tight">
                  {stakeholder.name || "Unnamed Stakeholder"}
                </h1>
                {stakeholder.organization && (
                  <span className="inline-flex items-center px-2.5 py-0.5 bg-white/20 backdrop-blur-sm rounded-full text-sm mt-1 border border-white/30">
                    {stakeholder.organization}
                  </span>
                )}
                {stakeholder.region && (
                  <div className="flex items-center mt-1.5 text-white/80 text-sm">
                    <MdLocationOn className="mr-1 h-4 w-4" />
                    {stakeholder.region}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Apply for Investment Action for Investors */}
          {stakeholder.isInvestor && (
            <div className="px-6 py-4 bg-emerald-50/70 border-b border-emerald-100">
              <button
                type="button"
                onClick={() => handleApplyToInvestor(stakeholder)}
                className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <BsBriefcase className="h-4 w-4" />
                Apply for Investment
              </button>
              <p className="text-[11px] text-emerald-800 mt-1.5 text-center">
                Submit your startup pitch and funding request to this investor
              </p>
            </div>
          )}

          {/* Contact Information Section - Enhanced UI */}
          <div className="px-6 py-6 border-b border-gray-200 bg-white">
            <h2 className="text-base font-medium text-gray-900 mb-3 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 text-blue-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M16 12a4 4 0 10-8 0 4 4 0 008 0zm0 0v1.5a2.5 2.5 0 005 0V12a9 9 0 10-9 9m4.5-1.206a8.959 8.959 0 01-4.5 1.207"
                />
              </svg>
              Contact Information
            </h2>

            <div className="space-y-4 mt-4">
              {/* Email */}
              <div className="flex items-start">
                <div className="bg-blue-50 p-2 rounded-md mr-3">
                  <HiOutlineMail className="h-5 w-5 text-blue-600" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-xs text-gray-500 mb-1">Email Address</p>
                  {stakeholder.email ? (
                    <a
                      href={`mailto:${stakeholder.email}`}
                      className="text-sm text-blue-600 hover:underline block truncate font-medium"
                    >
                      {stakeholder.email}
                    </a>
                  ) : (
                    <span className="text-sm text-gray-500 italic">
                      Not provided
                    </span>
                  )}
                </div>
              </div>

              {/* Phone */}
              <div className="flex items-start">
                <div className="bg-green-50 p-2 rounded-md mr-3">
                  <FaPhone className="h-4 w-4 text-green-600" />
                </div>
                <div className="flex-1">
                  <p className="text-xs text-gray-500 mb-1">Phone Number</p>
                  {stakeholder.phoneNumber ? (
                    <a
                      href={`tel:${stakeholder.phoneNumber}`}
                      className="text-sm text-gray-800 hover:text-blue-600 transition-colors font-medium"
                    >
                      {stakeholder.phoneNumber}
                    </a>
                  ) : (
                    <span className="text-sm text-gray-500 italic">
                      Not provided
                    </span>
                  )}
                </div>
              </div>

              {/* Social Media Links - Enhanced with buttons */}
              <div className="mt-5 pt-4 border-t border-gray-100">
                <p className="text-xs font-medium text-gray-500 mb-3">
                  Social Media
                </p>
                <div className="flex flex-wrap gap-3">
                  {stakeholder.linkedIn ? (
                    <a
                      href={
                        stakeholder.linkedIn.startsWith("http")
                          ? stakeholder.linkedIn
                          : `https://${stakeholder.linkedIn}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center px-3 py-1.5 bg-[#0A66C2] text-white rounded-md hover:bg-[#004182] transition-colors text-sm"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="mr-2"
                      >
                        <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                      </svg>
                      LinkedIn
                    </a>
                  ) : null}

                  {stakeholder.facebook ? (
                    <a
                      href={
                        stakeholder.facebook.startsWith("http")
                          ? stakeholder.facebook
                          : `https://${stakeholder.facebook}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center px-3 py-1.5 bg-[#1877F2] text-white rounded-md hover:bg-[#0b5fcc] transition-colors text-sm"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="mr-2"
                      >
                        <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
                      </svg>
                      Facebook
                    </a>
                  ) : null}

                  {!stakeholder.linkedIn && !stakeholder.facebook && (
                    <div className="flex items-center text-sm text-gray-500 italic">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2 text-gray-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                        />
                      </svg>
                      No social media profiles provided
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Location Information - Enhanced UI */}
          <div className="px-6 py-6 border-b border-gray-200 bg-gray-50/50">
            <h2 className="text-base font-medium text-gray-900 mb-3 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 text-red-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                />
              </svg>
              Location Details
            </h2>

            <div className="bg-white rounded-lg p-4 shadow-sm border border-gray-100 mt-2">
              <div className="flex items-start">
                <MdLocationOn className="h-5 w-5 text-red-500 mt-0.5 mr-2 flex-shrink-0" />
                <div className="flex-1">
                  {/* Check if any location information exists */}
                  {[
                    stakeholder.street,
                    stakeholder.barangay,
                    stakeholder.city,
                    stakeholder.province,
                    stakeholder.region,
                    stakeholder.postalCode,
                  ].some(Boolean) ? (
                    <>
                      {/* Address Line 1 */}
                      {stakeholder.street && (
                        <p className="text-sm font-medium text-gray-800 mb-1">
                          {stakeholder.street}
                        </p>
                      )}

                      {/* Address Line 2 */}
                      {(stakeholder.barangay || stakeholder.city) && (
                        <p className="text-sm text-gray-700 mb-1">
                          {[stakeholder.barangay, stakeholder.city]
                            .filter(Boolean)
                            .join(", ")}
                        </p>
                      )}

                      {/* Region and Postal */}
                      <p className="text-sm text-gray-600">
                        {[
                          stakeholder.province,
                          stakeholder.region,
                          stakeholder.postalCode &&
                          `Postal Code: ${stakeholder.postalCode}`,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>

                      {/* Map link */}
                      {(stakeholder.city || stakeholder.region) && (
                        <a
                          href={`https://www.google.com/maps/search/${encodeURIComponent(
                            [
                              stakeholder.street,
                              stakeholder.city,
                              stakeholder.region,
                            ]
                              .filter(Boolean)
                              .join(", ")
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center mt-2 text-xs font-medium text-blue-600 hover:text-blue-800"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-3.5 w-3.5 mr-1"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
                            />
                          </svg>
                          View on map
                        </a>
                      )}
                    </>
                  ) : (
                    <div className="flex items-center text-sm text-gray-500 italic">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-5 w-5 mr-2 text-gray-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                        />
                      </svg>
                      Location information not available
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Activity Information - Enhanced UI */}
          <div className="px-6 py-6">
            <h2 className="text-base font-medium text-gray-900 mb-3 flex items-center">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                className="h-5 w-5 mr-2 text-purple-500"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
              Activity &amp; Engagement
            </h2>

            {/* Member Since Badge */}
            {stakeholder.createdAt ? (
              <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-4 flex items-center">
                <div className="h-10 w-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 mr-3">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-blue-600 font-medium">
                    MEMBER SINCE
                  </p>
                  <p className="text-sm text-gray-800 font-semibold">
                    {new Date(stakeholder.createdAt).toLocaleDateString(
                      "en-US",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-green-50 border border-green-100 rounded-lg p-3 mb-4 flex items-center">
                <div className="h-10 w-10 bg-green-100 rounded-full flex items-center justify-center text-green-600 mr-3">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-green-600 font-medium">
                    NEW MEMBER
                  </p>
                  <p className="text-sm text-gray-800 font-semibold">
                    Recently joined the platform
                  </p>
                </div>
              </div>
            )}

            {/* Stats with enhanced visuals */}
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Engagement Statistics
            </h3>
            <div className="grid grid-cols-2 gap-4">
              {/* Profile Views */}
              <div className="bg-white border border-gray-100 hover:shadow-sm transition-all duration-200 rounded-lg p-4 text-center">
                <div className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-blue-50 text-blue-500 mb-2">
                  <FaRegEye className="h-4 w-4" />
                </div>
                <p className="text-xl font-bold text-gray-800 mb-1">
                  {stakeholder.viewsCount || 0}
                </p>
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Profile Views
                </p>
              </div>

              {/* Likes */}
              <div className="bg-white border border-gray-100 hover:shadow-sm transition-all duration-200 rounded-lg p-4 text-center">
                <div className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-red-50 text-red-500 mb-2">
                  <FaHeart className="h-4 w-4" />
                </div>
                <p className="text-xl font-bold text-gray-800 mb-1">
                  {stakeholderLikeCounts?.[stakeholder.id] || 0}
                </p>
                <p className="text-xs text-gray-500 uppercase tracking-wide">
                  Likes
                </p>
              </div>

              {/* Organization Connections - If we have this data */}
              {stakeholder.connectionCount && (
                <div className="bg-white border border-gray-100 hover:shadow-sm transition-all duration-200 rounded-lg p-4 text-center col-span-2">
                  <div className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-green-50 text-green-500 mb-2">
                    <BsPeople className="h-4 w-4" />
                  </div>
                  <p className="text-xl font-bold text-gray-800 mb-1">
                    {stakeholder.connectionCount}
                  </p>
                  <p className="text-xs text-gray-500 uppercase tracking-wide">
                    Organization Connections
                  </p>
                </div>
              )}
            </div>

            {/* Last Updated */}
            {stakeholder.updatedAt && (
              <p className="text-xs text-gray-400 text-center mt-6">
                Last profile update:{" "}
                {new Date(
                  stakeholder.updatedAt || stakeholder.createdAt
                ).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Startup Details Container */}
      {startup && !viewingStartup && (
        <div
          className="fixed md:absolute inset-x-0 top-14 bottom-16 md:top-0 md:bottom-0 md:left-20 md:right-auto w-full md:w-[420px] sidebar-drawer-420 bg-white shadow-xl z-30 md:z-20 transform transition-all duration-300 ease-in-out animate-slide-in overflow-y-auto"
          style={{ width: isMobile ? "100%" : "420px" }}
        >
          {/* Header with Back Button and Actions */}
          <div className="sticky top-0 z-30 bg-white border-b border-gray-200 flex justify-between items-center px-4 py-3">
            <button
              className="flex items-center text-gray-600 hover:text-blue-600 transition-colors"
              onClick={() => {
                const container = document.querySelector(".animate-slide-in");
                if (container) {
                  container.classList.add("animate-slide-out");
                  setTimeout(() => {
                    setStartup(null);
                    setShowSearchContainer(true);
                  }, 300);
                } else {
                  setStartup(null);
                  setShowSearchContainer(true);
                }
              }}
            >
              <MdKeyboardReturn className="h-5 w-5 mr-1" />
              <span className="text-sm font-medium">Back to Search</span>
            </button>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={toggleBookmark}
                className={`p-2.5 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer touch-manipulation flex items-center justify-center ${isCurrentItemBookmarked ? "text-blue-600" : "text-gray-500"
                  }`}
                title={
                  isCurrentItemBookmarked ? "Remove Bookmark" : "Add Bookmark"
                }
                aria-label={
                  isCurrentItemBookmarked ? "Remove Bookmark" : "Add Bookmark"
                }
              >
                {isCurrentItemBookmarked ? (
                  <FaBookmark className="h-5 w-5" />
                ) : (
                  <FaRegBookmark className="h-5 w-5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => toggleLike(user?.id || currentUser?.id, startup.id, null)}
                className={`p-2.5 rounded-lg hover:bg-gray-100 active:bg-gray-200 transition-colors cursor-pointer touch-manipulation flex items-center justify-center ${likedStartups?.includes(startup.id)
                  ? "text-red-500"
                  : "text-gray-500"
                  }`}
                title={likedStartups?.includes(startup.id) ? "Unlike" : "Like"}
                aria-label={likedStartups?.includes(startup.id) ? "Unlike" : "Like"}
              >
                {likedStartups?.includes(startup.id) ? (
                  <FaHeart className="h-5 w-5" />
                ) : (
                  <FaRegHeart className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Company Banner and Logo - improved */}
          <div className="relative">
            <div className="h-36 bg-gradient-to-r from-blue-500 to-blue-700 overflow-hidden">
              {/* Abstract pattern background */}
              <div className="absolute inset-0 opacity-30">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="100%"
                  height="100%"
                >
                  <defs>
                    <pattern
                      id="grid"
                      width="20"
                      height="20"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 20 0 L 0 0 0 20"
                        fill="none"
                        stroke="white"
                        strokeWidth="0.5"
                      />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                </svg>
              </div>
            </div>

            {/* Logo overlay - optimized */}
            <div className="absolute -bottom-12 left-6 h-24 w-24 bg-white rounded-lg shadow-md flex items-center justify-center p-1.5 border-4 border-white">
              {loadingImage ? (
                <div className="flex items-center justify-center h-full w-full bg-gray-100 rounded">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                </div>
              ) : (
                <img
                  src={`${getBackendUrl()}/startups/${startup.id
                    }/photo`}
                  alt={startup.companyName}
                  className="w-full h-full object-contain rounded"
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(
                      startup.companyName
                    )}&background=0D8ABC&color=fff&size=128&bold=true`;
                  }}
                />
              )}
            </div>

            {/* Stats overlay - improved */}
            <div className="absolute -bottom-2 right-4 flex space-x-2">
              <div className="flex items-center gap-1 bg-black/30 backdrop-blur-sm px-3 py-1 rounded-full text-xs text-white" title="Views">
                <FaRegEye className="h-3.5 w-3.5" />
                <span>{startup.viewsCount || 0}</span>
              </div>
              <div className="flex items-center gap-1 bg-black/30 backdrop-blur-sm px-3 py-1 rounded-full text-xs text-white" title="StartUpSphere Likes">
                <FaHeart className="h-3.5 w-3.5" />
                <span>{startupLikeCounts?.[startup.id] || 0}</span>
              </div>
              {/* Show Facebook Likes ONLY if the business provides a facebook link */}
              {startup.facebook && startup.facebook.trim() !== "" && (
                <a
                  href={startup.facebook.startsWith("http") ? startup.facebook : `https://${startup.facebook}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 bg-blue-600/90 hover:bg-blue-600 backdrop-blur-sm px-3 py-1 rounded-full text-xs text-white transition-colors"
                  title={`Facebook Likes: ${(startup.facebookLikes || 0).toLocaleString()}`}
                >
                  <FaFacebook className="h-3.5 w-3.5" />
                  <span>{(startup.facebookLikes || 0).toLocaleString()}</span>
                </a>
              )}
            </div>
          </div>

          {/* Company Info - improved */}
          <div className="mt-14 px-6">
            <h1 className="text-xl font-semibold text-gray-900 mb-1">
              {startup.companyName}
            </h1>

            <div className="flex flex-wrap gap-1.5 mb-3">
              {startup.industry && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-800 border border-blue-100">
                  {startup.industry.charAt(0).toUpperCase() +
                    startup.industry.slice(1)}
                </span>
              )}
              {startup.fundingStage && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-50 text-green-800 border border-green-100">
                  {startup.fundingStage.charAt(0).toUpperCase() +
                    startup.fundingStage.slice(1)}
                </span>
              )}
              {startup.typeOfCompany && (
                <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-800 border border-amber-100">
                  {startup.typeOfCompany.charAt(0).toUpperCase() +
                    startup.typeOfCompany.slice(1)}
                </span>
              )}
            </div>

            {/* Express Investment Interest CTA Button - Hidden or disabled if user owns the business */}
            {!isBusinessOwnerOfStartup(startup) ? (
              <div className="mb-4">
                {isStartupEligibleForInvestment(startup) ? (
                  <button
                    type="button"
                    onClick={() => {
                      setInvestmentTargetStartup(startup);
                      setIsInvestmentModalOpen(true);
                    }}
                    className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-semibold text-xs sm:text-sm rounded-xl shadow-md shadow-blue-500/20 hover:shadow-lg transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer group active:scale-[0.99] border-0"
                    style={{ backgroundColor: "#2563eb", color: "#ffffff" }}
                  >
                    <DollarSign className="w-4 h-4 text-blue-100 group-hover:scale-110 transition-transform" />
                    <span className="text-white font-semibold">Express Investment Interest</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 px-4 bg-gray-100 text-gray-400 font-semibold text-xs sm:text-sm rounded-xl border border-gray-200 flex items-center justify-center gap-2 cursor-not-allowed"
                    title={
                      startup.status?.toLowerCase() === "rejected"
                        ? "Investors cannot invest in rejected businesses."
                        : !startup.emailVerified
                        ? "Investors cannot invest in unverified businesses."
                        : "Investors can only invest in verified and accepted businesses."
                    }
                  >
                    <DollarSign className="w-4 h-4 text-gray-400" />
                    <span>Investment Unavailable ({startup.status?.toLowerCase() === "rejected" ? "Rejected" : !startup.emailVerified ? "Unverified" : "Pending Approval"})</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="mb-4 p-2.5 bg-blue-50/60 rounded-xl border border-blue-200/60 flex items-center gap-2 text-xs text-blue-800">
                <span className="inline-block w-2 h-2 rounded-full bg-blue-500"></span>
                <span>You own this business. Investment inquiries are available for other businesses.</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-600 mb-4">
              {startup.locationName && (
                <div className="flex items-center">
                  <MdLocationOn className="h-4 w-4 text-gray-500 mr-1" />
                  <span>
                    {startup.locationName ||
                      `${startup.city || ""}, ${startup.province || ""}`}
                  </span>
                </div>
              )}
              {startup.foundedDate && (
                <div className="flex items-center">
                  <BsCalendarEvent className="h-3.5 w-3.5 text-gray-500 mr-1" />
                  <span>
                    Est.{" "}
                    {new Date(startup.foundedDate).toLocaleDateString("en-US", {
                      year: "numeric",
                      month: "short",
                    })}
                  </span>
                </div>
              )}
            </div>

            {/* Key Metrics - elevated design */}
            <div className="grid grid-cols-3 gap-2.5 p-2 bg-gradient-to-b from-gray-50/80 to-slate-100/50 rounded-2xl border border-gray-200/70 shadow-2xs my-4">
              {/* Metric 1: Team Size */}
              <div className="flex flex-col items-center justify-between p-2 rounded-xl bg-white/80 border border-gray-100 shadow-3xs transition-all hover:bg-white hover:shadow-2xs">
                <span className="text-[11px] font-semibold text-gray-400 tracking-wider uppercase mb-1">
                  Team
                </span>
                <div className="flex items-center gap-1.5 my-auto">
                  <div className="w-5 h-5 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Users className="w-3 h-3" />
                  </div>
                  <span className="font-bold text-sm text-gray-900 leading-none">
                    {startup.numberOfEmployees || "N/A"}
                  </span>
                </div>
                <span className="text-[9.5px] text-gray-400 font-medium mt-1">
                  {startup.numberOfEmployees ? "members" : "not set"}
                </span>
              </div>

              {/* Metric 2: Hours */}
              <div
                className="flex flex-col items-center justify-between p-2 rounded-xl bg-white/80 border border-gray-100 shadow-3xs transition-all hover:bg-white hover:shadow-2xs"
                title={startup.operatingHours || "N/A"}
              >
                <span className="text-[11px] font-semibold text-gray-400 tracking-wider uppercase mb-1">
                  Hours
                </span>
                {(() => {
                  const formatted = formatOperatingHours(startup.operatingHours);
                  if (!formatted.times) {
                    return (
                      <div className="flex items-center gap-1.5 my-auto">
                        <div className="w-5 h-5 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                          <Clock className="w-3 h-3" />
                        </div>
                        <span className="font-semibold text-xs text-gray-800 leading-tight truncate">
                          {formatted.days}
                        </span>
                      </div>
                    );
                  }
                  return (
                    <div className="flex flex-col items-center justify-center my-auto w-full">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                        <span className="font-bold text-[11px] text-gray-900 leading-tight">
                          {formatted.days}
                        </span>
                      </div>
                      <span className="text-[10px] font-semibold text-blue-600/90 leading-tight mt-0.5 whitespace-nowrap">
                        {formatted.times}
                      </span>
                    </div>
                  );
                })()}
                <span className="text-[9.5px] text-gray-400 font-medium mt-1">
                  schedule
                </span>
              </div>

              {/* Metric 3: Verified Certificate (Gated to Admin and Owner; Standard users see Industry) */}
              {(() => {
                const canViewGovCredentials = Boolean(
                  (currentUser?.role === 'ROLE_ADMIN' || currentUser?.role === 'ADMIN' || user?.role === 'ROLE_ADMIN' || user?.role === 'ADMIN') ||
                  isBusinessOwnerOfStartup(startup)
                );

                if (canViewGovCredentials) {
                  return (
                    <div className="flex flex-col items-center justify-between p-2 rounded-xl bg-white/80 border border-gray-100 shadow-3xs transition-all hover:bg-white hover:shadow-2xs">
                      <span className="text-[11px] font-semibold text-gray-400 tracking-wider uppercase mb-1 truncate max-w-full">
                        Certificate
                      </span>
                      <div className="flex items-center justify-center my-auto w-full">
                        {(startup.hasRegistrationCertificate === true || certAvailability[startup.id] === true) ? (
                          <button
                            type="button"
                            onClick={() => handleOpenCertificateModal(startup)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 hover:text-emerald-800 border border-emerald-200/80 text-[11px] font-bold shadow-3xs transition-all cursor-pointer active:scale-95 group"
                            title="Click to view verified certificate document"
                          >
                            <FileCheck className="w-3.5 h-3.5 text-emerald-600 group-hover:scale-110 transition-transform shrink-0" />
                            <span>View</span>
                          </button>
                        ) : (
                          <div
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-gray-100/90 text-gray-400 text-[10.5px] font-medium border border-gray-200/60 select-none cursor-default"
                            title="No certificate document submitted"
                          >
                            <FileX className="w-3 h-3 text-gray-400 shrink-0" />
                            <span>None</span>
                          </div>
                        )}
                      </div>
                      <span className="text-[9.5px] text-gray-400 font-medium mt-1">
                        {(startup.hasRegistrationCertificate === true || certAvailability[startup.id] === true)
                          ? "verified"
                          : "unverified"}
                      </span>
                    </div>
                  );
                }

                // For standard users / other accounts: display Industry
                return (
                  <div className="flex flex-col items-center justify-between p-2 rounded-xl bg-white/80 border border-gray-100 shadow-3xs transition-all hover:bg-white hover:shadow-2xs">
                    <span className="text-[11px] font-semibold text-gray-400 tracking-wider uppercase mb-1 truncate max-w-full">
                      Industry
                    </span>
                    <div className="flex items-center justify-center my-auto w-full px-1">
                      <span className="font-bold text-xs text-blue-900 leading-tight truncate text-center" title={startup.industry || "General"}>
                        {startup.industry || "General"}
                      </span>
                    </div>
                    <span className="text-[9.5px] text-gray-400 font-medium mt-1">
                      category
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* About Section - improved */}
            <div className="space-y-2 mb-6">
              <h2 className="text-base font-medium text-gray-900">About</h2>
              <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                {startup.companyDescription || "No description provided."}
              </p>
            </div>

            {/* TRL Stage Details */}
            {startup.trlLevel && (
              <div className="space-y-2 mb-6 border-t border-gray-100 pt-4">
                <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                  <Award className="h-4 w-4 text-indigo-600" />
                  <span>TRL (Technology Readiness Level)</span>
                  <TooltipInfo type="TRL" size="xs" />
                </h2>
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg p-4">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-xs font-semibold text-indigo-800 px-2 py-0.5 bg-indigo-100 rounded-full">
                      {startup.trlLevel}
                    </span>
                    {(() => {
                      const match = startup.trlLevel.match(/TRL\s*(\d)/i);
                      const trlValue = match ? parseInt(match[1], 10) : 0;
                      if (trlValue > 0) {
                        return <span className="text-xs text-indigo-700 font-medium">Stage {trlValue}/9</span>;
                      }
                      return null;
                    })()}
                  </div>
                  {(() => {
                    const match = startup.trlLevel.match(/TRL\s*(\d)/i);
                    const trlValue = match ? parseInt(match[1], 10) : 0;
                    if (trlValue > 0) {
                      return (
                        <div className="flex gap-1.5 mt-2">
                          {Array.from({ length: 9 }).map((_, idx) => {
                            const active = idx < trlValue;
                            let color = 'bg-gray-200';
                            if (active) {
                              if (trlValue <= 3) color = 'bg-green-500';
                              else if (trlValue <= 6) color = 'bg-amber-500';
                              else color = 'bg-red-500';
                            }
                            return (
                              <div
                                key={idx}
                                className={`h-2 flex-1 rounded-sm transition-all duration-300 ${color}`}
                                title={`TRL Level ${idx + 1}`}
                              ></div>
                            );
                          })}
                        </div>
                      );
                    }
                    return null;
                  })()}
                  <p className="text-xs text-gray-500 mt-2.5">
                    Provides an indication of the technology readiness and maturity of this business innovation.
                  </p>
                </div>
              </div>
            )}

            {/* Support Organization Details */}
            {(startup.hasSupports === "Yes" || startup.supportProvider || startup.supportProgram) && (
              <div className="space-y-2 mb-6 border-t border-gray-100 pt-4">
                <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                    className="h-4 w-4 text-emerald-600"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                  </svg>
                  Support Organization & Programs
                </h2>
                <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-4 space-y-3">
                  {startup.supportProvider && (
                    <div>
                      <p className="text-xs font-semibold text-emerald-800">Support Provider / Enabler</p>
                      <p className="text-sm font-medium text-gray-800">{startup.supportProvider}</p>
                    </div>
                  )}
                  {startup.supportProgram && (
                    <div className="border-t border-emerald-100/50 pt-2">
                      <p className="text-xs font-semibold text-emerald-800">Support Program / Scholarship</p>
                      <p className="text-sm font-medium text-gray-800">{startup.supportProgram}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Additional Company Information */}
            <div className="space-y-3 mb-6 border-t border-gray-100 pt-4">
              <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                <BsBriefcase className="h-4 w-4 text-blue-600" />
                Company Details
              </h2>

              <div className="grid grid-cols-1 gap-3 bg-gray-50 border border-gray-100 rounded-lg p-4 text-sm">
                {startup.businessActivity && (
                  <div>
                    <p className="text-xs text-gray-500 font-medium">Business Activity Focus</p>
                    <p className="text-gray-800 font-medium">{startup.businessActivity}</p>
                  </div>
                )}

                {startup.typeOfCompany && (
                  <div className="border-t border-gray-200/50 pt-2 flex justify-between">
                    <span className="text-xs text-gray-500 font-medium">Organization Type</span>
                    <span className="text-gray-800 font-medium">{startup.typeOfCompany}</span>
                  </div>
                )}

                {startup.numberOfEmployees && (
                  <div className="border-t border-gray-200/50 pt-2 flex justify-between">
                    <span className="text-xs text-gray-500 font-medium">Team Scale</span>
                    <span className="text-gray-800 font-medium">{startup.numberOfEmployees} employees</span>
                  </div>
                )}

                {/* Government Registration & Credentials (Gated to Admin and Owner only) */}
                {(() => {
                  const canViewGovCredentials = Boolean(
                    (currentUser?.role === 'ROLE_ADMIN' || currentUser?.role === 'ADMIN' || user?.role === 'ROLE_ADMIN' || user?.role === 'ADMIN') ||
                    isBusinessOwnerOfStartup(startup)
                  );

                  if (!canViewGovCredentials) return null;

                  return startup.isGovernmentRegistered !== undefined && (
                    <div className="border-t border-gray-200/50 pt-2">
                      <div className="flex justify-between items-center mb-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs text-gray-500 font-medium">Govt. Registered</span>
                          <TooltipInfo type="GOV_REG" size="xs" />
                        </div>
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${startup.isGovernmentRegistered ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800"
                          }`}>
                          {startup.isGovernmentRegistered ? "Yes" : "No"}
                        </span>
                      </div>

                      {startup.isGovernmentRegistered && (
                        <div className="mt-2 bg-white rounded p-2.5 border border-gray-200/60 space-y-1.5 text-xs text-gray-600">
                          {startup.registrationAgency && (
                            <div className="flex justify-between items-center">
                              <span>Agency:</span>
                              <span className="inline-flex items-center gap-1 font-semibold text-gray-800">
                                {startup.registrationAgency === "other" && startup.otherRegistrationAgency
                                  ? startup.otherRegistrationAgency
                                  : String(startup.registrationAgency || "").toUpperCase().includes("BIR")
                                    ? "Government Certified"
                                    : startup.registrationAgency}
                                {String(startup.registrationAgency || "").toUpperCase().includes("BIR") && (
                                  <TooltipInfo type="BIR" size="xs" />
                                )}
                                {String(startup.registrationAgency || "").toUpperCase().includes("SEC") && (
                                  <TooltipInfo type="SEC" size="xs" />
                                )}
                                {String(startup.registrationAgency || "").toUpperCase().includes("DTI") && (
                                  <TooltipInfo type="DTI" size="xs" />
                                )}
                              </span>
                            </div>
                          )}
                          {startup.registrationNumber && (
                            <div className="flex justify-between">
                              <span>Reg. Number:</span>
                              <span className="font-mono font-medium text-gray-800">{startup.registrationNumber}</span>
                            </div>
                          )}
                          {startup.businessLicenseNumber && (
                            <div className="flex justify-between">
                              <span>License Number:</span>
                              <span className="font-mono font-medium text-gray-800">{startup.businessLicenseNumber}</span>
                            </div>
                          )}
                          {startup.tin && (
                            <div className="flex justify-between">
                              <span>TIN:</span>
                              <span className="font-mono font-medium text-gray-800">{startup.tin}</span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            </div>

            {/* Funding & Financials */}
            {(startup.fundingStage || startup.revenue || startup.numberOfFundingRounds || startup.totalStartupFundingReceived) && (
              <div className="space-y-2 mb-6 border-t border-gray-100 pt-4">
                <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                    className="h-4 w-4 text-amber-600"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  Funding & Financials
                </h2>
                <div className="bg-amber-50 border border-amber-100 rounded-lg p-4 space-y-3 text-sm">
                  {startup.totalStartupFundingReceived != null && startup.totalStartupFundingReceived > 0 && (
                    <div className="flex justify-between items-center pb-2 border-b border-amber-100/50">
                      <span className="text-xs text-amber-800 font-semibold">Total Funding</span>
                      <span className="font-bold text-emerald-700">₱{Number(startup.totalStartupFundingReceived).toLocaleString()}</span>
                    </div>
                  )}
                  {startup.fundingStage && (
                    <div className="flex justify-between">
                      <span className="text-xs text-amber-800 font-semibold">Funding Stage</span>
                      <span className="font-semibold text-amber-900">{startup.fundingStage}</span>
                    </div>
                  )}
                  {startup.revenue && (
                    <div className="border-t border-amber-100/50 pt-2 flex justify-between items-center">
                      <span className="text-xs text-amber-800 font-semibold">Annual Revenue</span>
                      <span className="font-bold text-gray-950">PHP {Number(startup.revenue).toLocaleString()}</span>
                    </div>
                  )}
                  {startup.numberOfFundingRounds && (
                    <div className="border-t border-amber-100/50 pt-2 flex justify-between">
                      <span className="text-xs text-amber-800 font-semibold">Funding Rounds</span>
                      <span className="font-medium text-gray-800">{startup.numberOfFundingRounds} rounds</span>
                    </div>
                  )}

                  {/* Express Interest Button inside Funding section (only if not owner) */}
                  {!isBusinessOwnerOfStartup(startup) && (
                    <div className="border-t border-amber-200/70 pt-3">
                      {isStartupEligibleForInvestment(startup) ? (
                        <button
                          type="button"
                          onClick={() => {
                            setInvestmentTargetStartup(startup);
                            setIsInvestmentModalOpen(true);
                          }}
                          className="w-full py-2 px-3 bg-white hover:bg-blue-50 text-blue-700 hover:text-blue-800 border border-blue-300 hover:border-blue-400 font-semibold text-xs rounded-lg shadow-2xs hover:shadow-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <DollarSign className="w-3.5 h-3.5 text-blue-600" />
                          <span>Invest / Discuss Capital</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2 px-3 bg-gray-100 text-gray-400 border border-gray-200 font-semibold text-xs rounded-lg cursor-not-allowed flex items-center justify-center gap-1.5"
                          title="Investors can only invest in verified and accepted businesses."
                        >
                          <DollarSign className="w-3.5 h-3.5 text-gray-400" />
                          <span>Invest Unavailable ({startup.status?.toLowerCase() === "rejected" ? "Rejected" : !startup.emailVerified ? "Unverified" : "Pending Approval"})</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Ecosystem Information */}
            {(startup.numberOfMentorsOrAdvisorsInvolved || startup.numberOfStartupsInIncubationPrograms || startup.publicPrivatePartnershipsInvolvingStartups) && (
              <div className="space-y-2 mb-6 border-t border-gray-100 pt-4">
                <h2 className="text-base font-semibold text-gray-900 flex items-center gap-2">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="2"
                    stroke="currentColor"
                    className="h-4 w-4 text-purple-600"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9s2.015-9 4.5-9m0 0a9.003 9.003 0 018.716 5.253M12 3a9.003 9.003 0 00-8.716 5.253M21 9a9 9 0 01-9 9m9-9a9 9 0 00-9-9m0 18a9 9 0 01-9-9M3 9h18" />
                  </svg>
                  Ecosystem Integration Info
                </h2>
                <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 space-y-3 text-sm">
                  {startup.numberOfMentorsOrAdvisorsInvolved && (
                    <div className="flex justify-between">
                      <span className="text-xs text-purple-800 font-semibold">Mentors/Advisors Involved</span>
                      <span className="font-medium text-gray-800">{startup.numberOfMentorsOrAdvisorsInvolved}</span>
                    </div>
                  )}
                  {startup.numberOfStartupsInIncubationPrograms && (
                    <div className="border-t border-purple-100/50 pt-2 flex justify-between">
                      <span className="text-xs text-purple-800 font-semibold">Incubation Startups count</span>
                      <span className="font-medium text-gray-800">{startup.numberOfStartupsInIncubationPrograms}</span>
                    </div>
                  )}
                  {startup.publicPrivatePartnershipsInvolvingStartups && (
                    <div className="border-t border-purple-100/50 pt-2 flex justify-between">
                      <span className="text-xs text-purple-800 font-semibold">PPP Partnerships</span>
                      <span className="font-medium text-gray-800">{startup.publicPrivatePartnershipsInvolvingStartups}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Contact, Address, Website & Verification Metadata */}
            <div className="space-y-2 mb-6 border-t border-gray-200 pt-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="text-base font-medium text-gray-900">Contact & Verification</h2>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Last Verified:{" "}
                  {(startup.lastVerifiedAt || startup.lastUpdated || startup.createdAt)
                    ? new Date(startup.lastVerifiedAt || startup.lastUpdated || startup.createdAt).toLocaleDateString("en-US", {
                        month: "short",
                        day: "2-digit",
                        year: "numeric",
                      })
                    : "Pending"}
                </span>
              </div>
              <div className="space-y-2">
                {([startup.streetAddress, startup.districtBarangay || startup.barangay, startup.city].filter(Boolean).length > 0 || startup.locationName) && (
                  <p className="text-xs text-gray-600 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/80">
                    <span className="font-semibold text-gray-700">Address: </span>
                    {[startup.streetAddress, startup.districtBarangay || startup.barangay, startup.city].filter(Boolean).join(", ") || startup.locationName}
                  </p>
                )}
                {(startup.websiteUrl || startup.website) && (
                  <a
                    href={
                      (startup.websiteUrl || startup.website).startsWith("http")
                        ? (startup.websiteUrl || startup.website)
                        : `https://${startup.websiteUrl || startup.website}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center text-sm text-blue-600 hover:text-blue-700 hover:underline transition-colors break-all"
                  >
                    <MdOutlineLink className="h-4 w-4 mr-2 shrink-0" />
                    {startup.websiteUrl || startup.website}
                  </a>
                )}
                {(startup.contactEmail || startup.email) && (
                  <a
                    href={`mailto:${startup.contactEmail || startup.email}`}
                    className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors"
                  >
                    <HiOutlineMail className="h-4 w-4 mr-2 shrink-0" />
                    {startup.contactEmail || startup.email}
                  </a>
                )}
                {startup.phoneNumber && (
                  <a
                    href={`tel:${startup.phoneNumber}`}
                    className="flex items-center text-sm text-gray-600 hover:text-blue-600 transition-colors"
                  >
                    <span className="font-semibold mr-1.5 text-xs text-gray-500">Phone:</span>
                    {startup.phoneNumber}
                  </a>
                )}
                {startup.facebook && startup.facebook.trim() !== "" && (
                  <a
                    href={
                      startup.facebook.startsWith("http")
                        ? startup.facebook
                        : `https://${startup.facebook}`
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-between text-sm text-blue-600 hover:text-blue-700 transition-colors bg-blue-50/50 hover:bg-blue-50 px-2.5 py-1.5 rounded-lg border border-blue-100"
                  >
                    <span className="flex items-center">
                      <FaFacebook className="h-4 w-4 mr-2 text-blue-600" />
                      <span className="font-medium">Facebook Page</span>
                    </span>
                    <span className="text-xs bg-white text-blue-700 font-semibold px-2 py-0.5 rounded-full border border-blue-200 shadow-2xs">
                      {(startup.facebookLikes || 0).toLocaleString()} Likes
                    </span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div
        className={`relative z-10 flex-1 overflow-auto flex flex-col transition-all duration-300 ease-in-out pt-14 pb-16 md:pt-0 md:pb-0 ${hasLeftPanel384 || hasLeftPanel420 ? "md:border-l md:border-slate-200/80" : ""
          }`}
        style={{ marginLeft, marginRight }}
      >
        <div className="flex-1">
          <Outlet
            context={{
              activeActorType: filters.startups.actorType,
              activeIndustry: filters.startups.industry || "All",
              isBrowseDirectoryOpen: showSearchContainer,
              selectedStartupId: startup?.id || null,
              isSidebarExpanded: Boolean(hasLeftPanel384 || hasLeftPanel420),
              isAiOpen: Boolean(showGeminiAi),
            }}
          />
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="flex md:hidden fixed bottom-0 left-0 right-0 h-16 bg-white/95 backdrop-blur-md border-t border-gray-200/90 z-40 items-center justify-around px-1 shadow-lg text-slate-500">
        {/* Map / Home */}
        <button
          onClick={() => {
            if (location.pathname !== "/") navigate("/");
            setShowSearchContainer(false);
            setShowRecents(false);
            setShowBookmarks(false);
            setViewingStartup(null);
            setViewingStakeholder(null);
            setStartup(null);
            setStakeholder(null);
            setContainerMode(null);
            setShowGeminiAi(false);
          }}
          className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-0.5 cursor-pointer transition-colors ${location.pathname === "/" && !showSearchContainer && !showRecents && !showBookmarks && !showGeminiAi
            ? "text-blue-600 font-semibold"
            : "text-slate-500 hover:text-slate-900"
            }`}
        >
          <FaGlobe className="h-5 w-5 shrink-0" />
          <span className="text-[10px] mt-0.5 font-medium truncate max-w-full text-center">Map</span>
        </button>

        {/* Browse / Search */}
        <button
          onClick={() => {
            if (location.pathname !== "/") navigate("/");
            fetchStartups();
            fetchStakeholders();
            fetchUserLikes();
            setShowRecents(false);
            setShowBookmarks(false);
            setViewingStartup(null);
            setViewingStakeholder(null);
            setShowGeminiAi(false);
            if (showSearchContainer && (containerMode === "search" || !containerMode)) {
              setShowSearchContainer(false);
              setContainerMode(null);
            } else {
              setContainerMode("search");
              setShowSearchContainer(true);
            }
          }}
          className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-0.5 cursor-pointer transition-colors ${isBrowseActive ? "text-blue-600 font-semibold" : "text-slate-500 hover:text-slate-900"
            }`}
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <span className="text-[10px] mt-0.5 font-medium truncate max-w-full text-center">Browse</span>
        </button>

        {/* Recents (If Authenticated) */}
        {isAuthenticated && (
          <button
            onClick={() => {
              if (location.pathname !== "/") navigate("/");
              setShowSearchContainer(false);
              setShowBookmarks(false);
              setViewingStartup(null);
              setViewingStakeholder(null);
              setShowGeminiAi(false);
              if (showRecents && containerMode === "recents") {
                setShowRecents(false);
                setContainerMode(null);
              } else {
                setContainerMode("recents");
                setShowRecents(true);
              }
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-0.5 cursor-pointer transition-colors ${isRecentsActive ? "text-blue-600 font-semibold" : "text-slate-500 hover:text-slate-900"
              }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-[10px] mt-0.5 font-medium truncate max-w-full text-center">Recents</span>
          </button>
        )}

        {/* Bookmarks (If Authenticated) */}
        {isAuthenticated && (
          <button
            onClick={() => {
              if (location.pathname !== "/") navigate("/");
              setShowSearchContainer(false);
              setShowRecents(false);
              setViewingStartup(null);
              setViewingStakeholder(null);
              setShowGeminiAi(false);
              if (showBookmarks && containerMode === "bookmarks") {
                setShowBookmarks(false);
                setContainerMode(null);
              } else {
                setContainerMode("bookmarks");
                setShowBookmarks(true);
              }
            }}
            className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-0.5 cursor-pointer transition-colors ${isBookmarksActive ? "text-blue-600 font-semibold" : "text-slate-500 hover:text-slate-900"
              }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 3v18l7-5 7 5V3H5z" />
            </svg>
            <span className="text-[10px] mt-0.5 font-medium truncate max-w-full text-center">Bookmarks</span>
          </button>
        )}

        {/* Dashboard */}
        <button
          onClick={() => {
            setShowRecents(false);
            setShowSearchContainer(false);
            setShowBookmarks(false);
            setShowGeminiAi(false);
            if (!isAuthenticated) {
              setOpenLogin(true);
            } else if (currentUser?.role === "ROLE_ADMIN") {
              navigate("/all-startup-dashboard");
            } else {
              navigate("/startup-dashboard");
            }
          }}
          className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-0.5 cursor-pointer transition-colors ${location.pathname.includes("dashboard") ? "text-blue-600 font-semibold" : "text-slate-500 hover:text-slate-900"
            }`}
        >
          <LuLayoutDashboard className="h-5 w-5 shrink-0" />
          <span className="text-[10px] mt-0.5 font-medium truncate max-w-full text-center">Dashboard</span>
        </button>

        {/* AI Chat */}
        <button
          onClick={() => {
            setShowSearchContainer(false);
            setShowRecents(false);
            setShowBookmarks(false);
            setViewingStartup(null);
            setViewingStakeholder(null);
            setStartup(null);
            setStakeholder(null);
            setShowGeminiAi((prev) => !prev);
          }}
          className={`flex flex-col items-center justify-center flex-1 min-w-0 py-1 px-0.5 cursor-pointer transition-colors ${showGeminiAi ? "text-indigo-600 font-semibold" : "text-slate-500 hover:text-indigo-600"
            }`}
        >
          <Sparkles className="h-5 w-5 shrink-0" />
          <span className="text-[10px] mt-0.5 font-medium truncate max-w-full text-center">AI Chat</span>
        </button>
      </nav>

      {/* Modals */}
      {openLogin && (
        <Login
          closeModal={() => setOpenLogin(false)}
          openRegister={() => {
            setOpenLogin(false);
            setOpenRegister(true);
          }}
          onLoginSuccess={async (userData) => {
            setIsAuthenticated(true);
            setOpenLogin(false);
            setCurrentUser(userData);
            setUser(userData);
            try {
              const safeUser = { ...(userData || {}) };
              if (safeUser.profilePicture && safeUser.profilePicture.length > 50000) {
                delete safeUser.profilePicture;
              }
              localStorage.setItem("user", JSON.stringify(safeUser));
            } catch (e) {
              console.warn("Could not cache user in localStorage upon login:", e);
            }
            setUserDetails(userData);
            await fetchUserLikes();
            await fetchNotificationsCount();
            await fetchNotifications();
          }}
        />
      )}

      {openRegister && (
        <Signup
          closeModal={() => setOpenRegister(false)}
          openLogin={() => {
            setOpenRegister(false);
            setOpenLogin(true);
          }}
        />
      )}

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/50 backdrop-blur-sm"
          onClick={() => setShowLogoutConfirm(false)}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className="bg-white rounded-xl shadow-lg w-[90%] max-w-sm p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-center mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-red-600"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                  />
                </svg>
              </div>
            </div>

            <h3 className="text-xl font-semibold text-gray-900 text-center mb-2">
              Sign Out?
            </h3>
            <p className="text-gray-600 text-sm text-center mb-6">
              Are you sure you want to sign out from your account?
            </p>

            <div className="flex gap-3">
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 px-4 py-2.5 text-gray-700 font-medium bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors border-0 cursor-pointer"
                onClick={() => setShowLogoutConfirm(false)}
              >
                Cancel
              </motion.button>
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex-1 px-4 py-2.5 text-white font-medium bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors border-0 cursor-pointer"
                onClick={logout}
              >
                Sign Out
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Logout Success Message */}
      {showLogoutSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="fixed top-4 right-4 z-[120] flex items-center gap-3 bg-white rounded-lg shadow-lg p-4 max-w-sm"
        >
          <div className="flex-shrink-0">
            <motion.svg
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.1, duration: 0.3 }}
              className="w-6 h-6 text-green-500"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </motion.svg>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-gray-900">Signed out successfully</p>
            <p className="text-xs text-gray-600">You have been logged out</p>
          </div>
        </motion.div>
      )}
      {/* Groq AI Panel */}
      <AnimatePresence>
        {showGeminiAi && (
          <GroqAiChat currentUser={currentUser} onClose={() => setShowGeminiAi(false)} />
        )}
      </AnimatePresence>

      {/* Investment Interest Modal */}
      <InvestmentInterestModal
        isOpen={isInvestmentModalOpen}
        onClose={() => setIsInvestmentModalOpen(false)}
        startup={investmentTargetStartup || startup}
        currentUser={currentUser || user}
      />

      {/* Apply for Investment Modal (from Browse Directory -> Stakeholders -> Investors) */}
      <FindInvestorsModal
        isOpen={Boolean(applyInvestorTarget)}
        onClose={() => setApplyInvestorTarget(null)}
        startups={userOwnedStartups}
        initialInvestor={applyInvestorTarget}
      />

      {/* Verified Certificate Pop-up Window / Modal */}
      <AnimatePresence>
        {certModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
            onClick={handleCloseCertModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-gray-200"
            >
              {/* Header */}
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 bg-gray-50/80">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                      />
                    </svg>
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-gray-900 leading-tight">
                      Verified Certificate
                    </h3>
                    <p className="text-xs text-gray-500">
                      {selectedCertStartup?.companyName || "Startup"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCloseCertModal}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-full transition-colors cursor-pointer"
                  title="Close"
                >
                  <MdClose size={20} />
                </button>
              </div>

              {/* Content Body */}
              <div className="p-5 overflow-y-auto flex-1 flex flex-col items-center justify-center min-h-[350px] bg-slate-50/50">
                {loadingCert ? (
                  <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                    <div className="w-9 h-9 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
                    <p className="text-sm font-medium">Loading certificate document...</p>
                  </div>
                ) : certError ? (
                  <div className="text-center py-10 px-4 max-w-sm">
                    <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-3">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                        />
                      </svg>
                    </div>
                    <p className="text-sm font-semibold text-gray-800 mb-1">Certificate Not Available</p>
                    <p className="text-xs text-gray-500">{certError}</p>
                  </div>
                ) : certificateBlobUrl ? (
                  <div className="w-full flex flex-col items-center">
                    {isCertPdf ? (
                      <iframe
                        src={certificateBlobUrl}
                        title="Certificate PDF"
                        className="w-full h-[500px] rounded-lg border border-gray-200 shadow-xs"
                      />
                    ) : (
                      <div className="max-h-[500px] overflow-auto rounded-lg border border-gray-200 bg-white p-2 shadow-xs">
                        <img
                          src={certificateBlobUrl}
                          alt="Verified Certificate"
                          className="max-h-[480px] w-auto max-w-full object-contain rounded"
                        />
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Footer */}
              <div className="flex items-center justify-between px-5 py-3 border-t border-gray-100 bg-white">
                <div className="text-xs text-gray-500">
                  {selectedCertStartup?.registrationNumber ? (
                    <span>
                      Reg. No: <strong className="font-mono text-gray-700">{selectedCertStartup.registrationNumber}</strong>
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {certificateBlobUrl && (
                    <a
                      href={certificateBlobUrl}
                      download={`certificate-${selectedCertStartup?.companyName || "startup"}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 text-xs font-semibold text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                    >
                      Open in New Tab
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleCloseCertModal}
                    className="px-4 py-1.5 text-xs font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
