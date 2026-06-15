export const errorHandler = (err, req, res, next) => {
  let statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  let message = err.message || "Internal Server Error";

  // 1. Mongoose Bad ObjectId (Cast Error)
  // Agar koi galat ID search karne ki koshish kare (e.g., job id)
  if (err.name === "CastError" && err.kind === "ObjectId") {
    message = `Resource not found. Invalid ID: ${err.value}`;
    statusCode = 404;
  }

  // 2. Mongoose Duplicate Key (Code 11000)
  // Agar koi same username ya email se register kare
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0];
    message = `Duplicate value entered for field: ${field}. Please use another value.`;
    statusCode = 400;
  }

  // 3. Mongoose Validation Error
  // Agar required field miss ho jaye ya email format galat ho
  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors).map((val) => val.message);
    message = `Validation Failed: ${messages.join(", ")}`;
    statusCode = 400;
  }

  // 4. JWT Errors (Optional, just for extra safety)
  if (err.name === "JsonWebTokenError") {
    message = "Invalid token. Please log in again.";
    statusCode = 401;
  }
  if (err.name === "TokenExpiredError") {
    message = "Your token has expired. Please log in again.";
    statusCode = 401;
  }

  // Final Response Send
  res.status(statusCode).json({
    success: false,
    message: message,
    // Stack trace sirf development mode mein dikhayenge
    stack: process.env.NODE_ENV === "production" ? null : err.stack,
  });
};
