import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database for testing...');

  // 1. Create a Trainee (STUDENT role) if not exists
  const traineeEmail = 'trainee@xarc.com';
  let trainee = await prisma.user.findUnique({
    where: { email: traineeEmail },
  });

  if (!trainee) {
    trainee = await prisma.user.create({
      data: {
        email: traineeEmail,
        role: 'STUDENT',
      },
    });
    console.log(`✅ Created Trainee User: ${traineeEmail}`);
  } else {
    // If it exists but has a different role, make sure it's STUDENT
    if (trainee.role !== 'STUDENT') {
      trainee = await prisma.user.update({
        where: { email: traineeEmail },
        data: { role: 'STUDENT' },
      });
      console.log(`✅ Updated User role to STUDENT: ${traineeEmail}`);
    } else {
      console.log(`ℹ️ Trainee User already exists: ${traineeEmail}`);
    }
  }

  // 2. Create a test module (Notepad) that actually launches notepad.exe on Windows!
  const moduleName = 'Notepad Launcher (Test)';
  const execPath = 'C:\\Windows\\System32\\notepad.exe';

  let testModule = await prisma.trainingModule.findFirst({
    where: { name: moduleName },
  });

  if (!testModule) {
    testModule = await prisma.trainingModule.create({
      data: {
        name: moduleName,
        executablePath: execPath,
        description: 'Launches Windows Notepad.exe to safely verify the command pipeline.',
        isActive: true,
      },
    });
    console.log(`✅ Created Training Module: "${moduleName}" (EXE: ${execPath})`);
  } else {
    console.log(`ℹ️ Training Module already exists: "${moduleName}"`);
  }

  console.log('🎉 Seeding completed successfully!');
  console.log('\n--- NEXT TESTING STEPS ---');
  console.log(`1. Target Machine ID: DESKTOP-XARC01 (pre-configured in agent.config.json)`);
  console.log(`2. Select Trainee: ${traineeEmail} in the browser Admin console`);
  console.log(`3. Select Module: "${moduleName}"`);
  console.log(`4. Click "Launch" — Notepad will open instantly on your PC!`);
}

main()
  .catch((e) => {
    console.error('❌ Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
