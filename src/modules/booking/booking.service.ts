import { pool } from "../../config/db";

const createBookingIntoDB = async (user: any, payload: any) => {
  const { id } = user;
  const { event_id, tickets_booked } = payload;
  if (event_id < 1) {
    throw {
      statusCode: 400,
      message: "invalid id",
    };
  }
  if (tickets_booked < 1) {
    throw {
      statusCode: 400,
      message: "invalid number",
    };
  }
  const event = await pool.query(
    `
        SELECT * FROM events WHERE id=$1
        `,
    [event_id],
  );

  if (event.rowCount === 0) {
    throw {
      statusCode: 404,
      message: "Not Found",
    };
  }

  if (event.rows[0].organizer_id === id) {
    throw {
      statusCode: 403,
      message: "organizers cannot book their own events",
    };
  }

  const eventDate = new Date(event.rows[0].date);
  if (eventDate <= new Date()) {
    throw {
      statusCode: 400,
      message: "Bad Request",
    };
  }

  if (event.rows[0].available_seats < tickets_booked) {
    throw {
      statusCode: 400,
      message: "Sold Out / Insufficient seats",
    };
  }

  const total_price = event.rows[0].price * tickets_booked;
  const afterBookingAvailableSeats =
    event.rows[0].available_seats - tickets_booked;
  const result = await pool.query(
    `
            INSERT INTO bookings(event_id,attendee_id,tickets_booked,total_price) VALUES($1,$2,$3,$4) RETURNING *
            `,
    [event_id, id, tickets_booked, total_price],
  );
  const updateEventSeats = await pool.query(
    `
            UPDATE events 
            SET
            available_seats = COALESCE($1, available_seats),
            updated_At = NOW() 
            WHERE id = $2 RETURNING *
            `,
    [afterBookingAvailableSeats ?? null, event_id],
  );
//   console.log(total_price, afterBookingAvailableSeats);
//   console.log(updateEventSeats.rows[0]);
  return result.rows[0];
};

const getAllBookingsFromDB = async(user:any)=> {
  const {id} = user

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
    [id],
  );
  return result.rows[0].bookings
}

export const bookingService = {
  createBookingIntoDB,
  getAllBookingsFromDB
};
