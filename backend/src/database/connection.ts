import { Pool } from 'pg';

let pool: Pool;

export const connectDatabase = (): Pool => {
  if (!pool) {
    pool = new Pool({
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432'),
      database: process.env.DB_NAME || 'orderhub_dev',
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'password',
      max: 20, // 최대 연결 수
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });

    // 연결 테스트
    pool.connect((err, client, release) => {
      if (err) {
        console.error('❌ 데이터베이스 연결 실패:', err.message);
        process.exit(1);
      } else {
        console.log('✅ PostgreSQL 데이터베이스 연결 성공');
        if (client) {
          release();
        }
      }
    });

    // 에러 핸들링
    pool.on('error', (err) => {
      console.error('❌ 예기치 않은 데이터베이스 오류:', err);
    });
  }

  return pool;
};

export const getPool = (): Pool => {
  if (!pool) {
    throw new Error('데이터베이스가 연결되지 않았습니다. connectDatabase()를 먼저 호출하세요.');
  }
  return pool;
};

export const closeDatabase = async (): Promise<void> => {
  if (pool) {
    await pool.end();
    console.log('📊 데이터베이스 연결이 종료되었습니다.');
  }
};
