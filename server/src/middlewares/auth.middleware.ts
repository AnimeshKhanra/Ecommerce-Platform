
import type {
  Request,
  Response,
  NextFunction,
} from "express";

import jwt, { type JwtPayload } from "jsonwebtoken";

import { ApiError } from "../utils/ApiError";
import { asyncHandler } from "../utils/asyncHandler";
import prisma from "../config/prisma";

export const authMiddleware = asyncHandler(
  async (
    req: Request,
    _res: Response,
    next: NextFunction
  ) => {
    const authHeader = req.headers.authorization;

    // Validate Authorization header
    const match = authHeader?.match(
      /^Bearer\s+(\S+)$/i
    );

    if (!match) {
      throw new ApiError(
        401,
        "Authentication required"
      );
    }

    const token = match[1];

    const accessSecret =
      process.env.JWT_ACCESS_SECRET;

    if (!accessSecret) {
      throw new ApiError(
        500,
        "Authentication configuration error"
      );
    }

    let decoded: string | JwtPayload;

    // Verify the access token
    try {
      decoded = jwt.verify(
        token,
        accessSecret,
        {
          algorithms: ["HS256"],
        }
      );
    } catch (error: unknown) {
      if (error instanceof jwt.TokenExpiredError) {
        throw new ApiError(
          401,
          "Access token expired"
        );
      }

      throw new ApiError(
        401,
        "Invalid access token"
      );
    }

    // Validate the decoded payload
    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "string" ||
      !decoded.id
    ) {
      throw new ApiError(
        401,
        "Invalid access token"
      );
    }

    // Retrieve current user and permissions
    const user = await prisma.user.findUnique({
      where: {
        id: decoded.id,
      },

      select: {
        id: true,
        role: true,
      },
    });

    if (!user) {
      throw new ApiError(
        401,
        "Invalid access token"
      );
    }

    // Attach verified identity
    req.user = {
      id: user.id,
      role: user.role,
    };

    next();
  }
);




// import { Request, Response, NextFunction } from "express";
// import jwt, { Secret } from "jsonwebtoken";
// import { ApiError } from "../utils/ApiError";
// import { asyncHandler } from "../utils/asyncHandler";
// import { getCache, setCache } from "../utils/redisUtils";
// import prisma from "../config/prisma";

// export const authMiddleware = asyncHandler (async (
//     req: Request,
//     res: Response,
//     next: NextFunction
// ) => {
//         const authHeader = req.headers.authorization;
    
//         if(!authHeader || !authHeader?.startsWith("Bearer ")){
//             throw new ApiError(401, "Missing or malformed Authorization header. Expected: Bearer <token>");
//         }
    
//         const token = authHeader.split(" ")[1];
//         if(!token){
//             throw new ApiError(400, "Token is empty");
//         }

//         // console.log(process.env.JWT_ACCESS_SECRET!)
//         const decodedToken = jwt.verify(
//             token,
//             process.env.JWT_ACCESS_SECRET as Secret,
//         ) as {
//             id: string;
//             role: string;
//         }
//         // console.log(decodedToken)
//         // console.log(decodedToken.id)
//         // console.log(decodedToken.role)

//         const cachedUser = await getCache<any>(`session:${decodedToken.id}`);

//         if (cachedUser) {
//             req.user = cachedUser;
//             return next();
//         }

//         const user = await prisma.user.findUnique({
//             where: { id: decodedToken.id }
//         });
//         // console.log(user)

//         if(!user){
//             throw new ApiError(400, "Invalid access token");
//         }

//         await setCache(
//             `session:${user.id}`,
//             {
//                 id: user.id,
//                 role: user.role,
//             },
//             3600
//         )
    
//         req.user = {
//             id: user.id,
//             role: user.role
//         }
            
//         next();
//     }
// )
