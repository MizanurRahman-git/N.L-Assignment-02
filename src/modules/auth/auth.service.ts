import { pool } from "../../config/db";
import { jwtHelpers } from "../../utils/jwtHelpers";
import { passwordHelpers } from "../../utils/passwordHelpers";
import { IUser } from "./auth.interface";

const createUserIntoDB = async (payload: IUser) => {
  const { name, email, password, role } = payload;
  const hashPassword = await passwordHelpers.hashPassword(password);

  const user = await pool.query(
    `
        SELECT * FROM users WHERE email=$1
        `,
    [email],
  );

  if (user.rowCount === 1) {
    throw {
      statusCode: 409,
      message: "email already registered",
    };
  }
  const result = await pool.query(
    `
            INSERT INTO users(name,email,password,role) VALUES($1,$2,$3,COALESCE($4, 'attendee')) RETURNING *
            `,
    [name, email, hashPassword, role],
  );

  delete result.rows[0].password;
  return result.rows[0];
};

const login = async (email: string, password: string) => {
  const isUserExists = await pool.query(`SELECT * FROM users WHERE email=$1`, [
    email,
  ]);

  const user = isUserExists.rows[0];
  const cmppassword = await passwordHelpers.compareHash(
    password,
    user.password,
  );

  if (!user || !cmppassword) {
    throw {
      statusCode: 401,
      message: "invalid email or password ",
    };
  }

  const token = jwtHelpers.generateToken({
    id: user.id,
    role: user.role,
  });

  delete user.password;
  delete user.created_at;
  delete user.updated_at;
  return { user, token };
};

export const authService = {
  createUserIntoDB,
  login,
};
