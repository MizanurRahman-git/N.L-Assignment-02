import express from "express";
import cors from "cors";
import { userRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";
import globalErrorHandler from "./middlewares/globalErrorHandler";
const app = express();

const corsOptions = {
  origin: "http://localhost:8000",
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());
app.use('/api/v1', userRoute)
app.use('/api/v1', eventRoute)
app.use('/api/v1', bookingRoute)

app.use(globalErrorHandler)
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is Root Route",
    author: "EventHive",
  });
});

export default app;
