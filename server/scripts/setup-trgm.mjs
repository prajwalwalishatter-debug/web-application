import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.$executeRawUnsafe('CREATE EXTENSION IF NOT EXISTS pg_trgm;');
    console.log('✅ pg_trgm extension enabled');
    await prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS idx_listings_locality_trgm ON listings USING gin (locality gin_trgm_ops);'
    );
    await prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS idx_listings_city_trgm ON listings USING gin (city gin_trgm_ops);'
    );
    await prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS idx_listings_state_trgm ON listings USING gin (state gin_trgm_ops);'
    );
    await prisma.$executeRawUnsafe(
      'CREATE INDEX IF NOT EXISTS idx_listings_title_trgm ON listings USING gin (title gin_trgm_ops);'
    );
    console.log('✅ Trigram GIN indexes created successfully');
  } catch (err) {
    console.error('❌ Error applying pg_trgm:', err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
