import express from "express";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

const app = express();
const PORT = 3001;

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
    res.json({ ok: response.ok, status: response.status });
  } catch (error) {
    console.error("Garmin token check failed:", error.message);
    res.status(500).json({ ok: false });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
