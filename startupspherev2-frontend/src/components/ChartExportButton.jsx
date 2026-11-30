import React, { useState, useRef, useEffect } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { exportSingleChartPdf } from "../utils/chartExportUtils";
import { toast } from "react-toastify";

export default function ChartExportButton({
  chartId,
  chartTitle = "Chart",
  data = [],
  columns = [],
  summaryText = "",
  activeFilters = {},
  className = "",
  buttonSize = "sm", // "sm" | "xs"
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const menuRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    if (open) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [open]);

  const handleExportPdf = async () => {
    try {
      setLoading(true);
      setOpen(false);

      await exportSingleChartPdf({
        chartTitle,
        containerId: chartId,
        data,
        columns,
        summaryText,
        activeFilters,
      });

      toast.success(`Exported ${chartTitle} PDF Report!`);
    } catch (err) {
      console.error("Error exporting chart PDF:", err);
      toast.error("Failed to generate chart PDF report.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`relative inline-block text-left chart-export-ignore ${className}`} ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        disabled={loading}
        title={`Export ${chartTitle} Report`}
        aria-label={`Export ${chartTitle} Report`}
        className={`inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 shadow-2xs hover:bg-blue-50 hover:text-blue-700 hover:border-blue-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all cursor-pointer ${
          buttonSize === "xs"
            ? "p-1 text-[11px] h-7 w-7"
            : "p-1.5 text-xs h-8 w-8"
        }`}
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-600" />
        ) : (
          <Download className="w-3.5 h-3.5" />
        )}
      </button>

      {/* Dropdown Menu - PDF Export Only */}
      {open && (
        <div className="absolute right-0 mt-1.5 w-52 rounded-xl bg-white shadow-xl ring-1 ring-black/5 border border-slate-100 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3 py-1.5 border-b border-slate-100">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Export {chartTitle}
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportPdf}
            className="w-full text-left px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center gap-2.5 transition-colors cursor-pointer"
          >
            <div className="p-1 rounded-md bg-blue-100 text-blue-600">
              <FileText className="w-3.5 h-3.5" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-slate-900">Export as PDF Report</span>
              <span className="text-[10px] text-slate-400 font-normal">Branded PDF with data breakdown</span>
            </div>
          </button>
        </div>
      )}
    </div>
  );
}
