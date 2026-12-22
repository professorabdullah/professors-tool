
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
  origin: [
    "https://professorabdullah.github.io"
  ]
}));

app.use(express.json({ limit: "10kb" }));

const platforms = {
  youtube: ["youtube.com", "youtu.be"],
  instagram: ["instagram.com"],
  tiktok: ["tiktok.com"],
  facebook: ["facebook.com", "fb.watch"]
};

function findPlatform(hostname) {
  for (const [name, domains] of Object.entries(platforms)) {
    if (domains.some(domain =>
      hostname === domain ||
      hostname.endsWith("." + domain)
    )) {
      return name;
    }
  }
  return null;
}

// Backend health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "PROFESSOR'S TOOL API is working!"
  });
});

// Video link inspection
app.post("/api/inspect", (req, res) => {
  const { url } = req.body || {};

  if (!url || typeof url !== "string") {
    return res.status(400).json({
      success: false,
      message: "Please provide a video URL."
    });
  }

  let parsedUrl;

  try {
    parsedUrl = new URL(url.trim());
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid URL. Please check your link."
    });
  }

  if (
    !["https:", "http:"].includes(parsedUrl.protocol) ||
    parsedUrl.username ||
    parsedUrl.password
  ) {
    return res.status(400).json({
      success: false,
      message: "This URL format is not allowed."
    });
  }

  const platform = findPlatform(
    parsedUrl.hostname.toLowerCase()
  );

  if (!platform) {
    return res.status(400).json({
      success: false,
      message: "This platform is not supported yet."
    });
  }

  res.json({
    success: true,
    platform,
    message: "Link recognized successfully.",
    downloadReady: false
  });
});

// Serve frontend files
app.use(express.static(path.join(__dirname)));

// Open homepage
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Start server
app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `PROFESSOR'S TOOL is running on port ${PORT}`
  );
});
