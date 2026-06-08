import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🧹 Clearing command history...');

  // Delete all training command history
  const { count } = await prisma.trainingCommand.deleteMany({});

  console.log(`✅ Successfully cleared ${count} old command history records!`);
}

main()
  .catch((e) => {
    console.error('❌ Error clearing history:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
