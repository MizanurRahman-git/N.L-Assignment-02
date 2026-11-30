import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";

const router = Router();

router.post("/bookings",authMiddleware.verifyToken, bookingController.createBookings)
router.get('/bookings', authMiddleware.verifyToken, bookingController.getAllBookings)
router.patch('/bookings/:id/cancel', authMiddleware.verifyToken, bookingController.cancelledBooking)
export const bookingRoute = router;
