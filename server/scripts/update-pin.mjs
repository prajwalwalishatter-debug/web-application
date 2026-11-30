import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function update() {
  const listing = await prisma.listing.findFirst({
    where: { city: 'Thiruvananthapuram' },
  });
  if (listing) {
    await prisma.listing.update({
      where: { id: listing.id },
      data: {
        pinCode: '695001',
        locality: 'Statue (GPO)',
      },
    });
    console.log('Updated listing', listing.id, 'with PIN 695001 and locality Statue (GPO)');
  }
}

update()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
