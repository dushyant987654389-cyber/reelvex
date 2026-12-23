const express = require("express");
const path = require("path");
const { Readable } = require("stream");
const net = require("net");

const app = express();
const PORT = 3000;

app.get("/download", async (req, res) => {
  try {
    const target = new URL(req.query.url || "");

    if (target.protocol !== "https:" ||
        !target.hostname ||
        target.username || target.password ||
        target.hostname === "localhost" ||
        net.isIP(target.hostname)) {
      return res.status(400).send("Only public HTTPS video URLs are allowed.");
    }

    const upstream = await fetch(target.href, {
      signal: AbortSignal.timeout(120000)
    });

    if (!upstream.ok || !upstream.body) {
      return res.status(502).send("Video source unavailable.");
    }

    const type = upstream.headers.get("content-type") || "";
    if (!type.includes("video/") && !type.includes("application/octet-stream")) {
      return res.status(415).send("The link is not a direct video file.");
    }

    res.setHeader("Content-Type", "video/mp4");
    res.setHeader("Content-Disposition", 'attachment; filename="REELVEX-video.mp4"');

    if (upstream.headers.get("content-length")) {
      res.setHeader("Content-Length", upstream.headers.get("content-length"));
    }

    Readable.fromWeb(upstream.body).pipe(res);
  } catch (error) {
    if (!res.headersSent) res.status(500).send("Download failed: " + error.message);
  }
});app.get('/', (req, res) => { res.sendFile(path.join(__dirname, 'index.html')); })

app.use(express.static(path.join(__dirname, "public")));

app.listen(PORT, "0.0.0.0", () => {
  console.log("REELVEX running on port " + PORT);
});
