import { google } from "googleapis";
import type { SavedInspection } from "@/app/types";

function getSheetClient() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
    },
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
  return google.sheets({ version: "v4", auth });
}

const HEADERS = [
  "Timestamp",
  "Technician",
  "Branch",
  "Appliance Type",
  "Model Number",
  "Score",
  "Verdict",
  "Summary",
  "Exterior",
  "Interior",
  "Controls",
  "Hoses",
  "Overall Condition",
  "Critical Tasks",
  "Recommended Tasks",
  "Optional Tasks",
];

export async function POST(request: Request) {
  try {
    const body = await request.json() as SavedInspection;

    const spreadsheetId = process.env.GOOGLE_SHEET_ID;
    const sheetName = process.env.GOOGLE_SHEET_NAME ?? "Inspections";

    if (!spreadsheetId) {
      return Response.json({ error: "GOOGLE_SHEET_ID not configured" }, { status: 500 });
    }

    const sheets = getSheetClient();

    // Ensure the header row exists
    const headerCheck = await sheets.spreadsheets.values.get({
      spreadsheetId,
      range: `${sheetName}!A1:P1`,
    });

    if (!headerCheck.data.values?.length) {
      await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `${sheetName}!A1`,
        valueInputOption: "RAW",
        requestBody: { values: [HEADERS] },
      });
    }

    const criticalTasks = body.tasks
      .filter((t) => t.priority === "critical")
      .map((t) => t.description)
      .join("; ");

    const recommendedTasks = body.tasks
      .filter((t) => t.priority === "recommended")
      .map((t) => t.description)
      .join("; ");

    const optionalTasks = body.tasks
      .filter((t) => t.priority === "optional")
      .map((t) => t.description)
      .join("; ");

    const row = [
      new Date(body.inspectedAt).toLocaleString(),
      body.technicianName,
      body.branch,
      body.applianceType.replace("_", "/"),
      body.modelNumber,
      body.score,
      body.verdict,
      body.summary,
      body.condition.exterior,
      body.condition.interior,
      body.condition.controls,
      body.condition.hoses,
      body.condition.overall,
      criticalTasks,
      recommendedTasks,
      optionalTasks,
    ];

    await sheets.spreadsheets.values.append({
      spreadsheetId,
      range: `${sheetName}!A1`,
      valueInputOption: "USER_ENTERED",
      insertDataOption: "INSERT_ROWS",
      requestBody: { values: [row] },
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error("Google Sheets save error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
