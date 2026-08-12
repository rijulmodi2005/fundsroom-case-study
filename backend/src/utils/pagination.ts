import { ValidationError } from './errors';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(pageValue: unknown, limitValue: unknown): PaginationParams {
  const page = Number(pageValue ?? 1);
  const limit = Number(limitValue ?? 10);

  if (!Number.isInteger(page) || page < 1) {
    throw new ValidationError('page must be a positive integer');
  }
  if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
    throw new ValidationError('limit must be an integer between 1 and 100');
  }

  return { page, limit, skip: (page - 1) * limit };
}
