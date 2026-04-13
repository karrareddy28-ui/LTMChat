require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    console.log('Testing connection to database...');
    const users = await prisma.user.findMany({ take: 1 });
    console.log('Connection successful! Found users:', users.length);
  } catch (err) {
    console.error('Connection failed!');
    console.error(err);
  } finally {
    await prisma.$disconnect();
  }
}

main();
