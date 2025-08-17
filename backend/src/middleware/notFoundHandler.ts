import { Request, Response } from 'express';

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    error: {
      message: `요청한 경로 ${req.originalUrl}를 찾을 수 없습니다.`,
      path: req.originalUrl,
      method: req.method,
    },
  });
};
