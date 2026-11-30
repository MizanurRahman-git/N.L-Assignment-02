import type { Request, Response } from "express";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { authService } from "./auth.service";

const registration = async (req: Request, res: Response) => {
   try {
    const result = await authService.createUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message,
    });
  }
};

const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    const { user, token } = await authService.login(email, password);

    res.status(200).send({
      success: true,
      message: "Login successful",
      data: {
        token,
        user,
      },
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message,
    });
  }
};

export const authController = {
    registration,login
}