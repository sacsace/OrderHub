import { Request, Response, NextFunction } from 'express';

export interface ApiError extends Error {
  statusCode?: number;
  isOperational?: boolean;
}

export const errorHandler = (
  err: ApiError,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let message = err.message || '내부 서버 오류가 발생했습니다.';

  // 개발 환경에서는 상세한 에러 정보 제공
  if (process.env.NODE_ENV === 'development') {
    console.error('🚨 에러 발생:', {
      message: err.message,
      stack: err.stack,
      url: req.url,
      method: req.method,
      body: req.body,
    });
  }

  // PostgreSQL 에러 처리
  if (err.message.includes('duplicate key')) {
    statusCode = 409;
    message = '이미 존재하는 데이터입니다.';
  }

  if (err.message.includes('foreign key')) {
    statusCode = 400;
    message = '잘못된 참조 데이터입니다.';
  }

  if (err.message.includes('not found')) {
    statusCode = 404;
    message = '요청한 리소스를 찾을 수 없습니다.';
  }

  // JWT 에러 처리
  if (err.message.includes('jwt') || err.message.includes('token')) {
    statusCode = 401;
    message = '인증이 필요합니다.';
  }

  // 유효성 검사 에러 처리
  if (err.message.includes('validation')) {
    statusCode = 400;
  }

  // 응답 전송
  res.status(statusCode).json({
    success: false,
    error: {
      message,
      ...(process.env.NODE_ENV === 'development' && {
        stack: err.stack,
        details: err,
      }),
    },
  });
};

// 사용자 정의 에러 클래스
export class AppError extends Error implements ApiError {
  public statusCode: number;
  public isOperational: boolean;

  constructor(message: string, statusCode: number = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }
}

// 비동기 함수 래퍼
export const asyncHandler = (fn: Function) => {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
};
