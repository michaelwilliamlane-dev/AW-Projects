"use client";

import { useState } from "react";
import PhotoUpload from "./PhotoUpload";
import InspectionReportView from "./InspectionReport";
import type { InspectionFormData, InspectionReport } from "@/app/types";

type FormState = "idle" | "loading" | "done" | "error";

const INITIAL_FORM: InspectionFormData = {
  technicianName: "",
  branch: "",
  applianceType: "washer",
  modelNumber: "",
  photos: [],
};

export default function InspectionForm() {
  const [form, setForm] = useState<InspectionFormData>(INITIAL_FORM);
  const [state, setState] = useState<FormState>("idle");
  const [report, setReport] = useState<InspectionReport | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function updateField<K extends keyof InspectionFormData>(key: K, value: InspectionFormData[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function reset() {
    setForm(INITIAL_FORM);
    setState("idle");
    setReport(null);
    setErrorMsg(null);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!form.photos.length) {
      setErrorMsg("Please add at least one photo.");
      return;
    }
    if (!form.technicianName.trim()) {
      setErrorMsg("Please enter your name.");
      return;
    }
    if (!form.branch.trim()) {
      setErrorMsg("Please enter the branch.");
      return;
    }

    setState("loading");
    setErrorMsg(null);

    const fd = new FormData();
    fd.append("applianceType", form.applianceType);
    fd.append("modelNumber", form.modelNumber);
    for (const photo of form.photos) {
      fd.append("photos", photo);
    }

    try {
      const res = await fetch("/api/inspect", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Inspection failed");
      setReport(data.report);
      setState("done");
    } catch (err) {
      setState("error");
      setErrorMsg(err instanceof Error ? err.message : "Something went wrong");
    }
  }

  if (state === "done" && report) {
    return (
      <InspectionReportView
        report={report}
        meta={{
          technicianName: form.technicianName,
          branch: form.branch,
          applianceType: form.applianceType,
          modelNumber: form.modelNumber,
        }}
        onReset={reset}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 pb-8">
      {/* Technician info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
        <h2 className="font-semibold text-slate-700 text-base">Technician Info</h2>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Your Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.technicianName}
            onChange={(e) => updateField("technicianName", e.target.value)}
            placeholder="e.g. Alex Johnson"
            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-400 bg-slate-50"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Branch <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.branch}
            onChange={(e) => updateField("branch", e.target.value)}
            placeholder="e.g. Austin North"
            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-400 bg-slate-50"
            required
          />
        </div>
      </div>

      {/* Appliance info */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4">
        <h2 className="font-semibold text-slate-700 text-base">Appliance Info</h2>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">
            Appliance Type <span className="text-red-500">*</span>
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(["washer", "dryer", "washer_dryer"] as const).map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => updateField("applianceType", type)}
                className={`py-2.5 rounded-xl text-sm font-medium border-2 transition-colors ${
                  form.applianceType === type
                    ? "border-slate-800 bg-slate-800 text-white"
                    : "border-slate-200 bg-white text-slate-600"
                }`}
              >
                {type === "washer_dryer" ? "Washer/Dryer" : type.charAt(0).toUpperCase() + type.slice(1)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-semibold text-slate-700 mb-1.5">Model Number</label>
          <input
            type="text"
            value={form.modelNumber}
            onChange={(e) => updateField("modelNumber", e.target.value)}
            placeholder="e.g. WM4000HWA"
            className="w-full border border-slate-300 rounded-xl px-4 py-3 text-base focus:outline-none focus:ring-2 focus:ring-slate-400 bg-slate-50"
          />
        </div>
      </div>

      {/* Photos */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4">
        <PhotoUpload
          photos={form.photos}
          onChange={(photos) => updateField("photos", photos)}
        />
      </div>

      {/* Error */}
      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Submit */}
      <button
        type="submit"
        disabled={state === "loading"}
        className="w-full py-4 rounded-2xl font-bold text-base bg-slate-800 text-white active:bg-slate-900 disabled:opacity-60 transition-colors shadow-sm"
      >
        {state === "loading" ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
            </svg>
            Analyzing photos…
          </span>
        ) : (
          "Run Inspection"
        )}
      </button>

      {state === "loading" && (
        <p className="text-center text-sm text-slate-500">
          Claude is analyzing your photos. This may take 10–30 seconds.
        </p>
      )}
    </form>
  );
}
