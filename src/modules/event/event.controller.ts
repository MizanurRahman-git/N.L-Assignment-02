import type { Request, Response } from "express";
import { eventsService } from "./event.service";

const createEvent = async (req:Request, res:Response)=> {
try {
    const data = {
        data: req.body,
        user: req.user
    }
    const result = await eventsService.createEventsIntoDB(data)
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data:result,
    });
} catch (error: any) {
    res.status(409).json({
      success: false,
      message: error?.message,
    });
  }
}

const getAllEvents = async (req:Request, res:Response)=> {
    try {
    
    const result = await eventsService.getAllEventsFromDB(req.query.search as string)
    res.status(201).json({
      success: true,
      message: "Events retrieved successfully",
      data:result,
    });
} catch (error: any) {
    res.status(409).json({
      success: false,
      message: error?.message,
    });
  }
}

const getSingleEvents = async(req:Request, res:Response)=> {
    try {
        const { id } = req.params;
    const result = await eventsService.getSingleEventDB(id)
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data:result,
    });
} catch (error: any) {
    res.status(409).json({
      success: false,
      message: error?.message,
    });
  }
}

export const eventsController ={
    createEvent,
    getAllEvents,
    getSingleEvents
}