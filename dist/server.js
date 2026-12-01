
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";
import cors from "cors";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.join(process.cwd(), ".env") });
var config = {
  port: process.env.PORT,
  connection_string: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires: process.env.JWT_EXPIRES_IN || "1d"
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.connection_string
});
var initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,

                role VARCHAR(30) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),

                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            );
        `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS events (
                id SERIAL PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                description TEXT NOT NULL,
                category VARCHAR(100) NOT NULL,
                date TIMESTAMP NOT NULL,
                location TEXT NOT NULL,
                total_seats INT NOT NULL CHECK (total_seats > 0),

                available_seats INT NOT NULL
                    CHECK (
                        available_seats >= 0
                        AND available_seats <= total_seats
                    ),

                price NUMERIC(10, 2) NOT NULL
                    CHECK (price >= 0),

                organizer_id INT NOT NULL
                    REFERENCES users(id),

                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW()
            );
        `);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings (
                id SERIAL PRIMARY KEY,

                event_id INT NOT NULL
                    REFERENCES events(id) ON DELETE CASCADE,

                attendee_id INT NOT NULL
                    REFERENCES users(id),

                tickets_booked INT NOT NULL
                    CHECK (tickets_booked > 0),

                total_price NUMERIC(10, 2) NOT NULL,

                status VARCHAR(20) NOT NULL DEFAULT 'confirmed'
                    CHECK (status IN ('confirmed', 'cancelled')),

                created_at TIMESTAMPTZ DEFAULT NOW(),
                updated_at TIMESTAMPTZ DEFAULT NOW()
            );
        `);
    console.log("Database Connected");
  } catch (error) {
    console.log(error);
  }
};

// src/utils/jwtHelpers.ts
import jwt from "jsonwebtoken";
var generateToken = (payload) => {
  return jwt.sign(payload, env_default.jwt_secret, {
    expiresIn: "1d"
  });
};
var verifyToken = (token) => {
  return jwt.verify(token, env_default.jwt_secret);
};
var jwtHelpers = { generateToken, verifyToken };

// src/utils/passwordHelpers.ts
import bcrypt from "bcryptjs";
var hashPassword = async (plainPassword) => {
  return await bcrypt.hash(plainPassword, 10);
};
var compareHash = async (plainPassword, hashPassword2) => {
  return await bcrypt.compare(plainPassword, hashPassword2);
};
var passwordHelpers = {
  hashPassword,
  compareHash
};

// src/modules/auth/auth.service.ts
var createUserIntoDB = async (payload) => {
  const { name, email, password, role } = payload;
  const hashPassword2 = await passwordHelpers.hashPassword(password);
  const user = await pool.query(
    `
        SELECT * FROM users WHERE email=$1
        `,
    [email]
  );
  if (user.rowCount === 1) {
    throw {
      statusCode: 409,
      message: "email already registered"
    };
  }
  const result = await pool.query(
    `
            INSERT INTO users(name,email,password,role) VALUES($1,$2,$3,COALESCE($4, 'attendee')) RETURNING *
            `,
    [name, email, hashPassword2, role]
  );
  delete result.rows[0].password;
  return result.rows[0];
};
var login = async (email, password) => {
  const isUserExists = await pool.query(`SELECT * FROM users WHERE email=$1`, [
    email
  ]);
  const user = isUserExists.rows[0];
  const cmppassword = await passwordHelpers.compareHash(
    password,
    user.password
  );
  if (!user || !cmppassword) {
    throw {
      statusCode: 401,
      message: "invalid email or password "
    };
  }
  const token = jwtHelpers.generateToken({
    id: user.id,
    role: user.role
  });
  delete user.password;
  delete user.created_at;
  delete user.updated_at;
  return { user, token };
};
var authService = {
  createUserIntoDB,
  login
};

// src/modules/auth/auth.controller.ts
var registration = async (req, res) => {
  try {
    const result = await authService.createUserIntoDB(req.body);
    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var login2 = async (req, res) => {
  try {
    const { email, password } = req.body;
    const { user, token } = await authService.login(email, password);
    res.status(200).send({
      success: true,
      message: "Login successful",
      data: {
        token,
        user
      }
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var authController = {
  registration,
  login: login2
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/auth/signup", authController.registration);
router.post("/auth/login", authController.login);
var userRoute = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.service.ts
var createEventsIntoDB = async (payload) => {
  const { title, description, category, location, total_seats, price, date } = payload.data;
  const { id, role } = payload.user;
  if (!role || !id) {
    throw {
      statusCode: 401,
      message: "missing/invalid token"
    };
  }
  if (role !== "organizer") {
    throw {
      statusCode: 403,
      message: "caller is not an organizer"
    };
  }
  const result = await pool.query(
    `
            INSERT INTO events(title,description,category,date,location,total_seats,price,organizer_id, available_seats) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *
            `,
    [
      title,
      description,
      category,
      date,
      location,
      total_seats,
      price,
      id,
      total_seats
    ]
  );
  return result.rows[0];
};
var getAllEventsFromDB = async (search) => {
  let sql = `SELECT * FROM events`;
  let params = [];
  if (search) {
    sql = `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1`;
    params = [`%${search}%`];
  }
  const result = await pool.query(sql, params);
  return result.rows;
};
var getSingleEventDB = async (id) => {
  if (id < 1) {
    throw {
      statusCode: 400,
      message: "invalid id"
    };
  }
  const result = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [id]
  );
  if (result.rowCount === 0) {
    throw {
      statusCode: 404,
      message: "event not found"
    };
  }
  const userId = result.rows[0].organizer_id;
  const user = await pool.query(
    `
        SELECT * FROM users WHERE id=$1
        `,
    [userId]
  );
  const {
    id: eventId,
    title,
    description,
    category,
    date,
    location,
    total_seats,
    available_seats,
    price,
    organizer_id,
    created_at,
    updated_at
  } = result.rows[0];
  const { id: user_id, name, email } = user.rows[0];
  const userInfo = {
    id: user_id,
    name,
    email
  };
  const finalResult = {
    id: eventId,
    title,
    description,
    category,
    date,
    location,
    total_seats,
    available_seats,
    price,
    organizer_id,
    userInfo,
    created_at,
    updated_at
  };
  return finalResult;
};
var updateEventFromDB = async (id, user, payload) => {
  if (id < 1) {
    throw {
      statusCode: 400,
      message: "invalid id"
    };
  }
  const event = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [id]
  );
  if (event.rowCount === 0) {
    throw {
      statusCode: 404,
      message: "event not found"
    };
  }
  if (user.id !== event.rows[0].organizer_id) {
    throw {
      statusCode: 403,
      message: "not the owner"
    };
  }
  const {
    price,
    total_seats,
    location,
    date,
    category,
    description,
    title,
    available_seats
  } = payload;
  const result = await pool.query(
    `
            UPDATE events 
            SET
            title = COALESCE($1, title),
            description = COALESCE($2, description),
            category = COALESCE($3, category),
            date = COALESCE($4, date),
            location = COALESCE($5, location),
            total_seats = COALESCE($6, total_seats),
            available_seats = COALESCE($7, available_seats),
            price = COALESCE($8, price),
            updated_At = NOW() 
            WHERE id = $9 RETURNING *
            `,
    [
      title ?? null,
      description ?? null,
      category ?? null,
      date ?? null,
      location ?? null,
      total_seats ?? null,
      available_seats ?? null,
      price ?? null,
      id
    ]
  );
  return result.rows[0];
};
var deleteSingleEventFromDB = async (id, user) => {
  const { role, id: user_id } = user;
  if (role !== "organizer") {
    throw {
      statusCode: 403,
      message: "not the owner"
    };
  }
  const isEvent = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [id]
  );
  if (!isEvent.rowCount) {
    throw {
      statusCode: 404,
      message: "event not found"
    };
  }
  if (isEvent.rows[0].organizer_id !== user_id) {
    throw {
      statusCode: 403,
      message: "not the owner "
    };
  }
  const isEventBooked = await pool.query(
    `
        SELECT * FROM bookings WHERE event_id=$1
        `,
    [id]
  );
  const event = isEventBooked.rows[0];
  if (event?.status === "confirmed") {
    throw {
      statusCode: 400,
      message: "event has confirmed bookings"
    };
  }
  const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
  return null;
};
var eventsService = {
  createEventsIntoDB,
  getAllEventsFromDB,
  getSingleEventDB,
  updateEventFromDB,
  deleteSingleEventFromDB
};

// src/modules/event/event.controller.ts
var createEvent = async (req, res) => {
  try {
    const data = {
      data: req.body,
      user: req.user
    };
    const result = await eventsService.createEventsIntoDB(data);
    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var getAllEvents = async (req, res) => {
  try {
    const result = await eventsService.getAllEventsFromDB(
      req.query.search
    );
    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error?.message
    });
  }
};
var getSingleEvents = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await eventsService.getSingleEventDB(id);
    res.status(200).json({
      success: true,
      message: "Event created successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var updateSingleEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const data = req.body;
    const result = await eventsService.updateEventFromDB(id, user, data);
    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var deleteSingleEvent = async (req, res) => {
  try {
    const { id } = req.params;
    const user = req.user;
    const result = await eventsService.deleteSingleEventFromDB(
      id,
      user
    );
    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var eventsController = {
  createEvent,
  getAllEvents,
  getSingleEvents,
  updateSingleEvent,
  deleteSingleEvent
};

// src/middlewares/auth.middleware.ts
var verifyToken2 = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new Error("Access Denied! Token not found!");
  }
  try {
    const decoded = jwtHelpers.verifyToken(authHeader);
    req.user = decoded;
    next();
  } catch {
    throw new Error("Invalid or expired token.");
  }
};
var authMiddleware = { verifyToken: verifyToken2 };

// src/modules/event/event.route.ts
var router2 = Router2();
router2.post("/events", authMiddleware.verifyToken, eventsController.createEvent);
router2.get("/events", eventsController.getAllEvents);
router2.get("/events/:id", eventsController.getSingleEvents);
router2.patch("/events/:id", authMiddleware.verifyToken, eventsController.updateSingleEvent);
router2.delete("/events/:id", authMiddleware.verifyToken, eventsController.deleteSingleEvent);
var eventRoute = router2;

// src/modules/booking/booking.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/booking.service.ts
var createBookingIntoDB = async (user, payload) => {
  const { id } = user;
  const { event_id, tickets_booked } = payload;
  if (event_id < 1) {
    throw {
      statusCode: 400,
      message: "invalid id"
    };
  }
  if (tickets_booked < 1) {
    throw {
      statusCode: 400,
      message: "invalid number"
    };
  }
  const event = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [event_id]
  );
  if (event.rowCount === 0) {
    throw {
      statusCode: 404,
      message: "event not found"
    };
  }
  if (event.rows[0].organizer_id === id) {
    throw {
      statusCode: 403,
      message: "organizers cannot book their own events"
    };
  }
  const eventDate = new Date(event.rows[0].date);
  if (eventDate <= /* @__PURE__ */ new Date()) {
    throw {
      statusCode: 400,
      message: "event already passed"
    };
  }
  if (event.rows[0].available_seats < tickets_booked) {
    throw {
      statusCode: 400,
      message: "Sold Out / Insufficient seats"
    };
  }
  const total_price = event.rows[0].price * tickets_booked;
  const afterBookingAvailableSeats = event.rows[0].available_seats - tickets_booked;
  const result = await pool.query(
    `
            INSERT INTO bookings(event_id,attendee_id,tickets_booked,total_price) VALUES($1,$2,$3,$4) RETURNING *
            `,
    [event_id, id, tickets_booked, total_price]
  );
  const updateEventSeats = await pool.query(
    `
            UPDATE events 
            SET
            available_seats = COALESCE($1, available_seats),
            updated_At = NOW() 
            WHERE id = $2 RETURNING *
            `,
    [afterBookingAvailableSeats ?? null, event_id]
  );
  return result.rows[0];
};
var getAllBookingsFromDB = async (user) => {
  const { id } = user;
  if (!id) {
    throw {
      statusCode: 401,
      message: "missing/invalid token"
    };
  }
  const result = await pool.query(
    `
      SELECT
        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'id', b.id,
              'event', JSON_BUILD_OBJECT(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
              ),
              'tickets_booked', b.tickets_booked,
              'total_price', b.total_price,
              'status', b.status,
              'created_at', b.created_at
            )
            ORDER BY b.created_at DESC
          ),
          '[]'::json
        ) AS bookings

      FROM bookings AS b

      INNER JOIN events AS e
      ON b.event_id = e.id

      WHERE b.attendee_id = $1;
    `,
    [id]
  );
  return result.rows[0].bookings;
};
var cancelledBookingFromDB = async (id, user) => {
  const { id: user_id } = user;
  const findBooked = await pool.query(
    `
        SELECT * FROM bookings WHERE id=$1
        `,
    [id]
  );
  if (findBooked.rowCount === 0) {
    throw {
      statusCode: 404,
      message: "booking not found"
    };
  }
  if (findBooked.rows[0].attendee_id !== user_id) {
    throw {
      statusCode: 403,
      message: "booking belongs to another user"
    };
  }
  if (findBooked.rows[0].status === "cancelled") {
    throw {
      statusCode: 409,
      message: "already cancelled"
    };
  }
  const eventID = findBooked.rows[0].event_id;
  const findEvent = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [eventID]
  );
  const eventDate = new Date(findEvent.rows[0].date);
  if (eventDate <= /* @__PURE__ */ new Date()) {
    throw {
      statusCode: 400,
      message: "event already passed"
    };
  }
  const status = "cancelled";
  const updateBookings = await pool.query(
    ` UPDATE bookings SET status = COALESCE($1, status), updated_At = NOW() 
            WHERE id = $2 RETURNING *`,
    [status ?? null, id]
  );
  const afterCancelledEventAvailableSeats = updateBookings.rows[0].tickets_booked + findEvent.rows[0].available_seats;
  const updateEventSeats = await pool.query(
    `
            UPDATE events 
            SET
            available_seats = COALESCE($1, available_seats),
            updated_At = NOW() 
            WHERE id = $2 RETURNING *
            `,
    [afterCancelledEventAvailableSeats ?? null, eventID]
  );
  return updateBookings.rows[0];
};
var bookingService = {
  createBookingIntoDB,
  getAllBookingsFromDB,
  cancelledBookingFromDB
};

// src/modules/booking/booking.controller.ts
var createBookings = async (req, res) => {
  try {
    const data = req.body;
    const user = req.user;
    const result = await bookingService.createBookingIntoDB(user, data);
    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var getAllBookings = async (req, res) => {
  try {
    const user = req.user;
    const result = await bookingService.getAllBookingsFromDB(user);
    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var cancelledBooking = async (req, res) => {
  try {
    const user = req.user;
    const { id } = req.params;
    const result = await bookingService.cancelledBookingFromDB(id, user);
    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error?.message
    });
  }
};
var bookingController = {
  createBookings,
  getAllBookings,
  cancelledBooking
};

// src/modules/booking/booking.route.ts
var router3 = Router3();
router3.post("/bookings", authMiddleware.verifyToken, bookingController.createBookings);
router3.get("/bookings", authMiddleware.verifyToken, bookingController.getAllBookings);
router3.patch("/bookings/:id/cancel", authMiddleware.verifyToken, bookingController.cancelledBooking);
var bookingRoute = router3;

// src/middlewares/error.middleware.ts
var globalErrorHandle = (err, req, res, next) => {
  res.status(500).json({
    success: false,
    message: err.message || "Internal Server Error"
  });
};
var error_middleware_default = globalErrorHandle;

// src/app.ts
var app = express();
var corsOptions = {
  origin: "http://localhost:8000",
  optionsSuccessStatus: 200
};
app.use(cors(corsOptions));
app.use(express.json());
app.use("/api/v1", userRoute);
app.use("/api/v1", eventRoute);
app.use("/api/v1", bookingRoute);
app.use(error_middleware_default);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is Root Route",
    author: "EventHive"
  });
});
var app_default = app;

// src/server.ts
var port = env_default.port || 8e3;
var main = () => {
  try {
    initDB();
    app_default.listen(port, () => {
      console.log(`Server Running with ${port} port...`);
    });
  } catch (error) {
    console.error("Failed to connect Server...", error);
  }
};
main();
//# sourceMappingURL=server.js.map