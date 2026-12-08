import { config } from "../../config.js";
import { AppError } from "../../utils/errors.js";

// The AI service is a READ-ONLY research-report service. There is no prediction/diagnosis call.
export async function fetchResearchSummary() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const r = await fetch(`${config.aiServiceUrl}/research/summary`, { signal: controller.signal });
    if (!r.ok) throw new Error(`status ${r.status}`);
    return await r.json();
  } catch {
    throw new AppError(
      503,
      "AI_SERVICE_UNAVAILABLE",
      "The AI research service is currently unavailable. The rest of Pocket Gyna AI is unaffected.",
    );
  } finally {
    clearTimeout(timer);
  }
}
