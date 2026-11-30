import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function check() {
  const samples = await prisma.listing.findMany({
    where: { status: 'APPROVED' },
    select: { id: true, city: true, state: true, pinCode: true, locality: true },
    take: 10,
  });
  console.log('Sample Listings:');
  console.table(samples);

  const kerala = await prisma.listing.findMany({
    where: { state: 'Kerala' },
    select: { id: true, city: true, pinCode: true, locality: true },
    take: 10,
  });
  console.log('Kerala Listings:');
  console.table(kerala);
}

check()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
