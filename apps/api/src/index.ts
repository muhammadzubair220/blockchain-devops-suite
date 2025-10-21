import dotenv from 'dotenv';
import { server, prisma } from './app';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 3001;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Database initialization with retry logic
async function initializeDatabase() {
  const maxRetries = 10;
  let retries = 0;
  
  while (retries < maxRetries) {
    try {
      console.log(`🔄 Connecting to database... (attempt ${retries + 1}/${maxRetries})`);
      
      // Simple database connection test without Prisma for now
      // This avoids schema issues during Docker testing
      const { Pool } = require('pg');
      const pool = new Pool({
        connectionString: process.env.DATABASE_URL,
      });
      
      await pool.query('SELECT 1');
      console.log('✅ Database connected successfully');
      await pool.end();
      return true;
    } catch (error: any) {
      retries++;
      console.error(`❌ Database connection failed (attempt ${retries}):`, error.message);
      
      if (retries >= maxRetries) {
        console.error('❌ Max database connection retries reached');
        throw error;
      }
      
      console.log(`⏳ Retrying database connection in 5 seconds...`);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log('🛑 Shutting down gracefully...');
  await prisma.$disconnect();
  process.exit(0);
});

// Start server
async function startServer() {
  await initializeDatabase();
  
  server.listen(PORT, () => {
    console.log(`🚀 Ethereum DevOps Toolkit API running on port ${PORT}`);
    console.log(`📊 Environment: ${NODE_ENV}`);
    console.log(`🔗 API Base URL: http://localhost:${PORT}/api/v1`);
    console.log(`🏥 Health Check: http://localhost:${PORT}/health`);
    
    if (NODE_ENV === 'development') {
      console.log(`📚 API Documentation: http://localhost:${PORT}/api/v1/docs`);
    }
  });
}

startServer().catch((error) => {
  console.error('❌ Failed to start server:', error);
  process.exit(1);
});