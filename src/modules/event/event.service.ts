import { pool } from "../../config/db";

const createEventsIntoDB = async (payload: any) => {
  const { title, description, category, location, total_seats, price, date } =
    payload.data;
  const { id, role } = payload.user;

  if (!role || !id) {
    throw {
      statusCode: 401,
      message: "missing/invalid token",
    };
  }

  if (role !== "organizer") {
    throw {
      statusCode: 403,
      message: "caller is not an organizer",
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
      total_seats,
    ],
  );

  return result.rows[0];
};

const getAllEventsFromDB = async (search: string) => {
  let sql = `SELECT * FROM events`;
  let params: any[] = [];
  if (search) {
    sql = `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1`;
    params = [`%${search}%`];
  }

  const result = await pool.query(sql, params);

  return result.rows;
};

const getSingleEventDB = async (id: any) => {
  if (id < 1) {
    throw {
      statusCode: 400,
      message: "invalid id",
    };
  }

  const result = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [id],
  );

  if (result.rowCount === 0) {
    throw {
      statusCode: 404,
      message: "event not found",
    };
  }
  const userId = result.rows[0].organizer_id;
  const user = await pool.query(
    `
        SELECT * FROM users WHERE id=$1
        `,
    [userId],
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
    updated_at,
  } = result.rows[0];

  const { id: user_id, name, email } = user.rows[0];
  const userInfo = {
    id: user_id,
    name,
    email,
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
    updated_at,
  };

  return finalResult;
};

const updateEventFromDB = async (id: any, user: any, payload: any) => {
  if (id < 1) {
    throw {
      statusCode: 400,
      message: "invalid id",
    };
  }

  const event = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [id],
  );

  if (event.rowCount === 0) {
    throw {
      statusCode: 404,
      message: "event not found",
    };
  }
  if (user.id !== event.rows[0].organizer_id) {
    throw {
      statusCode: 409,
      message: "not the owner",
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
    available_seats,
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
      id,
    ],
  );

  return result.rows[0];
};

const deleteSingleEventFromDB = async (id: string, user: any) => {
  const { role, id: user_id } = user;
  if (role !== "organizer") {
    throw {
      statusCode: 403,
      message: "not the owner",
    };
  }

  const isEvent = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [id],
  );

  if (!isEvent.rowCount) {
    throw {
      statusCode: 404,
      message: "event not found",
    };
  }
  if (isEvent.rows[0].organizer_id !== user_id) {
    throw {
      statusCode: 403,
      message: "not the owner ",
    };
  }
  const isEventBooked = await pool.query(
    `
        SELECT * FROM bookings WHERE event_id=$1
        `,
    [id],
  );

  const event = isEventBooked.rows[0];
  if (event?.status === "confirmed") {
    throw {
      statusCode: 400,
      message: "event has confirmed bookings",
    };
  }

  const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
  return null;
};

export const eventsService = {
  createEventsIntoDB,
  getAllEventsFromDB,
  getSingleEventDB,
  updateEventFromDB,
  deleteSingleEventFromDB,
};
