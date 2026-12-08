// Render owns the tire workflow only. Vehicles are read solely as a
// reference set for validating vehicle links; no vehicle, KM, handover,
// oil, maintenance, ticket, or inspection data is imported or written.
const TABLES = [
  "Vehicles",
  "Tire_Requests",
  "Tire_Inventory",
  "Tire_Installations",
  "Tire_Stock_Movements",
  "Tire_Surveys",
  "Tire_Survey_Tires"
];

function chunks(items, size) {
  const result = [];
  for (let i = 0; i < items.length; i += size) result.push(items.slice(i, i + size));
  return result;
}

async function fetchAppsScriptBatch(url, secret, tables) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 60000);
  try {
    const response = await fetch(url, {
      method: "POST",
      redirect: "follow",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: secret, action: "export", tables }),
      signal: controller.signal
    });
    const text = await response.text();
    let data;
    try { data = JSON.parse(text); }
    catch { throw new Error("Google Apps Script returned a non-JSON response (HTTP " + response.status + "). Check the Web App deployment and access setting."); }
    if (!response.ok || data?.ok !== true) {
      throw new Error(data?.error || "Google Apps Script request failed (HTTP " + response.status + ").");
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export function mountAppsScriptSyncRoutes(app) {
  app.post("/api/owner/apps-script-sync/preview", async (req, res) => {
    if (String(req.user?.role || "").trim() !== "Owner") {
      return res.status(403).json({ success: false, error: "Owner access required." });
    }

    const url = String(process.env.APPS_SCRIPT_WEB_APP_URL || "").trim();
    const secret = String(process.env.APPS_SCRIPT_SYNC_SECRET || "").trim();
    if (!url || !secret) {
      return res.status(503).json({
        success: false,
        error: "Apps Script connection is not configured. Set APPS_SCRIPT_WEB_APP_URL and APPS_SCRIPT_SYNC_SECRET in the Render service environment."
      });
    }
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) {
      return res.status(503).json({ success: false, error: "APPS_SCRIPT_WEB_APP_URL is not a valid deployed Web App URL." });
    }

    try {
      const counts = {};
      let source = "Google Apps Script Fleet ERP";
      let generatedAt = null;
      for (const batch of chunks(TABLES, 6)) {
        const data = await fetchAppsScriptBatch(url, secret, batch);
        source = data.source || source;
        generatedAt = data.generatedAt || generatedAt;
        for (const name of batch) {
          const item = data.tables?.[name];
          if (!item || item.available !== true || !Array.isArray(item.rows)) {
            throw new Error("Source sheet is missing or unreadable: " + name);
          }
          counts[name] = Number(item.count ?? item.rows.length);
        }
      }

      return res.set("Cache-Control", "no-store").json({
        success: true,
        readOnly: true,
        wroteToDatabase: false,
        source,
        generatedAt,
        tables: TABLES.map(name => ({ name, count: counts[name] }))
      });
    } catch (error) {
      const aborted = error?.name === "AbortError";
      console.error("[AppsScriptSyncPreview]", aborted ? "request timed out" : error.message);
      return res.status(502).json({
        success: false,
        error: aborted ? "Google Apps Script timed out. Try again." : error.message
      });
    }
  });
}
