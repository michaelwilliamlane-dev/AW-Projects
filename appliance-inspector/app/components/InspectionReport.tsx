"use client";

import type { InspectionReport, InspectionTask, SavedInspection } from "@/app/types";
import { useState } from "react";

interface Props {
  report: InspectionReport;
  meta: { technicianName: string; branch: string; applianceType: string; modelNumber: string };
  onReset: () => void;
}

const VERDICT_STYLES: Record<InspectionReport["verdict"], { bg: string; text: string; border: string }> = {
  "RENTAL READY": { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" },
  "NEEDS ATTENTION": { bg: "bg-amber-50", text: "text-amber-700", border: "border-amber-200" },
  "NOT RENTAL READY": { bg: "bg-red-50", text: "text-red-700", border: "border-red-200" },
};

const PRIORITY_STYLES: Record<InspectionTask["priority"], { label: string; bg: string; text: string }> = {
  critical: { label: "Critical", bg: "bg-red-100", text: "text-red-700" },
  recommended: { label: "Recommended", bg: "bg-amber-100", text: "text-amber-700" },
  optional: { label: "Optional", bg: "bg-blue-100", text: "text-blue-700" },
};

function ScoreRing({ score }: { score: number }) {
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const filled = (score / 100) * circumference;
  const color = score >= 75 ? "#10b981" : score >= 60 ? "#f59e0b" : "#ef4444";

  return (
    <div className="flex flex-col items-center gap-1">
      <svg width="96" height="96" viewBox="0 0 96 96">
        <circle cx="48" cy="48" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="8" />
        <circle
          cx="48" cy="48" r={radius} fill="none"
          stroke={color} strokeWidth="8"
          strokeDasharray={`${filled} ${circumference}`}
          strokeLinecap="round"
          transform="rotate(-90 48 48)"
        />
        <text x="48" y="53" textAnchor="middle" fontSize="22" fontWeight="700" fill={color}>
          {score}
        </text>
      </svg>
      <span className="text-xs text-slate-500 font-medium">out of 100</span>
    </div>
  );
}

export default function InspectionReportView({ report, meta, onReset }: Props) {
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const verdictStyle = VERDICT_STYLES[report.verdict];
  const criticalCount = report.tasks.filter((t) => t.priority === "critical").length;

  async function handleSave() {
    setSaving(true);
    setSaveError(null);
    try {
      const payload: SavedInspection = {
        ...report,
        technicianName: meta.technicianName,
        branch: meta.branch,
        applianceType: meta.applianceType,
        modelNumber: meta.modelNumber,
      };
      const res = await fetch("/api/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Save failed");
      setSaved(true);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  const criticalTasks = report.tasks.filter((t) => t.priority === "critical");
  const recommendedTasks = report.tasks.filter((t) => t.priority === "recommended");
  const optionalTasks = report.tasks.filter((t) => t.priority === "optional");

  return (
    <div className="space-y-4 pb-8">
      {/* Header card */}
      <div className={`rounded-2xl border-2 p-5 ${verdictStyle.bg} ${verdictStyle.border}`}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Inspection Result</p>
            <h2 className={`text-2xl font-bold leading-tight ${verdictStyle.text}`}>{report.verdict}</h2>
            {criticalCount > 0 && (
              <p className="text-sm text-red-600 font-medium mt-1">{criticalCount} critical issue{criticalCount !== 1 ? "s" : ""} found</p>
            )}
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">{report.summary}</p>
          </div>
          <ScoreRing score={report.score} />
        </div>

        {/* Meta */}
        <div className="mt-4 pt-4 border-t border-slate-200/60 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-slate-600">
          <div><span className="font-semibold">Tech:</span> {meta.technicianName}</div>
          <div><span className="font-semibold">Branch:</span> {meta.branch}</div>
          <div><span className="font-semibold">Type:</span> {meta.applianceType.replace("_", "/")}</div>
          {meta.modelNumber && <div><span className="font-semibold">Model:</span> {meta.modelNumber}</div>}
          <div className="col-span-2"><span className="font-semibold">Inspected:</span> {new Date(report.inspectedAt).toLocaleString()}</div>
        </div>
      </div>

      {/* Condition breakdown */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <h3 className="font-semibold text-slate-700 mb-3">Condition Breakdown</h3>
        <div className="space-y-2.5">
          {Object.entries(report.condition).map(([key, value]) => (
            <div key={key} className="flex gap-3">
              <span className="text-xs font-semibold text-slate-500 uppercase pt-0.5 w-16 shrink-0 capitalize">{key}</span>
              <span className="text-sm text-slate-700 leading-relaxed">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Task list */}
      {report.tasks.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <h3 className="font-semibold text-slate-700 mb-3">Task List</h3>
          <div className="space-y-4">
            {[
              { label: "Critical", tasks: criticalTasks },
              { label: "Recommended", tasks: recommendedTasks },
              { label: "Optional", tasks: optionalTasks },
            ]
              .filter(({ tasks }) => tasks.length > 0)
              .map(({ tasks }) => (
                <div key={tasks[0].priority} className="space-y-2">
                  {tasks.map((task, i) => {
                    const style = PRIORITY_STYLES[task.priority];
                    return (
                      <div key={i} className="flex gap-2.5 items-start">
                        <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full mt-0.5 ${style.bg} ${style.text}`}>
                          {style.label}
                        </span>
                        <span className="text-sm text-slate-700 leading-relaxed">{task.description}</span>
                      </div>
                    );
                  })}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Save to Google Sheets */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
        <h3 className="font-semibold text-slate-700">Save Inspection</h3>
        {saved ? (
          <div className="flex items-center gap-2 text-emerald-700 text-sm font-medium">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Saved to Google Sheets
          </div>
        ) : (
          <>
            <button
              onClick={handleSave}
              disabled={saving}
              className="w-full py-3 rounded-xl font-semibold text-sm bg-slate-800 text-white active:bg-slate-900 disabled:opacity-50 transition-colors"
            >
              {saving ? "Saving…" : "Save to Google Sheets"}
            </button>
            {saveError && <p className="text-red-600 text-xs">{saveError}</p>}
          </>
        )}
      </div>

      {/* New inspection */}
      <button
        onClick={onReset}
        className="w-full py-3 rounded-xl font-semibold text-sm border-2 border-slate-300 text-slate-600 bg-white active:bg-slate-50 transition-colors"
      >
        New Inspection
      </button>
    </div>
  );
}
