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

  console.log(result);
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

export const eventsService = {
  createEventsIntoDB,
  getAllEventsFromDB,
  getSingleEventDB,
};
