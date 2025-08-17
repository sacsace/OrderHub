import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

// 비밀번호 해싱
export const hashPassword = async (password: string): Promise<string> => {
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS || '12');
  return await bcrypt.hash(password, saltRounds);
};

// 비밀번호 검증
export const comparePassword = async (
  password: string,
  hashedPassword: string
): Promise<boolean> => {
  return await bcrypt.compare(password, hashedPassword);
};

// JWT 토큰 생성
export const generateToken = (userId: string): string => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET이 설정되지 않았습니다.');
  }

  const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

  return jwt.sign(
    { userId },
    process.env.JWT_SECRET as string,
    { expiresIn } as jwt.SignOptions
  );
};

// JWT 토큰 검증
export const verifyToken = (token: string): any => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET이 설정되지 않았습니다.');
  }

  return jwt.verify(token, process.env.JWT_SECRET as string);
};

// 토큰에서 사용자 ID 추출
export const getUserIdFromToken = (token: string): string => {
  const decoded = verifyToken(token);
  return decoded.userId;
};
