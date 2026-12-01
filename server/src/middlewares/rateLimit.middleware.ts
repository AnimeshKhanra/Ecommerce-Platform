// import rateLimit from "express-rate-limit";

// export const authLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 10,
//     message: {
//         success: false,
//         message:
//             "Too many authentication attempts. Try again later.",
//     },
// });

// export const checkoutLimiter = rateLimit({
//     windowMs: 15 * 60 * 1000,
//     max: 20,
//     message: {
//         success: false,
//         message:
//             "Too many checkout requests. Try again later.",
//     },
// });




import rateLimit from "express-rate-limit";

// Registration and login protection
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many authentication attempts. Try again later.",
  },
});

// Access token refresh protection
export const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 60,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many token refresh requests. Try again later.",
  },
});

// Checkout protection
export const checkoutLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,

  standardHeaders: "draft-8",
  legacyHeaders: false,

  message: {
    success: false,
    message:
      "Too many checkout requests. Try again later.",
  },
});
