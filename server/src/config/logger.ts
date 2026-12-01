import winston from "winston";

const {
  combine,
  timestamp,
  errors,
  json,
  colorize,
  printf,
  splat,
} = winston.format;

const isProduction =
  process.env.NODE_ENV === "production";

// Structured JSON format
const jsonFormat = combine(
  timestamp(),
  errors({ stack: true }),
  splat(),
  json()
);

// Human-readable development format
const developmentFormat = combine(
  timestamp(),
  errors({ stack: true }),
  splat(),
  colorize(),

  printf(
    ({
      level,
      message,
      timestamp,
      stack,
      ...metadata
    }) => {
      const extra =
        Object.keys(metadata).length > 0
          ? ` ${JSON.stringify(metadata)}`
          : "";

      return `[${timestamp}] ${level}: ${
        stack || message
      }${extra}`;
    }
  )
);

const transports: winston.transport[] = [
  new winston.transports.Console({
    format: isProduction
      ? jsonFormat
      : developmentFormat,

    stderrLevels: ["error"],
  }),
];

// Local file logging only outside production
if (!isProduction) {
  transports.push(
    new winston.transports.File({
      filename: "logs/error.log",
      level: "error",
      format: jsonFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3,
    }),

    new winston.transports.File({
      filename: "logs/combined.log",
      format: jsonFormat,
      maxsize: 5 * 1024 * 1024,
      maxFiles: 3,
    })
  );
}

export const logger = winston.createLogger({
  level:
    process.env.LOG_LEVEL ||
    (isProduction ? "info" : "debug"),

  defaultMeta: {
    service: "ecommerce-backend",
    environment:
      process.env.NODE_ENV || "development",
  },

  format: jsonFormat,

  transports,
});
