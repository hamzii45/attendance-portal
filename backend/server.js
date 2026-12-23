const http = require("http");

const port = Number(process.env.PORT || 3000);
const hasDbUrl = Boolean(process.env.DATABASE_URL);

const server = http.createServer((req, res) => {
  if (req.url === "/api/health" || req.url === "/") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ status: "ok", dbConfigured: hasDbUrl }));
    return;
  }
  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ error: "not_found" }));
});

server.listen(port, "0.0.0.0", () => {
  console.log(`attendance backend listening on ${port}`);
});
