import { Router } from "express";
import { authController } from "./auth.controller";

const router = Router()

router.post('/auth/signup', authController.registration)
router.post('/auth/login', authController.login)

export const userRoute = router;