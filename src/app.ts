import express from "express";
import cors from "cors";
import { userRoute } from "./modules/auth/auth.route";
const app = express();

const corsOptions = {
  origin: "http://localhost:8000",
  optionsSuccessStatus: 200
};

app.use(cors(corsOptions));
app.use(express.json());
app.use('/api/v1', userRoute)

app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is Root Route",
    author: "EventHive",
  });
});

export default app;
