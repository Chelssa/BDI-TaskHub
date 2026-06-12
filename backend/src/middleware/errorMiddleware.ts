import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/customErrors';
import logger from '../utils/logger';

export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
) => {
  let statusCode = 500;
  let message = 'Internal Server Error';
  let errors = undefined;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    errors = err.errors;
  } else {
    // Log unexpected errors
    logger.error(`${err.name}: ${err.message}\nStack: ${err.stack}`);

    // Handle Prisma specific errors
    if (err.name === 'PrismaClientKnownRequestError') {
      const code = (err as any).code;
      if (code === 'P2002') {
        statusCode = 409;
        message = 'A record with this unique field value already exists.';
      } else if (code === 'P2025') {
        statusCode = 404;
        message = 'Record not found.';
      }
    }
  }

  const response: {
    status: string;
    message: string;
    errors?: any;
    stack?: string;
  } = {
    status: 'error',
    message,
    ...(errors && { errors }),
  };

  if (process.env.NODE_ENV === 'development' && !(err instanceof AppError)) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};
