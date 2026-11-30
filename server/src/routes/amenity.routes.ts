import { Router, Request, Response } from 'express';
import { prisma } from '../lib/prisma';

const router = Router();

// Standard 22 amenities catalog from seed data as resilient fallback
const DEFAULT_AMENITIES = [
  '24/7 Security',
  'Power Backup',
  'Swimming Pool',
  'Gymnasium',
  'Clubhouse',
  'Children Play Area',
  'Jogging Track',
  'Lift',
  'Covered Parking',
  'Visitor Parking',
  'Rainwater Harvesting',
  'Intercom Facility',
  'Fire Fighting System',
  'Gated Community',
  'CCTV Surveillance',
  'Landscaped Garden',
  'High Speed Elevators',
  'Cafeteria / Food Court',
  'EV Charging Station',
  'Wi-Fi Connectivity',
  'Waste Disposal System',
  'Solar Water Heating',
];

/**
 * GET /api/amenities
 * Returns the catalog of amenities for filter checklists.
 */
router.get('/', async (_req: Request, res: Response): Promise<void> => {
  try {
    const amenities = await prisma.amenity.findMany({
      orderBy: { name: 'asc' },
      select: {
        id: true,
        name: true,
      },
    });

    if (amenities.length > 0) {
      res.status(200).json({
        success: true,
        data: { amenities },
      });
      return;
    }

    // Fallback if table is not yet seeded
    res.status(200).json({
      success: true,
      data: {
        amenities: DEFAULT_AMENITIES.map((name, idx) => ({
          id: `amenity-fallback-${idx + 1}`,
          name,
        })),
      },
    });
  } catch {
    // Database connection failure fallback
    res.status(200).json({
      success: true,
      data: {
        amenities: DEFAULT_AMENITIES.map((name, idx) => ({
          id: `amenity-fallback-${idx + 1}`,
          name,
        })),
      },
    });
  }
});

export default router;
