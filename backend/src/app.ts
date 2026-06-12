import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';
import routes from './routes';
import { setupSwagger } from './utils/swagger';
import { errorHandler } from './middleware/errorMiddleware';
import logger from './utils/logger';
import { NotFoundError } from './utils/customErrors';

const app = express();

// 1. Security Headers
app.use(helmet());

// 2. Cross-Origin Resource Sharing
app.use(
  cors({
    origin: '*', // Allow all origins for local assignment testing
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// 3. Rate Limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 200, // Limit each IP to 200 requests per window
  message: {
    status: 'error',
    message: 'Too many requests from this IP, please try again after 15 minutes',
  },
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api/', limiter);

// 4. Request Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 5. Morgan HTTP Logger integrated with Winston
const morganStream = {
  write: (message: string) => logger.http(message.trim()),
};
app.use(
  morgan(':method :url :status :res[content-length] - :response-time ms', {
    stream: morganStream,
  })
);

// 6. API Documentation (Swagger)
setupSwagger(app);

// 7. Base Check Endpoint
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'success',
    message: 'Welcome to BDI Intern Project API. Documentation is available at /api-docs',
  });
});

// 8. API Routes
app.use('/api/v1', routes);

// 9. Handle 404 Route Not Found
app.use((req: Request, res: Response, next: NextFunction) => {
  next(new NotFoundError(`Route ${req.originalUrl} not found`));
});

// 10. Global Error Handler
app.use(errorHandler);

export default app;
