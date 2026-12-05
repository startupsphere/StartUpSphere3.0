import { getBackendUrl } from "../config/apiConfig";
import { getGroqStartupSummary } from "../services/groqService";
import { useState, useEffect, useRef, useCallback } from "react";
import { useOutletContext } from "react-router-dom";
import {
  Search,
  X,
  MapPin,
  Loader2,
  Clock,
  Building,
  Map as MapIcon,
  User,
  Filter,
  Check,
} from "lucide-react";
import debounce from "lodash/debounce";
import Login from "../modals/Login";
import EngagementChart from "../components/EngagementChart";
import TooltipInfo from "../components/TooltipInfo";
import { Compass, Navigation, RotateCcw } from "lucide-react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import "@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css";
import MapboxGeocoder from "@mapbox/mapbox-gl-geocoder";
import "../App.css";

// Preload stakeholder icon image for better rendering
const preloadStakeholderIcon = () => {
  const img = new Image();
  img.src = `${window.location.origin}/stakeholder-icon.png`;
  return img;
};

const mapboxToken =
  import.meta.env.VITE_MAPBOX_TOKEN ||
  import.meta.env.VITE_MAPBOX_ACCESS_TOKEN ||
  "";
mapboxgl.accessToken = mapboxToken || "YOUR_MAPBOX_TOKEN_HERE";

export default function Startupmap({
  mapInstanceRef,
  onMapClick,
  onLoginSuccess,
  onHighlightStakeholder,
  onStartupClick,
}) {
  const context = useOutletContext();
  const activeActorType = context?.activeActorType || "All";
  const activeIndustry = context?.activeIndustry || "All";
  const isBrowseDirectoryOpen = Boolean(context?.isBrowseDirectoryOpen);
  const selectedStartupId = context?.selectedStartupId || null;
  const [openLogin, setOpenLogin] = useState(false);
  const [openRegister, setOpenRegister] = useState(false);
  const [mapboxTokenMissing, setMapboxTokenMissing] = useState(
    !mapboxToken || mapboxToken === "YOUR_MAPBOX_TOKEN_HERE" || !mapboxToken.trim().startsWith("pk.")
  );
  const mapContainerRef = useRef(null);
  const markerRef = useRef(null);
  const geocoderContainerRef = useRef(null);
  const [is3DActive, setIs3DActive] = useState(true);
  const [isSatelliteView, setIsSatelliteView] = useState(false);
  const [startupMarkers, setStartupMarkers] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [filteredStartups, setFilteredStartups] = useState([]);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [currentGeojsonBoundary, setCurrentGeojsonBoundary] = useState(null);
  const [searchSuggestions, setSearchSuggestions] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const searchTimeoutRef = useRef(null);
  const suggestionsRef = useRef(null);
  const [recentSearches, setRecentSearches] = useState([]);
  const [searchCategory, setSearchCategory] = useState("all"); // all, startup, stakeholder, place
  const [activeStakeholderId, setActiveStakeholderId] = useState(null);
  const [searchHistory, setSearchHistory] = useState(
    JSON.parse(localStorage.getItem("mapSearchHistory") || "[]")
  );
  const [stakeholderConnections, setStakeholderConnections] = useState([]);
  const [showConnections, setShowConnections] = useState(true);
  const [showHeatmap, setShowHeatmap] = useState(true);

  const [heatmapMode, setHeatmapMode] = useState("TRL");
  const [trlFilter, setTrlFilter] = useState("ALL"); // "ALL", "HIGH" (7-9), "MID" (4-6), "LOW" (1-3)
  const [engagementFilter, setEngagementFilter] = useState("ALL"); // "ALL", "RED", "ORANGE", "YELLOW", "CYAN", "BLUE"
  const [selectedEngagementData, setSelectedEngagementData] = useState(null);
  const [engagementMarkers, setEngagementMarkers] = useState([]);
  const heatmapModeRef = useRef("TRL");
  useEffect(() => { heatmapModeRef.current = heatmapMode; }, [heatmapMode]);

  const [showLegend, setShowLegend] = useState(true);
  const [showControls, setShowControls] = useState(false);
  const [isMobileMap, setIsMobileMap] = useState(() => typeof window !== "undefined" ? window.innerWidth < 768 : false);
  const [mapLoading, setMapLoading] = useState(true);

  // Smooth Navigation Presets
  const handleNav2D = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.easeTo({
      pitch: 0,
      bearing: 0,
      duration: 1200,
      essential: true,
    });
  }, [mapInstanceRef]);

  const handleNav3D = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.easeTo({
      pitch: 58,
      bearing: 42,
      duration: 1400,
      essential: true,
    });
  }, [mapInstanceRef]);

  const handleFitAllStartups = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map || !startupMarkers || startupMarkers.length === 0) return;
    try {
      const bounds = new mapboxgl.LngLatBounds();
      let hasValidCoords = false;
      startupMarkers.forEach((s) => {
        const lng = parseFloat(s.longitude);
        const lat = parseFloat(s.latitude);
        if (!isNaN(lng) && !isNaN(lat)) {
          bounds.extend([lng, lat]);
          hasValidCoords = true;
        }
      });
      if (hasValidCoords && !bounds.isEmpty()) {
        map.fitBounds(bounds, {
          padding: 80,
          maxZoom: 16.5,
          duration: 1600,
          essential: true,
        });
      }
    } catch (e) {
      console.warn("Could not fit startup bounds:", e);
    }
  }, [mapInstanceRef, startupMarkers]);

  const handleResetMapCamera = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    map.flyTo({
      center: [123.8907, 10.3166],
      zoom: 14.8,
      pitch: 48,
      bearing: 25,
      speed: 0.8,
      curve: 1.4,
      essential: true,
    });
  }, [mapInstanceRef]);

  const activePopupRef = useRef(null);
  const hoverPopupRef = useRef(null);
  const showControlsRef = useRef(showControls);
  useEffect(() => {
    showControlsRef.current = showControls;
  }, [showControls]);

  // Dynamically constrain all map popups strictly within the visible map viewport (FR-2.5)
  const constrainPopupsToViewport = useCallback(() => {
    const containerEl = mapContainerRef.current;
    if (!containerEl) return;

    const mapRect = containerEl.getBoundingClientRect();
    if (!mapRect.width || !mapRect.height) return;

    const topPad = 58;
    const bottomPad = showControlsRef.current ? 116 : 68;
    const isExpanded = !isMobileMap && (context?.isSidebarExpanded || context?.isBrowseDirectoryOpen);
    const leftPad = isExpanded ? 400 : 14;
    const rightPad = !isMobileMap && context?.isAiOpen ? 434 : 56;

    const safeWidth = Math.max(250, mapRect.width - leftPad - rightPad);
    const safeHeight = Math.max(200, mapRect.height - topPad - bottomPad);

    containerEl.style.setProperty("--map-safe-width", `${Math.floor(safeWidth)}px`);
    containerEl.style.setProperty("--map-safe-height", `${Math.floor(safeHeight)}px`);

    const popups = containerEl.querySelectorAll(".mapboxgl-popup:not(.startup-hover-tooltip)");
    popups.forEach((popupEl) => {
      const contentEl = popupEl.querySelector(".mapboxgl-popup-content");
      const tipEl = popupEl.querySelector(".mapboxgl-popup-tip");
      if (!contentEl) return;

      // Reset clamping transform before measuring natural position
      contentEl.style.transform = "translate3d(0px, 0px, 0px)";
      if (tipEl) tipEl.style.transform = "translate3d(0px, 0px, 0px)";

      const contentRect = contentEl.getBoundingClientRect();
      const minLeft = mapRect.left + leftPad;
      const maxRight = mapRect.right - rightPad;
      const minTop = mapRect.top + topPad;
      const maxBottom = mapRect.bottom - bottomPad;

      let dx = 0;
      let dy = 0;

      if (contentRect.left < minLeft) {
        dx = minLeft - contentRect.left;
      } else if (contentRect.right > maxRight) {
        dx = maxRight - contentRect.right;
      }

      if (contentRect.top < minTop) {
        dy = minTop - contentRect.top;
      } else if (contentRect.bottom > maxBottom) {
        dy = maxBottom - contentRect.bottom;
      }

      if (dx !== 0 || dy !== 0) {
        contentEl.style.transform = `translate3d(${Math.round(dx)}px, ${Math.round(dy)}px, 0px)`;
      }
    });
  }, [isMobileMap, context?.isSidebarExpanded, context?.isBrowseDirectoryOpen, context?.isAiOpen]);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileMap(window.innerWidth < 768);
      if (mapInstanceRef?.current) {
        try {
          mapInstanceRef.current.resize();
        } catch (err) {
          console.debug("Map resize ignored:", err);
        }
      }
      requestAnimationFrame(() => constrainPopupsToViewport());
    };
    window.addEventListener("resize", handleResize);

    let resizeObserver;
    if (typeof ResizeObserver !== "undefined" && mapContainerRef.current) {
      resizeObserver = new ResizeObserver(() => {
        if (mapInstanceRef?.current) {
          try {
            mapInstanceRef.current.resize();
          } catch (err) {
            console.debug("Map observer resize ignored:", err);
          }
        }
        requestAnimationFrame(() => constrainPopupsToViewport());
      });
      resizeObserver.observe(mapContainerRef.current);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      if (resizeObserver) resizeObserver.disconnect();
    };
  }, [constrainPopupsToViewport, mapInstanceRef]);

  useEffect(() => {
    requestAnimationFrame(() => constrainPopupsToViewport());
  }, [showControls, showLegend, context?.isSidebarExpanded, context?.isAiOpen, constrainPopupsToViewport]);

  const mapBottomOffset = isMobileMap ? "12px" : "14px";
  const [connectionLines, setConnectionLines] = useState([]);
  const [stakeholderMarkers, setStakeholderMarkers] = useState([]);
  const [filteredStakeholders, setFilteredStakeholders] = useState([]);
  const stakeholderPopupRef = useRef(null);
  // Store the preloaded stakeholder icon image
  const stakeholderIconRef = useRef(null);

  // Preload the stakeholder icon as soon as component mounts

  const loadEngagementHeatmapData = async (map) => {
    try {
      const response = await fetch(`${getBackendUrl()}/startups/engagement-heatmap`, {
        credentials: "include",
      });
      if (!response.ok) {
        console.error("Failed to fetch engagement heatmap data:", response.statusText);
        return;
      }
      const data = await response.json();
      setEngagementMarkers(data || []);
      const targetMap = mapInstanceRef.current || map;
      if (targetMap && Array.isArray(data)) {
        renderEngagementMarkers(targetMap, data);
      }
    } catch (err) {
      console.error("Error loading engagement heatmap data:", err);
    }
  };

  useEffect(() => {
    loadEngagementHeatmapData();
  }, []);

  useEffect(() => {
    window.__openStartupEngagement = (startupId) => {
      const found = engagementMarkers.find(m => String(m.id) === String(startupId));
      if (found) {
        setSelectedEngagementData(found);
      } else {
        fetch(`${getBackendUrl()}/startups/${startupId}/engagement`, { credentials: "include" })
          .then(res => res.json())
          .then(data => setSelectedEngagementData(data))
          .catch(err => console.error("Failed to load engagement:", err));
      }
    };
    return () => {
      delete window.__openStartupEngagement;
    };
  }, [engagementMarkers]);

  useEffect(() => {
    console.log("Preloading stakeholder icon...");
    stakeholderIconRef.current = preloadStakeholderIcon();
    stakeholderIconRef.current.onload = () => console.log("Stakeholder icon preloaded successfully");
    stakeholderIconRef.current.onerror = (e) => console.error("Failed to preload stakeholder icon:", e);
  }, []);

  // Modify loadStartupMarkers to remove industry filtering
  const loadStartupMarkers = async (map) => {
    try {
      // Fetch with pagination params - get large page size to show all startups on map
      const params = new URLSearchParams({
        page: "0",
        size: "1000",
        sortBy: "companyName",
        sortDir: "ASC"
      });

      const response = await fetch(
        `${getBackendUrl()}/startups/approved?${params.toString()}`,
        {
          credentials: "include",
        }
      );
      const data = await response.json();

      // Extract startups from paginated response and filter out inactive (> 90 days) & archived businesses
      const rawStartups = data.content || [];
      const now = new Date();
      const startups = rawStartups.filter((s) => {
        if (s.role === "ROLE_INVESTOR") {
          return false;
        }
        if (s.isArchived || s.activityStatus === "ARCHIVED" || s.activityStatus === "INACTIVE") {
          return false;
        }
        if (s.lastUpdated || s.createdAt) {
          const refDate = new Date(s.lastUpdated || s.createdAt);
          const diffDays = (now - refDate) / (1000 * 60 * 60 * 24);
          if (diffDays > 90) return false;
        }
        return true;
      });
      setStartupMarkers(startups);
      setFilteredStartups(startups);

      // Render startup points using a symbol layer if valid coords exist
      const startupsWithLocation = (startups || []).filter((s) => {
        if (s.locationLat == null || s.locationLng == null) return false;
        const lat = typeof s.locationLat === "string" ? parseFloat(s.locationLat) : s.locationLat;
        const lng = typeof s.locationLng === "string" ? parseFloat(s.locationLng) : s.locationLng;
        return !isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
      });
      const mapRef = mapInstanceRef.current || map;
      if (mapRef && startupsWithLocation.length) {
        renderStartupMarkers(mapRef, startupsWithLocation);
        loadEngagementHeatmapData(mapRef);
      } else if (mapRef) {
        // Hide startup layers if no data
        const sourceId = "startups-src";
        const layerId = "startups-layer";
        const highlightLayerId = "startups-highlight";

        if (mapRef.getLayer(layerId)) {
          mapRef.setLayoutProperty(layerId, 'visibility', 'none');
        }
        if (mapRef.getLayer(highlightLayerId)) {
          mapRef.setLayoutProperty(highlightLayerId, 'visibility', 'none');
        }
      }
      return startups;
    } catch (error) {
      console.error("Failed to load startups:", error);
      return [];
    }
  };
  /*

  */
  const highlightStakeholder = useCallback(
    (stakeholderId) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      const prevId = activeStakeholderId;
      setActiveStakeholderId(stakeholderId);

      // Update feature-state colors
      try {
        if (prevId != null) {
          map.setFeatureState(
            { source: "stakeholders-src", id: prevId },
            { selected: false }
          );
        }
        map.setFeatureState(
          { source: "stakeholders-src", id: stakeholderId },
          { selected: true }
        );
      } catch { }

      // Update highlight circle filter
      if (map.getLayer("stakeholders-highlight")) {
        map.setFilter("stakeholders-highlight", [
          "==",
          ["get", "id"],
          stakeholderId,
        ]);
      }

      // Find data for popup and fly
      const st = stakeholderMarkers.find((s) => s.id === stakeholderId);
      if (st && st.locationLng != null && st.locationLat != null) {
        const lng = typeof st.locationLng === "string" ? parseFloat(st.locationLng) : st.locationLng;
        const lat = typeof st.locationLat === "string" ? parseFloat(st.locationLat) : st.locationLat;

        // Fly to the stakeholder
        map.flyTo({
          center: [lng, lat],
          zoom: Math.max(map.getZoom(), 14.5),
          speed: 0.8,
          curve: 1.2,
          essential: true,
          padding: { top: 100, bottom: 100, left: 100, right: 100 },
        });

        // Close previous popup
        if (stakeholderPopupRef.current) {
          stakeholderPopupRef.current.remove();
          stakeholderPopupRef.current = null;
        }
        if (activePopupRef.current) {
          activePopupRef.current.remove();
          activePopupRef.current = null;
        }

        // Build a clean, professional popup with full address, contacts, clickable website & Last Verified badge
        const stAddress = [st.street, st.districtBarangay || st.barangay, st.city].filter(Boolean).join(", ") || st.locationName || "Cebu City";
        const stWebsiteRaw = st.websiteUrl || st.website || "";
        const stWebsiteHref = stWebsiteRaw ? (stWebsiteRaw.startsWith("http") ? stWebsiteRaw : `https://${stWebsiteRaw}`) : "";
        const stVerifiedRaw = st.lastVerifiedAt || st.lastUpdated || st.createdAt;
        const stVerifiedLabel = stVerifiedRaw
          ? new Date(stVerifiedRaw).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" })
          : "Pending";
        const stSubCat = st.supportSubCategory || st.organization || "Support Organization";
        const stSector = st.sectorFocus || "";

        const html = `
          <div style="font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif; color: #1F2937; max-width: min(320px, var(--map-safe-width, 85vw)); box-sizing: border-box;">
            <div style="background: linear-gradient(135deg, #1d4ed8, #3b82f6); color: #fff; padding: 14px 16px; border-radius: 8px 8px 0 0;">
              <div style="font-weight: 700; font-size: 14.5px; padding-right: 18px; word-break: break-word;">${st.name || "Stakeholder"}</div>
              <div style="display:flex; flex-wrap:wrap; gap:5px; margin-top:5px;">
                <span style="background: rgba(255,255,255,0.2); padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600;">${stSubCat}</span>
                ${stSector ? `<span style="background: rgba(255,255,255,0.16); padding: 2px 7px; border-radius: 999px; font-size: 10.5px; font-weight: 600;">${stSector}</span>` : ""}
              </div>
            </div>
            <div style="padding: 12px 16px; background: #fff; display: flex; flex-direction: column; gap: 6px;">
              <div style="font-size: 12px; color: #374151; line-height: 1.35; word-break: break-word;"><strong>Address:</strong> ${stAddress}</div>
              ${st.email ? `<div style="font-size: 12px; word-break: break-all;"><strong>Email:</strong> <a href="mailto:${st.email}" style="color:#2563eb; text-decoration: none;">${st.email}</a></div>` : ""}
              ${st.phoneNumber ? `<div style="font-size: 12px; color: #374151;"><strong>Phone:</strong> <a href="tel:${st.phoneNumber}" style="color:#2563eb; text-decoration: none;">${st.phoneNumber}</a></div>` : ""}
              ${stWebsiteHref ? `<div style="font-size: 12px; word-break: break-all;"><strong>Website:</strong> <a href="${stWebsiteHref}" target="_blank" rel="noopener noreferrer" style="color:#2563eb; text-decoration: underline;">${stWebsiteRaw} ↗</a></div>` : ""}
              <div style="margin-top: 4px; padding-top: 6px; border-top: 1px solid #f1f5f9; display: flex; align-items: center; justify-content: space-between;">
                <span style="display:inline-flex; align-items:center; gap:4px; background:#ecfdf5; color:#047857; border:1px solid #a7f3d0; border-radius:999px; padding:2px 8px; font-size:10.5px; font-weight:600;">✓ Last Verified: ${stVerifiedLabel}</span>
              </div>
            </div>
          </div>`;

        const stPopup = new mapboxgl.Popup({ offset: 12, closeButton: true, className: "stakeholder-popup", maxWidth: "none" })
          .setLngLat([lng, lat])
          .setHTML(html)
          .addTo(map);
        stakeholderPopupRef.current = stPopup;
        activePopupRef.current = stPopup;
        requestAnimationFrame(() => constrainPopupsToViewport());
      }
    },
    [activeStakeholderId, stakeholderMarkers, constrainPopupsToViewport]
  );

  // Handle external highlight stakeholder requests
  useEffect(() => {
    if (onHighlightStakeholder && typeof onHighlightStakeholder === 'function') {
      console.log("Setting up highlightStakeholder ref callback");
      onHighlightStakeholder(highlightStakeholder);
    }
  }, [onHighlightStakeholder, highlightStakeholder]);

  const loadStakeholders = async (map) => {
    try {
      console.log("Loading stakeholders...");
      const [response, approvedRes, investorsRes] = await Promise.all([
        fetch(`${getBackendUrl()}/stakeholders`, { credentials: "include" }),
        fetch(`${getBackendUrl()}/startups/approved?page=0&size=500`, { credentials: "include" }).catch(() => null),
        fetch(`${getBackendUrl()}/investors/directory`, { credentials: "include" }).catch(() => null),
      ]);
      if (!response.ok) {
        console.error("Failed to load stakeholders:", response.status);
        return [];
      }
      const rawStakeholders = await response.json();
      const approvedJson = approvedRes && approvedRes.ok ? await approvedRes.json() : {};
      const approvedInvestorStartups = (approvedJson.content || [])
        .filter((s) => s.role === "ROLE_INVESTOR")
        .map((s) => ({
          id: `startup-investor-${s.id}`,
          name: s.companyName || "Investor",
          email: s.contactEmail,
          phoneNumber: s.phoneNumber,
          region: s.region,
          city: s.city,
          province: s.province,
          locationName: s.locationName,
          locationLat: s.locationLat,
          locationLng: s.locationLng,
          organization: s.typeOfCompany || "Registered Investor",
          sector: "Investor",
        }));

      const investorsJson = investorsRes && investorsRes.ok ? await investorsRes.json() : [];
      const standaloneInvestors = (Array.isArray(investorsJson) ? investorsJson : [])
        .filter((inv) => inv.status === "Approved")
        .map((inv) => ({
          id: `investor-${inv.investorId}`,
          name: `${inv.firstname || ""} ${inv.lastname || ""}`.trim() || inv.emailAddress || "Investor",
          email: inv.emailAddress,
          phoneNumber: inv.contactInformation,
          locationName: inv.locationName,
          locationLat: inv.locationLat,
          locationLng: inv.locationLang,
          organization: "Registered Investor",
          sector: "Investor",
        }));

      const stakeholders = [
        ...(Array.isArray(rawStakeholders) ? rawStakeholders : []),
        ...approvedInvestorStartups,
        ...standaloneInvestors,
      ];
      console.log("Stakeholders loaded:", stakeholders.length);

      // Filter out stakeholders without location data and ensure coordinates are valid
      const stakeholdersWithLocation = stakeholders.filter(stakeholder => {
        // Check if location data exists
        if (!stakeholder.locationLat || !stakeholder.locationLng) return false;

        // Parse coordinates if they're stored as strings
        const lat = typeof stakeholder.locationLat === "string" ? parseFloat(stakeholder.locationLat) : stakeholder.locationLat;
        const lng = typeof stakeholder.locationLng === "string" ? parseFloat(stakeholder.locationLng) : stakeholder.locationLng;

        // Validate coordinates are within valid ranges
        return !isNaN(lat) && !isNaN(lng) &&
          lat >= -90 && lat <= 90 &&
          lng >= -180 && lng <= 180;
      });

      console.log("Stakeholders with valid location data:", stakeholdersWithLocation.length);
      stakeholdersWithLocation.forEach(s => {
        console.log(`Stakeholder ${s.id} (${s.name}) has location: [${s.locationLng}, ${s.locationLat}]`);
      });

      // Set all stakeholders for filtering purposes
      setStakeholderMarkers(stakeholders);
      setFilteredStakeholders(stakeholders);

      // Render stakeholders using built-in icon layer
      console.log("Rendering stakeholders with built-in icons...");
      renderStakeholderMarkers(map, stakeholdersWithLocation);

      return stakeholders;
    } catch (error) {
      console.error("Failed to load stakeholders:", error);
      return [];
    }
  };

  const renderInvestorMarkers = (map, investors) => {
    // Disabled to remove 3D person pins from map
    if (window.investorMarkersArray) {
      window.investorMarkersArray.forEach((marker) => marker.remove());
    }
    window.investorMarkersArray = [];
  };

  // Render stakeholders using a Mapbox symbol layer (Disabled to remove 3D person pins)
  const renderStakeholderMarkers = (map, stakeholdersWithLocation) => {
    if (!map) return;
    const sourceId = "stakeholders-src";
    const symbolLayerId = "stakeholders-layer";
    const highlightLayerId = "stakeholders-highlight";
    if (map.getLayer(symbolLayerId)) {
      try { map.removeLayer(symbolLayerId); } catch (e) {}
    }
    if (map.getLayer(highlightLayerId)) {
      try { map.removeLayer(highlightLayerId); } catch (e) {}
    }
    if (map.getSource(sourceId)) {
      try { map.removeSource(sourceId); } catch (e) {}
    }
  };

  // Render startups using a Mapbox symbol layer (professional marker)

  const renderEngagementMarkers = (map, markers) => {
    if (!map || !markers || markers.length === 0) return;
    if (!map.isStyleLoaded()) {
      map.once('styledata', () => {
        if (map.isStyleLoaded()) renderEngagementMarkers(map, markers);
      });
      return;
    }
    const sourceId = "engagement-src";

    // Re-use business's exact registered coordinates, validating latitude and longitude
    const validMarkers = markers.filter(s => {
      if (s.locationLat == null || s.locationLng == null) return false;
      const lat = typeof s.locationLat === "string" ? parseFloat(s.locationLat) : s.locationLat;
      const lng = typeof s.locationLng === "string" ? parseFloat(s.locationLng) : s.locationLng;
      return !isNaN(lat) && !isNaN(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180;
    });

    const features = validMarkers.map(s => ({
      type: "Feature",
      id: s.id,
      properties: {
        id: s.id,
        name: s.name || s.companyName || "Business",
        facebook: s.facebook || "",
        facebookLikes: s.facebookLikes || 0,
        startupSphereLikes: s.startupSphereLikes || 0,
        totalLikes: s.totalLikes != null ? s.totalLikes : ((s.facebookLikes || 0) + (s.startupSphereLikes || 0)),
        views: s.views || 0,
        bookmarks: s.bookmarks || 0,
        engagementScore: s.engagementScore != null ? s.engagementScore : 0,
        heatmapColor: s.heatmapColor || "Blue",
        heatmapColorHex: s.heatmapColorHex || "#2563eb",
      },
      geometry: {
        type: "Point",
        coordinates: [
          typeof s.locationLng === "string" ? parseFloat(s.locationLng) : s.locationLng,
          typeof s.locationLat === "string" ? parseFloat(s.locationLat) : s.locationLat
        ]
      }
    }));

    const data = { type: "FeatureCollection", features };

    // Clean up old density heatmap layer if it existed previously
    if (map.getLayer("engagement-heatmap-layer")) {
      try { map.removeLayer("engagement-heatmap-layer"); } catch (e) { }
    }
    if (map.getLayer("engagement-click-zone")) {
      try { map.removeLayer("engagement-click-zone"); } catch (e) { }
    }

    if (map.getSource(sourceId)) {
      try { map.getSource(sourceId).setData(data); } catch { }
    } else {
      map.addSource(sourceId, {
        type: "geojson",
        data,
        // Requirement 7: Never cluster or merge nearby businesses into shared blobs
        cluster: false
      });
    }

    const isVisible = showHeatmap && heatmapModeRef.current === "ENGAGEMENT" ? "visible" : "none";

    // Soft feathered GREEN outer edge around the engagement marker (matching reference heatmap style, green instead of yellow)
    if (!map.getLayer("engagement-heatmap-glow")) {
      map.addLayer({
        id: "engagement-heatmap-glow",
        type: "circle",
        source: sourceId,
        layout: { visibility: isVisible },
        paint: {
          // Requirement 8: Constant pixel-based size across all zoom levels
          "circle-radius": 44,
          "circle-color": "#22c55e",
          "circle-opacity": 0.75,
          "circle-blur": 0.70
        }
      });
    } else {
      try {
        map.setPaintProperty("engagement-heatmap-glow", "circle-radius", 44);
        map.setPaintProperty("engagement-heatmap-glow", "circle-color", "#22c55e");
        map.setPaintProperty("engagement-heatmap-glow", "circle-opacity", 0.75);
        map.setPaintProperty("engagement-heatmap-glow", "circle-blur", 0.70);
      } catch (e) { }
    }

    // Primary Engagement Heatmap Marker:
    // Maintains the score-based circle color while softly blending its edge into the green outer halo
    if (!map.getLayer("engagement-heatmap-circle")) {
      map.addLayer({
        id: "engagement-heatmap-circle",
        type: "circle",
        source: sourceId,
        layout: { visibility: isVisible },
        paint: {
          "circle-radius": 18,
          "circle-color": ["coalesce", ["get", "heatmapColorHex"], "#2563eb"],
          "circle-opacity": 0.80,
          "circle-blur": 0.45,
          "circle-stroke-width": 0
        }
      });

      // Requirement 10: Click an individual business to view its complete engagement details
      const handleMarkerClick = (e) => {
        const feats = map.queryRenderedFeatures(e.point, { layers: ['engagement-heatmap-circle', 'engagement-heatmap-glow', 'engagement-heatmap-center'] });
        if (!feats || !feats.length) return;
        const props = feats[0].properties;
        setSelectedEngagementData({
          id: props.id,
          name: props.name || "Business",
          businessName: props.name || "Business",
          facebook: props.facebook || null,
          totalLikes: Number(props.totalLikes) || 0,
          facebookLikes: Number(props.facebookLikes) || 0,
          startupSphereLikes: Number(props.startupSphereLikes) || 0,
          views: Number(props.views) || 0,
          bookmarks: Number(props.bookmarks) || 0,
          score: Number(props.engagementScore) || 0,
          engagementScore: Number(props.engagementScore) || 0,
          heatmapColor: props.heatmapColor || "Blue",
          heatmapColorHex: props.heatmapColorHex || "#2563eb"
        });
      };

      map.on('click', 'engagement-heatmap-circle', handleMarkerClick);
      map.on('mouseenter', 'engagement-heatmap-circle', () => { map.getCanvas().style.cursor = 'pointer'; });
      map.on('mouseleave', 'engagement-heatmap-circle', () => { map.getCanvas().style.cursor = ''; });
    } else {
      try {
        map.setPaintProperty("engagement-heatmap-circle", "circle-radius", 18);
        map.setPaintProperty("engagement-heatmap-circle", "circle-opacity", 0.80);
        map.setPaintProperty("engagement-heatmap-circle", "circle-blur", 0.45);
        map.setPaintProperty("engagement-heatmap-circle", "circle-stroke-width", 0);
      } catch (e) { }
    }

    // Crisp center dot with white ring at the heart of each heatmap circle (matching reference image)
    if (!map.getLayer("engagement-heatmap-center")) {
      map.addLayer({
        id: "engagement-heatmap-center",
        type: "circle",
        source: sourceId,
        layout: { visibility: isVisible },
        paint: {
          "circle-radius": 3.5,
          "circle-color": ["coalesce", ["get", "heatmapColorHex"], "#2563eb"],
          "circle-opacity": 0.95,
          "circle-stroke-width": 1.5,
          "circle-stroke-color": "#ffffff",
          "circle-stroke-opacity": 1.0
        }
      });
    }

    // Immediately synchronize the active engagement legend filter on freshly rendered engagement layers
    const engagementLayers = [
      "engagement-heatmap-circle",
      "engagement-heatmap-glow",
      "engagement-heatmap-center"
    ];
    let filterExpr = null;
    if (engagementFilter === "RED") {
      filterExpr = [">=", ["get", "engagementScore"], 31];
    } else if (engagementFilter === "ORANGE") {
      filterExpr = ["all", [">=", ["get", "engagementScore"], 21], ["<=", ["get", "engagementScore"], 30]];
    } else if (engagementFilter === "YELLOW") {
      filterExpr = ["all", [">=", ["get", "engagementScore"], 11], ["<=", ["get", "engagementScore"], 20]];
    } else if (engagementFilter === "CYAN") {
      filterExpr = ["all", [">=", ["get", "engagementScore"], 1], ["<=", ["get", "engagementScore"], 10]];
    } else if (engagementFilter === "BLUE") {
      filterExpr = ["==", ["get", "engagementScore"], 0];
    }
    engagementLayers.forEach((layer) => {
      if (map.getLayer(layer)) {
        try {
          if (!filterExpr || engagementFilter === "ALL") {
            map.setFilter(layer, null);
          } else {
            map.setFilter(layer, filterExpr);
          }
        } catch (e) {
          console.warn(`Could not set initial filter on ${layer}`, e);
        }
      }
    });
    try { map.triggerRepaint(); } catch (e) {}
  };

  const renderStartupMarkers = (map, startupsWithLocation) => {
    if (!map) return;

    // Don't render anything if there are no startups with valid locations
    if (!startupsWithLocation || startupsWithLocation.length === 0) {
      console.log("No startups with valid locations to render");
      return;
    }

    const sourceId = "startups-src";
    const layerId = "startups-layer";
    const highlightLayerId = "startups-highlight";
    const iconName = "startup-marker";

    const features = startupsWithLocation.map((s) => {
      const lat = typeof s.locationLat === "string" ? parseFloat(s.locationLat) : s.locationLat;
      const lng = typeof s.locationLng === "string" ? parseFloat(s.locationLng) : s.locationLng;

      let trlScore = 0;
      if (s.trlLevel !== undefined && s.trlLevel !== null) {
        const str = String(s.trlLevel);
        const match = str.match(/(\d)/);
        if (match) trlScore = parseInt(match[1], 10);
      }

      let colorClass = 1; // Default Green (TRL 1-3: Basic Research / Concept)
      if (trlScore >= 1 && trlScore <= 3) colorClass = 1;      // Green (Low TRL)
      else if (trlScore >= 4 && trlScore <= 6) colorClass = 2; // Yellow (Mid TRL)
      else if (trlScore >= 7 && trlScore <= 9) colorClass = 3; // Red (High TRL)

      return {
        type: "Feature",
        id: s.id,
        properties: {
          id: s.id,
          name: s.companyName || s.name || "Startup",
          locationName: s.locationName || "",
          role: s.role || "ROLE_STARTUP",
          industry: s.industry || "",
          colorClass: colorClass
        },
        geometry: { type: "Point", coordinates: [lng, lat] },
      };
    });

    const data = { type: "FeatureCollection", features };

    if (map.getSource(sourceId)) {
      try { map.getSource(sourceId).setData(data); } catch { }
    } else {
      map.addSource(sourceId, {
        type: "geojson",
        data,
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 50,
        clusterProperties: {
          maxColorClass: ["max", ["get", "colorClass"]],
        },
      });
    }

    const ensureLayer = () => {
      if (!map.getLayer(layerId)) {
        map.addLayer({
          id: layerId,
          type: "symbol",
          source: sourceId,
          filter: ["==", "id", ""],
          layout: {
            "icon-image": iconName,
            "icon-size": [
              "interpolate",
              ["linear"],
              ["zoom"],
              3, 0.24,  // Significantly improved visibility at low zoom
              8, 0.32,  // Larger size for better visibility at medium zoom
              12, 0.38, // More prominent size at higher zoom
              16, 0.44  // Bold but professional size at highest zoom
            ],
            "icon-allow-overlap": true,
            "icon-ignore-placement": true,
            "icon-anchor": "bottom",
            "icon-pitch-alignment": "viewport",
            "icon-rotation-alignment": "viewport",
            // Add a slight offset to improve map readability
            "icon-offset": [0, 3],
            // Enhanced shadow for professional appearance
            "icon-halo-width": 1.5,
            "icon-halo-color": "rgba(0, 0, 0, 0.28)",
            "icon-halo-blur": 1.2
          },
        });
      }



      // Clean up gradient / glare / glow layers if they exist
      [
        "startups-zone-gradients",
        "startups-unclustered-gradient",
        "startups-heatmap",
        "startups-true-heatmap",
        "startups-zone-glow",
        "startups-unclustered-glow",
        "startups-unclustered-center"
      ].forEach((layerName) => {
        if (map.getLayer(layerName)) {
          try { map.removeLayer(layerName); } catch (e) { }
        }
      });

      // Ensure engagement heatmap layers are never visible when in TRL mode
      ["engagement-heatmap-circle", "engagement-heatmap-glow", "engagement-heatmap-center", "engagement-click-zone", "engagement-heatmap-layer"].forEach((l) => {
        if (map.getLayer(l) && heatmapModeRef.current !== "ENGAGEMENT") {
          try { map.setLayoutProperty(l, "visibility", "none"); } catch (e) { }
        }
      });

      // Add solid circles for distinct color zones per area (glare removed, solid circle only)
      if (!map.getLayer("startups-zone-core")) {
        // Solid core for cluster hotspots (applies to all 3 TRL levels: 1=Green, 2=Yellow, 3=Red)
        map.addLayer({
          id: "startups-zone-core",
          type: "circle",
          source: sourceId,
          filter: ["has", "point_count"],
          layout: {
            visibility: showHeatmap ? "visible" : "none"
          },
          paint: {
            "circle-color": [
              "match",
              ["get", "maxColorClass"],
              1, "#16a34a", // Green (TRL 1-3)
              2, "#ca8a04", // Yellow (TRL 4-6)
              3, "#dc2626", // Red (TRL 7-9)
              "#16a34a" // Default Green
            ],
            "circle-radius": [
              "step",
              ["get", "point_count"],
              15,
              4, 20,
              10, 25,
              21, 30
            ],
            "circle-blur": 0,
            "circle-opacity": 1.0,
            "circle-stroke-width": 2,
            "circle-stroke-color": "#ffffff"
          }
        }, layerId);

        // Add zone count labels
        map.addLayer({
          id: "startups-zone-count",
          type: "symbol",
          source: sourceId,
          filter: ["has", "point_count"],
          layout: {
            "text-field": "{point_count_abbreviated}",
            "text-font": ["DIN Offc Pro Medium", "Arial Unicode MS Bold"],
            "text-size": 14,
            visibility: showHeatmap ? "visible" : "none"
          },
          paint: {
            "text-color": "#ffffff"
          }
        });

        // Static solid circle per business location (never clusters or mixes when zooming in/out)
        map.addLayer({
          id: "startups-unclustered-core",
          type: "circle",
          source: sourceId,
          filter: ["!", ["has", "point_count"]],
          layout: {
            visibility: showHeatmap ? "visible" : "none"
          },
          paint: {
            "circle-color": [
              "match",
              ["get", "colorClass"],
              1, "#16a34a", // Green (TRL 1-3: Basic Research / Concept)
              2, "#ca8a04", // Yellow (TRL 4-6: Prototype / Testing)
              3, "#dc2626", // Red (TRL 7-9: Market-ready / Deployed)
              "#16a34a"
            ],
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              3, 5,
              8, 7,
              12, 10,
              16, 12
            ],
            "circle-blur": 0,
            "circle-opacity": 0.95,
            "circle-stroke-width": 1.5,
            "circle-stroke-color": "#ffffff",
            "circle-pitch-alignment": "map"
          }
        }, layerId);

        // Add click event to expand zones
        if (!map.__zoneEventsAdded) {
          map.__zoneEventsAdded = true;

          const handleClusterClick = (e, layerName) => {
            const features = map.queryRenderedFeatures(e.point, {
              layers: [layerName]
            });
            if (!features || !features.length) return;
            const clusterId = features[0].properties.cluster_id;
            map.getSource(sourceId).getClusterExpansionZoom(
              clusterId,
              (err, zoom) => {
                if (err) return;
                map.easeTo({
                  center: features[0].geometry.coordinates,
                  zoom: zoom
                });
              }
            );
          };

          const setupClusterLayerEvents = (layerName) => {
            if (!map.getLayer(layerName)) return;
            map.on('click', layerName, (e) => handleClusterClick(e, layerName));
            map.on('mouseenter', layerName, () => {
              map.getCanvas().style.cursor = 'pointer';
            });
            map.on('mouseleave', layerName, () => {
              map.getCanvas().style.cursor = '';
            });
          };

          setupClusterLayerEvents('startups-zone-core');
          setupClusterLayerEvents('startups-zone-count');
        }
      }

      if (!map.getLayer(highlightLayerId)) {
        map.addLayer({
          id: highlightLayerId,
          type: "circle",
          source: sourceId,
          filter: ["==", ["get", "id"], -1],
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              5, 12,
              10, 18,
              14, 24,
              18, 30
            ],
            "circle-color": "#0A66C2", // Professional blue color for highlight
            "circle-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10, 0.1,
              15, 0.15
            ],
            "circle-stroke-color": "#0A66C2",
            "circle-stroke-width": 3,
            "circle-stroke-opacity": [
              "interpolate",
              ["linear"],
              ["zoom"],
              10, 0.5,
              15, 0.7
            ],
            "circle-blur": 0.2
          },
        });
      }

      if (!map.__startupEventsAdded) {
        map.__startupEventsAdded = true;

        const handleSingleStartupClick = async (f) => {
          const id = f.id || f.properties.id;
          const [lng, lat] = f.geometry.coordinates;

          // Highlight
          try {
            if (map.getLayer(highlightLayerId)) {
              map.setFilter(highlightLayerId, ["==", ["get", "id"], id]);
            }
          } catch { }

          // Close any previous popup before opening a new one
          if (hoverPopupRef.current) {
            hoverPopupRef.current.remove();
            hoverPopupRef.current = null;
          }
          if (activePopupRef.current) {
            activePopupRef.current.remove();
            activePopupRef.current = null;
          }
          if (stakeholderPopupRef.current) {
            stakeholderPopupRef.current.remove();
            stakeholderPopupRef.current = null;
          }

          // Fly with safe viewport padding so the marker and its popup remain well within bounds
          map.flyTo({
            center: [lng, lat],
            zoom: Math.max(map.getZoom(), 15),
            speed: 0.8,
            curve: 1.2,
            essential: true,
            padding: { top: 150, bottom: 90, left: 40, right: 60 },
          });

          const props = f.properties || {};

          // Initial popup with Loading State (Viewport-Constrained & Responsive)
          const initialHtml = `
            <style>
              .mapboxgl-popup-content {
                padding: 0 !important;
                border-radius: 16px !important;
                overflow: hidden !important;
                background: #ffffff !important;
                box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08) !important;
                border: 1px solid rgba(229, 231, 235, 0.9) !important;
              }
              .mapboxgl-popup-close-button {
                color: #4b5563 !important;
                font-size: 18px !important;
                font-weight: bold !important;
                padding: 8px 12px !important;
                border: none !important;
                background: transparent !important;
                outline: none !important;
                cursor: pointer !important;
                z-index: 100 !important;
              }
              .mapboxgl-popup-close-button:hover {
                color: #111827 !important;
                background: #f3f4f6 !important;
                border-radius: 50% !important;
              }
              .ai-summary-scroll::-webkit-scrollbar {
                width: 4px;
              }
              .ai-summary-scroll::-webkit-scrollbar-track {
                background: #f1f5f9;
                border-radius: 4px;
              }
              .ai-summary-scroll::-webkit-scrollbar-thumb {
                background: #cbd5e1;
                border-radius: 4px;
              }
              .ai-summary-scroll::-webkit-scrollbar-thumb:hover {
                background: #94a3b8;
              }
              @keyframes spin-popup {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            </style>
            <div class="startup-popup-card">
              <div style="padding: 14px 18px 12px 18px; border-bottom: 1px solid #f1f5f9; background: #ffffff; display: flex; flex-direction: column; gap: 2px; flex-shrink: 0; box-sizing: border-box;">
                <div style="font-weight: 700; font-size: 15px; color: #111827; padding-right: 25px; line-height: 1.25; word-break: break-word;">${props.name || "Startup"}</div>
                <div style="font-size: 11px; color: #6b7280; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em;">Startup Overview</div>
              </div>
              <div style="padding: 20px; background: #ffffff; display: flex; flex-direction: column; align-items: center; justify-content: center; flex: 1; gap: 12px; box-sizing: border-box;">
                <div style="width: 32px; height: 32px; border: 3px solid #e2e8f0; border-top: 3px solid #4f46e5; border-radius: 50%; animation: spin-popup 1s linear infinite;"></div>
                <div style="font-size: 12.5px; color: #6b7280; font-weight: 500; text-align: center;">Generating AI Insights & Ecosystem Analytics...</div>
              </div>
            </div>
          `;

          const popup = new mapboxgl.Popup({ offset: 22, closeButton: true, className: "startup-popup", maxWidth: "none" })
            .setLngLat([lng, lat])
            .setHTML(initialHtml)
            .addTo(map);
          activePopupRef.current = popup;
          requestAnimationFrame(() => constrainPopupsToViewport());

          try {
            const backendUrl = getBackendUrl() || "http://localhost:8080";

            // 1. Fetch live database details and engagement analytics concurrently
            const [detailRes, engagementRes] = await Promise.all([
              fetch(`${backendUrl}/startups/${id}`, { credentials: "include" }),
              fetch(`${backendUrl}/startups/${id}/engagement`, { credentials: "include" }).catch(() => null)
            ]);

            if (!detailRes.ok) throw new Error("Failed to fetch database details");
            const details = await detailRes.json();

            const hasFbLink = Boolean(details.facebook && typeof details.facebook === 'string' && details.facebook.trim() !== '');
            const fbLinkUrl = hasFbLink ? (details.facebook.startsWith('http') ? details.facebook : 'https://' + details.facebook) : null;

            let engData = {
              id: id,
              name: details.companyName || props.name || "Business",
              facebook: hasFbLink ? details.facebook : null,
              facebookLikes: 0,
              startupSphereLikes: 0,
              totalLikes: 0,
              views: 0,
              bookmarks: 0,
              engagementScore: 0,
              heatmapColor: "Blue",
              heatmapColorHex: "#2563eb"
            };

            if (engagementRes && engagementRes.ok) {
              const engJson = await engagementRes.json();
              engData = { ...engData, ...engJson };
              if (!hasFbLink) {
                engData.facebook = null;
                engData.facebookLikes = 0;
                engData.totalLikes = engData.startupSphereLikes || 0;
                engData.engagementScore = engData.totalLikes + (engData.views || 0) + (engData.bookmarks || 0);
              }
            } else {
              const fb = hasFbLink ? (details.facebookLikes || 0) : 0;
              const views = details.viewsCount || 0;
              engData.facebookLikes = fb;
              engData.totalLikes = fb;
              engData.views = views;
              engData.engagementScore = fb + views;
            }

            // Parse TRL Stage
            let trlValue = 0;
            if (details.trlLevel && typeof details.trlLevel === 'string') {
              const match = details.trlLevel.match(/TRL\s*(\d)/i);
              if (match) trlValue = parseInt(match[1], 10);
            } else if (typeof details.trlLevel === 'number') {
              trlValue = details.trlLevel;
            }

            // 2. Fetch summary from Groq AI
            let aiText = "AI analysis could not be generated at this time.";
            try {
              aiText = await getGroqStartupSummary(details);
            } catch (groqErr) {
              console.warn("Groq AI summary error:", groqErr);
            }

            // 3. Check if popup is still open before updating HTML
            if (popup.isOpen()) {
              // Convert any potential markdown double asterisks in AI text to HTML bold tags
              const formattedAiText = aiText
                .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g, '<em>$1</em>')
                .replace(/\n/g, '<br/>');

              const loadedHtml = `
                <style>
                  .mapboxgl-popup-content {
                    padding: 0 !important;
                    border-radius: 16px !important;
                    overflow: hidden !important;
                    background: #ffffff !important;
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.12), 0 8px 10px -6px rgba(0, 0, 0, 0.08) !important;
                    border: 1px solid rgba(229, 231, 235, 0.9) !important;
                  }
                  .mapboxgl-popup-close-button {
                    color: #4b5563 !important;
                    font-size: 18px !important;
                    font-weight: bold !important;
                    padding: 8px 12px !important;
                    border: none !important;
                    background: transparent !important;
                    outline: none !important;
                    cursor: pointer !important;
                    z-index: 100 !important;
                  }
                  .mapboxgl-popup-close-button:hover {
                    color: #111827 !important;
                    background: #f3f4f6 !important;
                    border-radius: 50% !important;
                  }
                  .ai-summary-scroll::-webkit-scrollbar {
                    width: 4px;
                  }
                  .ai-summary-scroll::-webkit-scrollbar-track {
                    background: #f1f5f9;
                    border-radius: 4px;
                  }
                  .ai-summary-scroll::-webkit-scrollbar-thumb {
                    background: #cbd5e1;
                    border-radius: 4px;
                  }
                  .ai-summary-scroll::-webkit-scrollbar-thumb:hover {
                    background: #94a3b8;
                  }
                </style>
                <div class="startup-popup-card">
                  
                  <!-- Clean Header: Startup Overview -->
                  <div style="padding: 12px 16px 10px 16px; border-bottom: 1px solid #f1f5f9; background: #ffffff; display: flex; flex-direction: column; gap: 4px; flex-shrink: 0; box-sizing: border-box;">
                    <div style="display: flex; align-items: center; justify-content: space-between; padding-right: 24px;">
                      <div style="display: flex; align-items: center; gap: 6px;">
                        <svg style="width: 16px; height: 16px; color: #2563eb; flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"></path>
                        </svg>
                        <span style="font-weight: 700; font-size: 14.5px; color: #111827; line-height: 1.25;">Startup Overview</span>
                      </div>
                    </div>
                    <div style="font-size: 11.5px; color: #6b7280; font-weight: 500; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-top: 1px;">
                      <span style="font-weight: 700; color: #1f2937; word-break: break-word;">${details.companyName || props.name}</span>
                      <span>•</span>
                      <span style="background: #f3f4f6; color: #4b5563; padding: 2px 7px; border-radius: 6px; font-weight: 600; font-size: 10.5px;">${details.industry || "General"}</span>
                      <span>•</span>
                      <span style="background: #eef2ff; color: #4f46e5; padding: 2px 7px; border-radius: 6px; font-weight: 600; font-size: 10.5px;">${details.trlLevel || "TRL Not Set"}</span>
                    </div>
                  </div>
                  
                  <!-- Main Responsive 2-Column Body -->
                  <div class="startup-popup-body">
                    
                    <!-- LEFT COLUMN: Location + Ecosystem Analytics Stat Badges -->
                    <div class="startup-popup-col-left ai-summary-scroll">
                      
                      <!-- Location, Contact, Website & Verification Metadata -->
                      <div style="display: flex; flex-direction: column; gap: 5px; font-size: 11.5px; color: #374151; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 8px 10px;">
                        <div style="display: flex; align-items: flex-start; gap: 6px;">
                          <svg style="width: 14px; height: 14px; color: #2563eb; flex-shrink: 0; margin-top: 2px;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
                          </svg>
                          <span style="word-break: break-word; line-height: 1.3;">${[details.streetAddress, details.districtBarangay || details.barangay, details.city].filter(Boolean).join(", ") || details.locationName || props.locationName || "Location not specified"}</span>
                        </div>
                        ${details.contactEmail ? `<div style="font-size: 11px; color: #475569; word-break: break-all;"><strong>Email:</strong> <a href="mailto:${details.contactEmail}" style="color: #2563eb; text-decoration: none;">${details.contactEmail}</a></div>` : ""}
                        ${details.phoneNumber ? `<div style="font-size: 11px; color: #475569;"><strong>Phone:</strong> <a href="tel:${details.phoneNumber}" style="color: #2563eb; text-decoration: none;">${details.phoneNumber}</a></div>` : ""}
                        ${(details.websiteUrl || details.website) ? `<div style="font-size: 11px; color: #475569; word-break: break-all;"><strong>Website:</strong> <a href="${(details.websiteUrl || details.website).startsWith("http") ? (details.websiteUrl || details.website) : `https://${details.websiteUrl || details.website}`}" target="_blank" rel="noopener noreferrer" style="color: #2563eb; text-decoration: underline;">${details.websiteUrl || details.website} ↗</a></div>` : ""}
                        <div style="display: flex; flex-wrap: wrap; gap: 4px; margin-top: 2px;">
                          <span style="display: inline-flex; align-items: center; gap: 3px; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 1.5px 7px; border-radius: 999px; font-size: 10px; font-weight: 600;">✓ Last Verified: ${(details.lastVerifiedAt || details.lastUpdated || details.createdAt) ? new Date(details.lastVerifiedAt || details.lastUpdated || details.createdAt).toLocaleDateString("en-US", { month: "short", day: "2-digit", year: "numeric" }) : "Pending"}</span>
                          ${details.supportSubCategory ? `<span style="background: #eff6ff; color: #1d4ed8; border: 1px solid #bfdbfe; padding: 1.5px 7px; border-radius: 999px; font-size: 10px; font-weight: 600;">${details.supportSubCategory}</span>` : ""}
                          ${details.sectorFocus ? `<span style="background: #f5f3ff; color: #6d28d9; border: 1px solid #ddd6fe; padding: 1.5px 7px; border-radius: 999px; font-size: 10px; font-weight: 600;">${details.sectorFocus}</span>` : ""}
                        </div>
                      </div>

                      <!-- Ecosystem Analytics Section Label -->
                      <div style="font-weight: 700; font-size: 10px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.06em; margin-top: 2px; display: flex; align-items: center; gap: 4px;">
                        <svg style="width: 12px; height: 12px; color: #4f46e5;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"></path>
                        </svg>
                        <span>Ecosystem Analytics</span>
                      </div>

                      <!-- Stat Card 1: StartUpSphere Platform Likes -->
                      <div style="background: #fff1f2; border: 1px solid #ffe4e6; border-radius: 10px; padding: 7px 12px; display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                          <svg style="width: 15px; height: 15px; color: #e11d48;" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
                          </svg>
                          <div>
                            <div style="font-size: 12px; font-weight: 600; color: #be123c;">${hasFbLink ? "StartUpSphere Likes" : "Likes"}</div>
                            <div style="font-size: 9.5px; color: #9f1239; font-weight: 500;">${hasFbLink ? `Combined Total: ${engData.totalLikes.toLocaleString()}` : "Platform Likes"}</div>
                          </div>
                        </div>
                        <span style="font-size: 13px; font-weight: 700; color: #111827;">${engData.startupSphereLikes.toLocaleString()}</span>
                      </div>

                      ${hasFbLink ? `
                      <!-- Stat Card 1B: Facebook Likes (Shown ONLY if the business provides a facebook link) -->
                      <div style="background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 10px; padding: 7px 12px; display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                          <svg style="width: 15px; height: 15px; color: #1877f2; flex-shrink: 0;" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
                          </svg>
                          <div style="overflow: hidden;">
                            <div style="font-size: 12px; font-weight: 600; color: #1e40af;">Facebook Likes</div>
                            <a href="${fbLinkUrl}" target="_blank" rel="noopener noreferrer" style="font-size: 9.5px; color: #2563eb; text-decoration: underline; font-weight: 500; display: block; max-width: 130px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">Page Link ↗</a>
                          </div>
                        </div>
                        <span style="font-size: 13px; font-weight: 700; color: #1e3a8a;">${(engData.facebookLikes || 0).toLocaleString()}</span>
                      </div>` : ''}

                      <!-- Stat Card 2: Views -->
                      <div style="background: #eff6ff; border: 1px solid #dbeafe; border-radius: 10px; padding: 7px 12px; display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                          <svg style="width: 15px; height: 15px; color: #2563eb;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
                          </svg>
                          <span style="font-size: 12px; font-weight: 600; color: #1d4ed8;">Views</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 700; color: #111827;">${engData.views.toLocaleString()}</span>
                      </div>

                      <!-- Stat Card 3: Bookmarks -->
                      <div style="background: #faf5ff; border: 1px solid #f3e8ff; border-radius: 10px; padding: 7px 12px; display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 8px;">
                          <svg style="width: 15px; height: 15px; color: #9333ea;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z"></path>
                          </svg>
                          <span style="font-size: 12px; font-weight: 600; color: #7e22ce;">Bookmarks</span>
                        </div>
                        <span style="font-size: 13px; font-weight: 700; color: #111827;">${engData.bookmarks.toLocaleString()}</span>
                      </div>

                      <!-- Total Engagement Score & Heatmap Color -->
                      <div style="display: flex; align-items: center; justify-content: space-between; border-top: 1px solid #f1f5f9; padding-top: 6px; margin-top: 1px;">
                        <div>
                          <div style="font-size: 10.5px; font-weight: 700; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em;">Engagement Score</div>
                          <div style="font-size: 10px; font-weight: 600; color: ${engData.heatmapColorHex}; display: flex; align-items: center; gap: 4px; margin-top: 2px;">
                            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${engData.heatmapColorHex};"></span>
                            <span>Heatmap: ${engData.heatmapColor}</span>
                          </div>
                        </div>
                        <div style="display: flex; flex-direction: column; align-items: flex-end;">
                          <div style="font-size: 15px; font-weight: 800; color: #1e293b;">${engData.engagementScore.toLocaleString()}</div>
                          <button onclick="if(window.__openStartupEngagement){window.__openStartupEngagement(${id});}" style="font-size: 10px; font-weight: 600; color: #2563eb; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 4px; padding: 2px 6px; margin-top: 3px; cursor: pointer;">Engagement Details</button>
                        </div>
                      </div>

                      ${trlValue > 0 ? `
                      <div style="margin-top: 1px;">
                        <div style="display: flex; justify-content: space-between; font-size: 10.5px; color: #4B5563; font-weight: 600; margin-bottom: 3px;">
                          <span>TRL Stage</span>
                          <span>Level ${trlValue}/9</span>
                        </div>
                        <div style="display: flex; gap: 2px; width: 100%; height: 5px; background: #e2e8f0; border-radius: 3px; overflow: hidden;">
                          ${Array.from({ length: 9 }).map((_, idx) => {
                            const active = idx < trlValue;
                            let color = '#e2e8f0';
                            if (active) {
                              if (trlValue <= 3) color = '#10b981';
                              else if (trlValue <= 6) color = '#f59e0b';
                              else color = '#ef4444';
                            }
                            return '<div style="flex: 1; height: 100%; background: ' + color + '; border-radius: 1px;"></div>';
                          }).join('')}
                        </div>
                      </div>` : ''}
                    </div>

                    <!-- RIGHT COLUMN: Business Summary (Responsive Container, Scrollable Summary) -->
                    <div class="startup-popup-col-right">
                      <div style="display: flex; align-items: center; gap: 6px; font-weight: 700; font-size: 10.5px; color: #4f46e5; text-transform: uppercase; letter-spacing: 0.05em; flex-shrink: 0;">
                        <svg style="width: 14px; height: 14px; color: #4f46e5; flex-shrink: 0;" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"></path>
                        </svg>
                        <span>Business Summary</span>
                      </div>
                      <div class="ai-summary-scroll" style="font-size: 11.5px; color: #334155; line-height: 1.6; font-weight: 500; text-align: left; word-break: break-word; overflow-y: auto; flex: 1; min-height: 0; padding-right: 4px; box-sizing: border-box;">
                        ${formattedAiText}
                      </div>
                    </div>

                  </div>
                </div>
              `;
              popup.setHTML(loadedHtml);
              requestAnimationFrame(() => constrainPopupsToViewport());
            }
          } catch (e) {
            console.error("Error loading popup dynamic context:", e);
            if (popup.isOpen()) {
              const errorHtml = `
                <div style="font-family: 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif; color: #111827; width: min(280px, var(--map-safe-width, 85vw)); box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1); border-radius: 10px; overflow: hidden;">
                  <div style="background: linear-gradient(135deg, #0A66C2, #0077B5); color: #fff; padding: 16px 18px; border-radius: 10px 10px 0 0;">
                    <div style="font-weight: 600; font-size: 16px; padding-right: 16px; word-break: break-word;">${props.name || "Startup"}</div>
                  </div>
                  <div style="padding: 14px 18px; background: #fff; border-radius: 0 0 10px 10px; font-size: 13px; color: #4B5563;">
                    <div style="word-break: break-word;">${props.locationName || "Location not specified"}</div>
                    <div style="margin-top: 8px; color: #ef4444; font-size: 12px;">Failed to load live database insights.</div>
                  </div>
                </div>
              `;
              popup.setHTML(errorHtml);
              requestAnimationFrame(() => constrainPopupsToViewport());
            }
          }
        };

        const showStartupHoverTooltip = (e) => {
          map.getCanvas().style.cursor = "pointer";
          const feature = e.features?.[0];
          if (!feature || !feature.geometry?.coordinates) return;

          const coords = feature.geometry.coordinates.slice();
          const rawName = feature.properties?.name || "Startup";
          const escapedName = String(rawName)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");

          if (!hoverPopupRef.current) {
            hoverPopupRef.current = new mapboxgl.Popup({
              closeButton: false,
              closeOnClick: false,
              offset: 16,
              className: "startup-hover-tooltip",
              maxWidth: "none",
            });
          }

          hoverPopupRef.current
            .setLngLat(coords)
            .setHTML(`<div>${escapedName}</div>`)
            .addTo(map);
        };

        const hideStartupHoverTooltip = () => {
          map.getCanvas().style.cursor = "";
          if (hoverPopupRef.current) {
            hoverPopupRef.current.remove();
          }
        };

        // Standard Symbol/Marker Events
        map.on("mouseenter", layerId, showStartupHoverTooltip);
        map.on("mousemove", layerId, showStartupHoverTooltip);
        map.on("mouseleave", layerId, hideStartupHoverTooltip);
        map.on("click", layerId, (e) => {
          if (!e.features?.length) return;
          hideStartupHoverTooltip();
          handleSingleStartupClick(e.features[0]);
        });

        // Heatmap Unclustered core events
        map.on("mouseenter", "startups-unclustered-core", showStartupHoverTooltip);
        map.on("mousemove", "startups-unclustered-core", showStartupHoverTooltip);
        map.on("mouseleave", "startups-unclustered-core", hideStartupHoverTooltip);
        map.on("click", "startups-unclustered-core", (e) => {
          if (!e.features?.length) return;
          hideStartupHoverTooltip();
          handleSingleStartupClick(e.features[0]);
        });
      }
    };

    if (!map.hasImage(iconName)) {
      const iconUrl = `${window.location.origin}/startup-marker.png`;

      // Try SVG marker first (more professional), fallback to PNG
      map.loadImage(iconUrl, (err, img) => {
        if (err) {
          // SVG failed, try PNG
          const pngUrl = `${window.location.origin}/location.png`;
          map.loadImage(pngUrl, (err2, img2) => {
            if (err2) {
              console.error("Failed to load startup icon. Creating enhanced canvas fallback:", err2);
              // Fallback: draw a professional pin with enhanced design and gradients
              const canvas = document.createElement('canvas');
              canvas.width = 128; canvas.height = 128; // Larger canvas for better quality
              const ctx = canvas.getContext('2d');
              ctx.clearRect(0, 0, 128, 128);

              // Enhanced drop shadow
              ctx.shadowColor = 'rgba(0, 0, 0, 0.4)';
              ctx.shadowBlur = 10;
              ctx.shadowOffsetX = 0;
              ctx.shadowOffsetY = 4;

              // Define professional color palette - using LinkedIn-inspired blues
              const primaryColor = '#0A66C2'; // Professional LinkedIn blue
              const secondaryColor = '#0077B5'; // Slightly deeper blue
              const highlightColor = '#0e87db'; // Highlight blue for embellishments
              const accentColor = '#FFFFFF';

              // Pin body with sophisticated gradient
              const gradient = ctx.createLinearGradient(64, 16, 64, 64);
              gradient.addColorStop(0, primaryColor);
              gradient.addColorStop(1, secondaryColor);
              ctx.fillStyle = gradient;

              // Main pin shape - larger and more professional
              ctx.beginPath();
              ctx.arc(64, 40, 28, Math.PI, Math.PI * 2);
              // Create tapered point for a more elegant pin
              ctx.lineTo(64, 104); // Bottom point (taller)
              ctx.lineTo(36, 40);
              ctx.closePath();
              ctx.fill();

              // Reset shadow for inner details
              ctx.shadowColor = 'transparent';
              ctx.shadowBlur = 0;
              ctx.shadowOffsetX = 0;
              ctx.shadowOffsetY = 0;

              // Glossy highlight for professional look
              const glossGradient = ctx.createLinearGradient(40, 20, 88, 60);
              glossGradient.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
              glossGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
              glossGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
              ctx.fillStyle = glossGradient;
              ctx.beginPath();
              ctx.arc(64, 40, 27.5, Math.PI, Math.PI * 2);
              ctx.lineTo(64, 102);
              ctx.lineTo(37, 40);
              ctx.closePath();
              ctx.fill();

              // White border for professional contrast
              ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
              ctx.lineWidth = 2;
              ctx.beginPath();
              ctx.arc(64, 40, 27, Math.PI, Math.PI * 2);
              ctx.lineTo(64, 102);
              ctx.lineTo(37, 40);
              ctx.stroke();

              // Inner circle with refined look
              ctx.fillStyle = accentColor;
              ctx.beginPath();
              ctx.arc(64, 40, 18, 0, Math.PI * 2);
              ctx.fill();

              // Subtle inner shadow for depth
              const innerShadow = ctx.createRadialGradient(64, 38, 4, 64, 40, 18);
              innerShadow.addColorStop(0, 'rgba(255, 255, 255, 1)');
              innerShadow.addColorStop(1, 'rgba(240, 240, 240, 1)');
              ctx.fillStyle = innerShadow;
              ctx.beginPath();
              ctx.arc(64, 40, 16, 0, Math.PI * 2);
              ctx.fill();

              // Building icon for startup representation
              ctx.fillStyle = primaryColor;
              // Building body
              ctx.fillRect(56, 32, 16, 16);
              // Windows
              ctx.fillStyle = highlightColor;
              ctx.fillRect(58, 34, 4, 4);
              ctx.fillRect(64, 34, 4, 4);
              ctx.fillRect(58, 40, 4, 4);
              ctx.fillRect(64, 40, 4, 4);

              try { map.addImage(iconName, { width: 128, height: 128, data: ctx.getImageData(0, 0, 128, 128).data }, { pixelRatio: 3.0 }); } catch { }
              return ensureLayer();
            }
            try { map.addImage(iconName, img2, { pixelRatio: 2 }); } catch { }
            ensureLayer();
          });
        } else {
          try { map.addImage(iconName, img, { pixelRatio: 2 }); } catch { }
          ensureLayer();
        }
      });
    } else {
      ensureLayer();
    }
  };

  // Disabled default startup marker to remove person pin
  const addDefaultStartupMarker = (map) => {
    // No-op to prevent pin on map
  };

  const toggleConnectionsVisibility = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    setShowConnections((prev) => {
      const next = !prev;

      // If we already have rendered line layers, just toggle their visibility
      if (
        window.connectionLinesArray &&
        window.connectionLinesArray.length > 0
      ) {
        window.connectionLinesArray.forEach((id) => {
          try {
            if (map.getLayer(id)) {
              map.setLayoutProperty(
                id,
                "visibility",
                next ? "visible" : "none"
              );
            }
            if (map.getLayer(`${id}-glow`)) {
              map.setLayoutProperty(
                `${id}-glow`,
                "visibility",
                next ? "visible" : "none"
              );
            }
            if (map.getLayer(`${id}-shadow`)) {
              map.setLayoutProperty(
                `${id}-shadow`,
                "visibility",
                next ? "visible" : "none"
              );
            }
          } catch (e) {
            // noop
          }
        });
      } else if (next && stakeholderConnections?.length) {
        // If showing but nothing rendered yet, render now
        renderConnectionLines(map, stakeholderConnections);
      }

      return next;
    });
  };

  const toggleHeatmapVisibility = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    setShowHeatmap((prev) => {
      const next = !prev;
      const isTrl = heatmapModeRef.current === "TRL";
      const isEngagement = heatmapModeRef.current === "ENGAGEMENT";

      const trlLayers = ["startups-zone-core", "startups-zone-count", "startups-unclustered-core"];
      trlLayers.forEach((layerId) => {
        if (map.getLayer(layerId)) {
          try {
            map.setLayoutProperty(layerId, "visibility", next && isTrl ? "visible" : "none");
          } catch (e) { }
        }
      });

      const engagementLayers = ["engagement-heatmap-circle", "engagement-heatmap-glow", "engagement-heatmap-center", "engagement-click-zone", "engagement-heatmap-layer"];
      engagementLayers.forEach((layerId) => {
        if (map.getLayer(layerId)) {
          try {
            map.setLayoutProperty(layerId, "visibility", next && isEngagement ? "visible" : "none");
          } catch (e) { }
        }
      });

      return next;
    });
  };

  useEffect(() => {
    if (mapInstanceRef.current && engagementMarkers.length > 0) {
      const map = mapInstanceRef.current;
      if (map.isStyleLoaded()) {
        renderEngagementMarkers(map, engagementMarkers);
      } else {
        map.once('styledata', () => {
          if (map.isStyleLoaded()) renderEngagementMarkers(map, engagementMarkers);
        });
      }
    }
  }, [engagementMarkers, mapInstanceRef.current]);

  // Update Heatmap colors and visibility based on mode
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !map.isStyleLoaded()) return;

    const trlLayers = ["startups-heatmap", "startups-zone-core", "startups-zone-count", "startups-unclustered-core"];
    const engagementLayers = ["engagement-heatmap-circle", "engagement-heatmap-glow", "engagement-heatmap-center", "engagement-click-zone", "engagement-heatmap-layer"];

    trlLayers.forEach(layer => {
      if (map.getLayer(layer)) {
        try { map.setLayoutProperty(layer, 'visibility', showHeatmap && heatmapMode === "TRL" ? 'visible' : 'none'); } catch (e) { }
      }
    });

    engagementLayers.forEach(layer => {
      if (map.getLayer(layer)) {
        try { map.setLayoutProperty(layer, 'visibility', showHeatmap && heatmapMode === "ENGAGEMENT" ? 'visible' : 'none'); } catch (e) { }
      }
    });
  }, [heatmapMode, showHeatmap]);

  // First, create and add the window pattern image
  const createBuildingPattern = (map) => {
    const patternSize = 32;
    const canvas = document.createElement("canvas");
    canvas.width = patternSize;
    canvas.height = patternSize;
    const ctx = canvas.getContext("2d");

    // Fill background
    ctx.fillStyle = "rgba(255, 255, 255, 0.1)";
    ctx.fillRect(0, 0, patternSize, patternSize);

    // Draw window pattern
    ctx.fillStyle = "rgba(200, 220, 255, 0.8)";
    const windowSize = 4;
    const gap = 4;

    for (let y = gap; y < patternSize - windowSize; y += windowSize + gap) {
      for (let x = gap; x < patternSize - windowSize; x += windowSize + gap) {
        ctx.fillRect(x, y, windowSize, windowSize);
      }
    }

    // Add the pattern to the map
    map.addImage("building-windows", {
      width: patternSize,
      height: patternSize,
      data: new Uint8Array(
        ctx.getImageData(0, 0, patternSize, patternSize).data
      ),
    });
  };

  // Add 3D buildings to the map - Professional enhanced version
  const add3DBuildings = (map) => {
    // First add ambient occlusion shadow layer for depth
    createBuildingPattern(map);

    // Enhanced shadow layer with better depth perception
    map.addLayer({
      id: "building-ambient-shadows",
      source: "composite",
      "source-layer": "building",
      filter: ["==", "extrude", "true"],
      type: "fill-extrusion",
      minzoom: 12,
      layout: {
        visibility: "visible",
      },
      paint: {
        "fill-extrusion-color": "#000000",
        "fill-extrusion-height": ["*", ["to-number", ["get", "height"]], 1.03],
        "fill-extrusion-base": ["to-number", ["get", "min_height"]],
        "fill-extrusion-opacity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          12, 0.08,
          16, 0.15,
          18, 0.20
        ],
        "fill-extrusion-translate": [4, 4],
        "fill-extrusion-vertical-gradient": false,
      },
    });

    // Main building layer with professional lighting and materials
    map.addLayer(
      {
        id: "3d-buildings",
        source: "composite",
        "source-layer": "building",
        filter: ["==", "extrude", "true"],
        type: "fill-extrusion",
        minzoom: 11,
        paint: {
          // Sophisticated color scheme with realistic building materials
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            ["to-number", ["get", "height"]],
            0,
            "#f0f4f8", // Light concrete/stone for low buildings
            15,
            "#e3ebf2", // Slightly darker
            30,
            "#d5dfe8", // Modern office buildings
            50,
            "#c8d6e3", // Mid-rise glass/concrete
            80,
            "#b5c9dd", // Glass towers
            120,
            "#a3bfd7", // Premium glass facades
            200,
            "#8fb1cf", // Iconic skyscrapers
            300,
            "#7aa3c7", // Landmark towers
          ],
          // Realistic height with smooth transitions
          "fill-extrusion-height": [
            "interpolate",
            ["linear"],
            ["zoom"],
            11,
            ["*", ["to-number", ["get", "height"]], 0.6],
            13,
            ["*", ["to-number", ["get", "height"]], 0.8],
            15,
            ["*", ["to-number", ["get", "height"]], 0.95],
            17,
            ["to-number", ["get", "height"]],
          ],
          "fill-extrusion-base": ["to-number", ["get", "min_height"]],
          "fill-extrusion-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            11, 0.70,
            14, 0.85,
            16, 0.92,
            18, 0.95,
          ],
          "fill-extrusion-vertical-gradient": true,
        },
      },
      "building-ambient-shadows"
    );

    // Add window patterns for more building detail
    map.addLayer({
      id: "building-windows-pattern",
      source: "composite",
      "source-layer": "building",
      filter: [
        "all",
        ["==", "extrude", "true"],
        [">=", ["to-number", ["get", "height"]], 20],
      ],
      type: "fill-extrusion",
      minzoom: 15,
      paint: {
        "fill-extrusion-pattern": "building-windows",
        "fill-extrusion-height": ["*", ["to-number", ["get", "height"]], 0.99],
        "fill-extrusion-base": ["to-number", ["get", "min_height"]],
        "fill-extrusion-opacity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          15,
          0.3,
          18,
          0.6,
        ],
      },
    });

    // Glass windows effect with enhanced reflection
    map.addLayer(
      {
        id: "3d-buildings-windows",
        source: "composite",
        "source-layer": "building",
        filter: [
          "all",
          ["==", "extrude", "true"],
          [">", ["to-number", ["get", "height"]], 30],
        ],
        type: "fill-extrusion",
        minzoom: 14,
        paint: {
          "fill-extrusion-color": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14,
            "rgba(200, 230, 255, 0.8)",
            18,
            "rgba(220, 240, 255, 0.9)",
          ],
          "fill-extrusion-height": [
            "*",
            ["to-number", ["get", "height"]],
            0.98,
          ],
          "fill-extrusion-base": [
            "*",
            ["to-number", ["get", "min_height"]],
            1.01,
          ],
          "fill-extrusion-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14,
            0.4,
            18,
            0.6,
          ],
          "fill-extrusion-vertical-gradient": true,
        },
      },
      "building-windows-pattern"
    );

    // Add detailed rooftops with texture
    map.addLayer(
      {
        id: "building-rooftops",
        source: "composite",
        "source-layer": "building",
        filter: [
          "all",
          ["==", "extrude", "true"],
          [">", ["to-number", ["get", "height"]], 30],
        ],
        type: "fill-extrusion",
        minzoom: 14,
        paint: {
          "fill-extrusion-color": "#ffffff",
          "fill-extrusion-height": [
            "*",
            ["to-number", ["get", "height"]],
            1.005,
          ],
          "fill-extrusion-base": ["*", ["to-number", ["get", "height"]], 0.995],
          "fill-extrusion-opacity": [
            "interpolate",
            ["linear"],
            ["zoom"],
            14,
            0.4,
            18,
            0.7,
          ],
          "fill-extrusion-vertical-gradient": false,
        },
      },
      "3d-buildings"
    );

    // Add rooftop structures (like water tanks, AC units) to larger buildings
    map.addLayer(
      {
        id: "building-rooftop-structures",
        source: "composite",
        "source-layer": "building",
        filter: [
          "all",
          ["==", "extrude", "true"],
          [">", ["to-number", ["get", "height"]], 50], // Only for taller buildings
        ],
        type: "fill-extrusion",
        minzoom: 16, // Only visible when zoomed in closely
        paint: {
          "fill-extrusion-color": "#d9d9d9", // Light gray for rooftop structures
          "fill-extrusion-height": [
            "*",
            ["to-number", ["get", "height"]],
            1.08,
          ], // 8% taller than the building
          "fill-extrusion-base": ["*", ["to-number", ["get", "height"]], 1.005], // Start just above the roof
          "fill-extrusion-opacity": 0.9,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      "building-rooftops"
    );

    // Enhanced landmark buildings with more detail
    map.addLayer(
      {
        id: "landmark-buildings",
        source: "composite",
        "source-layer": "building",
        filter: [
          "all",
          ["==", "extrude", "true"],
          [">", ["to-number", ["get", "height"]], 80], // Only the tallest buildings
        ],
        type: "fill-extrusion",
        minzoom: 12,
        paint: {
          "fill-extrusion-color": "#4da6ff", // Special blue color for landmarks
          "fill-extrusion-height": [
            "*",
            ["to-number", ["get", "height"]],
            1.02,
          ], // Slightly taller
          "fill-extrusion-base": ["to-number", ["get", "min_height"]],
          "fill-extrusion-opacity": 0.9,
          "fill-extrusion-vertical-gradient": true,
        },
      },
      "building-rooftop-structures"
    );

    // Add glow effect for landmark buildings
    map.addLayer(
      {
        id: "building-glow",
        source: "composite",
        "source-layer": "building",
        filter: [
          "all",
          ["==", "extrude", "true"],
          [">", ["to-number", ["get", "height"]], 100], // Only the tallest buildings get a glow
        ],
        type: "fill-extrusion",
        minzoom: 14,
        paint: {
          "fill-extrusion-color": "#99ccff", // Light blue glow
          "fill-extrusion-height": [
            "*",
            ["to-number", ["get", "height"]],
            1.01,
          ],
          "fill-extrusion-base": [
            "*",
            ["to-number", ["get", "min_height"]],
            0.99,
          ],
          "fill-extrusion-opacity": 0.15,
          "fill-extrusion-translate": [1, 1],
          "fill-extrusion-translate-anchor": "viewport",
          "fill-extrusion-vertical-gradient": true,
        },
      },
      "landmark-buildings"
    );
  };

  const addBuildingLabels = (map) => {
    // Add building labels layer (would require a data source with building names)
    // This is a placeholder - you would need actual building name data
    if (map.getLayer("poi-label")) {
      map.setLayoutProperty("poi-label", "visibility", "visible");
      map.setLayoutProperty("poi-label", "text-size", [
        "interpolate",
        ["linear"],
        ["zoom"],
        15,
        10,
        18,
        14,
      ]);
      map.setPaintProperty("poi-label", "text-color", "#333333");
      map.setPaintProperty("poi-label", "text-halo-color", "#ffffff");
      map.setPaintProperty("poi-label", "text-halo-width", 1.5);
    }
  };

  const addBuildingDetails = (map) => {
    // Add decorative elements around buildings when zoomed in
    map.addLayer({
      id: "building-details",
      source: "composite",
      "source-layer": "building",
      filter: ["all", ["==", "extrude", "true"], [">", ["get", "height"], 30]],
      type: "line",
      minzoom: 17,
      layout: {
        "line-join": "round",
        "line-cap": "round",
      },
      paint: {
        "line-color": "#ffffff",
        "line-width": 1.5,
        "line-opacity": 0.7,
      },
    });

    // Add high-detail window patterns to buildings when very zoomed in
    map.addLayer({
      id: "building-high-detail-windows",
      source: "composite",
      "source-layer": "building",
      filter: ["all", ["==", "extrude", "true"], [">", ["get", "height"], 40]],
      type: "fill-extrusion",
      minzoom: 18,
      paint: {
        "fill-extrusion-pattern": "building-windows-highrise",
        "fill-extrusion-height": ["*", ["get", "height"], 0.999],
        "fill-extrusion-base": ["get", "min_height"],
        "fill-extrusion-opacity": 0.8,
      },
    });
  };

  const createBuildingWindowPatterns = (map) => {
    // Regular window pattern
    const regularWindowPattern = {
      width: 12,
      height: 12,
      data: new Uint8Array(12 * 12 * 4),
    };

    // Create a grid pattern for windows
    for (let y = 0; y < regularWindowPattern.height; y++) {
      for (let x = 0; x < regularWindowPattern.width; x++) {
        const idx = (y * regularWindowPattern.width + x) * 4;
        const isWindow = x % 3 == 1 && y % 3 == 1;

        regularWindowPattern.data[idx] = 255; // R
        regularWindowPattern.data[idx + 1] = 255; // G
        regularWindowPattern.data[idx + 2] = 255; // B
        regularWindowPattern.data[idx + 3] = isWindow ? 200 : 50; // Alpha
      }
    }

    // Add the window pattern to the map
    if (!map.hasImage("building-windows")) {
      map.addImage("building-windows", regularWindowPattern);
    }

    // Create high-rise window pattern (more dense)
    const highRiseWindowPattern = {
      width: 16,
      height: 16,
      data: new Uint8Array(16 * 16 * 4),
    };

    // Create a denser grid pattern for high-rise windows
    for (let y = 0; y < highRiseWindowPattern.height; y++) {
      for (let x = 0; x < highRiseWindowPattern.width; x++) {
        const idx = (y * highRiseWindowPattern.width + x) * 4;
        const isWindow = x % 2 == 0 && y % 2 == 0;

        highRiseWindowPattern.data[idx] = 255; // R
        highRiseWindowPattern.data[idx + 1] = 255; // G
        highRiseWindowPattern.data[idx + 2] = 255; // B
        highRiseWindowPattern.data[idx + 3] = isWindow ? 200 : 30; // Alpha
      }
    }

    // Add the high-rise window pattern to the map
    if (!map.hasImage("building-windows-highrise")) {
      map.addImage("building-windows-highrise", highRiseWindowPattern);
    }
  };

  // Add water features with enhanced professional blue color
  const enhanceWaterFeatures = (map) => {
    // Modern professional water color
    try {
      if (map.getLayer("water")) {
        map.setPaintProperty("water", "fill-color", "#73b9ed");
        map.setPaintProperty("water", "fill-opacity", 0.95);
      }

      // Add a subtle reflection effect to water
      map.addLayer(
        {
          id: "water-reflection",
          type: "fill",
          source: "composite",
          "source-layer": "water",
          layout: {},
          paint: {
            "fill-color": "#9dd1f7",
            "fill-opacity": 0.15,
          },
        },
        "waterway-label"
      );
    } catch (e) {
      console.log("Water styling not fully supported with Standard style");
    }
  };

  // Enhance roads and road labels with professional styling
  const enhanceRoadLabels = (map) => {
    // Check if the layer exists before modifying it
    if (map.getLayer("road-label")) {
      map.setLayoutProperty("road-label", "visibility", "visible");
      map.setLayoutProperty("road-label", "text-size", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, 9,
        16, 13,
        20, 20,
      ]);
    }

    if (map.getLayer("road-major-label")) {
      map.setPaintProperty("road-major-label", "text-color", "#2c3e50");
      map.setPaintProperty(
        "road-major-label",
        "text-halo-color",
        "rgba(255, 255, 255, 1.0)"
      );
      map.setPaintProperty("road-major-label", "text-halo-width", 3);
      map.setPaintProperty("road-major-label", "text-halo-blur", 1);
    }

    // Modern professional road colors matching Google Maps/Apple Maps style
    if (map.getLayer("road")) {
      map.setPaintProperty("road", "line-color", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, "#ffffff",
        16, "#ffffff",
        20, "#fafafa"
      ]);
    }
    if (map.getLayer("road-secondary-tertiary")) {
      map.setPaintProperty("road-secondary-tertiary", "line-color", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, "#fefefe",
        16, "#fcfcfc",
        20, "#f8f8f8"
      ]);
    }
    if (map.getLayer("road-primary")) {
      map.setPaintProperty("road-primary", "line-color", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, "#ffe89e",
        16, "#ffd76f",
        20, "#ffc940"
      ]);
    }
    if (map.getLayer("road-motorway-trunk")) {
      map.setPaintProperty("road-motorway-trunk", "line-color", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, "#ff8c42",
        16, "#ff7f2e",
        20, "#ff6f1a"
      ]);
    }

    // Enhanced road visibility with smooth scaling and borders
    if (map.getLayer("road")) {
      map.setPaintProperty("road", "line-width", [
        "interpolate",
        ["exponential", 1.6],
        ["zoom"],
        12, 1.2,
        16, 3,
        20, 6,
      ]);
      // Add subtle road border for depth
      map.setPaintProperty("road", "line-opacity", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, 0.9,
        16, 0.95,
        20, 1.0,
      ]);
    }
    if (map.getLayer("road-primary")) {
      map.setPaintProperty("road-primary", "line-width", [
        "interpolate",
        ["exponential", 1.6],
        ["zoom"],
        12, 2,
        16, 4.5,
        20, 9,
      ]);
    }
    if (map.getLayer("road-motorway-trunk")) {
      map.setPaintProperty("road-motorway-trunk", "line-width", [
        "interpolate",
        ["exponential", 1.6],
        ["zoom"],
        12, 3,
        16, 6,
        20, 12,
      ]);
    }
  };

  // Add trees and vegetation for realism
  const addTreesAndVegetation = (map) => {
    // Add parks and green spaces with 3D trees
    if (map.getLayer("landuse")) {
      map.setPaintProperty("landuse", "fill-color", [
        "match",
        ["get", "class"],
        "park", "#8fbc8f",
        "wood", "#6b8e23",
        "grass", "#9acd32",
        "garden", "#90ee90",
        "#e5e5e5"
      ]);
      map.setPaintProperty("landuse", "fill-opacity", 0.7);
    }

    // Add 3D tree representations for parks
    map.addLayer({
      id: "park-trees-3d",
      type: "fill-extrusion",
      source: "composite",
      "source-layer": "landuse",
      filter: ["in", "class", "park", "wood", "nature_reserve"],
      minzoom: 14,
      paint: {
        "fill-extrusion-color": [
          "interpolate",
          ["linear"],
          ["zoom"],
          14, "#5a7a3c",
          18, "#4a6a2c"
        ],
        "fill-extrusion-height": [
          "interpolate",
          ["linear"],
          ["zoom"],
          14, 3,
          16, 8,
          18, 12
        ],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": 0.6,
        "fill-extrusion-vertical-gradient": true,
      },
    });
  };

  // Add elevated structures like bridges and overpasses
  const addElevatedStructures = (map) => {
    // Enhanced bridge rendering
    if (map.getLayer("bridge")) {
      map.setPaintProperty("bridge", "line-color", "#556b7d");
      map.setPaintProperty("bridge", "line-width", [
        "interpolate",
        ["linear"],
        ["zoom"],
        12, 2,
        16, 5,
        20, 10
      ]);
    }

    // Add 3D bridge structures
    map.addLayer({
      id: "bridge-3d-structure",
      type: "fill-extrusion",
      source: "composite",
      "source-layer": "road",
      filter: ["==", ["get", "structure"], "bridge"],
      minzoom: 14,
      paint: {
        "fill-extrusion-color": "#6b7d8f",
        "fill-extrusion-height": [
          "interpolate",
          ["linear"],
          ["zoom"],
          14, 8,
          16, 12,
          18, 15
        ],
        "fill-extrusion-base": [
          "interpolate",
          ["linear"],
          ["zoom"],
          14, 5,
          16, 8,
          18, 10
        ],
        "fill-extrusion-opacity": 0.8,
        "fill-extrusion-vertical-gradient": true,
      },
    });

    // Add bridge support pillars
    map.addLayer({
      id: "bridge-pillars",
      type: "fill-extrusion",
      source: "composite",
      "source-layer": "road",
      filter: ["==", ["get", "structure"], "bridge"],
      minzoom: 16,
      paint: {
        "fill-extrusion-color": "#4a5a6a",
        "fill-extrusion-height": [
          "interpolate",
          ["linear"],
          ["zoom"],
          16, 8,
          18, 12
        ],
        "fill-extrusion-base": 0,
        "fill-extrusion-opacity": 0.9,
      },
    });
  };

  // Add dynamic lighting effects based on time simulation
  const addDynamicLighting = (map) => {
    // Simulate different times of day (you can make this dynamic)
    const timeOfDay = "day"; // Options: "dawn", "day", "dusk", "night"

    // Set the light preset and adjust colors for Standard style
    switch (timeOfDay) {
      case "dawn":
        map.setConfigProperty("lightPreset", "dawn");
        // Warmer colors for dawn
        map.setConfigProperty("basemap", "colorWater", "#a8c7e0");
        map.setConfigProperty("basemap", "colorGreenspace", "#8fac7e");
        map.setConfigProperty("basemap", "colorRoads", "#f5f5f5");
        map.setConfigProperty("basemap", "colorMotorways", "#ffb074");
        break;
      case "day":
        map.setConfigProperty("lightPreset", "day");
        // Bright vibrant colors for day (professional modern style)
        map.setConfigProperty("basemap", "colorWater", "#73b9ed");
        map.setConfigProperty("basemap", "colorGreenspace", "#9dc183");
        map.setConfigProperty("basemap", "colorRoads", "#ffffff");
        map.setConfigProperty("basemap", "colorMotorways", "#ff8c42");
        break;
      case "dusk":
        map.setConfigProperty("lightPreset", "dusk");
        // Warm orange tones for dusk
        map.setConfigProperty("basemap", "colorWater", "#6a9fc4");
        map.setConfigProperty("basemap", "colorGreenspace", "#7a9470");
        map.setConfigProperty("basemap", "colorRoads", "#e8e8e8");
        map.setConfigProperty("basemap", "colorMotorways", "#ff9959");
        break;
      case "night":
        map.setConfigProperty("lightPreset", "night");
        // Dark muted colors for night
        map.setConfigProperty("basemap", "colorWater", "#3d5a73");
        map.setConfigProperty("basemap", "colorGreenspace", "#3a4f3a");
        map.setConfigProperty("basemap", "colorRoads", "#4a4a4a");
        map.setConfigProperty("basemap", "colorMotorways", "#cc6633");
        break;
      default:
        map.setConfigProperty("lightPreset", "day");
    }

    // Add custom lighting effects for night/dusk
    if (timeOfDay === "night" || timeOfDay === "dusk") {
      // Adjust label colors for better visibility at night
      map.setConfigProperty("basemap", "colorPlaceLabels", "#f0f0f0");
      map.setConfigProperty("basemap", "colorRoadLabels", "#e0e0e0");
      map.setConfigProperty("basemap", "colorPointOfInterestLabels", "#d0d0d0");

      // Enhance fog for night atmosphere
      map.setFog({
        range: [0.5, 8],
        color: "rgba(30, 40, 60, 0.6)",
        "horizon-blend": 0.15,
        "high-color": "rgba(40, 50, 70, 0.8)",
        "space-color": "rgba(20, 30, 50, 0.4)",
        "star-intensity": 0.5,
      });

      // Try to add building lights if custom layers are supported
      try {
        map.addLayer({
          id: "building-windows-lit",
          type: "fill-extrusion",
          source: "composite",
          "source-layer": "building",
          filter: ["all", ["==", "extrude", "true"], [">", ["to-number", ["get", "height"]], 20]],
          minzoom: 14,
          paint: {
            "fill-extrusion-color": "#ffe8b3",
            "fill-extrusion-height": ["*", ["to-number", ["get", "height"]], 0.995],
            "fill-extrusion-base": ["to-number", ["get", "min_height"]],
            "fill-extrusion-opacity": 0.8,
            "fill-extrusion-vertical-gradient": true,
          },
        });
      } catch (e) {
        console.log("Custom building lights not supported with Standard style");
      }

      // Add street lights with warm glow
      try {
        map.addLayer({
          id: "street-lights",
          type: "circle",
          source: "composite",
          "source-layer": "road",
          minzoom: 16,
          paint: {
            "circle-radius": [
              "interpolate",
              ["linear"],
              ["zoom"],
              16, 2.5,
              20, 7
            ],
            "circle-color": "#ffe8cc",
            "circle-opacity": 0.9,
            "circle-blur": 0.8,
          },
        });
      } catch (e) {
        console.log("Street lights not supported with Standard style");
      }
    }
  };

  // Toggle between standard and satellite map styles
  const toggleMapStyle = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const newStyle = !isSatelliteView
      ? "mapbox://styles/mapbox/standard-satellite"
      : "mapbox://styles/mapbox/standard";

    setIsSatelliteView(!isSatelliteView);

    // Store current center and zoom
    const currentCenter = map.getCenter();
    const currentZoom = map.getZoom();
    const currentPitch = map.getPitch();
    const currentBearing = map.getBearing();

    map.setStyle(newStyle);

    // Reload stakeholders and startups after style loads
    map.once('style.load', () => {
      // Restore camera position
      map.jumpTo({
        center: currentCenter,
        zoom: currentZoom,
        pitch: currentPitch,
        bearing: currentBearing
      });

      // Reload markers
      console.log("Style changed, reloading stakeholders, startups, and connections...");
      loadStakeholders(map);
      loadStartupMarkers(map);

      // Reload connections if they were visible
      if (showConnections && stakeholderConnections.length > 0) {
        renderConnectionLines(map, stakeholderConnections);
      }
    });
  };

  // Toggle between 3D and 2D view
  const toggle3DView = () => {
    const map = mapInstanceRef.current;
    setIs3DActive(!is3DActive);

    if (!is3DActive) {
      // Enable 3D with dramatic perspective
      map.easeTo({
        pitch: 67.95, // High pitch for dramatic 3D view
        bearing: 56.76, // Angled bearing for better perspective
        duration: 1000,
      });
    } else {
      // Disable 3D - flatten view
      map.easeTo({
        pitch: 0,
        bearing: 0,
        duration: 1000,
      });
    }
  };

  // Toggle search expanded state
  const toggleSearchExpanded = () => {
    setIsSearchExpanded(!isSearchExpanded);
    // Only hide suggestions when collapsing the search
    if (isSearchExpanded) {
      setShowSuggestions(false);
    }
  };

  // Fetch search suggestions from Mapbox
  // Update the fetchSearchSuggestions function
  const fetchSearchSuggestions = useCallback(
    async (query) => {
      if (!query || query.trim().length < 2) {
        setSearchSuggestions([]);
        setShowSuggestions(false);
        return;
      }

      setIsLoading(true);
      try {
        // Mapbox location suggestions
        const mapboxResponse = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
            query
          )}.json?access_token=${mapboxgl.accessToken
          }&country=PH&types=place,locality,district,neighborhood,address,poi&proximity=123.8854,10.3157&limit=3&autocomplete=true&language=en`
        );

        const mapboxData = await mapboxResponse.json();
        let mapboxSuggestions = [];
        if (mapboxData.features) {
          mapboxSuggestions = mapboxData.features.map((feature) => ({
            id: feature.id,
            text: feature.text,
            name: feature.place_name,
            center: feature.center,
            type: "location",
            category: feature.place_type[0],
            context: feature.context,
          }));
        }

        const filteredStartups =
          searchCategory !== "stakeholder"
            ? startupMarkers
              .filter(
                (startup) =>
                  startup.companyName
                    ?.toLowerCase()
                    .includes(query.toLowerCase()) ||
                  startup.locationName
                    ?.toLowerCase()
                    .includes(query.toLowerCase())
              )
              .slice(0, 3)
              .map((startup) => ({
                id: `startup-${startup.id}`,
                text: startup.companyName,
                name: `${startup.companyName} (${startup.locationName || "Unknown location"
                  })`,
                center: [startup.locationLng, startup.locationLat],
                type: "startup",
                data: startup,
              }))
            : [];

        const filteredStakeholdersSug =
          searchCategory !== "startup"
            ? stakeholderMarkers
              .filter(
                (s) =>
                  s.name?.toLowerCase().includes(query.toLowerCase()) ||
                  s.locationName?.toLowerCase().includes(query.toLowerCase())
              )
              .slice(0, 3)
              .map((s) => ({
                id: `stakeholder-${s.id}`,
                text: s.name,
                name: `${s.name} (${s.locationName || "Unknown location"})`,
                center: [
                  parseFloat(s.locationLng),
                  parseFloat(s.locationLat),
                ],
                type: "stakeholder",
                data: s,
              }))
            : [];

        let combinedSuggestions = [];
        if (searchCategory === "all") {
          combinedSuggestions = [
            ...filteredStartups,
            ...filteredStakeholdersSug,
            ...mapboxSuggestions,
          ];
        } else if (searchCategory === "startup") {
          combinedSuggestions = filteredStartups;
        } else if (searchCategory === "stakeholder") {
          combinedSuggestions = filteredStakeholdersSug;
        } else if (searchCategory === "place") {
          combinedSuggestions = mapboxSuggestions;
        }

        setSearchSuggestions(combinedSuggestions);
        setShowSuggestions(combinedSuggestions.length > 0);
      } catch (error) {
        console.error("Error fetching search suggestions:", error);
        setSearchSuggestions([]);
        setShowSuggestions(false);
      } finally {
        setIsLoading(false);
      }
    },
    [searchCategory, startupMarkers, stakeholderMarkers]
  );

  const debouncedFetchSuggestions = useCallback(
    debounce((query) => {
      fetchSearchSuggestions(query);
    }, 300),
    [fetchSearchSuggestions]
  );

  // Handle search input change
  const handleSearchInputChange = (event) => {
    const query = event.target.value;
    setSearchInput(query);

    if (!query || query.trim().length < 2) {
      setShowSuggestions(false);
      setSearchSuggestions([]);
      setIsLoading(false);
      return;
    }

    // Set loading state immediately
    setIsLoading(true);

    // Use debounced function
    debouncedFetchSuggestions(query);
  };

  // Enhanced suggestion click handler
  const handleSuggestionClick = (suggestion) => {
    setSearchInput(suggestion.name);
    setShowSuggestions(false);

    const map = mapInstanceRef.current;
    const [lng, lat] = suggestion.center;

    // Fly to the location
    map.flyTo({
      center: [lng, lat],
      zoom: suggestion.type === "location" ? 13 : 15, // Zoom closer for startups/investors
      pitch: is3DActive ? 55 : 0,
      bearing: is3DActive ? 15 : 0,
      duration: 2000,
    });

    // Save to search history
    saveToSearchHistory(searchInput, suggestion);

    // Add boundary if it's a location
    if (suggestion.type === "location") {
      addBoundaryToMap(map, suggestion.name);
    }

    // Remove existing search marker if any
    if (window.searchMarker) {
      window.searchMarker.remove();
    }

    // Create appropriate marker based on suggestion type
    const el = document.createElement("div");
    el.className = "search-marker";
    el.style.width = "24px";
    el.style.height = "24px";

    if (suggestion.type === "startup") {
      el.style.backgroundColor = "#22c55e"; // Green for startups
      el.style.borderRadius = "50%";
      el.style.border = "2px solid white";
    } else if (suggestion.type === "investor") {
      el.style.backgroundColor = "#3b82f6"; // Blue for investors
      el.style.borderRadius = "50%";
      el.style.border = "2px solid white";
    } else {
      el.style.backgroundColor = "#ef4444"; // Red for locations
      el.style.borderRadius = "50%";
      el.style.border = "2px solid white";
    }

    el.style.boxShadow = "0 0 10px rgba(0, 0, 0, 0.5)";
    el.style.transform = "translate(-50%, -50%)";

    // Add new search marker
    window.searchMarker = new mapboxgl.Marker({
      element: el,
    })
      .setLngLat([lng, lat])
      .addTo(map);

    // Add a popup with appropriate info
    let popupContent = "";

    if (suggestion.type === "startup") {
      popupContent = `
        <div style="color: black; font-family: Arial, sans-serif;">
          <h3 style="margin: 0; color: black; font-weight: bold;">${suggestion.data.companyName
        }</h3>
          <p style="margin: 0; color: black;">${suggestion.data.locationName || "Location not specified"
        }</p>
          ${suggestion.data.industry
          ? `<p style="margin: 0; color: #666; font-size: 12px;">${suggestion.data.industry}</p>`
          : ""
        }
        </div>
      `;
    } else if (suggestion.type === "stakeholder") {
      popupContent = `
        <div style="color: black; font-family: Arial, sans-serif;">
          <h3 style="margin: 0; color: black; font-weight: bold;">${suggestion.data.name
        }</h3>
          <p style="margin: 0; color: black;">${suggestion.data.locationName || "Location not specified"
        }</p>
          ${suggestion.data.email
          ? `<p style="margin: 0; color: #666; font-size: 12px;">${suggestion.data.email}</p>`
          : ""
        }
        </div>
      `;
    } else {
      popupContent = `
        <div style="color: black; font-family: Arial, sans-serif;">
          <h3 style="margin: 0; color: black; font-weight: bold;">${suggestion.text
        }</h3>
          <p style="margin: 0; color: black;">${suggestion.name.replace(
          `${suggestion.text}, `,
          ""
        )}</p>
        </div>
      `;
    }

    if (activePopupRef.current) {
      activePopupRef.current.remove();
      activePopupRef.current = null;
    }
    if (stakeholderPopupRef.current) {
      stakeholderPopupRef.current.remove();
      stakeholderPopupRef.current = null;
    }

    const suggestionPopup = new mapboxgl.Popup({ offset: 25, maxWidth: "none" })
      .setLngLat([lng, lat])
      .setHTML(`<div style="padding: 12px 16px; max-width: min(280px, var(--map-safe-width, 85vw)); box-sizing: border-box; word-break: break-word;">${popupContent}</div>`)
      .addTo(map);
    activePopupRef.current = suggestionPopup;
    requestAnimationFrame(() => constrainPopupsToViewport());
  };

  const saveToSearchHistory = (query, result) => {
    const newHistory = [
      {
        query,
        result: result.name || result.text,
        coordinates: result.center,
        timestamp: new Date().toISOString(),
        type: result.type || "place",
      },
      ...searchHistory.filter(
        (item) => item.query !== query && searchHistory.length < 5
      ),
    ].slice(0, 5);

    setSearchHistory(newHistory);
    localStorage.setItem("mapSearchHistory", JSON.stringify(newHistory));
  };

  useEffect(() => {
    const savedHistory = localStorage.getItem("mapSearchHistory");
    if (savedHistory) {
      try {
        setSearchHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Error parsing search history:", e);
        localStorage.removeItem("mapSearchHistory");
      }
    }
  }, []);

  const SearchComponent = () => (
    <div
      className={`absolute top-3 left-3 md:top-4 md:left-4 z-30 transition-all duration-300 ease-in-out ${
        isSearchExpanded ? "w-[calc(100%-24px)] sm:w-80 md:w-96 max-w-[calc(100%-24px)]" : "w-11 h-11"
      }`}
    >
      <div className="bg-white rounded-lg shadow-lg overflow-hidden border border-gray-200 transition-shadow duration-300 hover:shadow-xl">
        {isSearchExpanded ? (
          <div className="flex flex-col">
            <div className="flex items-center border-b border-gray-200">
              <div className="flex items-center flex-1 px-4 relative">
                <Search className="h-4 w-4 text-gray-500 flex-shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={handleSearchInputChange}
                  placeholder="Search places, startups, or investors..."
                  className="px-3 py-3 w-full text-sm text-gray-800 search-input focus:outline-none"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      handleSearchSubmit(e);
                    }
                  }}
                />
                {searchInput && (
                  <button
                    onClick={() => setSearchInput("")}
                    className="text-gray-400 hover:text-gray-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="flex items-center pr-2">
                <button
                  onClick={handleSearchSubmit}
                  className="p-2 text-blue-500 hover:text-blue-600 transition-colors duration-200"
                  title="Search"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Search className="h-5 w-5" />
                  )}
                </button>
                <button
                  onClick={toggleSearchExpanded}
                  className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                  title="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Search category filters */}
            <div className="flex border-b border-gray-200 px-2 py-1">
              <button
                onClick={() => setSearchCategory("all")}
                className={`px-3 py-1 text-xs rounded-md ${searchCategory === "all"
                  ? "bg-blue-100 text-blue-700 font-medium"
                  : "text-gray-600 hover:bg-gray-100"
                  }`}
              >
                All
              </button>
              <button
                onClick={() => setSearchCategory("startup")}
                className={`px-3 py-1 text-xs rounded-md ${searchCategory === "startup"
                  ? "bg-green-100 text-green-700 font-medium"
                  : "text-gray-600 hover:bg-gray-100"
                  }`}
              >
                Startups
              </button>
              <button
                onClick={() => setSearchCategory("stakeholder")}
                className={`px-3 py-1 text-xs rounded-md ${searchCategory === "stakeholder"
                  ? "bg-indigo-100 text-indigo-700 font-medium"
                  : "text-gray-600 hover:bg-gray-100"
                  }`}
              >
                Stakeholders
              </button>
              <button
                onClick={() => setSearchCategory("place")}
                className={`px-3 py-1 text-xs rounded-md ${searchCategory === "place"
                  ? "bg-orange-100 text-orange-700 font-medium"
                  : "text-gray-600 hover:bg-gray-100"
                  }`}
              >
                Places
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={toggleSearchExpanded}
            className="w-full h-full p-3 flex items-center justify-center text-gray-500 hover:text-gray-700 transition-colors duration-200"
            title="Expand search"
          >
            <Search className="h-5 w-5" />
          </button>
        )}

        {/* Search suggestions dropdown */}
        {isSearchExpanded &&
          (showSuggestions || (searchHistory.length > 0 && !searchInput)) && (
            <div
              ref={suggestionsRef}
              className="bg-white border-t border-gray-100 rounded-b-lg shadow-inner max-h-96 overflow-y-auto"
            >
              {isLoading ? (
                <div className="p-4 text-center text-gray-500">
                  <div className="animate-spin inline-block w-4 h-4 border-2 border-gray-300 border-t-blue-500 rounded-full mr-2"></div>
                  Searching...
                </div>
              ) : searchSuggestions.length > 0 ? (
                <div>
                  <div className="px-3 py-2 text-xs font-medium text-gray-500 border-b border-gray-100">
                    Search Results
                  </div>
                  {searchSuggestions.map((suggestion) => (
                    <div
                      key={suggestion.id}
                      className="px-4 py-2 hover:bg-gray-50 cursor-pointer flex items-center gap-2 group border-b border-gray-100 last:border-0"
                      onClick={() => handleSuggestionClick(suggestion)}
                    >
                      {suggestion.type === "startup" ? (
                        <img
                          src="/startup-marker.png"
                          onError={(e) => { e.target.src = "/location.png" }}
                          alt="Startup"
                          style={{
                            width: '15px',
                            height: '15px',
                            objectFit: 'contain',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                            filter: 'drop-shadow(0 1px 2px rgba(10, 102, 194, 0.2))'
                          }}
                        />
                      ) : suggestion.type === "stakeholder" ? (
                        <img
                          src="/stakeholder-icon.png"
                          alt="Stakeholder"
                          style={{
                            width: '12px',
                            height: '12px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '1px solid white',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.15)'
                          }}
                        />
                      ) : (
                        <MapPin className="h-4 w-4 text-red-500" />
                      )}
                      <div>
                        <div className="text-sm font-medium text-gray-700">
                          {suggestion.text}
                        </div>
                        <div className="text-xs text-gray-500">
                          {suggestion.name.replace(`${suggestion.text}, `, "")}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : searchInput.length >= 2 ? (
                <div className="p-4 text-center text-gray-500">
                  No results found
                </div>
              ) : searchHistory.length > 0 && !searchInput ? (
                <div>
                  <div className="px-3 py-2 text-xs font-medium text-gray-500 border-b border-gray-100 flex justify-between items-center">
                    <span>Recent Searches</span>
                    <button
                      onClick={() => {
                        localStorage.removeItem("mapSearchHistory");
                        setSearchHistory([]);
                      }}
                      className="text-xs text-blue-500 hover:text-blue-700"
                    >
                      Clear
                    </button>
                  </div>
                  {searchHistory.map((item, index) => (
                    <div
                      key={index}
                      className="px-4 py-2 hover:bg-gray-50 cursor-pointer flex items-center gap-2 group border-b border-gray-100 last:border-0"
                      onClick={() => {
                        handleSuggestionClick({
                          text: item.result,
                          name: item.result,
                          center: item.coordinates,
                          type: item.type,
                        });
                      }}
                    >
                      <Clock className="h-4 w-4 text-gray-400" />
                      <div>
                        <div className="text-sm text-gray-700">
                          {item.result}
                        </div>
                        <div className="text-xs text-gray-500">
                          {new Date(item.timestamp).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          )}
      </div>
    </div>
  );

  // Add boundary for searched location
  const addBoundaryToMap = async (map, placeName) => {
    try {
      // Remove previous boundary if exists
      if (currentGeojsonBoundary) {
        if (map.getSource("searched-area-boundary")) {
          if (map.getLayer("boundary-layer")) {
            map.removeLayer("boundary-layer");
          }
          if (map.getLayer("boundary-fill")) {
            map.removeLayer("boundary-fill");
          }
          map.removeSource("searched-area-boundary");
        }
      }

      // Query Mapbox Geocoding API for the place data
      const response = await fetch(
        `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
          placeName
        )}.json?access_token=${mapboxgl.accessToken
        }&types=place,locality,district,region,country`
      );

      const data = await response.json();

      if (data.features && data.features.length > 0) {
        const feature = data.features[0];

        if (feature.bbox) {
          // If bbox is available, use it to zoom to the area
          map.fitBounds(
            [
              [feature.bbox[0], feature.bbox[1]],
              [feature.bbox[2], feature.bbox[3]],
            ],
            {
              padding: 50,
              duration: 1000,
            }
          );
        }

        // If the feature has a polygon, use that for the boundary
        if (
          feature.geometry &&
          (feature.geometry.type === "Polygon" ||
            feature.geometry.type === "MultiPolygon")
        ) {
          const geojson = {
            type: "Feature",
            geometry: feature.geometry,
            properties: {},
          };

          setCurrentGeojsonBoundary(geojson);

          // Add source and layers for the boundary
          map.addSource("searched-area-boundary", {
            type: "geojson",
            data: geojson,
          });

          // Add fill layer with transparency
          map.addLayer({
            id: "boundary-fill",
            type: "fill",
            source: "searched-area-boundary",
            layout: {},
            paint: {
              "fill-color": "#4dabf7",
              "fill-opacity": 0.2,
            },
          });

          // Add outline layer
          map.addLayer({
            id: "boundary-layer",
            type: "line",
            source: "searched-area-boundary",
            layout: {},
            paint: {
              "line-color": "#4dabf7",
              "line-width": 3,
              "line-dasharray": [2, 1],
            },
          });
        } else {
          // For point features, create a circular boundary
          if (feature.center) {
            const [lng, lat] = feature.center;

            // Create a circular polygon using turf.js if available or approximate with a simpler approach
            // Here using a simpler approximation
            const radius = 0.05; // Roughly 5km in degrees
            const points = 64;
            const polygon = { type: "Polygon", coordinates: [[]] };

            for (let i = 0; i < points; i++) {
              const angle = (i / points) * (2 * Math.PI);
              const lat_offset = Math.sin(angle) * radius;
              const lng_offset = Math.cos(angle) * radius;
              polygon.coordinates[0].push([lng + lng_offset, lat + lat_offset]);
            }
            // Close the polygon
            polygon.coordinates[0].push(polygon.coordinates[0][0]);

            const geojson = {
              type: "Feature",
              geometry: polygon,
              properties: {},
            };

            setCurrentGeojsonBoundary(geojson);

            // Add source and layers for the circular boundary
            map.addSource("searched-area-boundary", {
              type: "geojson",
              data: geojson,
            });

            // Add fill layer with transparency
            map.addLayer({
              id: "boundary-fill",
              type: "fill",
              source: "searched-area-boundary",
              layout: {},
              paint: {
                "fill-color": "#4dabf7",
                "fill-opacity": 0.2,
              },
            });

            // Add outline layer
            map.addLayer({
              id: "boundary-layer",
              type: "line",
              source: "searched-area-boundary",
              layout: {},
              paint: {
                "line-color": "#4dabf7",
                "line-width": 3,
                "line-dasharray": [2, 1],
              },
            });
          }
        }
      }
    } catch (error) {
      console.error("Error adding boundary:", error);
    }
  };

  // Handle search submit
  const handleSearchSubmit = (event) => {
    event.preventDefault();

    // Clear any pending search timeouts
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    const query = searchInput.trim();
    if (!query || query.length < 3) {
      setShowSuggestions(false);
      return;
    }

    const map = mapInstanceRef.current;

    // Use Mapbox Geocoding API directly
    fetch(
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(
        query
      )}.json?access_token=${mapboxgl.accessToken}`
    )
      .then((response) => response.json())
      .then((data) => {
        if (data.features && data.features.length > 0) {
          const [lng, lat] = data.features[0].center;
          const placeName = data.features[0].place_name;

          // Fly to the location
          map.flyTo({
            center: [lng, lat],
            zoom: 12,
            duration: 2000,
          });

          // Add boundary of the searched place
          addBoundaryToMap(map, query);

          // Create a temporary marker at the searched location
          const el = document.createElement("div");
          el.className = "search-marker";
          el.style.width = "20px";
          el.style.height = "20px";
          el.style.backgroundColor = "#ff4136";
          el.style.borderRadius = "50%";
          el.style.boxShadow = "0 0 10px rgba(255, 65, 54, 0.7)";
          el.style.transform = "translate(-50%, -50%)";

          // Remove existing search marker if any
          if (window.searchMarker) {
            window.searchMarker.remove();
          }

          // Add new search marker
          window.searchMarker = new mapboxgl.Marker({
            element: el,
          })
            .setLngLat([lng, lat])
            .addTo(map);

          // Add a popup with place info
          if (activePopupRef.current) {
            activePopupRef.current.remove();
            activePopupRef.current = null;
          }
          const placePopup = new mapboxgl.Popup({ offset: 25, maxWidth: "none" })
            .setLngLat([lng, lat])
            .setHTML(
              `<div style="color: #111827; font-weight: 600; padding: 10px 14px; max-width: min(260px, var(--map-safe-width, 85vw)); word-break: break-word;">${placeName}</div>`
            )
            .addTo(map);
          activePopupRef.current = placePopup;
          requestAnimationFrame(() => constrainPopupsToViewport());
        }
      })
      .catch((error) => {
        console.error("Error searching for location:", error);
      });

    // Close expanded search and suggestions after submission
    setShowSuggestions(false);
    setIsLoading(false);
  };

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target) &&
        !event.target.classList.contains("search-input")
      ) {
        setShowSuggestions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    console.log("Initializing map and stakeholder display...");

    // Add global CSS for stakeholder markers to ensure they're always visible with professional styling
    if (!document.getElementById('stakeholder-marker-global-styles')) {
      const style = document.createElement('style');
      style.id = 'stakeholder-marker-global-styles';
      style.innerHTML = `
        .stakeholder-marker {
          z-index: 1000 !important;
          visibility: visible !important;
          opacity: 1 !important;
          pointer-events: all !important;
          /* Let Mapbox manage transforms; no translate here */
          transform-origin: center;
          will-change: transform;
          transition: all 0.3s cubic-bezier(0.34, 1.2, 0.64, 1);
        }
        
        .stakeholder-marker img {
          filter: drop-shadow(0px 1px 1px rgba(0, 0, 0, 0.1));
          transition: all 0.2s cubic-bezier(0.25, 0.8, 0.25, 1);
          backface-visibility: hidden;
          border-radius: 50%;
          width: 14px; /* Much smaller, more professional size */
          height: 14px; /* Much smaller, more professional size */
          object-fit: cover;
        }
        
        /* Fallback for when image doesn't load */
        .stakeholder-marker:empty {
          background-color: #8B5CF6 !important; /* Violet fallback color */
          position: relative !important;
        }
        
        .stakeholder-marker:empty:after {
          content: "";
          position: absolute;
          width: 60%;
          height: 60%;
          background-color: rgba(255,255,255,0.3);
          border-radius: 50%;
          top: 20%;
          left: 20%;
        }
        
        .stakeholder-marker:hover {
          z-index: 1010 !important;
          transform: scale(1.02); /* Minimal scale for professional look */
        }
        
        .stakeholder-marker:hover img {
          filter: drop-shadow(0px 1px 2px rgba(0, 0, 0, 0.15));
          transition: all 0.2s ease-out;
          border: 0.5px solid rgba(255, 255, 255, 0.6); /* Very subtle border highlight */
        }
        
        .stakeholder-marker:active img {
          transform: scale(0.98);
          filter: drop-shadow(0px 1px 3px rgba(0, 0, 0, 0.2));
        }
        
        .mapboxgl-popup.stakeholder-popup {
          z-index: 1001 !important;
        }
        
        .mapboxgl-popup.stakeholder-popup .mapboxgl-popup-content {
          box-shadow: 0 4px 20px rgba(0,0,0,0.15), 0 2px 8px rgba(0,0,0,0.1) !important;
          border: 1px solid rgba(0,0,0,0.05) !important;
          border-radius: 12px !important;
          padding: 16px !important;
          max-width: 320px !important;
          color: #1F2937;
          font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        }
        
        .mapboxgl-popup-content h3 {
          margin-top: 0;
          margin-bottom: 8px;
          font-weight: 600;
          font-size: 16px;
          line-height: 1.4;
        }
        
        .mapboxgl-popup-close-button {
          font-size: 18px;
          padding: 6px 10px;
          color: #6B7280;
          right: 2px;
          top: 2px;
          transition: all 0.2s ease;
        }
        
        .mapboxgl-popup-close-button:hover {
          color: #1F2937;
          background: rgba(243, 244, 246, 0.7);
          border-radius: 50%;
        }
        
        .mapboxgl-popup-anchor-bottom .mapboxgl-popup-tip {
          border-top-color: white !important;
          filter: drop-shadow(0 3px 2px rgba(0,0,0,0.1));
        }
        
        .mapboxgl-popup-anchor-top .mapboxgl-popup-tip {
          border-bottom-color: white !important;
          filter: drop-shadow(0 -3px 2px rgba(0,0,0,0.1));
        }
      `;
      document.head.appendChild(style);
    }

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: "mapbox://styles/mapbox/standard",
      config: {
        basemap: {
          colorModePointOfInterestLabels: "single",

          // Feature Visibility - Professional settings
          showPedestrianRoads: true,
          showPlaceLabels: true,
          showPointOfInterestLabels: true,
          showRoadLabels: true,
          showTransitLabels: false, // Hide transit for cleaner look
          show3dObjects: true, // Enable 3D objects like trees, signs
          showLandmarkIcons: true, // Show landmark building icons
          showLandmarkIconLabels: true, // Show landmark labels

          // Color Customization - Professional color scheme
          colorAdminBoundaries: "#c0c4cc", // Subtle admin boundaries
          colorGreenspace: "#9dc183", // Fresh, vibrant green for parks
          colorWater: "#73b9ed", // Professional blue water (matches modern map styles)
          colorPlaceLabels: "#1a1a1a", // Deep black for maximum readability
          colorRoadLabels: "#3d3d3d", // Dark gray for professional look
          colorPointOfInterestLabels: "#5a5a5a", // Medium gray for POI labels
          colorMotorways: "#ff8c42", // Orange for highways (professional standard)
          colorTrunks: "#ffa75d", // Lighter orange for trunk roads
          colorRoads: "#ffffff", // Pure white for regular roads (modern style)
        },
        lightPreset: "day", // Options: dawn, day, dusk, night
        theme: "default",
      },
      center: [123.8907, 10.3166], // Cebu City Innovation Hub
      zoom: 14.8, // Smooth balanced initial overview
      pitch: 48, // Natural 3D isometric perspective
      bearing: 25, // Angled bearing for better depth
      antialias: true, // Smoother edges for 3D buildings
      maxPitch: 85, // Allow steeper pitch
      projection: "globe", // Globe projection for better 3D effect
    });

    // Configure smooth wheel zoom interaction
    map.scrollZoom.setWheelZoomRate(1 / 450);

    // Navigation controls with rotation
    const navControl = new mapboxgl.NavigationControl({
      visualizePitch: true,
      showCompass: true,
    });
    map.addControl(navControl, "bottom-right");

    // Full screen control
    map.addControl(new mapboxgl.FullscreenControl(), "bottom-right");

    // Enable 3D navigation
    map.dragRotate.enable();
    map.touchZoomRotate.enableRotation();
    mapInstanceRef.current = map;
    map.resize();

    // Dynamically recalculate popup viewport constraints on pan, zoom, pitch, rotate, and resize (FR-2.5)
    const handleMapViewportUpdate = () => {
      requestAnimationFrame(() => constrainPopupsToViewport());
    };
    map.on("move", handleMapViewportUpdate);
    map.on("zoom", handleMapViewportUpdate);
    map.on("pitch", handleMapViewportUpdate);
    map.on("rotate", handleMapViewportUpdate);
    map.on("resize", handleMapViewportUpdate);

    map.on("error", (e) => {
      const errorMsg = e?.error?.message || e?.message || "";
      const status = e?.error?.status || e?.status;
      if (status === 401 || errorMsg.includes("401") || errorMsg.toLowerCase().includes("unauthorized") || errorMsg.toLowerCase().includes("invalid token")) {
        setMapboxTokenMissing(true);
      }
    });

    // Ensure stakeholder icon is preloaded before map load completes
    if (!stakeholderIconRef.current || !stakeholderIconRef.current.complete) {
      console.log("Preloading stakeholder icon during map initialization");
      stakeholderIconRef.current = new Image();
      const iconUrl = `${window.location.origin}/stakeholder-icon.png`;
      stakeholderIconRef.current.src = iconUrl;
      stakeholderIconRef.current.onload = () => console.log("Stakeholder icon loaded during map init");
      stakeholderIconRef.current.onerror = () => {
        console.error("Failed to load stakeholder icon during map init, checking icon availability...");

        // Check if the icon is actually accessible via fetch
        fetch(iconUrl)
          .then(response => {
            if (!response.ok) {
              console.error(`Stakeholder icon not accessible: ${response.status} ${response.statusText}`);
            } else {
              console.log("Stakeholder icon is accessible via fetch but failed to load as image");
            }
          })
          .catch(err => {
            console.error("Stakeholder icon fetch error:", err);
          });
      };
    }

    // Add 3D terrain and buildings
    map.on("load", () => {
      console.log("Map loaded, loading markers...");

      // Load stakeholders first to ensure they're displayed
      loadStakeholders(map);

      // The Standard style has built-in 3D buildings and terrain
      // We'll customize the appearance with configuration

      // Advanced Feature Visibility Configuration
      map.setConfigProperty("basemap", "showPedestrianRoads", true);
      map.setConfigProperty("basemap", "showPlaceLabels", true);
      map.setConfigProperty("basemap", "showRoadLabels", true);
      map.setConfigProperty("basemap", "showPointOfInterestLabels", true);
      map.setConfigProperty("basemap", "showTransitLabels", false);
      map.setConfigProperty("basemap", "show3dObjects", true);
      map.setConfigProperty("basemap", "showLandmarkIcons", true);
      map.setConfigProperty("basemap", "showLandmarkIconLabels", true);

      // Professional Color Scheme
      map.setConfigProperty("basemap", "colorAdminBoundaries", "#c0c4cc");
      map.setConfigProperty("basemap", "colorGreenspace", "#9dc183");
      map.setConfigProperty("basemap", "colorWater", "#73b9ed");
      map.setConfigProperty("basemap", "colorPlaceLabels", "#1a1a1a");
      map.setConfigProperty("basemap", "colorRoadLabels", "#3d3d3d");
      map.setConfigProperty("basemap", "colorPointOfInterestLabels", "#5a5a5a");
      map.setConfigProperty("basemap", "colorMotorways", "#ff8c42");
      map.setConfigProperty("basemap", "colorTrunks", "#ffa75d");
      map.setConfigProperty("basemap", "colorRoads", "#ffffff");

      // Set lighting preset for professional look
      map.setConfigProperty("lightPreset", "day");

      // Enable enhanced fog for depth perception (Standard style supports fog natively)
      map.setFog({
        range: [0.5, 12],
        color: [
          "interpolate",
          ["linear"],
          ["zoom"],
          10, "rgba(220, 230, 245, 0.4)",
          15, "rgba(235, 240, 248, 0.5)",
        ],
        "horizon-blend": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10, 0.08,
          15, 0.12,
        ],
        "high-color": "rgba(245, 248, 252, 0.9)",
        "space-color": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10, "rgba(200, 220, 240, 0.2)",
          15, "rgba(210, 228, 245, 0.3)",
        ],
        "star-intensity": [
          "interpolate",
          ["linear"],
          ["zoom"],
          10, 0.1,
          15, 0.2,
        ],
      });

      // Add custom layers on top of Standard style
      // Add trees and vegetation
      addTreesAndVegetation(map);

      // Add extra building details when zoomed in
      addBuildingDetails(map);

      // Add building labels when available
      addBuildingLabels(map);

      // Enhance water features
      enhanceWaterFeatures(map);

      // Enhance road labels
      enhanceRoadLabels(map);

      // Add elevated structures (bridges, overpasses)
      addElevatedStructures(map);

      // Add dynamic lighting effects
      addDynamicLighting(map);

      // Load markers after 3D is set up
      loadStartupMarkers(map);
      // loadInvestorMarkers(map); // removed

      // Ensure data refresh shortly after load
      setTimeout(() => {
        loadStakeholders(map);
        setMapLoading(false);
      }, 500);

      // Load stakeholder connections (associations) - with longer delay to ensure markers are ready
      setTimeout(() => {
        loadStakeholderConnections(map);
      }, 1500);
    });

    return () => {
      map.remove();
      if (mapInstanceRef) {
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Add this function to load stakeholder connections
  const loadStakeholderConnections = async (map) => {
    try {
      setIsLoading(true);
      const response = await fetch(
        `${getBackendUrl()}/startup-stakeholders`,
        { credentials: "include" }
      );

      if (!response.ok) {
        console.error(
          "Failed to fetch stakeholder connections:",
          response.status
        );
        return [];
      }

      const connections = await response.json();
      console.log("Loaded stakeholder connections:", connections.length);
      setStakeholderConnections(connections);

      // Render connection lines immediately (they're shown by default)
      setTimeout(() => {
        if (showConnections) {
          console.log("Rendering connection lines on map load");
          renderConnectionLines(map, connections);
        }
      }, 1000); // Increased delay to ensure markers are loaded first

      return connections;
    } catch (error) {
      console.error("Failed to load stakeholder connections:", error);
      return [];
    } finally {
      setIsLoading(false);
    }
  };

  // Only draw lines when connected on both sides (treat connected === true as mutual)
  const renderConnectionLines = (map, connections) => {
    console.log("Rendering connections:", connections.length);

    // Cleanup previous
    if (window.connectionLinesArray) {
      window.connectionLinesArray.forEach((lineId) => {
        try {
          if (map.getLayer(lineId)) map.removeLayer(lineId);
          if (map.getLayer(`${lineId}-glow`)) map.removeLayer(`${lineId}-glow`);
          if (map.getLayer(`${lineId}-shadow`))
            map.removeLayer(`${lineId}-shadow`);
          if (map.getSource(lineId)) map.removeSource(lineId);
          if (map.getSource(`${lineId}-shadow`))
            map.removeSource(`${lineId}-shadow`);
        } catch { }
      });
    }
    window.connectionLinesArray = [];

    // Optional: dedupe by startup-stakeholder pair
    const seen = new Set();

    connections.forEach((connection, index) => {
      try {
        // Require connected === true (mutual/accepted)
        if (!connection?.connected) return;

        const startup = connection.startup;
        const stakeholder = connection.stakeholder;

        if (
          !startup ||
          !stakeholder ||
          typeof startup.locationLat !== "number" ||
          typeof startup.locationLng !== "number" ||
          typeof stakeholder.locationLat !== "number" ||
          typeof stakeholder.locationLng !== "number"
        ) {
          return;
        }

        const key = `${startup.id}-${stakeholder.id}`;
        if (seen.has(key)) return;
        seen.add(key);

        // Parse coordinates carefully
        const startLat = parseFloat(startup.locationLat);
        const startLng = parseFloat(startup.locationLng);
        const endLat = parseFloat(stakeholder.locationLat);
        const endLng = parseFloat(stakeholder.locationLng);

        if (
          isNaN(startLat) ||
          isNaN(startLng) ||
          isNaN(endLat) ||
          isNaN(endLng)
        ) {
          return;
        }

        const sourceId = `connection-line-${startup.id}-${stakeholder.id}-${index}`;
        window.connectionLinesArray.push(sourceId);

        const lineColor = "#FF7F00";

        const distance = Math.sqrt(
          Math.pow(endLng - startLng, 2) + Math.pow(endLat - startLat, 2)
        );

        const maxHeight = Math.min(distance * 0.5, 0.1);
        const numLayers = 12;
        const layerPoints = [];

        for (let layer = 0; layer < numLayers; layer++) {
          const heightFactor = layer / (numLayers - 1);
          const points = [];
          const steps = 40;
          for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const heightMultiplier = 4 * t * (1 - t);
            const currentHeight = maxHeight * heightMultiplier * heightFactor;
            const lng = startLng + (endLng - startLng) * t;
            const lat = startLat + (endLat - startLat) * t;
            points.push([lng, lat]);
          }
          layerPoints.push(points);
        }

        map.addSource(`${sourceId}-shadow`, {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: layerPoints[0] },
          },
        });

        map.addLayer({
          id: `${sourceId}-shadow`,
          type: "line",
          source: `${sourceId}-shadow`,
          layout: {
            visibility: showConnections ? "visible" : "none",
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#000000",
            "line-width": 4,
            "line-opacity": 0.2,
            "line-blur": 3
          },
        });

        for (let layer = 1; layer < numLayers; layer++) {
          const layerId = `${sourceId}-layer-${layer}`;
          const opacity = 0.3 + (layer / numLayers) * 0.7;
          const lineWidth = 1.5 + (layer / numLayers) * 2.5;
          const vertOffset = 0; // no viewport offset to keep endpoints aligned

          map.addSource(layerId, {
            type: "geojson",
            data: {
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: layerPoints[layer] },
            },
          });

          map.addLayer({
            id: layerId,
            type: "line",
            source: layerId,
            layout: {
              visibility: showConnections ? "visible" : "none",
              "line-join": "round",
              "line-cap": "round",
              "line-sort-key": 1000 + layer,
            },
            paint: {
              "line-color": lineColor,
              "line-width": lineWidth,
              "line-opacity": opacity,
              "line-translate": [0, 0],
              "line-translate-anchor": "map",
            },
          });

          window.connectionLinesArray.push(layerId);
        }

        map.addSource(sourceId, {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: {
              type: "LineString",
              coordinates: layerPoints[numLayers - 1],
            },
          },
        });

        map.addLayer({
          id: `${sourceId}-glow`,
          type: "line",
          source: sourceId,
          layout: {
            visibility: showConnections ? "visible" : "none",
            "line-join": "round",
            "line-cap": "round",
            "line-sort-key": 1500,
          },
          paint: {
            "line-color": lineColor,
            "line-width": 8,
            "line-opacity": 0.5,
            "line-blur": 4,
            "line-translate-anchor": "map",
          },
        });

        map.addLayer({
          id: sourceId,
          type: "line",
          source: sourceId,
          layout: {
            visibility: showConnections ? "visible" : "none",
            "line-join": "round",
            "line-cap": "round",
            "line-sort-key": 2000,
          },
          paint: {
            "line-color": lineColor,
            "line-width": 3,
            "line-opacity": 1.0,
            "line-translate-anchor": "map",
            "line-dasharray": [2, 1],
          },
        });
      } catch (error) {
        console.error("Error creating connection line:", error);
      }
    });
  };

  // Filter map layers based on the active actor type, industry, and legend TRL filter
  useEffect(() => {
    const map = mapInstanceRef?.current;
    if (!map) return;

    const applyFiltersToMap = () => {
      try {
        const layerId = "startups-layer";
        const coreLayerId = "startups-unclustered-core";
        const conditions = [];

        if (isBrowseDirectoryOpen) {
          if (activeActorType && activeActorType !== "All") {
            conditions.push(["==", ["get", "role"], activeActorType]);
          }
          if (activeIndustry && activeIndustry !== "All" && activeIndustry !== "") {
            conditions.push(["==", ["get", "industry"], activeIndustry]);
          }
        }

        // TRL filter from map legend
        const isTrlLegendFilterActive = trlFilter !== "ALL";
        const isEngagementLegendFilterActive = heatmapMode === "ENGAGEMENT" && engagementFilter !== "ALL";
        const isLegendFilterActive = isTrlLegendFilterActive || isEngagementLegendFilterActive;

        if (trlFilter === "HIGH") {
          conditions.push(["==", ["get", "colorClass"], 3]);
        } else if (trlFilter === "MID") {
          conditions.push(["==", ["get", "colorClass"], 2]);
        } else if (trlFilter === "LOW") {
          conditions.push(["==", ["get", "colorClass"], 1]);
        }

        let filterExpr;
        if (isLegendFilterActive) {
          // When legend filter is active: do not show pinpoint icons, only show the colors!
          filterExpr = ["==", "id", ""];
        } else if (isBrowseDirectoryOpen) {
          if (conditions.length > 0) {
            filterExpr = conditions.length === 1 ? conditions[0] : ["all", ...conditions];
          } else {
            // When browse directory is open and "All Industries" (or no specific filter) is selected,
            // display all startups pinned
            filterExpr = null;
          }
        } else if (selectedStartupId) {
          filterExpr = ["==", "id", selectedStartupId];
        } else {
          filterExpr = ["==", "id", ""];
        }

        if (map.getLayer(layerId)) {
          map.setFilter(layerId, filterExpr);
          // Hide pinpoint marker icon whenever a legend filter is active
          if (isLegendFilterActive) {
            try { map.setLayoutProperty(layerId, "visibility", "none"); } catch (e) {}
          } else {
            try { map.setLayoutProperty(layerId, "visibility", "visible"); } catch (e) {}
          }
        }
        if (map.getLayer(coreLayerId)) {
          const coreConditions = [["!", ["has", "point_count"]]];
          if (conditions.length > 0) {
            coreConditions.push(...conditions);
          }
          const coreFilter = coreConditions.length === 1 ? coreConditions[0] : ["all", ...coreConditions];
          map.setFilter(coreLayerId, coreFilter);

          // When TRL legend filter is active, guarantee colors are visible
          if (isTrlLegendFilterActive && heatmapMode === "TRL") {
            try { map.setLayoutProperty(coreLayerId, "visibility", "visible"); } catch (e) {}
          }
        }
      } catch (e) {
        console.warn("Could not apply layer filters yet", e);
      }
    };

    // Apply immediately if style is loaded
    if (map.isStyleLoaded()) {
      applyFiltersToMap();
    } else {
      map.once('styledata', applyFiltersToMap);
    }
  }, [activeActorType, activeIndustry, isBrowseDirectoryOpen, selectedStartupId, trlFilter, engagementFilter, heatmapMode, showHeatmap, mapInstanceRef]);

  // Filter engagement layers based on legend engagement filter
  useEffect(() => {
    const map = mapInstanceRef?.current;
    if (!map) return;

    const applyEngagementFilter = () => {
      try {
        const engagementLayers = [
          "engagement-heatmap-circle",
          "engagement-heatmap-glow",
          "engagement-heatmap-center"
        ];

        let filterExpr = null;
        if (engagementFilter === "RED") {
          filterExpr = [">=", ["get", "engagementScore"], 31];
        } else if (engagementFilter === "ORANGE") {
          filterExpr = ["all", [">=", ["get", "engagementScore"], 21], ["<=", ["get", "engagementScore"], 30]];
        } else if (engagementFilter === "YELLOW") {
          filterExpr = ["all", [">=", ["get", "engagementScore"], 11], ["<=", ["get", "engagementScore"], 20]];
        } else if (engagementFilter === "CYAN") {
          filterExpr = ["all", [">=", ["get", "engagementScore"], 1], ["<=", ["get", "engagementScore"], 10]];
        } else if (engagementFilter === "BLUE") {
          filterExpr = ["==", ["get", "engagementScore"], 0];
        }

        engagementLayers.forEach((layer) => {
          if (map.getLayer(layer)) {
            try {
              if (!filterExpr || engagementFilter === "ALL") {
                // Completely reset the filter so all heatmap circles and glows are visible
                map.setFilter(layer, null);
              } else {
                map.setFilter(layer, filterExpr);
              }

              if (heatmapMode === "ENGAGEMENT" && showHeatmap) {
                map.setLayoutProperty(layer, "visibility", "visible");
              }
            } catch (e) {
              console.warn(`Could not set filter on ${layer}`, e);
            }
          }
        });

        // Immediately force Mapbox to repaint stationary canvas
        try {
          map.triggerRepaint();
        } catch (e) {}
      } catch (err) {
        console.warn("Could not apply engagement filter:", err);
      }
    };

    if (map.isStyleLoaded()) {
      applyEngagementFilter();
    } else {
      map.once("styledata", applyEngagementFilter);
    }
  }, [engagementFilter, heatmapMode, showHeatmap, mapInstanceRef]);

  return (
    <div className="relative w-full h-full overflow-hidden map-container-relative" style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        ref={mapContainerRef}
        className="absolute inset-0 z-0 marker-container"
        style={{ width: "100%", height: "100%" }}
      />
      {mapboxTokenMissing && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 text-center">
          <div className="max-w-md bg-white text-gray-900 rounded-2xl shadow-2xl p-6 border border-gray-200">
            <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Mapbox Access Token Required</h3>
            <p className="text-sm text-gray-600 mb-4 leading-relaxed">
              The 3D map requires a Mapbox Public Access Token. Please add your token into <code className="bg-gray-100 text-blue-600 px-1.5 py-0.5 rounded font-mono text-xs font-semibold">startupspherev2-frontend/.env</code>:
            </p>
            <div className="bg-gray-900 text-emerald-400 font-mono text-xs p-3 rounded-lg text-left mb-4 overflow-x-auto select-all">
              VITE_MAPBOX_TOKEN=pk.eyJ...
            </div>
            <div className="flex flex-col sm:flex-row gap-2 justify-center">
              <a
                href="https://account.mapbox.com/access-tokens/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 transition-colors shadow-sm"
              >
                Get Free Mapbox Token &rarr;
              </a>
              <button
                onClick={() => setMapboxTokenMissing(false)}
                className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}
      <SearchComponent />

      {/* Dynamic Map Loading & Ecosystem Status Banner */}
      <div
        className={`absolute top-3 left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-all duration-300 max-w-[calc(100%-120px)] ${
          isSearchExpanded ? "hidden xl:block" : "block"
        }`}
      >
        <div className={`px-3.5 py-1.5 rounded-full backdrop-blur-md border shadow-md flex items-center gap-2 text-[11px] sm:text-xs font-semibold truncate ${
          mapLoading || isLoading
            ? "bg-slate-900/90 border-blue-500/60 text-white shadow-blue-500/20"
            : "bg-white/95 border-slate-200/90 text-slate-700 shadow-sm"
        }`}>
          {mapLoading || isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 text-blue-400 animate-spin shrink-0" />
              <span className="truncate">Syncing Live Ecosystem & Solid Heatmap...</span>
            </>
          ) : (
            <>
              <span className="relative flex h-2 w-2 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span className="truncate">
                Live Ecosystem: {startupMarkers.length} Startups • {stakeholderMarkers.length} Stakeholders
              </span>
            </>
          )}
        </div>
      </div>

      {/* Map Controls Container & Toggle Button (UR-1: Non-overlapping with bottom-right zoom controls) */}
      <div
        style={{
          bottom: mapBottomOffset,
        }}
        className="absolute left-3 right-14 md:left-1/2 md:right-auto md:-translate-x-1/2 z-30 flex flex-col items-start md:items-center gap-2 max-w-[calc(100%-68px)] md:max-w-[calc(100%-120px)] pointer-events-none"
      >
        {/* Expanded Controls Container */}
        {showControls && (
          <div className="pointer-events-auto bg-white/95 backdrop-blur-md p-2 rounded-2xl shadow-xl border border-gray-200/90 flex flex-wrap items-center justify-center gap-1.5 w-auto max-w-full transition-all duration-200">
            {/* Legend Toggle Button */}
            <button
              onClick={() => {
                setShowLegend((prev) => !prev);
                if (!showHeatmap) setShowHeatmap(true);
              }}
              className={`px-3 py-2 rounded-xl text-xs md:text-sm font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                showLegend
                  ? "bg-blue-50 text-blue-700 border border-blue-200/70 shadow-2xs"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100 border border-transparent"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              Legend
            </button>

            {/* 3D / 2D Toggle Button */}
            <button
              onClick={toggle3DView}
              className={`px-3 py-2 rounded-xl text-xs md:text-sm font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                is3DActive
                  ? "bg-indigo-50 text-indigo-700 border border-indigo-200/70 shadow-2xs"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100 border border-transparent"
              }`}
            >
              {is3DActive ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                  </svg>
                  2D View
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 009-9" />
                  </svg>
                  3D View
                </>
              )}
            </button>

            {/* Quick Reset Camera Presets */}
            <button
              onClick={handleResetMapCamera}
              title="Reset camera to default overview"
              className="px-3 py-2 rounded-xl text-xs md:text-sm font-medium flex items-center gap-1.5 transition-all cursor-pointer bg-gray-50 text-gray-700 hover:bg-gray-100 hover:text-amber-700 border border-transparent"
            >
              <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
              Reset
            </button>

            {/* Heatmap Toggle Button */}
            <button
              onClick={toggleHeatmapVisibility}
              className={`px-3 py-2 rounded-xl text-xs md:text-sm font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                showHeatmap
                  ? "bg-orange-50 text-orange-700 border border-orange-200/70 shadow-2xs"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100 border border-transparent"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-orange-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9" />
              </svg>
              {showHeatmap ? "Solid Heatmap" : "Heatmap"}
            </button>

            {/* Map / Satellite Toggle Button */}
            <button
              onClick={toggleMapStyle}
              className={`px-3 py-2 rounded-xl text-xs md:text-sm font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                isSatelliteView
                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70 shadow-2xs"
                  : "bg-gray-50 text-gray-600 hover:bg-gray-100 border border-transparent"
              }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {isSatelliteView ? "Street View" : "Satellite"}
            </button>
          </div>
        )}

        {/* Master Control Trigger Button */}
        <button
          onClick={() => setShowControls((prev) => !prev)}
          className="pointer-events-auto bg-white/95 backdrop-blur-md px-4 py-2 rounded-full shadow-lg border border-gray-200/90 flex items-center gap-2 text-xs md:text-sm font-semibold text-gray-800 hover:bg-white active:scale-95 transition-all cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
          </svg>
          <span>Map Controls</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className={`h-4 w-4 text-gray-500 transition-transform duration-200 ${showControls ? "rotate-180" : ""}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
          </svg>
        </button>
      </div>

      {/* Creative Compact Heatmap Legend (Top-Right Floating, Non-overlapping) */}
      {showLegend ? (
        <div
          className="absolute top-16 md:top-16 right-3 md:right-4 z-30 w-[min(295px,calc(100%-24px))] max-h-[calc(100%-150px)] overflow-y-auto bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-xl border border-gray-200/90 text-gray-800 transition-all duration-300"
        >
          {/* Header with Mode Segment Control & Minimize Button */}
          <div className="flex items-center justify-between gap-1.5 mb-2 pb-1.5 border-b border-gray-100">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-[11px] font-bold tracking-tight text-gray-800 uppercase whitespace-nowrap">
                Legend
              </span>
              <TooltipInfo type="TRL" size="xs" />
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Toggle TRL vs Engagement */}
              <div className="flex bg-gray-100/90 p-0.5 rounded-lg text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setHeatmapMode("TRL"); }}
                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    heatmapMode === "TRL"
                      ? "bg-white text-indigo-600 shadow-2xs font-bold"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  TRL
                </button>
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setHeatmapMode("ENGAGEMENT"); }}
                  className={`px-2 py-0.5 rounded-md transition-all cursor-pointer ${
                    heatmapMode === "ENGAGEMENT"
                      ? "bg-white text-indigo-600 shadow-2xs font-bold"
                      : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  Engagement
                </button>
              </div>

              {/* Minimize Legend Button */}
              <button
                type="button"
                onClick={() => setShowLegend(false)}
                className="p-1 hover:bg-gray-100 text-gray-400 hover:text-gray-700 rounded-full transition-colors cursor-pointer"
                title="Minimize Legend"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Content: Continuous Visual Gradient Ramp & Interactive TRL Filter Categories */}
          {heatmapMode === "TRL" ? (
            <div className="space-y-2">
              <div
                className="h-2 w-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500 shadow-inner"
                style={{
                  background: "linear-gradient(90deg, #10b981 0%, #fbbf24 50%, #ef4444 100%)",
                }}
              ></div>
              <div className="flex items-center justify-between text-[10px] text-gray-500 font-medium px-0.5 pt-0.5">
                <span className="flex items-center gap-1 font-semibold text-gray-700">
                  <Filter className="w-3 h-3 text-indigo-500" />
                  Filter by TRL:
                </span>
                {trlFilter !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setTrlFilter("ALL")}
                    className="text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer underline text-[10px]"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
              <div className="space-y-1 text-[11px]">
                {/* Red (High): TRL 7-9 */}
                <button
                  type="button"
                  onClick={() => setTrlFilter((prev) => (prev === "HIGH" ? "ALL" : "HIGH"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    trlFilter === "HIGH"
                      ? "bg-red-50 border-red-300 ring-1 ring-red-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for TRL 7-9"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-red-500 shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Red (High):</span>{" "}
                      <span className="text-gray-600">TRL 7-9: Market-ready</span>
                    </div>
                  </div>
                  {trlFilter === "HIGH" && (
                    <span className="text-[9px] font-bold text-red-600 uppercase tracking-wider bg-red-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>

                {/* Yellow (Mid): TRL 4-6 */}
                <button
                  type="button"
                  onClick={() => setTrlFilter((prev) => (prev === "MID" ? "ALL" : "MID"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    trlFilter === "MID"
                      ? "bg-amber-50 border-amber-300 ring-1 ring-amber-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for TRL 4-6"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Yellow (Mid):</span>{" "}
                      <span className="text-gray-600">TRL 4-6: Prototype / Testing</span>
                    </div>
                  </div>
                  {trlFilter === "MID" && (
                    <span className="text-[9px] font-bold text-amber-700 uppercase tracking-wider bg-amber-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>

                {/* Green (Low): TRL 1-3 */}
                <button
                  type="button"
                  onClick={() => setTrlFilter((prev) => (prev === "LOW" ? "ALL" : "LOW"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    trlFilter === "LOW"
                      ? "bg-emerald-50 border-emerald-300 ring-1 ring-emerald-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for TRL 1-3"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Green (Low):</span>{" "}
                      <span className="text-gray-600">TRL 1-3: Research / Concept</span>
                    </div>
                  </div>
                  {trlFilter === "LOW" && (
                    <span className="text-[9px] font-bold text-emerald-700 uppercase tracking-wider bg-emerald-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>
              </div>
              <div className="pt-1 border-t border-gray-100 flex items-center justify-between text-[10px] text-gray-400 font-medium">
                <span>Click tier to filter</span>
                <span>{trlFilter === "ALL" ? "Showing all" : "Filter applied"}</span>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {/* Requirement 5: One solid color per business based on score */}
              <div className="flex h-2 w-full rounded-full overflow-hidden shadow-inner">
                <span className="flex-1 bg-[#2563eb]" title="Blue: Score 0"></span>
                <span className="flex-1 bg-[#06b6d4]" title="Cyan: Score 1–10"></span>
                <span className="flex-1 bg-[#eab308]" title="Yellow: Score 11–20"></span>
                <span className="flex-1 bg-[#f97316]" title="Orange: Score 21–30"></span>
                <span className="flex-1 bg-[#ef4444]" title="Red: Score 31+"></span>
              </div>
              <div className="flex items-center justify-between text-[10px] text-gray-500 font-medium px-0.5 pt-0.5">
                <span className="flex items-center gap-1 font-semibold text-gray-700">
                  <Filter className="w-3 h-3 text-indigo-500" />
                  Filter Engagement:
                </span>
                {engagementFilter !== "ALL" && (
                  <button
                    type="button"
                    onClick={() => setEngagementFilter("ALL")}
                    className="text-indigo-600 hover:text-indigo-800 font-bold cursor-pointer underline text-[10px]"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
              <div className="space-y-1 text-[11px]">
                {/* Red: 31+ */}
                <button
                  type="button"
                  onClick={() => setEngagementFilter((prev) => (prev === "RED" ? "ALL" : "RED"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    engagementFilter === "RED"
                      ? "bg-red-50 border-red-300 ring-1 ring-red-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for Score 31+"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ef4444] shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Red:</span>{" "}
                      <span className="text-gray-600">Score 31 and above</span>
                    </div>
                  </div>
                  {engagementFilter === "RED" && (
                    <span className="text-[9px] font-bold text-red-600 uppercase tracking-wider bg-red-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>

                {/* Orange: 21-30 */}
                <button
                  type="button"
                  onClick={() => setEngagementFilter((prev) => (prev === "ORANGE" ? "ALL" : "ORANGE"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    engagementFilter === "ORANGE"
                      ? "bg-orange-50 border-orange-300 ring-1 ring-orange-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for Score 21–30"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#f97316] shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Orange:</span>{" "}
                      <span className="text-gray-600">Score 21–30</span>
                    </div>
                  </div>
                  {engagementFilter === "ORANGE" && (
                    <span className="text-[9px] font-bold text-orange-600 uppercase tracking-wider bg-orange-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>

                {/* Yellow: 11-20 */}
                <button
                  type="button"
                  onClick={() => setEngagementFilter((prev) => (prev === "YELLOW" ? "ALL" : "YELLOW"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    engagementFilter === "YELLOW"
                      ? "bg-amber-50 border-amber-300 ring-1 ring-amber-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for Score 11–20"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#eab308] shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Yellow:</span>{" "}
                      <span className="text-gray-600">Score 11–20</span>
                    </div>
                  </div>
                  {engagementFilter === "YELLOW" && (
                    <span className="text-[9px] font-bold text-amber-700 uppercase tracking-wider bg-amber-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>

                {/* Cyan: 1-10 */}
                <button
                  type="button"
                  onClick={() => setEngagementFilter((prev) => (prev === "CYAN" ? "ALL" : "CYAN"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    engagementFilter === "CYAN"
                      ? "bg-cyan-50 border-cyan-300 ring-1 ring-cyan-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for Score 1–10"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#06b6d4] shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Cyan:</span>{" "}
                      <span className="text-gray-600">Score 1–10</span>
                    </div>
                  </div>
                  {engagementFilter === "CYAN" && (
                    <span className="text-[9px] font-bold text-cyan-700 uppercase tracking-wider bg-cyan-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>

                {/* Blue: 0 */}
                <button
                  type="button"
                  onClick={() => setEngagementFilter((prev) => (prev === "BLUE" ? "ALL" : "BLUE"))}
                  className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all text-left cursor-pointer border ${
                    engagementFilter === "BLUE"
                      ? "bg-blue-50 border-blue-300 ring-1 ring-blue-400 shadow-xs"
                      : "hover:bg-gray-50 border-gray-100"
                  }`}
                  title="Click to toggle filter for Score 0"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#2563eb] shrink-0"></span>
                    <div>
                      <span className="font-bold text-gray-900">Blue:</span>{" "}
                      <span className="text-gray-600">Score 0</span>
                    </div>
                  </div>
                  {engagementFilter === "BLUE" && (
                    <span className="text-[9px] font-bold text-blue-700 uppercase tracking-wider bg-blue-100 px-1.5 py-0.5 rounded">
                      Active
                    </span>
                  )}
                </button>
              </div>
              <div className="pt-1.5 border-t border-gray-100 flex items-center justify-between text-[10px] text-gray-400 font-medium">
                <span>Click tier to filter</span>
                <span>{engagementFilter === "ALL" ? "Showing all" : "Filter applied"}</span>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Floating Quick Toggle Button when Legend is minimized */
        <button
          onClick={() => setShowLegend(true)}
          className="absolute top-16 md:top-16 right-3 md:right-4 z-30 bg-white/95 backdrop-blur-md px-3 py-1.5 rounded-full shadow-lg border border-gray-200/90 text-xs font-semibold text-gray-700 hover:text-blue-600 hover:bg-white flex items-center gap-1.5 transition-all duration-200 cursor-pointer"
          title="Show Map Legend"
        >
          <span>Legend</span>
        </button>
      )}

      {selectedEngagementData && (
        <EngagementChart
          data={selectedEngagementData}
          onClose={() => setSelectedEngagementData(null)}
        />
      )}

      {openLogin && (
        <Login
          closeModal={() => setOpenLogin(false)}
          openRegister={() => {
            setOpenLogin(false);
            setOpenRegister(true);
          }}
          onLoginSuccess={onLoginSuccess}
        />
      )}
    </div>
  );
}