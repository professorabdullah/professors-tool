
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

const DOWNLOAD_API =
  "https://social-media-downloader-nbjf.onrender.com";

app.use(cors({
  origin: ["https://professorabdullah.github.io"]
}));

app.use(express.json({ limit: "10kb" }));

// Validate video URL
function validVideoUrl(value) {
  try {
    const url = new URL(value);
    return (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    );
  } catch {
    return false;
  }
}

// Forward request to downloader API
async function callDownloader(endpoint, payload) {
  const response = await fetch(
    DOWNLOAD_API + endpoint,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(300000)
    }
  );

  const text = await response.text();

  let data;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      "Invalid API response: " + text.slice(0, 300)
    );
  }

  if (!response.ok || data.error || data.success === false) {
    throw new Error(
      data.error || data.message ||
      "Downloader failed. HTTP " + response.status
    );
  }

  return data;
}

// API CONNECTION TEST
app.get("/api/test-downloader", async (req, res) => {
  try {
    const response = await fetch(DOWNLOAD_API, {
      signal: AbortSignal.timeout(30000)
    });

    const body = await response.text();

    res.json({
      success: response.ok,
      status: response.status,
      apiStatus: response.ok ? "Connected" : "Response Error",
      response: body.slice(0, 500)
    });
  } catch (error) {
    res.status(502).json({
      success: false,
      apiStatus: "Connection Failed",
      error: error.message
    });
  }
});

// FACEBOOK DIRECT INFO TEST
app.get("/api/test-facebook-info", async (req, res) => {
  const videoUrl =
    "https://www.facebook.com/share/r/1Dq4CpoQdt/";

  try {
    const response = await fetch(
      DOWNLOAD_API + "/dl/info",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          url: videoUrl
        }),
        signal: AbortSignal.timeout(120000)
      }
    );

    const body = await response.text();

    res.status(200).json({
      test: "Facebook Info",
      api_http_status: response.status,
      api_response: body.slice(0, 3000)
    });

  } catch (error) {
    res.status(200).json({
      test: "Facebook Info",
      success: false,
      error: error.message
    });
  }
});

// HEALTH CHECK
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "PROFESSOR'S TOOL API is online."
  });
});

// GET VIDEO INFORMATION
app.post("/api/info", async (req, res) => {
  try {
    const { url } = req.body || {};

    if (!url || !validVideoUrl(url)) {
      return res.status(400).json({
        success: false,
        error: "Please provide a valid video URL."
      });
    }

    const data = await callDownloader(
      "/dl/info",
      { url: url.trim() }
    );

    res.json({
      ...data,
      success: true
    });

  } catch (error) {
    console.error("INFO ERROR:", error);

    res.status(502).json({
      success: false,
      error: error.message
    });
  }
});

// VIDEO DOWNLOAD
app.post("/api/download", async (req, res) => {
  try {
    const { url, format_id } = req.body || {};

    if (!url || !validVideoUrl(url)) {
      return res.status(400).json({
        success: false,
        error: "Invalid video URL."
      });
    }

    if (
      !format_id ||
      typeof format_id !== "string" ||
      format_id.length > 100
    ) {
      return res.status(400).json({
        success: false,
        error: "Invalid video format."
      });
    }

    const data = await callDownloader(
      "/dl/download",
      {
        url: url.trim(),
        format_id
      }
    );

    if (!data.file_url) {
      throw new Error(
        "Download service did not return a file URL."
      );
    }

    let fileUrl;

    try {
      fileUrl = new URL(data.file_url, DOWNLOAD_API);

      if (
        fileUrl.protocol !== "https:" ||
        fileUrl.origin !== DOWNLOAD_API
      ) {
        throw new Error("Invalid download file URL.");
      }
    } catch {
      throw new Error("Invalid download file URL.");
    }

    res.json({
      success: true,
      file_url: fileUrl.toString(),
      filename: data.filename || "download.mp4",
      size: data.size || 0,
      size_str: data.size_str || ""
    });

  } catch (error) {
    console.error("DOWNLOAD ERROR:", error);

    res.status(502).json({
      success: false,
      error: error.message
    });
  }
});

// SERVE FRONTEND
app.use(express.static(path.join(__dirname)));

app.get("/", (req, res) => {
  res.sendFile(
    path.join(__dirname, "index.html")
  );
});

// START SERVER
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    "PROFESSOR'S TOOL server running on port " + PORT
  );
});
