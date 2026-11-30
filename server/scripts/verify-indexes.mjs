import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  const indexes = await prisma.$queryRawUnsafe(`
    SELECT indexname, indexdef 
    FROM pg_indexes 
    WHERE tablename = 'bookings'
    ORDER BY indexname;
  `);
  console.log('Bookings indexes:');
  console.table(indexes);

  const listingCols = await prisma.$queryRawUnsafe(`
    SELECT column_name, data_type, column_default 
    FROM information_schema.columns 
    WHERE table_name = 'listings' AND column_name IN ('availabilityStatus', 'bookedAt', 'bookingAmount');
  `);
  console.log('Listing booking columns:');
  console.table(listingCols);
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
