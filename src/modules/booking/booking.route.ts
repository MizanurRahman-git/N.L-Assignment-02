import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";

const router = Router();

router.post("/bookings",authMiddleware.verifyToken, bookingController.createBookings)
router.get('/bookings', authMiddleware.verifyToken, bookingController.getAllBookings)
export const bookingRoute = router;
