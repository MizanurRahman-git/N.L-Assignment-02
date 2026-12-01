import { Request, Response, NextFunction } from "express";

import { JwtPayload } from "jsonwebtoken";
import { jwtHelpers } from "../utils/jwtHelpers";

const verifyToken = async (req: Request, res: Response, next: NextFunction) => {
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

export const authMiddleware = { verifyToken };
