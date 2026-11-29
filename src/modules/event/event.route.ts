import { Router } from "express";
import { eventsController } from "./event.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";


const router = Router()

router.post('/events',authMiddleware.verifyToken, eventsController.createEvent)
router.get('/events',eventsController.getAllEvents)
router.get('/events/:id',eventsController.getSingleEvents)
router.patch('/events/:id', authMiddleware.verifyToken,eventsController.updateSingleEvent)
router.delete('/events/:id', authMiddleware.verifyToken,eventsController.deleteSingleEvent)


export const eventRoute = router;