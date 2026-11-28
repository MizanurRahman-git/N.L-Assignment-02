import {  Request, Response, NextFunction } from "express";

import { JwtPayload } from "jsonwebtoken";
import { jwtHelpers } from "../utils/jwtHelpers";

const verifyToken = async (req: Request, res:Response, next:NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new Error("Access Denied! Token not found!");
  }

  try {
    const decoded = jwtHelpers.verifyToken(authHeader);
    req.user = decoded as JwtPayload;
    next();
  } catch {
    throw new Error("Invalid or expired token.");
  }
};

// const authorizedRoles = (...roles: string[]) => {
//   return (req: Request, res: Response, next: NextFunction) => {
//     if (!req.user || !roles.includes(req.user.role)) {
//       const error = new Error("Forbidden: You don't have access!");
//       error.statusCode = 403;
//       throw error;
//     }
//     next();
//   };
// };

export const authMiddleware = { verifyToken,} //authorizedRoles };
