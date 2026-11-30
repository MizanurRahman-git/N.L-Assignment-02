import { Request, Response, NextFunction } from "express";

const globalErrorHandler = ( error: any, req: Request, res: Response, next: NextFunction) => {
  let statusCode = error.statusCode;
  let message = error.message;
  let errDetails = error;

  res.status(statusCode).send({
    message,
    error: errDetails,
  });
};

export default globalErrorHandler;
