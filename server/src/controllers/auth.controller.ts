
import type {
  Request,
  Response,
  CookieOptions,
} from "express";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import prisma from "../config/prisma";
import { logger } from "../config/logger";

import { asyncHandler } from "../utils/asyncHandler";
import { ApiError } from "../utils/ApiError";
import { ApiResponse } from "../utils/ApiResponse";
import { hashToken } from "../utils/hashToken";

import {
  setCache,
  delCache,
} from "../utils/redisUtils";

import {
  generateAccessToken,
  generateRefreshToken,
} from "../utils/generateTokens";

// ==========================================
// Authentication cookie configuration
// ==========================================

const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure:
    process.env.COOKIE_SECURE !== undefined
      ? process.env.COOKIE_SECURE === "true"
      : process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

// Match cookie expiration to JWT expiration
const getRefreshCookieOptions = (
  token: string
): CookieOptions => {
  const decoded = jwt.decode(token);

  if (
    !decoded ||
    typeof decoded === "string" ||
    typeof decoded.exp !== "number"
  ) {
    throw new ApiError(
      500,
      "Authentication configuration error"
    );
  }

  return {
    ...authCookieOptions,
    expires: new Date(decoded.exp * 1000),
  };
};

// ==========================================
// Register
// ==========================================

const register = asyncHandler(
  async (req: Request, res: Response) => {
    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      logger.warn("Duplicate registration attempt");

      throw new ApiError(
        400,
        "User already exists"
      );
    }

    const hashedPassword = await bcrypt.hash(
      password,
      10
    );

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    logger.info("User registered successfully");

    return res.status(201).json(
      new ApiResponse(
        201,
        user,
        "User registered successfully"
      )
    );
  }
);

// ==========================================
// Login
// ==========================================

const login = asyncHandler(
  async (req: Request, res: Response) => {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      logger.warn("Authentication failed");

      throw new ApiError(
        401,
        "Invalid credentials"
      );
    }

    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      logger.warn("Authentication failed");

      throw new ApiError(
        401,
        "Invalid credentials"
      );
    }

    // Generate access token
    const accessToken = generateAccessToken({
      id: user.id,
      role: user.role,
    });

    // Generate unique refresh token
    const refreshToken = generateRefreshToken({
      id: user.id,
    });

    const refreshCookieOptions =
      getRefreshCookieOptions(refreshToken);

    // Store only the SHA-256 hash
    const updatedUser = await prisma.user.update({
      where: {
        id: user.id,
      },

      data: {
        refreshToken: hashToken(refreshToken),
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    // Retained for compatibility with existing
    // session cache operations
    await setCache(
      `session:${user.id}`,
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      60 * 60
    );

    logger.info("Login successful");

    return res
      .status(200)
      .set("Cache-Control", "no-store")

      // Remove any legacy access-token cookie
      .clearCookie(
        "accessToken",
        authCookieOptions
      )

      // Refresh token is delivered only as a cookie
      .cookie(
        "refreshToken",
        refreshToken,
        refreshCookieOptions
      )

      .json(
        new ApiResponse(
          200,
          {
            user: updatedUser,
            accessToken,
          },
          "Login successful"
        )
      );
  }
);

// ==========================================
// Refresh access token
// ==========================================

const refreshAccessToken = asyncHandler(
  async (req: Request, res: Response) => {
    // Read refresh token exclusively from cookies
    const refreshToken: unknown =
      req.cookies?.refreshToken;

    if (
      typeof refreshToken !== "string" ||
      !refreshToken
    ) {
      throw new ApiError(
        401,
        "Refresh token missing"
      );
    }

    // Validate authentication configuration
    const refreshSecret =
      process.env.JWT_REFRESH_SECRET;

    if (!refreshSecret) {
      logger.error(
        "JWT refresh secret is not configured"
      );

      throw new ApiError(
        500,
        "Authentication configuration error"
      );
    }

    // Verify signature, algorithm and expiration
    let decoded: string | jwt.JwtPayload;

    try {
      decoded = jwt.verify(
        refreshToken,
        refreshSecret,
        {
          algorithms: ["HS256"],
        }
      );
    } catch {
      throw new ApiError(
        401,
        "Invalid or expired refresh token"
      );
    }

    // Validate JWT payload
    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "string" ||
      !decoded.id
    ) {
      throw new ApiError(
        401,
        "Invalid refresh token"
      );
    }

    const incomingTokenHash =
      hashToken(refreshToken);

    // Retrieve current user and refresh-token hash
    const user = await prisma.user.findUnique({
      where: {
        id: decoded.id,
      },

      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        refreshToken: true,
      },
    });

    // Reject invalid, revoked or rotated tokens
    if (
      !user ||
      user.refreshToken !== incomingTokenHash
    ) {
      logger.warn(
        "Invalid or previously used refresh token"
      );

      throw new ApiError(
        401,
        "Invalid refresh token"
      );
    }

    // Generate new token pair
    const newAccessToken = generateAccessToken({
      id: user.id,
      role: user.role,
    });

    const newRefreshToken = generateRefreshToken({
      id: user.id,
    });

    const newRefreshTokenHash =
      hashToken(newRefreshToken);

    const refreshCookieOptions =
      getRefreshCookieOptions(newRefreshToken);

    // Atomic refresh-token rotation
    const result = await prisma.user.updateMany({
      where: {
        id: user.id,
        refreshToken: incomingTokenHash,
      },

      data: {
        refreshToken: newRefreshTokenHash,
      },
    });

    // Reject concurrent rotation attempts
    if (result.count !== 1) {
      logger.warn(
        "Refresh token rotation rejected"
      );

      throw new ApiError(
        401,
        "Invalid refresh token"
      );
    }

    logger.info(
      "Refresh token rotated successfully"
    );

    return res
      .status(200)
      .set("Cache-Control", "no-store")

      // Remove any legacy access-token cookie
      .clearCookie(
        "accessToken",
        authCookieOptions
      )

      // Deliver rotated refresh token as a cookie
      .cookie(
        "refreshToken",
        newRefreshToken,
        refreshCookieOptions
      )

      .json(
        new ApiResponse(
          200,
          {
            accessToken: newAccessToken,

            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              role: user.role,
            },
          },
          "Access token refreshed"
        )
      );
  }
);

// ==========================================
// Logout
// ==========================================

// const logout = asyncHandler(
//   async (req: Request, res: Response) => {
//     const userId = req.user?.id;

//     if (!userId) {
//       throw new ApiError(
//         401,
//         "Unauthorized"
//       );
//     }

//     // Revoke stored refresh-token hash
//     await prisma.user.update({
//       where: {
//         id: userId,
//       },

//       data: {
//         refreshToken: null,
//       },
//     });

//     await delCache(`session:${userId}`);

//     logger.info("Logout successful");

//     return res
//       .status(200)
//       .set("Cache-Control", "no-store")
//       .clearCookie(
//         "accessToken",
//         authCookieOptions
//       )
//       .clearCookie(
//         "refreshToken",
//         authCookieOptions
//       )
//       .json(
//         new ApiResponse(
//           200,
//           {},
//           "Logged out successfully"
//         )
//       );
//   }
// );


const logout = asyncHandler(
  async (req: Request, res: Response) => {

    // 1. Retrieve refresh token from cookie
    const refreshToken: unknown = req.cookies?.refreshToken;

    // 2. Attempt to revoke the current session
    if (
      typeof refreshToken === "string" &&
      refreshToken.length > 0
    ) {
      const refreshSecret =
        process.env.JWT_REFRESH_SECRET;

      if (!refreshSecret) {
        logger.error(
          "JWT refresh secret is not configured"
        );

        throw new ApiError(
          500,
          "Authentication configuration error"
        );
      }

      let decoded: string | jwt.JwtPayload | null =
        null;

      // 3. Verify refresh-token signature and expiry
      try {
        decoded = jwt.verify(
          refreshToken,
          refreshSecret,
          {
            algorithms: ["HS256"],
          }
        );
      } catch {
        logger.debug(
          "Logout requested with invalid or expired refresh token"
        );
      }

      // 4. Validate the decoded payload
      if (
        decoded &&
        typeof decoded !== "string" &&
        typeof decoded.id === "string" &&
        decoded.id.length > 0
      ) {
        const userId = decoded.id;
        const tokenHash = hashToken(refreshToken);

        // 5. Atomically revoke only the matching session
        const result = await prisma.user.updateMany({
          where: {
            id: userId,
            refreshToken: tokenHash,
          },
          data: {
            refreshToken: null,
          },
        });

        // 6. Invalidate cache only if session was revoked
        if (result.count === 1) {
          await delCache(`session:${userId}`);

          logger.info(
            "Refresh session revoked successfully"
          );
        } else {
          logger.debug(
            "Refresh session already revoked or replaced"
          );
        }
      }
    }

    // 7. Clear browser authentication cookies
    logger.info("Logout completed");

    return res
      .status(200)
      .set("Cache-Control", "no-store")
      .clearCookie(
        "accessToken",
        authCookieOptions
      )
      .clearCookie(
        "refreshToken",
        authCookieOptions
      )
      .json(
        new ApiResponse(
          200,
          {},
          "Logged out successfully"
        )
      );
  }
);


export {
  register,
  login,
  refreshAccessToken,
  logout,
};
