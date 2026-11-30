import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

const createBookings = async(req:Request, res: Response)=> {
try {
    const data = req.body
    const user = req.user
    const result = await bookingService.createBookingIntoDB(user, data)
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data:result,
    });
} catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message,
    });
  }
}

const getAllBookings = async(req:Request, res: Response)=>{
  try {
    const user = req.user
    const result = await bookingService.getAllBookingsFromDB(user)
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data:result,
    });
} catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message,
    });
  }
}

const cancelledBooking = async(req:Request, res: Response)=> {
  try {
    const user = req.user
    const {id} = req.params
    const result = await bookingService.cancelledBookingFromDB(id, user)
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data:result,
    });
} catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message,
    });
  }
}

export const bookingController = {
    createBookings,
    getAllBookings,
    cancelledBooking
}