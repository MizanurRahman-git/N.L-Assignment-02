import { pool } from "../../config/db";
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

  if(user.rowCount === 1){
    throw new Error("email already registered")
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


export const authService = {
  createUserIntoDB,
};