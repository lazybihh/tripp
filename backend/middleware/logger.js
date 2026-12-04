// Prints one line in the terminal for every request the React site sends, so you can see
// the connection working:
//
//   [API] POST /api/bookings -> 201 (14ms)
//
// Pair it with the browser console, where src/services/api.js prints the same call
// from the React side.
export function requestLogger(req, res, next) {
  const startedAt = Date.now();

  // "finish" fires when the answer has been sent
  res.on("finish", function () {
    const time = Date.now() - startedAt;
    console.log("[API] " + req.method + " " + req.originalUrl + " -> " + res.statusCode + " (" + time + "ms)");
  });

  next();
}
