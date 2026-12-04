import express from "express";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const app = express();
const PORT = 3001;

const getGarminToken = async () => {
  const response = await fetch(
    "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",
    {
      method: "POST",
      headers: { Authorization: `ApiKey ${process.env.GARMIN_API_KEY}` },
    },
  );

  if (!response.ok) throw new Error(`Token request failed: ${response.status}`);
  return response.text();
};

app.get("/api/hello", (req, res) => {
  res.json({ message: "hello from the server" });
});

app.get("/api/garmin/check", async (req, res) => {
  try {
    const response = await fetch(
      "https://personal.connectapi.garmin.com/personalapitoken-service/personal-api/personal-api-key/token",
      {
        method: "POST",
        headers: { Authorization: `ApiKey ${process.env.GARMIN_API_KEY}` },
      },
    );
    const token = await response.text();

    console.log("Token length:", token.length);

    res.json({ ok: response.ok, status: response.status });
  } catch (error) {
    console.error("Garmin token check failed:", error.message);
    res.status(500).json({ ok: false });
  }
});

app.get("/api/garmin/activities", async (req, res) => {
  try {
    const token = await getGarminToken();
    const today = new Date().toLocaleDateString("en-CA");

    const params = new URLSearchParams({
      startDate: today,
      endDate: today,
      limit: 10,
    });

    const response = await fetch(
      `https://personal.connectapi.garmin.com/activitylist-service/activities/search/activities?${params}`,
      { headers: { Authorization: `Bearer ${token}` } },
    );

    if (!response.ok) {
      return res.status(response.status).json({ ok: false });
    }

    const data = await response.json();
    console.log("Is array:", Array.isArray(data));
    console.log("Count:", Array.isArray(data) ? data.length : "n/a");

    const ranToday =
      Array.isArray(data) &&
      data.some((activity) =>
        activity.activityType.typeKey.includes("running"),
      );

    res.json({ ok: true, ranToday });
  } catch (error) {
    console.error("Activities request failed:", error.message);
    res.status(500).json({ ok: false });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
