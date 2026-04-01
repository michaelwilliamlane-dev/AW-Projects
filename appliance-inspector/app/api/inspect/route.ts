import Anthropic from "@anthropic-ai/sdk";
import type { InspectionReport } from "@/app/types";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const SYSTEM_PROMPT = `You are an expert appliance technician performing rental-ready inspections for a property management company. You analyze photos of washers and dryers and produce structured inspection reports.

Your job is to assess the appliance for rental readiness based on visual evidence in the photos provided.

Evaluate:
- Exterior condition (dents, rust, cracks, missing parts, cleanliness)
- Interior condition (drum, door seal/gasket, filter, lint trap, visible residue or mold)
- Controls and interface (knobs, buttons, display, door latch)
- Hoses and connections (where visible — leaks, cracks, kinking)
- Overall cleanliness and safety

Scoring:
- 90–100: Excellent condition, fully rental ready
- 75–89: Good condition with minor cosmetic issues
- 60–74: Acceptable but needs some attention before rental
- 40–59: Significant issues, not rental ready without repairs
- 0–39: Major defects, unsafe or non-functional

Verdicts:
- "RENTAL READY" for scores 75+
- "NEEDS ATTENTION" for scores 60–74
- "NOT RENTAL READY" for scores below 60

Always respond with valid JSON only, no markdown, no explanation outside the JSON.`;

const USER_PROMPT = `Inspect this appliance and respond with a JSON object matching exactly this schema:

{
  "score": <integer 0-100>,
  "verdict": <"RENTAL READY" | "NEEDS ATTENTION" | "NOT RENTAL READY">,
  "summary": <1-2 sentence summary of overall condition>,
  "condition": {
    "exterior": <brief assessment>,
    "interior": <brief assessment>,
    "controls": <brief assessment>,
    "hoses": <brief assessment or "Not visible in photos">,
    "overall": <brief overall assessment>
  },
  "tasks": [
    {
      "priority": <"critical" | "recommended" | "optional">,
      "description": <specific action to take>
    }
  ],
  "inspectedAt": "<ISO 8601 timestamp>"
}

Tasks should be specific and actionable. Include only tasks that are actually needed based on what you observe. If the appliance is in excellent condition, tasks may be empty or contain only optional items.`;

export async function POST(request: Request) {
  try {
    const formData = await request.formData();

    const photoEntries = formData.getAll("photos");
    if (!photoEntries.length) {
      return Response.json({ error: "At least one photo is required" }, { status: 400 });
    }

    // Convert photos to base64 image blocks
    const imageBlocks: Anthropic.ImageBlockParam[] = [];
    for (const entry of photoEntries) {
      if (!(entry instanceof File)) continue;

      const buffer = await entry.arrayBuffer();
      const base64 = Buffer.from(buffer).toString("base64");
      const mediaType = entry.type as "image/jpeg" | "image/png" | "image/gif" | "image/webp";

      if (!["image/jpeg", "image/png", "image/gif", "image/webp"].includes(mediaType)) {
        return Response.json({ error: `Unsupported image type: ${mediaType}` }, { status: 400 });
      }

      imageBlocks.push({
        type: "image",
        source: { type: "base64", media_type: mediaType, data: base64 },
      });
    }

    const applianceType = formData.get("applianceType") as string;
    const modelNumber = formData.get("modelNumber") as string;

    const contextNote = `Appliance type: ${applianceType.replace("_", " ")}. Model number: ${modelNumber || "not provided"}.`;

    const response = await client.messages.create({
      model: "claude-opus-4-6",
      max_tokens: 2048,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: [
            ...imageBlocks,
            { type: "text", text: `${contextNote}\n\n${USER_PROMPT}` },
          ],
        },
      ],
    });

    const textBlock = response.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return Response.json({ error: "No response from Claude" }, { status: 500 });
    }

    let report: InspectionReport;
    try {
      // Strip any accidental markdown fences
      const cleaned = textBlock.text.replace(/^```json\n?/, "").replace(/\n?```$/, "").trim();
      report = JSON.parse(cleaned);
    } catch {
      return Response.json({ error: "Failed to parse inspection report", raw: textBlock.text }, { status: 500 });
    }

    return Response.json({ report });
  } catch (error) {
    console.error("Inspection error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
