import { PrismaClient } from '@prisma/client';
import { logger } from './logger';

// Create Prisma client instance
export const db = new PrismaClient({
  log: [
    {
      emit: 'event',
      level: 'query',
    },
    {
      emit: 'event',
      level: 'error',
    },
    {
      emit: 'event',
      level: 'info',
    },
    {
      emit: 'event',
      level: 'warn',
    },
  ],
});

// Log database queries in development
if (process.env.NODE_ENV === 'development') {
  db.$on('query', (e) => {
    logger.debug('Database Query:', {
      query: e.query,
      params: e.params,
      duration: `${e.duration}ms`
    });
  });
}

// Log database errors
db.$on('error', (e) => {
  logger.error('Database Error:', {
    target: e.target,
    message: e.message,
    timestamp: e.timestamp
  });
});

// Log database info
db.$on('info', (e) => {
  logger.info('Database Info:', {
    target: e.target,
    message: e.message,
    timestamp: e.timestamp
  });
});

// Log database warnings
db.$on('warn', (e) => {
  logger.warn('Database Warning:', {
    target: e.target,
    message: e.message,
    timestamp: e.timestamp
  });
});

export default db;