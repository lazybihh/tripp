// Error handling.

// Throw this when the user did something wrong:
//   throw new HttpError(400, "Name is required.");
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Wrap every async route with this. If the route fails, the error goes to errorHandler below.
//   router.get("/", wrap(async (req, res) => { ... }));
export function wrap(handler) {
  return function (req, res, next) {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}

// Used when no route matched the address
export function notFound(req, res) {
  res.status(404).json({ message: "Not found" });
}

// Last stop for every error: turns it into a JSON message for the browser
export function errorHandler(error, req, res, next) {
  // MongoDB said the data is not valid
  if (error.name === "ValidationError") {
    const firstProblem = Object.values(error.errors)[0];
    return res.status(400).json({ message: firstProblem ? firstProblem.message : "Invalid data." });
  }
  // MongoDB said the value already exists (for example the same email twice)
  if (error.code === 11000) {
    return res.status(409).json({ message: "That value is already in use." });
  }
  // the request body was too big
  if (error.type === "entity.too.large") {
    return res.status(413).json({ message: "The request is too large." });
  }
  // an uploaded file was too big
  if (error.code === "LIMIT_FILE_SIZE") {
    return res.status(413).json({ message: "Videos must be 50 MB or smaller; images must be 5 MB or smaller." });
  }
  if (typeof error.code === "string" && error.code.startsWith("LIMIT_")) {
    return res.status(400).json({ message: "Upload one supported file at a time." });
  }

  const status = error.status || 500;
  if (status >= 500) {
    console.error(error); // show real problems in the terminal
  }
  // for server problems we do not show the details to the visitor
  const message = status >= 500 ? "Something went wrong on the server." : error.message;
  res.status(status).json({ message: message });
}
