/* eslint-disable no-console */
import {
  PrismaClient,
  Role,
  PropertyType,
  ListingType,
  ContactRole,
  ListingStatus,
} from '@prisma/client';
import bcrypt from 'bcryptjs';
import { ALL_INDIA_CITIES } from './india-cities-catalog';

const prisma = new PrismaClient();

// Common development-only password for demo credentials
const DEMO_PASSWORD_PLAIN = 'EstatePulseDev2026!';

// Guard to strictly prevent running the seed script in production
if (process.env.NODE_ENV === 'production') {
  console.error('❌ SEED ABORTED: The seed script cannot be executed in production environment.');
  process.exit(1);
}

// 22 Distinct Amenities
const AMENITIES_CATALOG = [
  '24/7 Security',
  'Power Backup',
  'Swimming Pool',
  'Gymnasium',
  'Clubhouse',
  "Children's Play Area",
  'Covered Car Parking',
  'Passenger Lift',
  'Service Lift',
  'CCTV Surveillance',
  'Rainwater Harvesting',
  'Intercom Facility',
  'Landscaped Garden',
  'Jogging Track',
  'Fire Fighting System',
  'Visitor Parking',
  'Solar Water Heating',
  'Multipurpose Hall',
  'High Speed Internet Provision',
  'Waste Management System',
  'Gated Community',
  'Water Storage & Borewell',
];

// Curated high quality architecture and interior placeholder images
const CURATED_IMAGES = [
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600573472550-8090b5e0745e?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1200&q=80',
  'https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1200&q=80',
];

const PROPERTY_TYPES: PropertyType[] = [
  PropertyType.APARTMENT,
  PropertyType.HOUSE,
  PropertyType.VILLA,
  PropertyType.PLOT,
  PropertyType.COMMERCIAL,
];

function getRealisticPrice(
  tier: 1 | 2 | 3,
  listingType: ListingType,
  propertyType: PropertyType,
  bedrooms: number,
  index: number
): number {
  if (listingType === ListingType.RENT) {
    if (tier === 1) {
      if (propertyType === PropertyType.COMMERCIAL) return 75000 + (index % 8) * 15000;
      if (propertyType === PropertyType.VILLA) return 65000 + (index % 6) * 12000;
      return 22000 + bedrooms * 10000 + (index % 5) * 3000;
    } else if (tier === 2) {
      if (propertyType === PropertyType.COMMERCIAL) return 38000 + (index % 8) * 7000;
      if (propertyType === PropertyType.VILLA) return 35000 + (index % 6) * 8000;
      return 14000 + bedrooms * 5500 + (index % 5) * 2000;
    } else {
      if (propertyType === PropertyType.COMMERCIAL) return 18000 + (index % 8) * 4000;
      if (propertyType === PropertyType.VILLA) return 22000 + (index % 6) * 5000;
      return 8500 + bedrooms * 3200 + (index % 5) * 1200;
    }
  } else {
    // SALE
    if (tier === 1) {
      if (propertyType === PropertyType.VILLA) return 22000000 + (index % 8) * 3500000;
      if (propertyType === PropertyType.PLOT) return 6000000 + (index % 6) * 1800000;
      if (propertyType === PropertyType.COMMERCIAL) return 18000000 + (index % 5) * 4000000;
      if (propertyType === PropertyType.HOUSE) return 11000000 + (index % 7) * 2000000;
      return 4800000 + bedrooms * 2200000 + (index % 5) * 600000;
    } else if (tier === 2) {
      if (propertyType === PropertyType.VILLA) return 12500000 + (index % 8) * 1800000;
      if (propertyType === PropertyType.PLOT) return 3500000 + (index % 6) * 900000;
      if (propertyType === PropertyType.COMMERCIAL) return 9500000 + (index % 5) * 2000000;
      if (propertyType === PropertyType.HOUSE) return 6500000 + (index % 7) * 1200000;
      return 3200000 + bedrooms * 1100000 + (index % 5) * 400000;
    } else {
      if (propertyType === PropertyType.VILLA) return 7500000 + (index % 8) * 1100000;
      if (propertyType === PropertyType.PLOT) return 1800000 + (index % 6) * 500000;
      if (propertyType === PropertyType.COMMERCIAL) return 4800000 + (index % 5) * 1200000;
      if (propertyType === PropertyType.HOUSE) return 3800000 + (index % 7) * 700000;
      return 1900000 + bedrooms * 650000 + (index % 5) * 250000;
    }
  }
}

async function main() {
  console.log('🌱 Starting EstatePulse All-India Database Seed (28 States + 8 UTs)...');

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD_PLAIN, 10);

  // 1. Seed Demo Users
  console.log('👤 Seeding demo users...');
  await prisma.user.upsert({
    where: { email: 'admin@estatepulse.com' },
    update: {},
    create: {
      name: 'System Administrator',
      email: 'admin@estatepulse.com',
      passwordHash,
      role: Role.ADMIN,
      phone: '+91 98765 00001',
    },
  });

  const owners: Array<Awaited<ReturnType<typeof prisma.user.create>>> = [];
  const ownerNames = [
    'Rajesh Sharma',
    'Priya Venkatesh',
    'Sunil Kulkarni',
    'Anita Reddy',
    'Vikram Deshmukh',
  ];
  for (let i = 1; i <= 5; i++) {
    const ownerName = ownerNames[i - 1] ?? `Owner ${i}`;
    const owner = await prisma.user.upsert({
      where: { email: `owner${i}@estatepulse.com` },
      update: {},
      create: {
        name: ownerName,
        email: `owner${i}@estatepulse.com`,
        passwordHash,
        role: Role.OWNER,
        phone: `+91 98765 1000${i}`,
      },
    });
    owners.push(owner);
  }

  const seekerNames = [
    'Amit Verma',
    'Neha Gupta',
    'Rohan Nair',
    'Sneha Patil',
    'Karthik Rao',
    'Pooja Mehta',
    'Siddharth Joshi',
    'Deepa Iyer',
    'Varun Hegde',
    'Meera Choudhury',
  ];
  for (let i = 1; i <= 10; i++) {
    const seekerName = seekerNames[i - 1] ?? `Seeker ${i}`;
    await prisma.user.upsert({
      where: { email: `seeker${i}@estatepulse.com` },
      update: {},
      create: {
        name: seekerName,
        email: `seeker${i}@estatepulse.com`,
        passwordHash,
        role: Role.SEEKER,
        phone: `+91 98765 200${i < 10 ? '0' + i : i}`,
      },
    });
  }

  // 2. Seed Amenities Catalog
  console.log('✨ Seeding amenities catalog...');
  const amenityMap = new Map<string, string>();
  for (const name of AMENITIES_CATALOG) {
    const amenity = await prisma.amenity.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    amenityMap.set(name, amenity.id);
  }
  const allAmenityIds = Array.from(amenityMap.values());

  // 3. Preserve Existing 210 Listings for Bengaluru, Hyderabad & Pune
  console.log('🏡 Ensuring existing 210 seed listings for Bengaluru, Hyderabad & Pune...');
  const legacyThreeCities = [
    ALL_INDIA_CITIES.find((c) => c.city === 'Bengaluru')!,
    ALL_INDIA_CITIES.find((c) => c.city === 'Hyderabad')!,
    ALL_INDIA_CITIES.find((c) => c.city === 'Pune')!,
  ];

  let currentCodeIndex = 1;

  for (let i = 1; i <= 210; i++) {
    const propertyCode = `PRP-${String(i).padStart(6, '0')}`;
    const cityObj = legacyThreeCities[i % legacyThreeCities.length]!;
    const localityObj = cityObj.localities[i % cityObj.localities.length]!;

    const propertyType = PROPERTY_TYPES[i % PROPERTY_TYPES.length]!;
    const listingType = i % 3 === 0 ? ListingType.RENT : ListingType.SALE;

    let status: ListingStatus = ListingStatus.APPROVED;
    let rejectionReason: string | null = null;
    if (i % 20 === 19) {
      status = ListingStatus.REJECTED;
      rejectionReason =
        i % 2 === 0
          ? 'Property deed verification incomplete. Please provide updated encumbrance certificate.'
          : 'Floor plan resolution insufficient. Please re-upload verified layout and dimension schedule.';
    } else if (i % 15 === 14) {
      status = ListingStatus.SOLD_OR_RENTED;
    } else if (i % 12 === 11) {
      status = ListingStatus.PENDING;
    } else if (i % 25 === 24) {
      status = ListingStatus.DRAFT;
    }

    let bedrooms = 2;
    let bathrooms: number | null = 2;
    let builtUpAreaSqft = 1200;

    if (propertyType === PropertyType.PLOT) {
      bedrooms = 0;
      bathrooms = null;
      builtUpAreaSqft = 1500 + (i % 5) * 600;
    } else if (propertyType === PropertyType.COMMERCIAL) {
      bedrooms = 0;
      bathrooms = i % 2 === 0 ? 2 : null;
      builtUpAreaSqft = 2200 + (i % 7) * 800;
    } else if (propertyType === PropertyType.VILLA) {
      bedrooms = 3 + (i % 3);
      bathrooms = bedrooms;
      builtUpAreaSqft = 2800 + (i % 4) * 600;
    } else if (propertyType === PropertyType.HOUSE) {
      bedrooms = 2 + (i % 3);
      bathrooms = bedrooms;
      builtUpAreaSqft = 1800 + (i % 4) * 400;
    } else {
      bedrooms = 1 + (i % 4);
      bathrooms = Math.max(1, bedrooms - 1);
      builtUpAreaSqft = 750 + bedrooms * 350;
    }

    const price = getRealisticPrice(cityObj.tier, listingType, propertyType, bedrooms, i);
    const latOffset = ((i % 9) - 4) * 0.0022;
    const lngOffset = ((i % 7) - 3) * 0.0026;
    const latitude = Number((localityObj.lat + latOffset).toFixed(6));
    const longitude = Number((localityObj.lng + lngOffset).toFixed(6));
    const owner = owners[i % owners.length]!;

    const typeLabel = propertyType.charAt(0) + propertyType.slice(1).toLowerCase();
    const actionLabel = listingType === ListingType.RENT ? 'for Rent' : 'for Sale';
    const bedLabel = bedrooms > 0 ? `${bedrooms} BHK ` : '';
    const title = `${bedLabel}${typeLabel} ${actionLabel} in ${localityObj.name}`;
    const description = `Spacious and well-ventilated ${bedLabel.toLowerCase()}${typeLabel.toLowerCase()} located in the prime sector of ${localityObj.name}, ${cityObj.city}. Features ${builtUpAreaSqft} sq.ft of built-up area with premium fixtures, uninterrupted water and power supply, and close proximity to major transit corridors, IT parks, and schools.`;
    const address = `${10 + (i % 90)}, ${localityObj.name} Main Road, Phase ${1 + (i % 5)}`;
    const contactRole = i % 4 === 0 ? ContactRole.AGENT : ContactRole.OWNER;
    const viewCount = 15 + ((i * 7) % 350);

    const listing = await prisma.listing.upsert({
      where: { propertyCode },
      update: {},
      create: {
        propertyCode,
        title,
        propertyType,
        listingType,
        price,
        bedrooms,
        bathrooms,
        builtUpAreaSqft,
        description,
        address,
        locality: localityObj.name,
        city: cityObj.city,
        state: cityObj.state,
        pinCode: localityObj.pinCode,
        latitude,
        longitude,
        contactName: owner.name,
        contactPhone: owner.phone || '+91 98765 00000',
        contactEmail: owner.email,
        contactRole,
        status,
        rejectionReason,
        ownerId: owner.id,
        viewCount,
      },
    });

    const numAmenities = 4 + (i % 5);
    const selectedAmenityIds: string[] = [];
    for (let a = 0; a < numAmenities; a++) {
      const amenityIndex = (i * 3 + a) % allAmenityIds.length;
      const aId = allAmenityIds[amenityIndex];
      if (aId && !selectedAmenityIds.includes(aId)) selectedAmenityIds.push(aId);
    }

    for (const aId of selectedAmenityIds) {
      await prisma.listingAmenity.upsert({
        where: {
          listingId_amenityId: {
            listingId: listing.id,
            amenityId: aId,
          },
        },
        update: {},
        create: { listingId: listing.id, amenityId: aId },
      });
    }

    const imageCount = 2 + (i % 2);
    for (let imgIdx = 0; imgIdx < imageCount; imgIdx++) {
      const imageIndex = (i + imgIdx) % CURATED_IMAGES.length;
      const imageUrl = CURATED_IMAGES[imageIndex]!;
      const existingImage = await prisma.listingImage.findFirst({
        where: { listingId: listing.id, sortOrder: imgIdx },
      });
      if (!existingImage) {
        await prisma.listingImage.create({
          data: {
            listingId: listing.id,
            imageUrl,
            altText: `${title} - View ${imgIdx + 1}`,
            sortOrder: imgIdx,
          },
        });
      }
    }
  }

  currentCodeIndex = 211;

  // 4. Seed Remaining Cities across all 36 States & UTs (5 to 15 APPROVED listings per city)
  console.log('🇮🇳 Seeding 5 to 15 APPROVED listings for all cities across India...');

  const remainingCities = ALL_INDIA_CITIES.filter(
    (c) => !['Bengaluru', 'Hyderabad', 'Pune'].includes(c.city)
  );

  let totalNewListings = 0;

  for (const cityObj of remainingCities) {
    // 7 to 10 APPROVED listings per city
    const listingsCountForCity = 7 + (cityObj.city.length % 4);

    for (let k = 0; k < listingsCountForCity; k++) {
      const codeNumber = String(currentCodeIndex).padStart(6, '0');
      const propertyCode = `PRP-${codeNumber}`;
      currentCodeIndex++;

      const localityObj = cityObj.localities[k % cityObj.localities.length]!;
      const propertyType = PROPERTY_TYPES[k % PROPERTY_TYPES.length]!;
      // Ensure healthy mix of SALE and RENT (about 60% SALE, 40% RENT)
      const listingType = k % 5 < 2 ? ListingType.RENT : ListingType.SALE;
      const status = ListingStatus.APPROVED;

      let bedrooms = 2;
      let bathrooms: number | null = 2;
      let builtUpAreaSqft = 1150;

      if (propertyType === PropertyType.PLOT) {
        bedrooms = 0;
        bathrooms = null;
        builtUpAreaSqft = 1200 + (k % 4) * 450;
      } else if (propertyType === PropertyType.COMMERCIAL) {
        bedrooms = 0;
        bathrooms = k % 2 === 0 ? 2 : null;
        builtUpAreaSqft = 1800 + (k % 5) * 600;
      } else if (propertyType === PropertyType.VILLA) {
        bedrooms = 3 + (k % 2);
        bathrooms = bedrooms;
        builtUpAreaSqft = 2400 + (k % 4) * 400;
      } else if (propertyType === PropertyType.HOUSE) {
        bedrooms = 2 + (k % 3);
        bathrooms = bedrooms;
        builtUpAreaSqft = 1600 + (k % 4) * 350;
      } else {
        bedrooms = 1 + (k % 3);
        bathrooms = Math.max(1, bedrooms - 1);
        builtUpAreaSqft = 650 + bedrooms * 320;
      }

      const price = getRealisticPrice(cityObj.tier, listingType, propertyType, bedrooms, k);
      const latOffset = ((k % 7) - 3) * 0.0024;
      const lngOffset = ((k % 5) - 2) * 0.0028;
      const latitude = Number((localityObj.lat + latOffset).toFixed(6));
      const longitude = Number((localityObj.lng + lngOffset).toFixed(6));
      const owner = owners[k % owners.length]!;

      const typeLabel = propertyType.charAt(0) + propertyType.slice(1).toLowerCase();
      const actionLabel = listingType === ListingType.RENT ? 'for Rent' : 'for Sale';
      const bedLabel = bedrooms > 0 ? `${bedrooms} BHK ` : '';
      const title = `${bedLabel}${typeLabel} ${actionLabel} in ${localityObj.name}`;
      const description = `Well-situated ${bedLabel.toLowerCase()}${typeLabel.toLowerCase()} in ${localityObj.name}, ${cityObj.city}, ${cityObj.state}. Offers ${builtUpAreaSqft} sq.ft built-up area with modern amenities, clear title, and seamless connectivity to nearby commercial centers, transit points, and markets.`;
      const address = `${5 + (k % 80)}, ${localityObj.name} Main Road`;
      const contactRole = k % 3 === 0 ? ContactRole.AGENT : ContactRole.OWNER;
      const viewCount = 20 + ((k * 13) % 200);

      const listing = await prisma.listing.upsert({
        where: { propertyCode },
        update: {},
        create: {
          propertyCode,
          title,
          propertyType,
          listingType,
          price,
          bedrooms,
          bathrooms,
          builtUpAreaSqft,
          description,
          address,
          locality: localityObj.name,
          city: cityObj.city,
          state: cityObj.state,
          pinCode: localityObj.pinCode,
          latitude,
          longitude,
          contactName: owner.name,
          contactPhone: owner.phone || '+91 98765 00000',
          contactEmail: owner.email,
          contactRole,
          status,
          ownerId: owner.id,
          viewCount,
        },
      });

      // Attach 4 to 6 amenities
      const numAmenities = 4 + (k % 3);
      const selectedAmenityIds: string[] = [];
      for (let a = 0; a < numAmenities; a++) {
        const amenityIndex = (k * 2 + a) % allAmenityIds.length;
        const aId = allAmenityIds[amenityIndex];
        if (aId && !selectedAmenityIds.includes(aId)) selectedAmenityIds.push(aId);
      }

      for (const aId of selectedAmenityIds) {
        await prisma.listingAmenity.upsert({
          where: {
            listingId_amenityId: {
              listingId: listing.id,
              amenityId: aId,
            },
          },
          update: {},
          create: { listingId: listing.id, amenityId: aId },
        });
      }

      // Attach 2 curated images
      for (let imgIdx = 0; imgIdx < 2; imgIdx++) {
        const imageIndex = (k + imgIdx) % CURATED_IMAGES.length;
        const imageUrl = CURATED_IMAGES[imageIndex]!;
        const existingImage = await prisma.listingImage.findFirst({
          where: { listingId: listing.id, sortOrder: imgIdx },
        });
        if (!existingImage) {
          await prisma.listingImage.create({
            data: {
              listingId: listing.id,
              imageUrl,
              altText: `${title} - View ${imgIdx + 1}`,
              sortOrder: imgIdx,
            },
          });
        }
      }

      totalNewListings++;
    }
  }

  console.log(`✅ Successfully seeded ${totalNewListings} new regional listings across India.`);

  // 5. Generate and Print Summary Table: State | Number of Cities | Number of Listings
  const stateSummary = await prisma.listing.groupBy({
    by: ['state', 'city'],
    where: {
      status: ListingStatus.APPROVED,
    },
    _count: {
      id: true,
    },
  });

  const stateCityMap = new Map<string, { cities: Set<string>; totalListings: number }>();

  for (const item of stateSummary) {
    let entry = stateCityMap.get(item.state);
    if (!entry) {
      entry = { cities: new Set(), totalListings: 0 };
      stateCityMap.set(item.state, entry);
    }
    entry.cities.add(item.city);
    entry.totalListings += item._count.id;
  }

  const sortedStates = Array.from(stateCityMap.entries()).sort((a, b) => a[0].localeCompare(b[0]));

  console.log('\n========================================================================================');
  console.log('📊 ESTATEPULSE ALL-INDIA COVERAGE SUMMARY (28 STATES + 8 UNION TERRITORIES)');
  console.log('========================================================================================');
  console.log(
    'No.  | State / Union Territory              | Major Cities | Approved Listings'
  );
  console.log('-----|--------------------------------------|--------------|------------------');

  let totalCoveredStates = 0;
  let totalCoveredCities = 0;
  let totalApprovedListings = 0;

  sortedStates.forEach(([stateName, data], index) => {
    totalCoveredStates++;
    totalCoveredCities += data.cities.size;
    totalApprovedListings += data.totalListings;

    const idxStr = String(index + 1).padEnd(4, ' ');
    const stateStr = stateName.padEnd(36, ' ');
    const cityCountStr = String(data.cities.size).padStart(12, ' ');
    const listingCountStr = String(data.totalListings).padStart(18, ' ');
    console.log(`${idxStr} | ${stateStr} | ${cityCountStr} | ${listingCountStr}`);
  });

  console.log('-----|--------------------------------------|--------------|------------------');
  console.log(
    `TOTAL| ${String(totalCoveredStates + ' States/UTs').padEnd(36, ' ')} | ${String(totalCoveredCities).padStart(12, ' ')} | ${String(totalApprovedListings).padStart(18, ' ')}`
  );
  console.log('========================================================================================\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed execution failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
