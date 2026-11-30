# PlotPin — REST API Documentation

PlotPin API provides a unified REST interface for authentication, real estate discovery, spatial map queries, and administrative moderation.

- **Base URL:** `http://localhost:5000/api` (Development) / `https://plotpin-api.onrender.com/api` (Production)
- **Default Content-Type:** `application/json`
- **Authentication Scheme:** JSON Web Token (Bearer Access Token) in `Authorization: Bearer <token>` header, with refresh sessions maintained via `HttpOnly` cookies.

---

## 1. System Health Probes

### GET `/api/health`

General application health check endpoint.

- **Access:** Public
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "message": "API is healthy",
  "timestamp": "2026-10-28T18:00:57.061Z"
}
```

### GET `/api/health/db`

Database readiness check verifying live connection to PostgreSQL via Prisma.

- **Access:** Public
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "database": "connected",
  "timestamp": "2026-10-28T18:00:57.061Z"
}
```

- **Error Response (HTTP 503 Service Unavailable):**

```json
{
  "success": false,
  "database": "disconnected",
  "error": "Can't reach database server at localhost:5432",
  "timestamp": "2026-10-28T18:02:11.225Z"
}
```

---

### GET `/api/admin/system`

Administrative diagnostics endpoint for server health, database connectivity, uptime, and host memory footprint.

- **Access:** Bearer Token required (`ADMIN` role only; `HTTP 401` for unauthenticated, `HTTP 403` for non-admin)
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "database": "connected",
    "uptimeSeconds": 1420,
    "memoryUsage": {
      "rss": 65536000,
      "heapTotal": 33554432,
      "heapUsed": 24117248,
      "external": 1441792
    },
    "nodeVersion": "v22.11.0",
    "environment": "development",
    "timestamp": "2026-10-29T02:40:00.000Z"
  }
}
```

---

## 2. Authentication & Session Management

### POST `/api/auth/register`

Registers a new property seeker or owner account. Public registration as `ADMIN` is strictly forbidden.

- **Access:** Public (Rate limited: 15 attempts / 15 minutes)
- **Request Body:**

```json
{
  "name": "Rohan Sharma",
  "email": "rohan@example.com",
  "password": "StrongPassword123!",
  "role": "SEEKER",
  "phone": "+91 98765 43210"
}
```

- **Validation Rules:**
  - `name`: String, 2–100 characters.
  - `email`: Valid email format, normalized to lowercase.
  - `password`: Minimum 8 characters, at least one letter and one number.
  - `role`: Either `"SEEKER"` or `"OWNER"`.
  - `phone`: Optional string.
- **Response Headers:** Sets `HttpOnly` refresh cookie `estatepulse_refresh_token` (`Path=/api/auth`).
- **Response (HTTP 201 Created):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "cm7abc1230000xyz",
      "name": "Rohan Sharma",
      "email": "rohan@example.com",
      "role": "SEEKER",
      "isBlocked": false,
      "phone": "+91 98765 43210",
      "createdAt": "2026-10-28T18:30:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Registration successful"
}
```

- **Error Responses:**
  - `HTTP 400 Bad Request`: Validation failure (weak password, invalid email).
  - `HTTP 403 Forbidden`: Attempting to register with `role: "ADMIN"`.
  - `HTTP 409 Conflict`: Email address is already registered.

---

### POST `/api/auth/login`

Authenticates an existing user and issues an access token and refresh session.

- **Access:** Public (Rate limited: 15 attempts / 15 minutes)
- **Request Body:**

```json
{
  "email": "rohan@example.com",
  "password": "StrongPassword123!"
}
```

- **Response Headers:** Sets `HttpOnly` refresh cookie `estatepulse_refresh_token` (`Path=/api/auth`).
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "cm7abc1230000xyz",
      "name": "Rohan Sharma",
      "email": "rohan@example.com",
      "role": "SEEKER",
      "isBlocked": false,
      "phone": "+91 98765 43210",
      "createdAt": "2026-10-28T18:30:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Login successful"
}
```

- **Error Responses:**
  - `HTTP 401 Unauthorized`: `"Invalid email or password"`.
  - `HTTP 403 Forbidden`: `"Your account has been suspended. Please contact administration."`

---

### POST `/api/auth/refresh`

Rotates the session refresh token and issues a new access token.

- **Access:** Cookie-authenticated (`estatepulse_refresh_token`)
- **Behavior:**
  - Performs atomic token rotation: marks the old token revoked and stores the new hash.
  - Automatic reuse detection: If an already-revoked token is submitted, all active sessions for the user are invalidated immediately.
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "cm7abc1230000xyz",
      "name": "Rohan Sharma",
      "email": "rohan@example.com",
      "role": "SEEKER",
      "isBlocked": false,
      "phone": "+91 98765 43210",
      "createdAt": "2026-10-28T18:30:00.000Z"
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

- **Error Responses:**
  - `HTTP 401 Unauthorized`: Cookie missing, token expired, or reuse detected.

---

### POST `/api/auth/logout`

Revokes the server-side refresh session and clears the client cookie.

- **Access:** Public / Cookie-authenticated
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

### GET `/api/auth/me`

Retrieves the profile of the currently authenticated user.

- **Access:** Bearer Access Token required
- **Request Header:** `Authorization: Bearer <accessToken>`
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "user": {
      "id": "cm7abc1230000xyz",
      "name": "Rohan Sharma",
      "email": "rohan@example.com",
      "role": "SEEKER",
      "isBlocked": false
    }
  }
}
```

- **Error Responses:**
  - `HTTP 401 Unauthorized`: Missing or expired token.
  - `HTTP 403 Forbidden`: User account is blocked.

---

## 3. Property Listings API

### GET `/api/listings`

Search and filter property listings with comprehensive pagination, sorting, and contact privacy protection.

- **Access:** Public (Optional authentication via `Authorization: Bearer <accessToken>`)
- **Query Parameters:**
  - `q` (optional): Free-text search matching city or locality case-insensitively; triggers exact 6-digit PIN code search when exactly 6 numeric digits.
  - `minPrice` / `maxPrice` (optional): Numeric INR price bounds (`minPrice <= maxPrice`, non-negative).
  - `propertyType` (optional): One or more property types (`APARTMENT`, `HOUSE`, `VILLA`, `PLOT`, `COMMERCIAL`). Can be specified multiple times (e.g. `?propertyType=APARTMENT&propertyType=VILLA`).
  - `listingType` (optional): Transaction type (`SALE` or `RENT`).
  - `bedrooms` (optional): Exact bedroom count (`1`, `2`, `3`) or `'4+'` (four or more). Preserves null bedrooms for plots and commercial properties.
  - `minArea` / `maxArea` (optional): Built-up area in square feet (`minArea <= maxArea`, non-negative).
  - `amenities` (optional): Amenity names or IDs. Enforces **strict AND semantics** across all selected amenities (every selected amenity must be present).
  - `bbox` (optional): Map bounding box coordinates formatted as `minLat,minLng,maxLat,maxLng`.
  - `sort` (optional): Sort ordering (`newest` [default], `price_asc`, `price_desc`, `area`), always with a secondary stable tie-breaker `id: asc`.
  - `page` (optional): 1-based page index (default: 1).
  - `pageSize` (optional): Number of records per page (default: 20, max: 50).
- **Contact Privacy Policy:**
  - Unauthenticated visitors receive `contactPhone: null` and `contactEmail: null` to protect owner privacy from scrapers.
  - Authenticated users with valid Bearer tokens receive the unmasked contact phone and email.
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "id": "cm7abc1230000xyz",
        "propertyCode": "PRP-000042",
        "title": "Luxury 3 BHK Apartment in Whitefield",
        "propertyType": "APARTMENT",
        "listingType": "SALE",
        "price": 9500000,
        "bedrooms": 3,
        "bathrooms": 3,
        "builtUpAreaSqft": 1850,
        "locality": "Whitefield",
        "city": "Bengaluru",
        "state": "Karnataka",
        "pinCode": "560066",
        "latitude": 12.9698,
        "longitude": 77.7499,
        "contactName": "Rajesh Sharma",
        "contactPhone": null,
        "contactEmail": null,
        "contactRole": "OWNER",
        "status": "APPROVED",
        "viewCount": 42,
        "images": [
          {
            "id": "img-001",
            "imageUrl": "/uploads/listings/cm7abc1230000xyz/photo1.webp",
            "altText": "Living Room",
            "sortOrder": 0
          }
        ]
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "totalItems": 158,
      "totalPages": 8,
      "hasNextPage": true,
      "hasPrevPage": false
    }
  }
}
```

---

### GET `/api/listings/map`

Returns lightweight coordinate markers for map canvas rendering, strictly capped at 500 items.

- **Access:** Public
- **Query Parameters:** Supports the same filter parameters as `GET /api/listings` (`q`, `bbox`, `propertyType`, `listingType`, `minPrice`, `maxPrice`, `bedrooms`, `amenities`).
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "markers": [
      {
        "id": "cm7abc1230000xyz",
        "latitude": 12.9698,
        "longitude": 77.7499,
        "price": 9500000,
        "listingType": "SALE",
        "propertyType": "APARTMENT"
      }
    ],
    "count": 1,
    "isTruncated": false
  }
}
```

---

### GET `/api/listings/:id`

Retrieves complete details for a single property listing.

- **Access:** Public (Optional authentication for contact unmasking)
- **Visibility Guard:** Non-approved listings (`PENDING`, `DRAFT`, `REJECTED`) return `HTTP 404` unless the requesting user is the listing owner or an administrator.
- **Atomic View Counter:** Every view of an approved listing atomically increments its `viewCount` in PostgreSQL.
- **Contact Privacy Policy:** Phone numbers and email addresses for both listing and owner profile are masked to `null` for unauthenticated visitors.
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "listing": {
      "id": "cm7abc1230000xyz",
      "propertyCode": "PRP-000042",
      "title": "Luxury 3 BHK Apartment in Whitefield",
      "description": "Exquisite 3 BHK apartment in prime gated community.",
      "propertyType": "APARTMENT",
      "listingType": "SALE",
      "price": 9500000,
      "bedrooms": 3,
      "bathrooms": 3,
      "builtUpAreaSqft": 1850,
      "address": "123 Palm Avenue",
      "locality": "Whitefield",
      "city": "Bengaluru",
      "state": "Karnataka",
      "pinCode": "560066",
      "latitude": 12.9698,
      "longitude": 77.7499,
      "contactName": "Rajesh Sharma",
      "contactPhone": "+91 98765 11111",
      "contactEmail": "rajesh@example.com",
      "contactRole": "OWNER",
      "status": "APPROVED",
      "viewCount": 43,
      "owner": {
        "id": "owner-user-1",
        "name": "Rajesh Sharma",
        "email": "rajesh@example.com",
        "phone": "+91 98765 11111"
      },
      "images": [
        {
          "id": "img-001",
          "imageUrl": "/uploads/listings/cm7abc1230000xyz/photo1.webp",
          "altText": "Living Room",
          "sortOrder": 0
        }
      ],
      "amenities": [
        {
          "id": "amenity-pool",
          "name": "Swimming Pool"
        }
      ]
    }
  }
}
```

- **Error Responses:**
  - `HTTP 404 Not Found`: Listing not found or not approved for public display.

---

### POST `/api/listings`

Creates a new property listing.

- **Access:** Bearer Token required (`OWNER` or `ADMIN` role)
- **Moderation Transition:** Initial status is strictly set to `PENDING` awaiting moderation.
- **Property Code:** Automatically assigns unique, safe sequential code (e.g. `PRP-000101`).
- **Request Body:**

```json
{
  "title": "Modern 2 BHK Villa with Private Garden",
  "description": "Quiet gated villa near ITPL with private terrace garden.",
  "propertyType": "VILLA",
  "listingType": "SALE",
  "price": 8500000,
  "bedrooms": 2,
  "bathrooms": 2,
  "builtUpAreaSqft": 1400,
  "address": "45 Green Valley Road",
  "locality": "Whitefield",
  "city": "Bengaluru",
  "state": "Karnataka",
  "pinCode": "560066",
  "latitude": 12.9721,
  "longitude": 77.7512,
  "contactName": "Rajesh Sharma",
  "contactPhone": "+91 98765 11111",
  "contactEmail": "rajesh@example.com",
  "contactRole": "OWNER",
  "amenityIds": ["amenity-pool", "amenity-power-backup"]
}
```

- **Response (HTTP 201 Created):**

```json
{
  "success": true,
  "data": {
    "listing": {
      "id": "cm7def4560000xyz",
      "propertyCode": "PRP-000211",
      "title": "Modern 2 BHK Villa with Private Garden",
      "status": "PENDING"
    }
  },
  "message": "Listing submitted successfully and is pending administrative approval"
}
```

---

### PUT `/api/listings/:id`

Modifies an existing property listing.

- **Access:** Bearer Token required (`OWNER` creator or `ADMIN` role)
- **Ownership Guard:** Non-admin owners can only edit their own listings (`HTTP 403 Forbidden` otherwise).
- **Moderation Transition:** Any modification resets `status` to `PENDING` and clears `rejectionReason` so that changes undergo administrative review.
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "listing": {
      "id": "cm7def4560000xyz",
      "status": "PENDING",
      "rejectionReason": null
    }
  },
  "message": "Listing updated successfully and submitted for re-moderation"
}
```

---

### DELETE `/api/listings/:id`

Deletes a property listing.

- **Access:** Bearer Token required (`OWNER` creator or `ADMIN` role)
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "message": "Listing deleted successfully"
}
```

---

### POST `/api/listings/:id/images`

Uploads an image for a property listing.

- **Access:** Bearer Token required (`OWNER` creator or `ADMIN` role)
- **Content-Type:** `multipart/form-data` with field name `image` (max 5MB).
- **Security Validation:**
  - Verifies file buffer magic bytes:
    - JPEG: `FF D8 FF`
    - PNG: `89 50 4E 47`
    - WebP: `RIFF....WEBP`
  - Rejects scripts, shell executables, SVG containing XML payloads, and masqueraded files (`HTTP 400 Bad Request`).
  - Generates cryptographically safe random filenames to prevent path traversal.
  - Stores under `uploads/listings/<listingId>/` and serves via `/uploads/...` with cross-origin resource policy enabled.
- **Response (HTTP 201 Created):**

```json
{
  "success": true,
  "data": {
    "image": {
      "id": "img-789xyz",
      "listingId": "cm7def4560000xyz",
      "imageUrl": "/uploads/listings/cm7def4560000xyz/a1b2c3d4e5f6g7h8.webp",
      "altText": "Front Elevation",
      "sortOrder": 0
    }
  },
  "message": "Image uploaded successfully"
}
```

---

### DELETE `/api/listings/:id/images/:imageId`

Deletes an image from a property listing.

- **Access:** Bearer Token required (`OWNER` creator or `ADMIN` role)
- **File System Action:** Deletes the record from the database and permanently removes the physical file from disk via `imageStorage.deleteImage`.
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "message": "Image deleted successfully"
}
```

---

### PUT `/api/listings/:id/images/reorder`

Updates display ordering (`sortOrder`) of images for a listing.

- **Access:** Bearer Token required (`OWNER` creator or `ADMIN` role)
- **Request Body:**

```json
{
  "imageOrders": [
    { "id": "img-002", "sortOrder": 0 },
    { "id": "img-001", "sortOrder": 1 }
  ]
}
```

- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "images": [
      {
        "id": "img-002",
        "listingId": "cm7def4560000xyz",
        "imageUrl": "/uploads/listings/cm7def4560000xyz/photo2.webp",
        "altText": "Front View",
        "sortOrder": 0
      },
      {
        "id": "img-001",
        "listingId": "cm7def4560000xyz",
        "imageUrl": "/uploads/listings/cm7def4560000xyz/photo1.webp",
        "altText": "Living Room",
        "sortOrder": 1
      }
    ]
  },
  "message": "Images reordered successfully"
}
```

---

### GET `/api/listings/my/listings`

Retrieves all property listings owned by the authenticated user.

- **Access:** Bearer Token required (`OWNER` or `ADMIN` role)
- **Query Parameters:**
  - `status` (optional): Filter by `PENDING`, `APPROVED`, `REJECTED`, or `SOLD_OR_RENTED`.
  - `page` (optional): Page number (default: 1).
  - `pageSize` (optional): Items per page (default: 50).
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "id": "cm7def4560000xyz",
        "propertyCode": "PRP-000101",
        "title": "Modern 2 BHK Villa with Private Garden",
        "status": "APPROVED",
        "rejectionReason": null,
        "price": 8500000,
        "listingType": "SALE",
        "propertyType": "VILLA",
        "locality": "Whitefield",
        "city": "Bengaluru",
        "viewCount": 24,
        "images": [],
        "amenities": []
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 50,
      "totalCount": 1,
      "totalPages": 1
    }
  }
}
```

---

### GET `/api/listings/:id/similar`

Finds up to 4 similar approved listings matching the current property's locality, city, or property type.

- **Access:** Public (contact phone/email masked for visitors; revealed for authenticated users)
- **Exclusion:** Strictly excludes the target listing ID.
- **Status Filter:** Only returns `APPROVED` listings.
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "listings": [
      {
        "id": "cm7sim9990000xyz",
        "propertyCode": "PRP-000102",
        "title": "Contemporary 2 BHK Villa in Whitefield",
        "price": 8200000,
        "listingType": "SALE",
        "propertyType": "VILLA",
        "locality": "Whitefield",
        "city": "Bengaluru",
        "contactPhone": null,
        "contactEmail": null,
        "images": [],
        "amenities": []
      }
    ]
  }
}
```

---

### PATCH `/api/listings/:id/status`

Updates listing status (e.g. marking sold/rented or admin moderation).

- **Access:** Bearer Token required (`OWNER` creator or `ADMIN` role)
- **Owner Permissions:**
  - Allowed status transitions: `SOLD_OR_RENTED`, `PENDING`, `DRAFT`.
  - **Self-Approval Guard:** Owners cannot set status to `APPROVED` (`HTTP 403 Forbidden`). Moderation requires an administrator.
- **Admin Permissions:**
  - May approve (`APPROVED`) or reject (`REJECTED`) with required `rejectionReason`.
- **Request Body (Mark Sold/Rented):**

```json
{
  "status": "SOLD_OR_RENTED"
}
```

- **Request Body (Admin Rejection):**

```json
{
  "status": "REJECTED",
  "rejectionReason": "Property coordinates mismatch physical address; please adjust pin position."
}
```

- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "listing": {
      "id": "cm7def4560000xyz",
      "status": "SOLD_OR_RENTED",
      "rejectionReason": null
    }
  },
  "message": "Listing status updated to SOLD_OR_RENTED"
}
```

---

## 4. Location & All-India Discovery API

### GET `/api/locations/states` (also available at `/locations/states`)

Returns all 28 Indian States and 8 Union Territories with bounding boxes, center coordinates, and approved listing counts.

- **Access:** Public
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "states": [
      {
        "name": "Karnataka",
        "slug": "karnataka",
        "code": "KA",
        "type": "STATE",
        "count": 89,
        "center": { "lat": 15.3173, "lng": 75.7139 },
        "bbox": [11.5, 74.0, 18.5, 78.6],
        "aliases": ["KA", "Mysore State", "Karunadu"]
      }
    ]
  }
}
```

---

### GET `/api/locations/cities` (also available at `/locations/cities`)

Returns cities with approved listings. Supports filtering by state with alias/fuzzy resolution.

- **Access:** Public
- **Query Parameters:**
  - `state` (optional): Filter cities by state name or alias (e.g. `state=Kerala`, `state=Orissa`).
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "cities": [
      {
        "city": "Bengaluru",
        "state": "Karnataka",
        "count": 70,
        "latitude": 12.9716,
        "longitude": 77.5946
      }
    ]
  }
}
```

---

### GET `/api/locations/suggest` (also available at `/locations/suggest`)

Provides autocomplete suggestions grouped by type: states, cities, localities, and PIN codes. Features typo tolerance and alias recognition.

- **Access:** Public
- **Query Parameters:**
  - `q` (required): Search keyword (minimum 2 characters, maximum 100 characters).
  - `limit` (optional): Maximum suggestions to return (default: 8, max: 20).
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "type": "STATE",
        "value": "Maharashtra",
        "label": "Maharashtra (State)",
        "count": 69,
        "state": "Maharashtra",
        "bbox": [15.6, 72.6, 22.1, 80.9],
        "center": { "lat": 19.7515, "lng": 75.7139 }
      },
      {
        "type": "CITY",
        "value": "Mumbai",
        "label": "Mumbai, Maharashtra",
        "count": 28,
        "state": "Maharashtra"
      }
    ],
    "grouped": {
      "states": [],
      "cities": [],
      "localities": [],
      "pinCodes": []
    }
  }
}
```

- **Error Responses:**
  - `HTTP 400 Bad Request`: Query shorter than 2 characters or missing.

---

### GET `/api/locations/reverse-geocode`

Reverse geocodes geographic coordinates (`lat`, `lng`) into address attributes (road, locality, city, state, PIN code) using OpenStreetMap Nominatim with an in-memory 1-hour cache and India geographic boundary enforcement.

- **Access:** Public
- **Geographic Boundary Validation:**
  - `lat`: Must be between `6.0` and `38.0` (Northern Hemisphere India).
  - `lng`: Must be between `68.0` and `98.0` (Eastern Hemisphere India).
  - Out-of-bounds coordinates return `HTTP 400 Bad Request`.
- **Query Parameters:**
  - `lat` (required): Latitude floating-point number.
  - `lng` (required): Longitude floating-point number.
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "displayName": "Indiranagar, Bengaluru East, Bengaluru Urban, Karnataka, 560038, India",
    "road": "100 Feet Road",
    "locality": "Indiranagar",
    "city": "Bengaluru",
    "state": "Karnataka",
    "pinCode": "560038",
    "country": "India"
  }
}
```

- **Resilience:** If the third-party geocoding service times out or rate limits, the endpoint gracefully responds with `{ "success": true, "data": null }` without crashing or breaking frontend map interactions.

---

## 5. Amenities Catalog API

### GET `/api/amenities`

Retrieves the standardized catalog of amenities available in the platform database for dynamic search filter checklists. If the database table is not yet seeded or is temporarily unreachable, the endpoint automatically returns the standardized 22-item catalog fallback to guarantee seamless frontend filter rendering.

- **Access:** Public
- **Caching:** Recommended client stale time of 10 minutes (`staleTime: 10 * 60 * 1000`).
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "amenities": [
      {
        "id": "amenity-01",
        "name": "24/7 Security"
      },
      {
        "id": "amenity-02",
        "name": "Cafeteria / Food Court"
      },
      {
        "id": "amenity-03",
        "name": "CCTV Surveillance"
      },
      {
        "id": "amenity-04",
        "name": "Children Play Area"
      },
      {
        "id": "amenity-05",
        "name": "Clubhouse"
      },
      {
        "id": "amenity-06",
        "name": "Covered Parking"
      },
      {
        "id": "amenity-07",
        "name": "EV Charging Station"
      },
      {
        "id": "amenity-08",
        "name": "Fire Fighting System"
      },
      {
        "id": "amenity-09",
        "name": "Gated Community"
      },
      {
        "id": "amenity-10",
        "name": "Gymnasium"
      },
      {
        "id": "amenity-11",
        "name": "High Speed Elevators"
      },
      {
        "id": "amenity-12",
        "name": "Intercom Facility"
      },
      {
        "id": "amenity-13",
        "name": "Jogging Track"
      },
      {
        "id": "amenity-14",
        "name": "Landscaped Garden"
      },
      {
        "id": "amenity-15",
        "name": "Lift"
      },
      {
        "id": "amenity-16",
        "name": "Power Backup"
      },
      {
        "id": "amenity-17",
        "name": "Rainwater Harvesting"
      },
      {
        "id": "amenity-18",
        "name": "Solar Water Heating"
      },
      {
        "id": "amenity-19",
        "name": "Swimming Pool"
      },
      {
        "id": "amenity-20",
        "name": "Visitor Parking"
      },
      {
        "id": "amenity-21",
        "name": "Waste Disposal System"
      },
      {
        "id": "amenity-22",
        "name": "Wi-Fi Connectivity"
      }
    ]
  }
}
```

---

## 6. Favorites API

### GET `/api/favorites/:listingId/status`

Checks whether the currently authenticated user has saved this property listing.

- **Access:** Public (returns `{ "isFavorited": false }` for unauthenticated visitors)
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "isFavorited": true
  }
}
```

---

### POST `/api/favorites/:listingId`

Adds a property listing to the authenticated user's favorites list (idempotent upsert).

- **Access:** Bearer Token required
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "isFavorited": true
  },
  "message": "Listing added to favorites"
}
```

---

### DELETE `/api/favorites/:listingId`

Removes a property listing from the authenticated user's favorites list.

- **Access:** Bearer Token required
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "isFavorited": false
  },
  "message": "Listing removed from favorites"
}
```

---

### GET `/api/favorites`

Retrieves all saved property listings for the authenticated user with unmasked contact details and pagination.

- **Access:** Bearer Token required
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "favorites": [
      {
        "id": "fav-001",
        "createdAt": "2026-01-20T12:00:00.000Z",
        "listing": {
          "id": "cm7def4560000xyz",
          "propertyCode": "PRP-000101",
          "title": "Modern 2 BHK Villa with Private Garden",
          "price": 8500000,
          "listingType": "SALE",
          "propertyType": "VILLA",
          "locality": "Whitefield",
          "city": "Bengaluru",
          "contactPhone": "+91 98765 11111",
          "contactEmail": "rajesh@example.com",
          "images": [],
          "amenities": []
        }
      }
    ],
    "pagination": {
      "page": 1,
      "pageSize": 20,
      "totalCount": 1,
      "totalPages": 1
    }
  }
}
```

---

## 11. Property Booking and Reservation Module

### POST `/api/bookings`

Create a new reservation on an APPROVED and AVAILABLE property listing. Enforces row-level PostgreSQL locking and database-level partial unique index to eliminate race conditions.

- **Access:** Bearer Token required (Role: `SEEKER` only). Listing owner cannot book their own property.
- **Request Body (JSON):**

```json
{
  "listingId": "cm7def4560000xyz",
  "bookingType": "SALE_TOKEN",
  "amount": 85000,
  "paymentMethod": "UPI",
  "moveInDate": "2026-12-01",
  "leaseMonths": 11
}
```

- **Response (HTTP 201 Created):**

```json
{
  "success": true,
  "message": "Property booking reservation placed successfully",
  "data": {
    "booking": {
      "id": "cm7bkg12345000xyz",
      "bookingCode": "BKG-2026-885508",
      "listingId": "cm7def4560000xyz",
      "seekerId": "cm7usr111000xyz",
      "ownerId": "cm7usr222000xyz",
      "bookingType": "SALE_TOKEN",
      "amount": 85000,
      "status": "PENDING_OWNER",
      "paymentStatus": "MOCK_PAID",
      "createdAt": "2026-11-02T15:00:00.000Z"
    }
  }
}
```

- **Conflict Response (HTTP 409 Conflict):**

```json
{
  "success": false,
  "message": "This property is already booked or reserved under an active agreement.",
  "code": "BOOKING_CONFLICT"
}
```

---

### GET `/api/bookings/mine`

Retrieves all reservations placed by the authenticated Seeker.

- **Access:** Bearer Token required (`SEEKER`, `OWNER`, `ADMIN`)
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "bookings": [
      {
        "id": "cm7bkg12345000xyz",
        "bookingCode": "BKG-2026-885508",
        "amount": 85000,
        "bookingType": "SALE_TOKEN",
        "status": "PENDING_OWNER",
        "paymentStatus": "MOCK_PAID",
        "listing": {
          "id": "cm7def4560000xyz",
          "title": "Modern 2 BHK Villa with Private Garden",
          "price": 8500000,
          "city": "Bengaluru",
          "locality": "Whitefield",
          "listingType": "SALE",
          "images": []
        },
        "owner": {
          "id": "cm7usr222000xyz",
          "name": "Ramesh Owner",
          "email": "owner@example.com",
          "phone": "+91 98765 11111"
        }
      }
    ]
  }
}
```

---

### GET `/api/bookings/received`

Retrieves all booking reservations received by the authenticated property owner.

- **Access:** Bearer Token required (`OWNER`, `ADMIN`)
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "bookings": [
      {
        "id": "cm7bkg12345000xyz",
        "bookingCode": "BKG-2026-885508",
        "amount": 85000,
        "status": "PENDING_OWNER",
        "seeker": {
          "id": "cm7usr111000xyz",
          "name": "Arjun Seeker",
          "email": "seeker@example.com",
          "phone": "+91 98765 22222"
        }
      }
    ]
  }
}
```

---

### GET `/api/admin/bookings`

Administrator oversight endpoint to inspect all reservations across the platform with filtering, searching, and pagination.

- **Access:** Bearer Token required (`ADMIN` only)
- **Query Parameters:** `status` (optional), `search` (optional), `page` (default 1), `limit` (default 20)
- **Response (HTTP 200 OK):**

```json
{
  "success": true,
  "data": {
    "bookings": [],
    "pagination": {
      "total": 42,
      "page": 1,
      "limit": 20,
      "totalPages": 3
    }
  }
}
```

---

### PATCH `/api/bookings/:id/confirm`

Owner confirmation of a pending reservation.

- **Access:** Bearer Token required (Property Owner only)
- **Response (HTTP 200 OK):** Status becomes `CONFIRMED`.

---

### PATCH `/api/bookings/:id/reject`

Owner rejection of a reservation. Releases property back to `AVAILABLE` and refunds deposit.

- **Access:** Bearer Token required (Property Owner only)
- **Request Body (JSON):** `{ "reason": "Documentation requirements unfulfilled" }`
- **Response (HTTP 200 OK):** Status becomes `REJECTED`, property `availabilityStatus` becomes `AVAILABLE`.

---

### PATCH `/api/bookings/:id/cancel`

Seeker self-cancellation or Administrator dispute override. Releases property back to `AVAILABLE`.

- **Access:** Bearer Token required (Seeker who booked, or Admin)
- **Request Body (JSON):** `{ "reason": "Relocation plans changed" }`
- **Response (HTTP 200 OK):** Status becomes `CANCELLED`, property `availabilityStatus` becomes `AVAILABLE`.

---

### PATCH `/api/bookings/:id/complete`

Owner completion and handover. Marks property permanently as `SOLD_OR_RENTED`.

- **Access:** Bearer Token required (Property Owner only)
- **Response (HTTP 200 OK):** Booking status becomes `COMPLETED`, property `availabilityStatus` becomes `SOLD_OR_RENTED`.
