import React, { useState, useEffect, useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  LabelList,
} from "recharts";
import {
  MapPin,
  AlertTriangle,
  CheckCircle2,
  Building2,
  Filter,
  Download,
  FileText,
  ArrowLeftRight,
  X,
  ExternalLink,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  Info,
} from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getBackendUrl, getAuthHeaders } from "../config/apiConfig";
import { toast } from "react-toastify";

export default function SpatialGapAnalysisPanel({
  activeIndustry = "All",
  onSelectSupportOnMap,
}) {
  const [gapData, setGapData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Interactive Spatial Gap filters
  const [districtFilter, setDistrictFilter] = useState("All");
  const [supportSubFilter, setSupportSubFilter] = useState("All");
  const [sectorFocusFilter, setSectorFocusFilter] = useState("All");

  // Selected zone for Zone Summary Card
  const [selectedDistrictName, setSelectedDistrictName] = useState(null);

  // Side-by-Side Area Comparison Drawer/Modal
  const [isCompareOpen, setIsCompareOpen] = useState(false);
  const [compareAreaA, setCompareAreaA] = useState("");
  const [compareAreaB, setCompareAreaB] = useState("");

  useEffect(() => {
    let cancelled = false;
    const fetchSpatialGap = async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        if (districtFilter && districtFilter !== "All") params.append("district", districtFilter);
        if (supportSubFilter && supportSubFilter !== "All") params.append("supportSubCategory", supportSubFilter);
        if (sectorFocusFilter && sectorFocusFilter !== "All") params.append("sectorFocus", sectorFocusFilter);
        if (activeIndustry && activeIndustry !== "All") params.append("industry", activeIndustry);

        const res = await fetch(
          `${getBackendUrl()}/api/metrics/spatial-gap?${params.toString()}`,
          { headers: getAuthHeaders(), credentials: "include" }
        );
        if (!res.ok) throw new Error("Failed to load spatial gap analysis");
        const json = await res.json();
        if (!cancelled) {
          setGapData(json);
          const zones = json.zones || [];
          if (zones.length > 0) {
            setSelectedDistrictName((prev) =>
              prev && zones.some((z) => z.district === prev) ? prev : zones[0].district
            );
            setCompareAreaA((prev) => (prev && zones.some((z) => z.district === prev) ? prev : zones[0].district));
            setCompareAreaB((prev) =>
              prev && zones.some((z) => z.district === prev)
                ? prev
                : (zones[1]?.district || zones[0].district)
            );
          }
        }
      } catch (err) {
        console.error("Spatial Gap fetch error:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    fetchSpatialGap();
    return () => {
      cancelled = true;
    };
  }, [districtFilter, supportSubFilter, sectorFocusFilter, activeIndustry]);

  const zones = useMemo(() => gapData?.zones || [], [gapData]);
  const filterSync = gapData?.filterSync || {
    isFiltered: false,
    scopeLabel: "Entire Dataset",
    matchedStartups: 0,
    totalStartupsInEcosystem: 0,
    matchedSupportOrgs: 0,
    totalSupportOrgsInEcosystem: 0,
  };

  const selectedZone = useMemo(() => {
    if (!zones.length) return null;
    return zones.find((z) => z.district === selectedDistrictName) || zones[0];
  }, [zones, selectedDistrictName]);

  const zoneA = useMemo(() => zones.find((z) => z.district === compareAreaA) || zones[0], [zones, compareAreaA]);
  const zoneB = useMemo(() => zones.find((z) => z.district === compareAreaB) || zones[1] || zones[0], [zones, compareAreaB]);

  const formatVerifiedDate = (raw) => {
    if (!raw) return "Pending";
    try {
      return new Date(raw).toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
      });
    } catch {
      return "Pending";
    }
  };

  // Export CSV
  const handleExportCsv = () => {
    if (!zones.length) {
      toast.warning("No Spatial Gap Analysis data to export.");
      return;
    }
    const headers = [
      "District / Barangay",
      "Active Startups",
      "Support Organizations",
      "Startup-to-Support Ratio",
      "Status",
      "Top Nearest Support Recommendations",
      "Plain-Language Zone Summary",
    ];
    const rows = zones.map((z) => {
      const nearest = (z.nearestSupport || [])
        .map((ns) => `${ns.name} (${ns.distanceKm} km - ${ns.supportSubCategory})`)
        .join("; ");
      return [
        `"${(z.district || "").replace(/"/g, '""')}"`,
        z.startupCount,
        z.supportCount,
        `"${z.ratioLabel || ""}"`,
        `"${z.status || ""}"`,
        `"${nearest.replace(/"/g, '""')}"`,
        `"${(z.summary || "").replace(/"/g, '""')}"`,
      ].join(",");
    });

    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `StartUpSphere_Spatial_Gap_Analysis_${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Spatial Gap Analysis CSV exported!");
  };

  // Export PDF
  const handleExportPdf = () => {
    if (!zones.length) {
      toast.warning("No Spatial Gap Analysis data to export.");
      return;
    }
    const doc = new jsPDF("p", "mm", "a4");
    doc.setFillColor(29, 53, 87);
    doc.rect(0, 0, 210, 30, "F");
    doc.setFillColor(59, 130, 246);
    doc.rect(0, 30, 210, 2, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(15);
    doc.setFont("helvetica", "bold");
    doc.text("Spatial Gap Analysis & District Breakdown", 14, 15);
    doc.setFontSize(8.5);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(219, 234, 254);
    doc.text(
      `Scope: ${filterSync.scopeLabel} | Rule: > 2:1 Startup-to-Support Ratio = Underserved | Generated ${new Date().toLocaleDateString()}`,
      14,
      23
    );

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(9.5);
    doc.setFont("helvetica", "normal");
    const summaryLines = doc.splitTextToSize(gapData?.ecosystemSummary || "", 182);
    doc.text(summaryLines, 14, 40);

    autoTable(doc, {
      startY: 50,
      head: [["District / Barangay", "Startups", "Support Orgs", "Ratio", "Status", "Nearest Support Offices"]],
      body: zones.map((z) => [
        z.district,
        String(z.startupCount),
        String(z.supportCount),
        z.ratioLabel,
        z.status,
        (z.nearestSupport || [])
          .slice(0, 2)
          .map((ns) => `${ns.name} (${ns.distanceKm} km)`)
          .join("\n") || "—",
      ]),
      theme: "grid",
      headStyles: { fillColor: [29, 53, 87], fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 2.5 },
    });

    doc.save(`StartUpSphere_Spatial_Gap_Analysis_${new Date().toISOString().split("T")[0]}.pdf`);
    toast.success("Spatial Gap Analysis PDF exported!");
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden lg:col-span-2">
      {/* Blue-Themed Header */}
      <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-950 text-white p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider bg-blue-500/25 border border-blue-400/30 text-blue-100 px-2.5 py-0.5 rounded-full">
                <MapPin className="w-3.5 h-3.5" />
                Spatial Gap Analysis Engine (GO 2 &amp; GO 3)
              </span>
              {/* Visible Filter-Sync Badge */}
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  filterSync.isFiltered
                    ? "bg-amber-400/20 text-amber-100 border-amber-300/50"
                    : "bg-emerald-400/20 text-emerald-100 border-emerald-300/50"
                }`}
              >
                <Filter className="w-3 h-3" />
                {filterSync.isFiltered
                  ? `Filtered Subset (${filterSync.matchedStartups}/${filterSync.totalStartupsInEcosystem} Startups · ${filterSync.matchedSupportOrgs}/${filterSync.totalSupportOrgsInEcosystem} Support)`
                  : `Entire Dataset (${filterSync.totalStartupsInEcosystem} Startups · ${filterSync.totalSupportOrgsInEcosystem} Support)`}
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Cebu District Entity Counts &amp; Spatial Gap Analysis
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-1 max-w-3xl">
              {gapData?.ecosystemSummary ||
                "Evaluating startup-to-support ratios across Cebu City districts to identify underserved zones and nearest funding or incubation offices."}
            </p>
          </div>

          {/* Action Buttons: Side-by-Side Compare + Export CSV / PDF */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsCompareOpen(true)}
              disabled={zones.length < 2}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/25 transition-colors cursor-pointer disabled:opacity-50"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              Compare Two Areas
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white text-blue-900 hover:bg-blue-50 transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-blue-500 hover:bg-blue-400 text-white transition-colors cursor-pointer shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              Export PDF
            </button>
          </div>
        </div>
      </div>

      {/* Explanatory Legend (> 2:1 Underserved Rule) + Category Filters */}
      <div className="p-4 sm:p-5 bg-slate-50 border-b border-slate-200 space-y-3">
        {/* Legend */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-700">
            <Info className="w-4 h-4 text-blue-600 shrink-0" />
            <span>
              <strong>Gap Threshold Rule:</strong> Areas with a Startup-to-Support ratio{" "}
              <span className="font-bold text-red-700">&gt; 2:1</span> (or active startups with 0 local support offices) are flagged as{" "}
              <span className="font-bold text-red-700">Underserved</span>.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-50 text-red-700 border border-red-200">
              <span className="w-2 h-2 rounded-full bg-red-500" />
              Underserved (&gt; 2:1)
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              Balanced (≤ 2:1)
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              Support-Rich Hub
            </span>
          </div>
        </div>

        {/* Sub-Category & Sector Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-1">
              District / Barangay
            </label>
            <select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
            >
              <option value="All">All Cebu Districts</option>
              {zones.map((z) => (
                <option key={z.district} value={z.district}>
                  {z.district} ({z.startupCount} startups · {z.supportCount} support)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-1">
              Support Sub-Category
            </label>
            <select
              value={supportSubFilter}
              onChange={(e) => setSupportSubFilter(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
            >
              <option value="All">All Support Types</option>
              <option value="Grants/Capital">Grants / Capital (Funding Programs)</option>
              <option value="Mentorship/Incubation">Mentorship / Incubation (TBIs &amp; Accelerators)</option>
              <option value="Creative/Workshop Space">Creative / Workshop / Co-Working Spaces</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wide mb-1">
              Sector Focus
            </label>
            <select
              value={sectorFocusFilter}
              onChange={(e) => setSectorFocusFilter(e.target.value)}
              className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-800"
            >
              <option value="All">All Sectors (Tech &amp; MSME)</option>
              <option value="Tech">Tech / Digital / ICT</option>
              <option value="Tourism/MSME">Tourism / Food / Creative / MSME</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content: District Entity Counts Chart + Interactive Zone Summary Card */}
      <div className="p-5 sm:p-6 space-y-6">
        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Computing district startup counts and spatial gap ratios...
          </div>
        ) : zones.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            No matching ecosystem records found for the current filters.
          </div>
        ) : (
          <>
            {/* Grouped Bar Chart with Explicit Numerical Counts */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Active Startups vs. Support Organizations by District / Barangay
                </h3>
                <span className="text-[11px] text-slate-500">
                  Click any district chip below to inspect its Zone Summary &amp; Nearest Support
                </span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={zones.slice(0, 10)}
                    margin={{ top: 20, right: 16, left: 0, bottom: 32 }}
                    onClick={(state) => {
                      if (state && state.activeLabel) {
                        setSelectedDistrictName(state.activeLabel);
                      }
                    }}
                  >
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis
                      dataKey="district"
                      tick={{ fontSize: 11, fill: "#334155" }}
                      angle={-15}
                      textAnchor="end"
                      interval={0}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#64748b" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "rgba(15, 23, 42, 0.94)",
                        borderRadius: "10px",
                        border: "none",
                        color: "#fff",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ paddingTop: "8px", fontSize: "12px" }} />
                    <Bar dataKey="startupCount" name="Active Startups" fill="#2563eb" radius={[6, 6, 0, 0]}>
                      <LabelList dataKey="startupCount" position="top" style={{ fill: "#1e3a8a", fontSize: 11, fontWeight: 700 }} />
                    </Bar>
                    <Bar dataKey="supportCount" name="Support Organizations" fill="#10b981" radius={[6, 6, 0, 0]}>
                      <LabelList dataKey="supportCount" position="top" style={{ fill: "#065f46", fontSize: 11, fontWeight: 700 }} />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Interactive District Selector Pills */}
            <div className="flex flex-wrap gap-2">
              {zones.map((z) => {
                const isSelected = selectedZone?.district === z.district;
                return (
                  <button
                    key={z.district}
                    type="button"
                    onClick={() => setSelectedDistrictName(z.district)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? "bg-blue-700 text-white border-blue-800 shadow-sm"
                        : z.isUnderserved
                        ? "bg-red-50 text-red-800 border-red-200 hover:bg-red-100"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <span>{z.district}</span>
                    <span className="opacity-80 font-mono text-[11px]">
                      ({z.startupCount}S / {z.supportCount}Sup · {z.ratioLabel})
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Zone Summary Card */}
            {selectedZone && (
              <div className="rounded-2xl border border-blue-200 bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/40 p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      <h4 className="text-base font-black text-slate-900">
                        Zone Summary: {selectedZone.district}
                      </h4>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                          selectedZone.isUnderserved
                            ? "bg-red-100 text-red-800 border-red-300"
                            : "bg-emerald-100 text-emerald-800 border-emerald-300"
                        }`}
                      >
                        {selectedZone.isUnderserved ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {selectedZone.status} ({selectedZone.ratioLabel})
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-700 mt-1.5 leading-relaxed">
                      {selectedZone.summary}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 shrink-0">
                    <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-center">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Startups</span>
                      <span className="text-lg font-black text-blue-700">{selectedZone.startupCount}</span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-center">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Support</span>
                      <span className="text-lg font-black text-emerald-700">{selectedZone.supportCount}</span>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-center">
                      <span className="text-[10px] font-bold text-slate-500 uppercase block">Ratio</span>
                      <span className={`text-lg font-black ${selectedZone.isUnderserved ? "text-red-700" : "text-slate-800"}`}>
                        {selectedZone.ratioLabel}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Top 3 Nearest Support Recommendations */}
                <div>
                  <h5 className="text-xs font-bold text-slate-700 uppercase tracking-wide mb-2.5 flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-blue-600" />
                    Top 3 Nearest Support Offices &amp; Funding Programs
                  </h5>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {(selectedZone.nearestSupport || []).map((ns) => (
                      <div
                        key={ns.id}
                        onClick={() => onSelectSupportOnMap && onSelectSupportOnMap(ns)}
                        className="bg-white hover:bg-blue-50/40 border border-slate-200 hover:border-blue-300 rounded-xl p-3.5 transition-all flex flex-col justify-between gap-2 cursor-pointer"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <p className="text-xs font-bold text-slate-900 leading-snug">{ns.name}</p>
                            <span className="shrink-0 text-[10.5px] font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">
                              {ns.distanceKm} km
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {ns.supportSubCategory}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                              {ns.sectorFocus}
                            </span>
                          </div>
                          {ns.street && (
                            <p className="text-[11px] text-slate-600 mt-2 line-clamp-2">{ns.street}</p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 space-y-1 text-[11px] text-slate-600">
                          {ns.email && (
                            <div className="flex items-center gap-1.5 truncate">
                              <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                              <a href={`mailto:${ns.email}`} onClick={(e) => e.stopPropagation()} className="text-blue-600 hover:underline truncate">
                                {ns.email}
                              </a>
                            </div>
                          )}
                          {ns.phoneNumber && (
                            <div className="flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                              <span>{ns.phoneNumber}</span>
                            </div>
                          )}
                          {ns.websiteUrl && (
                            <div className="flex items-center gap-1.5 truncate">
                              <ExternalLink className="w-3 h-3 text-blue-500 shrink-0" />
                              <a
                                href={ns.websiteUrl.startsWith("http") ? ns.websiteUrl : `https://${ns.websiteUrl}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="text-blue-600 hover:underline truncate"
                              >
                                {ns.websiteUrl}
                              </a>
                            </div>
                          )}
                          <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 pt-1">
                            <ShieldCheck className="w-3 h-3" />
                            <span>Last Verified: {formatVerifiedDate(ns.lastVerifiedAt)}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Side-by-Side Area Comparison Modal */}
      {isCompareOpen && (
        <div
          className="fixed inset-0 z-[9999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsCompareOpen(false)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-950 text-white p-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black flex items-center gap-2">
                  <ArrowLeftRight className="w-5 h-5 text-blue-200" />
                  Side-by-Side Area Comparison
                </h3>
                <p className="text-xs text-blue-100 mt-0.5">
                  Compare startup density, support organizations, and gap ratios between two Cebu districts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCompareOpen(false)}
                className="text-blue-200 hover:text-white p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { label: "Area A", value: compareAreaA, setter: setCompareAreaA, zone: zoneA },
                  { label: "Area B", value: compareAreaB, setter: setCompareAreaB, zone: zoneB },
                ].map(({ label, value, setter, zone }) => (
                  <div key={label} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                        Select {label}
                      </label>
                      <select
                        value={value}
                        onChange={(e) => setter(e.target.value)}
                        className="w-full text-xs bg-white border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-semibold"
                      >
                        {zones.map((z) => (
                          <option key={z.district} value={z.district}>
                            {z.district}
                          </option>
                        ))}
                      </select>
                    </div>

                    {zone && (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-white rounded-lg p-2.5 border border-slate-200 text-center">
                            <span className="text-[10px] font-bold text-slate-500 block">Startups</span>
                            <span className="text-lg font-black text-blue-700">{zone.startupCount}</span>
                          </div>
                          <div className="bg-white rounded-lg p-2.5 border border-slate-200 text-center">
                            <span className="text-[10px] font-bold text-slate-500 block">Support</span>
                            <span className="text-lg font-black text-emerald-700">{zone.supportCount}</span>
                          </div>
                          <div className="bg-white rounded-lg p-2.5 border border-slate-200 text-center">
                            <span className="text-[10px] font-bold text-slate-500 block">Gap Ratio</span>
                            <span className={`text-lg font-black ${zone.isUnderserved ? "text-red-700" : "text-slate-900"}`}>
                              {zone.ratioLabel}
                            </span>
                          </div>
                        </div>

                        <div
                          className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                            zone.isUnderserved
                              ? "bg-red-50 text-red-800 border-red-200"
                              : "bg-emerald-50 text-emerald-800 border-emerald-200"
                          }`}
                        >
                          Status: {zone.status} — {zone.summary}
                        </div>

                        <div className="space-y-1.5">
                          <span className="text-[11px] font-bold text-slate-600 uppercase">
                            Nearest Support Hubs
                          </span>
                          {(zone.nearestSupport || []).map((ns) => (
                            <div key={ns.id} className="bg-white border border-slate-200 rounded-lg px-3 py-2 text-xs flex items-center justify-between gap-2">
                              <span className="font-semibold text-slate-800 truncate">{ns.name}</span>
                              <span className="text-[11px] font-bold text-blue-700 shrink-0">{ns.distanceKm} km</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => setIsCompareOpen(false)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Close Comparison
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
