import { Request, Response } from 'express';
import { logger } from '../config/logger';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { ApiResponse } from '../utils/ApiResponse';
import { setCache, delCache } from '../utils/redisUtils';
import {
    generateAccessToken,
    generateRefreshToken,
} from '../utils/generateTokens';
import type { CookieOptions } from "express";


import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/prisma';



const authCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true",
  sameSite: "lax",
  path: "/",
};


const register = asyncHandler(async (req: Request, res: Response) => {

    const { name, email, password } = req.body;

    const existingUser = await prisma.user.findUnique({
        where: { email },
    });

    if (existingUser) {
        logger.warn(`Duplicate registration attempt`);
        throw new ApiError(400, 'User already exists');
    }

    const hashedPassword = await bcrypt.hash(password, 10);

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
        }
    });

    logger.info(`Duplicate registration attempt`);

    // const { password: _, refreshToken, ...safeUser } = user;

    return res
        .status(201)
        .json(new ApiResponse(201, user, 'User registered successfully'));
});

const login = asyncHandler(async (req: Request, res: Response) => {

    const { email, password } = req.body;

    const user = await prisma.user.findUnique({
        where: { email },
    });


    if (!user) {
        logger.warn("Authentication failed");
        throw new ApiError(401, "Invalid credentials");
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
        logger.warn("Authentication failed");
        throw new ApiError(401, "Invalid credentials");
    }

    const accessToken = generateAccessToken({
        id: user.id,
        role: user.role,
    });
    // console.log("Access token --> "+ accessToken)

    const refreshToken = generateRefreshToken({
        id: user.id,
    });

    const updatedUser = await prisma.user.update({
        where: {
            id: user.id,
        },
        data: {
            refreshToken,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
        }
    });
    // console.log(updatedUser);

    await setCache(
        `session:${user.id}`,
        {
            id: user.id,
            email: user.email,
            role: user.role,
        },
        60 * 60
    );

    logger.info(`Login successful`);



    return res
        .status(200)
        .cookie("accessToken", accessToken, authCookieOptions)
        .cookie("refreshToken", refreshToken, authCookieOptions)
        .json(
            new ApiResponse(
                200,
                { user: updatedUser, accessToken, refreshToken },
                'Login successful'
            )
        );
});

const refreshAccessToken = asyncHandler(async (req: Request, res: Response) => {
    const { refreshToken } = req.body;

    if (!refreshToken) {
        throw new ApiError(401, 'Refresh token missing');
    }


    const refreshSecret = process.env.JWT_REFRESH_SECRET;

    if (!refreshSecret) {
        logger.error("JWT refresh secret is not configured");

        throw new ApiError(
            500,
            "Authentication configuration error"
        );
    }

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


    const user = await prisma.user.findUnique({
        where: {
            id: decoded.id,
        },
    });

    if (!user || user.refreshToken !== refreshToken) {
        logger.warn(`Invalid refresh token attempt`);
        throw new ApiError(401, 'Invalid refresh token');
    }

    const accessToken = generateAccessToken({
        id: user.id,
        role: user.role,
    });

    logger.info(`Access token refreshed`);

    return res
        .status(200)
        .json(new ApiResponse(200, { accessToken }, 'Access token refreshed'));
});

const logout = asyncHandler(async (req: Request, res: Response) => {

    const userId = req.user?.id;
    // console.log(userId);

    if (!userId) throw new ApiError(401, "Unauthorized");


    await prisma.user.update({
        where: {
            id: userId,
        },
        data: {
            refreshToken: null,
        },
    });

    await delCache(`session:${userId}`);

    logger.info(`Logout successful`);

    return res
        .status(200)
        .clearCookie("accessToken", authCookieOptions)
        .clearCookie("refreshToken", authCookieOptions)
        .json(new ApiResponse(200, {}, 'Logged out successfully'));
});



export {
    register,
    login,
    refreshAccessToken,
    logout
};
