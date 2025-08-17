import { Response } from 'express';

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// 성공 응답
export const sendSuccess = <T>(
  res: Response,
  data: T,
  message?: string,
  statusCode: number = 200
): void => {
  const response: ApiResponse<T> = {
    success: true,
    data,
    ...(message && { message }),
  };

  res.status(statusCode).json(response);
};

// 페이지네이션이 포함된 성공 응답
export const sendPaginatedSuccess = <T>(
  res: Response,
  data: T[],
  pagination: {
    page: number;
    limit: number;
    total: number;
  },
  message?: string
): void => {
  const totalPages = Math.ceil(pagination.total / pagination.limit);

  const response: ApiResponse<T[]> = {
    success: true,
    data,
    ...(message && { message }),
    pagination: {
      ...pagination,
      totalPages,
    },
  };

  res.status(200).json(response);
};

// 생성 성공 응답
export const sendCreated = <T>(
  res: Response,
  data: T,
  message?: string
): void => {
  sendSuccess(res, data, message || '성공적으로 생성되었습니다.', 201);
};

// 업데이트 성공 응답
export const sendUpdated = <T>(
  res: Response,
  data: T,
  message?: string
): void => {
  sendSuccess(res, data, message || '성공적으로 업데이트되었습니다.', 200);
};

// 삭제 성공 응답
export const sendDeleted = (
  res: Response,
  message?: string
): void => {
  res.status(200).json({
    success: true,
    message: message || '성공적으로 삭제되었습니다.',
  });
};

// 에러 응답
export const sendError = (
  res: Response,
  message: string,
  statusCode: number = 400,
  details?: any
): void => {
  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(details && { details }),
    },
  });
};

// 페이지네이션 계산 유틸리티
export const calculatePagination = (
  page: number = 1,
  limit: number = 20
): { offset: number; limit: number } => {
  const validPage = Math.max(1, page);
  const validLimit = Math.min(Math.max(1, limit), 100); // 최대 100개로 제한

  return {
    offset: (validPage - 1) * validLimit,
    limit: validLimit,
  };
};
