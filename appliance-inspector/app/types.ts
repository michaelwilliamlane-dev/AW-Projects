export interface InspectionFormData {
  technicianName: string;
  branch: string;
  applianceType: "washer" | "dryer" | "washer_dryer";
  modelNumber: string;
  photos: File[];
}

export interface InspectionTask {
  priority: "critical" | "recommended" | "optional";
  description: string;
}

export interface InspectionReport {
  score: number; // 0–100
  verdict: "RENTAL READY" | "NEEDS ATTENTION" | "NOT RENTAL READY";
  summary: string;
  condition: {
    exterior: string;
    interior: string;
    controls: string;
    hoses: string;
    overall: string;
  };
  tasks: InspectionTask[];
  inspectedAt: string;
}

export interface SavedInspection extends InspectionReport {
  technicianName: string;
  branch: string;
  applianceType: string;
  modelNumber: string;
}
