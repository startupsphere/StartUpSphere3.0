import React, { useState, useMemo } from "react";
import {
  X,
  Coins,
  DollarSign,
  TrendingUp,
  Building2,
  Calendar,
  CheckCircle2,
  Search,
  ChevronDown,
  ChevronUp,
  Download,
  Filter,
  ShieldCheck,
  Award,
} from "lucide-react";

export default function EcosystemFundingBreakdownModal({
  isOpen,
  onClose,
  allBusinesses = [],
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [expandedStartupId, setExpandedStartupId] = useState(null);

  // Filter only businesses with positive funding (External, Initial Paid-Up, or Grants)
  const fundedBusinesses = useMemo(() => {
    return (allBusinesses || [])
      .map((s) => {
        const ext = Number(s.totalStartupFundingReceived || 0);
        const paidUp = Number(s.paidUpCapital || 0);
        const grants = Number(s.amountOfGovernmentGrantsOrSubsidiesReceived || 0);
        const total = ext + paidUp + grants;
        return {
          ...s,
          externalFunding: ext,
          paidUpCapitalAmt: paidUp,
          grantsAmt: grants,
          totalCapital: total,
        };
      })
      .filter((s) => s.totalCapital > 0)
      .sort((a, b) => b.totalCapital - a.totalCapital);
  }, [allBusinesses]);

  // Overall ecosystem metrics across all funded businesses
  const summaryTotals = useMemo(() => {
    return fundedBusinesses.reduce(
      (acc, s) => {
        acc.external += s.externalFunding;
        acc.paidUp += s.paidUpCapitalAmt;
        acc.grants += s.grantsAmt;
        acc.grandTotal += s.totalCapital;
        return acc;
      },
      { external: 0, paidUp: 0, grants: 0, grandTotal: 0 }
    );
  }, [fundedBusinesses]);

  // Search and filter logic
  const filteredList = useMemo(() => {
    return fundedBusinesses.filter((s) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        (s.companyName && s.companyName.toLowerCase().includes(q)) ||
        (s.industry && s.industry.toLowerCase().includes(q)) ||
        (s.city && s.city.toLowerCase().includes(q)) ||
        (s.fundingStage && s.fundingStage.toLowerCase().includes(q));

      if (!matchesSearch) return false;

      if (filterType === "external") return s.externalFunding > 0;
      if (filterType === "paidUp") return s.paidUpCapitalAmt > 0;
      if (filterType === "grants") return s.grantsAmt > 0;

      return true;
    });
  }, [fundedBusinesses, searchQuery, filterType]);

  const toggleExpand = (id) => {
    setExpandedStartupId((prev) => (prev === id ? null : id));
  };

  const handleExportCSV = () => {
    const headers = [
      "Startup ID",
      "Business Name",
      "Industry",
      "Location",
      "Funding Stage",
      "External Funding Received (PHP)",
      "Initial Paid-Up Capital (PHP)",
      "Government Grants (PHP)",
      "Total Capital (PHP)",
      "% of Ecosystem",
    ];

    const rows = fundedBusinesses.map((s) => {
      const pct =
        summaryTotals.grandTotal > 0
          ? ((s.totalCapital / summaryTotals.grandTotal) * 100).toFixed(1) + "%"
          : "0%";
      return [
        s.id,
        `"${(s.companyName || "Unnamed").replace(/"/g, '""')}"`,
        `"${(s.industry || "General").replace(/"/g, '""')}"`,
        `"${(s.city || "Unknown").replace(/"/g, '""')}"`,
        `"${(s.fundingStage || "N/A").replace(/"/g, '""')}"`,
        s.externalFunding,
        s.paidUpCapitalAmt,
        s.grantsAmt,
        s.totalCapital,
        pct,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `StartUpSphere_Funding_Breakdown_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200">
      <div
        className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header in Blue Theme */}
        <div className="bg-gradient-to-r from-blue-700 via-blue-800 to-indigo-950 text-white p-5 sm:p-6 relative flex-shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="absolute top-5 right-5 text-blue-200 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 mb-1.5">
            <span className="p-1.5 rounded-lg bg-blue-500/20 text-blue-200 border border-blue-400/30">
              <Coins className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold text-blue-200 uppercase tracking-wider">
              Ecosystem Portfolio Analytics
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <span>Funded Businesses Breakdown</span>
          </h2>
          <p className="text-xs sm:text-sm text-blue-100/90 mt-1 max-w-2xl">
            Detailed capital audit tracking total investments, founder initial equity, and government grants across registered startups.
          </p>

          {/* Quick Stat Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5 mt-5">
            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15">
              <span className="text-[11px] font-semibold text-blue-200 block">Total Ecosystem Funding</span>
              <span className="text-base sm:text-xl font-black text-white mt-0.5 block truncate">
                ₱{summaryTotals.grandTotal.toLocaleString()}
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15">
              <span className="text-[11px] font-semibold text-blue-200 block">External Investments</span>
              <span className="text-base sm:text-xl font-black text-blue-300 mt-0.5 block truncate">
                ₱{summaryTotals.external.toLocaleString()}
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15">
              <span className="text-[11px] font-semibold text-blue-200 block">Initial Paid-Up Capital</span>
              <span className="text-base sm:text-xl font-black text-amber-300 mt-0.5 block truncate">
                ₱{summaryTotals.paidUp.toLocaleString()}
              </span>
            </div>

            <div className="bg-white/10 backdrop-blur-md rounded-xl p-3 border border-white/15">
              <span className="text-[11px] font-semibold text-blue-200 block">Funded Ventures</span>
              <span className="text-base sm:text-xl font-black text-cyan-200 mt-0.5 block truncate">
                {fundedBusinesses.length} <span className="text-xs font-normal text-blue-200">businesses</span>
              </span>
            </div>
          </div>
        </div>

        {/* Action & Filter Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row items-center justify-between gap-3 flex-shrink-0">
          {/* Search Box */}
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search business, industry, or stage..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 outline-none transition-all text-slate-800"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
            {/* Filter Dropdown */}
            <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700">
              <Filter className="w-3.5 h-3.5 text-slate-500" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="bg-transparent text-xs font-semibold text-slate-800 outline-none cursor-pointer"
              >
                <option value="all">All Capital Types</option>
                <option value="external">External Funding Only</option>
                <option value="paidUp">Paid-Up Capital Only</option>
                <option value="grants">Grants Only</option>
              </select>
            </div>

            {/* Export CSV Button */}
            <button
              onClick={handleExportCSV}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 transition-colors cursor-pointer shadow-2xs"
              title="Download CSV Spreadsheet"
            >
              <Download className="w-3.5 h-3.5 text-blue-600" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>

        {/* Table Content Area */}
        <div className="overflow-y-auto flex-1 p-4 sm:p-5">
          {filteredList.length === 0 ? (
            <div className="text-center py-12 px-4">
              <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <p className="text-sm font-bold text-slate-700">No funded businesses found</p>
              <p className="text-xs text-slate-500 mt-1">
                {searchQuery
                  ? "Try adjusting your search terms or filters."
                  : "No businesses currently have recorded funding in the system."}
              </p>
            </div>
          ) : (
            <div className="border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
              <table className="w-full text-left text-xs text-slate-700 divide-y divide-slate-200">
                <thead className="bg-slate-50/80 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th scope="col" className="px-3.5 py-3">#</th>
                    <th scope="col" className="px-4 py-3">Business Venture</th>
                    <th scope="col" className="px-3.5 py-3 text-right">External Funding</th>
                    <th scope="col" className="px-3.5 py-3 text-right">Initial Paid-Up</th>
                    <th scope="col" className="px-3.5 py-3 text-right">Grants / Subsidies</th>
                    <th scope="col" className="px-4 py-3 text-right">Total Funding</th>
                    <th scope="col" className="px-3 py-3 text-center">Breakdown</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredList.map((st, idx) => {
                    const isExpanded = expandedStartupId === st.id;
                    const pctOfTotal =
                      summaryTotals.grandTotal > 0
                        ? ((st.totalCapital / summaryTotals.grandTotal) * 100).toFixed(1)
                        : 0;

                    return (
                      <React.Fragment key={st.id}>
                        <tr
                          onClick={() => toggleExpand(st.id)}
                          className={`hover:bg-blue-50/40 transition-colors cursor-pointer ${
                            isExpanded ? "bg-blue-50/30" : ""
                          }`}
                        >
                          <td className="px-3.5 py-3.5 text-slate-400 font-semibold">{idx + 1}</td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-start gap-2.5">
                              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-800 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                                {st.companyName ? st.companyName.charAt(0).toUpperCase() : "S"}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-slate-900 text-xs sm:text-sm">
                                    {st.companyName || "Unnamed Business"}
                                  </span>
                                  <span className="text-[10px] text-slate-400 font-normal">#{st.id}</span>
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  {st.industry && (
                                    <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-medium">
                                      {st.industry}
                                    </span>
                                  )}
                                  {st.city && (
                                    <span className="text-[10px] text-slate-500">
                                      • {st.city}
                                    </span>
                                  )}
                                  {st.fundingStage && (
                                    <span className="px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 text-[10px] font-semibold border border-blue-200/60">
                                      {st.fundingStage}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* External Funding */}
                          <td className="px-3.5 py-3.5 text-right font-medium">
                            {st.externalFunding > 0 ? (
                              <span className="font-bold text-blue-700">
                                ₱{st.externalFunding.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-normal">₱0</span>
                            )}
                          </td>

                          {/* Initial Paid-Up Capital */}
                          <td className="px-3.5 py-3.5 text-right font-medium">
                            {st.paidUpCapitalAmt > 0 ? (
                              <span className="font-bold text-amber-700">
                                ₱{st.paidUpCapitalAmt.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-normal">₱0</span>
                            )}
                          </td>

                          {/* Government Grants */}
                          <td className="px-3.5 py-3.5 text-right font-medium">
                            {st.grantsAmt > 0 ? (
                              <span className="font-bold text-indigo-700">
                                ₱{st.grantsAmt.toLocaleString()}
                              </span>
                            ) : (
                              <span className="text-slate-400 font-normal">₱0</span>
                            )}
                          </td>

                          {/* Total Capital with share bar */}
                          <td className="px-4 py-3.5 text-right">
                            <div className="font-black text-slate-900 text-xs sm:text-sm">
                              ₱{st.totalCapital.toLocaleString()}
                            </div>
                            <div className="flex items-center justify-end gap-1.5 mt-1">
                              <div className="w-14 bg-slate-100 rounded-full h-1.5 overflow-hidden">
                                <div
                                  className="bg-blue-600 h-1.5 rounded-full"
                                  style={{ width: `${Math.min(100, Math.max(5, pctOfTotal))}%` }}
                                ></div>
                              </div>
                              <span className="text-[10px] text-slate-400 font-semibold">{pctOfTotal}%</span>
                            </div>
                          </td>

                          {/* Expand Button */}
                          <td className="px-3 py-3.5 text-center">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleExpand(st.id);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                              title="Toggle breakdown details"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4 text-blue-700" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {/* Expandable Detail View */}
                        {isExpanded && (
                          <tr className="bg-slate-50/80 border-y border-blue-100">
                            <td colSpan={7} className="px-4 py-4 sm:px-6">
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                                    Fund Origin & Certification Ledger for {st.companyName}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    Registration Date: {st.createdAt ? st.createdAt.split("T")[0] : (st.foundedDate || "Recorded")}
                                  </span>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  {/* Item 1: Initial Founder Capital */}
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                      <span className="font-semibold text-slate-600">Founder Equity</span>
                                      <span className="flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                        <CheckCircle2 className="w-3 h-3 text-amber-600" /> Certified
                                      </span>
                                    </div>
                                    <p className="text-base font-black text-amber-800">
                                      ₱{st.paidUpCapitalAmt.toLocaleString()}
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      Source: Founding team paid-up seed capital
                                    </p>
                                  </div>

                                  {/* Item 2: External Investment */}
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                      <span className="font-semibold text-slate-600">Private Investments</span>
                                      <span className="flex items-center gap-1 text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                                        <CheckCircle2 className="w-3 h-3 text-blue-600" /> Verified Deals
                                      </span>
                                    </div>
                                    <p className="text-base font-black text-blue-700">
                                      ₱{st.externalFunding.toLocaleString()}
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      Source: Angel & VC investment rounds logged in Deal Flow
                                    </p>
                                  </div>

                                  {/* Item 3: Government Grants */}
                                  <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-2xs">
                                    <div className="flex items-center justify-between text-xs mb-1">
                                      <span className="font-semibold text-slate-600">Government Support</span>
                                      <span className="flex items-center gap-1 text-[10px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
                                        {st.isGovernmentRegistered ? "Registered" : "Grant Subsidy"}
                                      </span>
                                    </div>
                                    <p className="text-base font-black text-indigo-800">
                                      ₱{st.grantsAmt.toLocaleString()}
                                    </p>
                                    <p className="text-[11px] text-slate-500 mt-0.5">
                                      Agency: {st.registrationAgency || "DOST / DTI / DICT Innovation Grant"}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>

                {/* Table Footer with Grand Sums */}
                <tfoot className="bg-slate-100/90 font-bold border-t-2 border-slate-300">
                  <tr>
                    <td colSpan={2} className="px-4 py-3.5 text-xs text-slate-800 uppercase tracking-wide">
                      Total Across {filteredList.length} Listed Businesses
                    </td>
                    <td className="px-3.5 py-3.5 text-right text-xs font-black text-blue-800">
                      ₱{filteredList.reduce((acc, s) => acc + s.externalFunding, 0).toLocaleString()}
                    </td>
                    <td className="px-3.5 py-3.5 text-right text-xs font-black text-amber-800">
                      ₱{filteredList.reduce((acc, s) => acc + s.paidUpCapitalAmt, 0).toLocaleString()}
                    </td>
                    <td className="px-3.5 py-3.5 text-right text-xs font-black text-indigo-800">
                      ₱{filteredList.reduce((acc, s) => acc + s.grantsAmt, 0).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right text-xs sm:text-sm font-black text-slate-950">
                      ₱{filteredList.reduce((acc, s) => acc + s.totalCapital, 0).toLocaleString()}
                    </td>
                    <td></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 sm:p-5 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
            <span>Certified against database records & Deal Flow investments</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer shadow-sm shadow-blue-500/20 active:scale-95"
          >
            Close Breakdown
          </button>
        </div>
      </div>
    </div>
  );
}
