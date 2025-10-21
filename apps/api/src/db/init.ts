import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export async function initializeDatabase() {
  try {
    console.log('🔄 Initializing database...');
    
    // Connect to database
    await prisma.$connect();
    console.log('✅ Database connected');
    
    // Test connection with a simple query
    await prisma.$queryRaw`SELECT 1 as test`;
    console.log('✅ Database query test passed');
    
    // In a real application, you would run migrations here
    // For now, we'll just ensure the connection works
    
    return true;
  } catch (error) {
    console.error('❌ Database initialization failed:', error);
    throw error;
  }
}

export async function disconnectDatabase() {
  try {
    await prisma.$disconnect();
    console.log('✅ Database disconnected');
  } catch (error) {
    console.error('❌ Database disconnect failed:', error);
  }
}

export { prisma };