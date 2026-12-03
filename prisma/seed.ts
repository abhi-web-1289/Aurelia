import "dotenv/config";
import { hash } from "bcryptjs";
import {
  AdminRole,
  KycStatus,
  ListingPurpose,
  ModerationStatus,
  NeighborhoodStatus,
  PrismaClient,
  Role,
} from "@prisma/client";

const db = new PrismaClient();

const DEMO_PASSWORD = "password123";

const photo = (id: string, width = 1600) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;

const advisorPhoto = (id: string) => photo(id, 400);

async function main() {
  const passwordHash = await hash(DEMO_PASSWORD, 12);

  const buyer = await db.user.upsert({
    where: { email: "buyer@estatex.test" },
    update: {},
    create: {
      name: "Ayesha Rahman",
      email: "buyer@estatex.test",
      passwordHash,
      role: Role.BUYER,
      kycStatus: KycStatus.VERIFIED,
      profile: {
        create: {
          phone: "+880 1712 000001",
          location: "Gulshan, Dhaka",
          budgetRange: "BDT 2-4 Crore",
          preferredTypes: ["Apartment", "Penthouse"],
        },
      },
    },
  });

  const seller = await db.user.upsert({
    where: { email: "seller@estatex.test" },
    update: {},
    create: {
      name: "Rafiq Chowdhury",
      email: "seller@estatex.test",
      passwordHash,
      role: Role.SELLER,
      kycStatus: KycStatus.VERIFIED,
      profile: {
        create: {
          phone: "+880 1712 000002",
          location: "Banani, Dhaka",
          bio: "Developer of boutique residential projects in Dhaka and Chattogram.",
          roleTitle: "Managing Director, Chowdhury Estates",
        },
      },
    },
  });

  const admin = await db.user.upsert({
    where: { email: "admin@estatex.test" },
    update: {},
    create: {
      name: "Nusrat Jahan",
      email: "admin@estatex.test",
      passwordHash,
      role: Role.ADMIN,
      adminRole: AdminRole.SUPER_ADMIN,
      kycStatus: KycStatus.VERIFIED,
      profile: {
        create: {
          phone: "+880 1712 000003",
          location: "Motijheel, Dhaka",
          roleTitle: "Super Admin",
        },
      },
    },
  });

  const pendingSeller = await db.user.upsert({
    where: { email: "seller2@estatex.test" },
    update: {},
    create: {
      name: "Tanvir Ahmed",
      email: "seller2@estatex.test",
      passwordHash,
      role: Role.SELLER,
      kycStatus: KycStatus.PENDING,
      profile: {
        create: {
          phone: "+880 1712 000004",
          location: "Uttara, Dhaka",
          bio: "Independent landowner listing family properties in north Dhaka.",
          roleTitle: "Landowner",
        },
      },
    },
  });

  const advisorSeed = [
    {
      id: "demo-advisor-1",
      name: "Farhana Karim",
      title: "Senior Property Advisor",
      photoId: "photo-1573496359142-b8d87734a5a2",
      phone: "+880 1712 000010",
      email: "farhana.karim@estatex.test",
      region: "Dhaka",
    },
    {
      id: "demo-advisor-2",
      name: "Imran Hossain",
      title: "Portfolio Advisor",
      photoId: "photo-1560250097-0b93528c311a",
      phone: "+880 1712 000011",
      email: "imran.hossain@estatex.test",
      region: "Dhaka",
    },
    {
      id: "demo-advisor-3",
      name: "Nabila Rahman",
      title: "Luxury Homes Advisor",
      photoId: "photo-1580489944761-15a19d654956",
      phone: "+880 1712 000012",
      email: "nabila.rahman@estatex.test",
      region: "Dhaka",
    },
    {
      id: "demo-advisor-4",
      name: "Arif Mahmud",
      title: "Investment Advisor",
      photoId: "photo-1507003211169-0a1dd7228f2d",
      phone: "+880 1712 000013",
      email: "arif.mahmud@estatex.test",
      region: "Dhaka",
    },
    {
      id: "demo-advisor-5",
      name: "Sadia Islam",
      title: "Client Relations Advisor",
      photoId: "photo-1573497019940-1c28c88b4f3e",
      phone: "+880 1712 000014",
      email: "sadia.islam@estatex.test",
      region: "Chattogram",
    },
    {
      id: "demo-advisor-6",
      name: "Tariq Aziz",
      title: "Commercial Advisor",
      photoId: "photo-1519085360753-af0119f7cbe7",
      phone: "+880 1712 000015",
      email: "tariq.aziz@estatex.test",
      region: "Dhaka",
    },
    {
      id: "demo-advisor-7",
      name: "Rashed Khan",
      title: "Coastal Property Advisor",
      photoId: "photo-1568602471122-7832951cc4c5",
      phone: "+880 1712 000016",
      email: "rashed.khan@estatex.test",
      region: "Chattogram",
    },
    {
      id: "demo-advisor-8",
      name: "Mehjabin Noor",
      title: "New Developments Advisor",
      photoId: "photo-1544005313-94ddf0286df2",
      phone: "+880 1712 000017",
      email: "mehjabin.noor@estatex.test",
      region: "Dhaka",
    },
  ];

  const advisorByName = new Map<
    string,
    Awaited<ReturnType<typeof db.advisor.upsert>>
  >();
  for (const item of advisorSeed) {
    const row = await db.advisor.upsert({
      where: { id: item.id },
      update: {
        name: item.name,
        title: item.title,
        photoUrl: advisorPhoto(item.photoId),
        phone: item.phone,
        email: item.email,
        region: item.region,
      },
      create: {
        id: item.id,
        name: item.name,
        title: item.title,
        photoUrl: advisorPhoto(item.photoId),
        phone: item.phone,
        email: item.email,
        region: item.region,
      },
    });
    advisorByName.set(row.name, row);
  }

  const neighborhoodSeed = [
    { name: "Gulshan", region: "Dhaka", isFeatured: true, avgPrice: 28500000 },
    { name: "Banani", region: "Dhaka", isFeatured: true, avgPrice: 24500000 },
    {
      name: "Dhanmondi",
      region: "Dhaka",
      isFeatured: true,
      avgPrice: 18500000,
    },
    {
      name: "Baridhara",
      region: "Dhaka",
      isFeatured: true,
      avgPrice: 34000000,
    },
    {
      name: "Bashundhara R/A",
      region: "Dhaka",
      isFeatured: false,
      avgPrice: 16000000,
    },
    { name: "Uttara", region: "Dhaka", isFeatured: false, avgPrice: 14500000 },
    {
      name: "Khulshi",
      region: "Chattogram",
      isFeatured: true,
      avgPrice: 14500000,
    },
    {
      name: "Agrabad",
      region: "Chattogram",
      isFeatured: false,
      avgPrice: 11000000,
    },
    {
      name: "GEC Circle",
      region: "Chattogram",
      isFeatured: false,
      avgPrice: 12000000,
    },
    {
      name: "Nasirabad",
      region: "Chattogram",
      isFeatured: false,
      avgPrice: 8500000,
    },
  ];

  const neighborhoodByName = new Map<
    string,
    Awaited<ReturnType<typeof db.neighborhood.upsert>>
  >();
  for (const item of neighborhoodSeed) {
    const row = await db.neighborhood.upsert({
      where: { name: item.name },
      update: {
        region: item.region,
        isFeatured: item.isFeatured,
        status: NeighborhoodStatus.PUBLISHED,
        avgPrice: item.avgPrice,
      },
      create: {
        name: item.name,
        region: item.region,
        isFeatured: item.isFeatured,
        status: NeighborhoodStatus.PUBLISHED,
        avgPrice: item.avgPrice,
      },
    });
    neighborhoodByName.set(row.name, row);
  }

  const heroListings = [
    {
      id: "demo-listing-1",
      title: "The Gulshan Residence",
      description:
        "A four-bedroom residence with a private garden, double-height living room and full-floor primary suite in the heart of Gulshan.",
      purpose: ListingPurpose.SALE,
      type: "Apartment",
      price: 42500000,
      beds: 4,
      baths: 5,
      areaSqFt: 4200,
      lotSize: null,
      estYear: 2021,
      hoa: 25000,
      view: "Garden",
      pool: true,
      viewsCount: 1284,
      neighborhood: "Gulshan",
      advisor: "Farhana Karim",
      images: [
        {
          id: "photo-1600585154340-be6161a56a0c",
          alt: "The Gulshan Residence exterior",
        },
        {
          id: "photo-1600607687939-ce8a6c25118c",
          alt: "The Gulshan Residence living room",
        },
      ],
      amenities: [
        "Private garden",
        "Infinity pool",
        "Concierge",
        "Two parking bays",
      ],
    },
    {
      id: "demo-listing-2",
      title: "Khulshi Hills Villa",
      description:
        "A hillside villa overlooking Chattogram with a wraparound terrace, landscaped garden and separate guest wing.",
      purpose: ListingPurpose.SALE,
      type: "Villa",
      price: 68000000,
      beds: 5,
      baths: 6,
      areaSqFt: 6800,
      lotSize: "0.5 acre",
      estYear: 2023,
      hoa: null,
      view: "City skyline",
      pool: true,
      viewsCount: 947,
      neighborhood: "Khulshi",
      advisor: "Sadia Islam",
      images: [
        {
          id: "photo-1600596542815-ffad4c1539a9",
          alt: "Khulshi Hills Villa exterior",
        },
        {
          id: "photo-1600566753376-12c8ab7fb75b",
          alt: "Khulshi Hills Villa terrace",
        },
      ],
      amenities: [
        "Wraparound terrace",
        "Landscaped garden",
        "Guest wing",
        "Staff quarters",
      ],
    },
    {
      id: "demo-listing-3",
      title: "Banani Skyline Penthouse",
      description:
        "A landmark four-bedroom penthouse with a private lift lobby, wraparound terrace and uninterrupted views over the diplomatic zone.",
      purpose: ListingPurpose.NEW,
      type: "Penthouse",
      price: 125000000,
      beds: 4,
      baths: 5,
      areaSqFt: 5100,
      lotSize: null,
      estYear: 2025,
      hoa: 32000,
      view: "Panoramic city skyline",
      pool: true,
      viewsCount: 612,
      neighborhood: "Banani",
      advisor: "Nabila Rahman",
      images: [
        {
          id: "photo-1545324418-cc1a3fa10c00",
          alt: "Banani Skyline Penthouse tower",
        },
        {
          id: "photo-1600210492486-724fe5c67fb0",
          alt: "Banani Skyline Penthouse living room",
        },
      ],
      amenities: [
        "Private lift lobby",
        "Rooftop terrace",
        "Infinity pool",
        "Concierge",
        "Two parking bays",
      ],
    },
    {
      id: "demo-listing-4",
      title: "Dhanmondi Heritage Row House",
      description:
        "A restored five-bedroom row house on a tree-lined avenue, pairing heritage detailing with a modern courtyard and family kitchen.",
      purpose: ListingPurpose.SALE,
      type: "Townhouse",
      price: 85000000,
      beds: 5,
      baths: 4,
      areaSqFt: 4100,
      lotSize: "8 Katha",
      estYear: 2018,
      hoa: 12000,
      view: "Tree-lined avenue",
      pool: false,
      viewsCount: 388,
      neighborhood: "Dhanmondi",
      advisor: "Imran Hossain",
      images: [
        {
          id: "photo-1512917774080-9991f1c4c750",
          alt: "Dhanmondi Heritage Row House exterior",
        },
        {
          id: "photo-1600566752355-35792bedcfea",
          alt: "Dhanmondi Heritage Row House interior",
        },
      ],
      amenities: [
        "Private courtyard",
        "Staff quarters",
        "Two parking bays",
        "Generator backup",
      ],
    },
    {
      id: "demo-listing-5",
      title: "Baridhara Diplomatic Enclave Residence",
      description:
        "A six-bedroom villa set behind private gates in Baridhara, with embassy-garden outlooks, a pool and a separate guest wing.",
      purpose: ListingPurpose.SALE,
      type: "Villa",
      price: 320000000,
      beds: 6,
      baths: 6,
      areaSqFt: 8500,
      lotSize: "18 Katha",
      estYear: 2020,
      hoa: 45000,
      view: "Embassy gardens",
      pool: true,
      viewsCount: 2104,
      neighborhood: "Baridhara",
      advisor: "Tariq Aziz",
      images: [
        {
          id: "photo-1564013799919-ab600027ffc6",
          alt: "Baridhara Diplomatic Enclave Residence exterior",
        },
        {
          id: "photo-1600607687920-4e2a09cf159d",
          alt: "Baridhara Diplomatic Enclave Residence interior",
        },
      ],
      amenities: [
        "Private pool",
        "Landscaped garden",
        "Guest wing",
        "Staff quarters",
        "Four parking bays",
        "24/7 security",
      ],
    },
    {
      id: "demo-listing-6",
      title: "Bashundhara Oasis Penthouse",
      description:
        "A furnished three-bedroom penthouse with an open sky terrace, pool access and dedicated parking, available immediately on a 12-month lease.",
      purpose: ListingPurpose.RENT,
      type: "Penthouse",
      price: 95000,
      beds: 3,
      baths: 3,
      areaSqFt: 3200,
      lotSize: null,
      estYear: 2021,
      hoa: null,
      view: "Open sky and sports complex",
      pool: true,
      viewsCount: 764,
      neighborhood: "Bashundhara R/A",
      advisor: "Arif Mahmud",
      images: [
        {
          id: "photo-1502672260266-1c1ef2d93688",
          alt: "Bashundhara Oasis Penthouse interior",
        },
        {
          id: "photo-1600573472550-8090b5e0745e",
          alt: "Bashundhara Oasis Penthouse lounge",
        },
      ],
      amenities: [
        "Infinity pool access",
        "Gym",
        "Lift",
        "Generator backup",
        "24/7 security",
      ],
    },
    {
      id: "demo-listing-7",
      title: "Agrabad Executive Suite Penthouse",
      description:
        "A four-bedroom executive penthouse in Agrabad with port-city views, a private study and full-service building amenities.",
      purpose: ListingPurpose.RENT,
      type: "Apartment",
      price: 120000,
      beds: 4,
      baths: 4,
      areaSqFt: 4300,
      lotSize: null,
      estYear: 2019,
      hoa: null,
      view: "Port city skyline",
      pool: false,
      viewsCount: 521,
      neighborhood: "Agrabad",
      advisor: "Rashed Khan",
      images: [
        {
          id: "photo-1507089947368-19c1da9775ae",
          alt: "Agrabad Executive Suite exterior",
        },
        {
          id: "photo-1542314831-068cd1dbfeeb",
          alt: "Agrabad Executive Suite terrace",
        },
      ],
      amenities: ["Concierge", "Lift", "Dedicated parking", "24/7 security"],
    },
    {
      id: "demo-listing-8",
      title: "GEC Circle Landmark Duplex",
      description:
        "A newly completed four-bedroom duplex with a double-height living room, private terrace and sweeping views over Chattogram.",
      purpose: ListingPurpose.NEW,
      type: "Duplex",
      price: 55000000,
      beds: 4,
      baths: 5,
      areaSqFt: 4200,
      lotSize: "10 Katha",
      estYear: 2024,
      hoa: 18000,
      view: "City and hill views",
      pool: false,
      viewsCount: 436,
      neighborhood: "GEC Circle",
      advisor: "Mehjabin Noor",
      images: [
        {
          id: "photo-1613490493576-7fde63acd811",
          alt: "GEC Circle Landmark Duplex exterior",
        },
        {
          id: "photo-1600607688969-a5bfcd646154",
          alt: "GEC Circle Landmark Duplex interior",
        },
      ],
      amenities: [
        "Double-height living",
        "Private terrace",
        "Lift",
        "Generator backup",
        "Two parking bays",
      ],
    },
    {
      id: "demo-listing-9",
      title: "Nasirabad Housing Heights",
      description:
        "A bright three-bedroom apartment in Nasirabad with a shared roof garden, secure parking and quick access to Chattogram schools.",
      purpose: ListingPurpose.NEW,
      type: "Apartment",
      price: 28500000,
      beds: 3,
      baths: 3,
      areaSqFt: 2400,
      lotSize: null,
      estYear: 2024,
      hoa: 9000,
      view: "Hillside",
      pool: false,
      viewsCount: 293,
      neighborhood: "Nasirabad",
      advisor: "Rashed Khan",
      images: [
        {
          id: "photo-1580587771525-78b9dba3b914",
          alt: "Nasirabad Housing Heights exterior",
        },
        {
          id: "photo-1600585154526-990dced4db0d",
          alt: "Nasirabad Housing Heights garden",
        },
      ],
      amenities: ["Roof garden", "Lift", "Generator backup", "24/7 security"],
    },
    {
      id: "demo-listing-10",
      title: "Uttara Garden Court Villa",
      description:
        "A five-bedroom family villa in Uttara with a private garden, pool and guest suite, arranged around a quiet internal courtyard.",
      purpose: ListingPurpose.SALE,
      type: "Villa",
      price: 74000000,
      beds: 5,
      baths: 5,
      areaSqFt: 5400,
      lotSize: "12 Katha",
      estYear: 2022,
      hoa: 15000,
      view: "Private garden",
      pool: true,
      viewsCount: 688,
      neighborhood: "Uttara",
      advisor: "Imran Hossain",
      images: [
        {
          id: "photo-1613977257363-707ba9348227",
          alt: "Uttara Garden Court Villa exterior",
        },
        {
          id: "photo-1486406146926-c627a92ad1ab",
          alt: "Uttara Garden Court Villa city view",
        },
      ],
      amenities: [
        "Private garden",
        "Swimming pool",
        "Guest suite",
        "Staff quarters",
        "Two parking bays",
      ],
    },
  ];

  for (const item of heroListings) {
    const advisorRow = advisorByName.get(item.advisor);
    const neighborhoodRow = neighborhoodByName.get(item.neighborhood);
    if (!advisorRow || !neighborhoodRow) {
      throw new Error(`Missing advisor or neighborhood for ${item.title}`);
    }

    const base = {
      sellerId: seller.id,
      advisorId: advisorRow.id,
      neighborhoodId: neighborhoodRow.id,
      title: item.title,
      description: item.description,
      purpose: item.purpose,
      type: item.type,
      price: item.price,
      beds: item.beds,
      baths: item.baths,
      areaSqFt: item.areaSqFt,
      lotSize: item.lotSize,
      estYear: item.estYear,
      hoa: item.hoa,
      view: item.view,
      pool: item.pool,
      featured: true,
      moderationStatus: ModerationStatus.APPROVED,
      viewsCount: item.viewsCount,
    };
    const images = item.images.map((image, sortOrder) => ({
      url: photo(image.id),
      alt: image.alt,
      sortOrder,
    }));
    const amenities = item.amenities.map((name) => ({ name }));

    await db.listing.upsert({
      where: { id: item.id },
      update: {
        ...base,
        images: { deleteMany: {}, create: images },
        amenities: { deleteMany: {}, create: amenities },
      },
      create: {
        id: item.id,
        ...base,
        images: { create: images },
        amenities: { create: amenities },
      },
    });
  }

  const heroListingIds = heroListings.map((item) => item.id);
  const heroPhotoIds = new Set(
    heroListings.flatMap((item) => item.images.map((image) => image.id)),
  );
  const fallbackPhotoIds = [
    "photo-1600047509807-ba8f99d2cdde",
    "photo-1600566753190-17f0baa2a6c3",
    "photo-1600607687644-c7171b42498f",
    "photo-1600210491892-03d54c0aaf87",
    "photo-1600585153490-76fb20a32601",
    "photo-1600585152220-90363fe7e115",
    "photo-1600573472592-401b489a3cdc",
    "photo-1600607688960-e095ff83135c",
    "photo-1600566753051-f0b89df2dd90",
    "photo-1600585152915-d208bec867a1",
  ];
  const strayImages = await db.listingImage.findMany({
    where: { listingId: { notIn: heroListingIds } },
    select: { id: true, url: true },
    orderBy: { id: "asc" },
  });
  let fallbackIndex = 0;
  for (const image of strayImages) {
    const photoId = image.url?.match(/photo-[^?]+/)?.[0];
    if (!photoId || !heroPhotoIds.has(photoId)) continue;
    await db.listingImage.update({
      where: { id: image.id },
      data: {
        url: photo(fallbackPhotoIds[fallbackIndex % fallbackPhotoIds.length]),
      },
    });
    fallbackIndex += 1;
  }

  const demoKycPdf = Buffer.from(
    [
      "%PDF-1.4",
      "1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj",
      "2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj",
      "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj",
      "4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj",
      "5 0 obj<</Length 56>>stream",
      "BT /F1 18 Tf 60 760 Td (EstateX Demo KYC Document) Tj ET",
      "endstream",
      "endobj",
      "trailer<</Root 1 0 R>>",
      "%%EOF",
    ].join("\n"),
    "utf8",
  );

  const demoKycFile = await db.storedFile.upsert({
    where: { id: "demo-kyc-file-1" },
    update: {},
    create: {
      id: "demo-kyc-file-1",
      ownerId: pendingSeller.id,
      kind: "KYC_DOC",
      mimeType: "application/pdf",
      sizeBytes: demoKycPdf.length,
      data: demoKycPdf,
      isPrivate: true,
    },
  });

  await db.kycSubmission.upsert({
    where: { id: "demo-kyc-rejected" },
    update: {},
    create: {
      id: "demo-kyc-rejected",
      userId: pendingSeller.id,
      idType: "Smart National ID (NID)",
      idNumberMasked: "••••4412-73",
      ownershipDocType: "Title deed & mutation khatian",
      propertyAddress: "Sector 7, Uttara, Dhaka",
      tamperRiskScore: "Medium risk (34%)",
      nameMatchScore: "91% match",
      pepSanctionsCheck: "Clear",
      status: KycStatus.REJECTED,
      notes:
        "Reviewer: Deed page 2 is unreadable. Upload a clearer scan of both sides.",
      reviewerId: admin.id,
      reviewedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
    },
  });

  await db.kycSubmission.upsert({
    where: { id: "demo-kyc-pending" },
    update: {},
    create: {
      id: "demo-kyc-pending",
      userId: pendingSeller.id,
      idType: "Smart National ID (NID)",
      idNumberMasked: "••••4412-73",
      ownershipDocType: "Title deed & mutation khatian",
      propertyAddress: "Sector 7, Uttara, Dhaka",
      tamperRiskScore: "Low risk (8%)",
      nameMatchScore: "98% match",
      pepSanctionsCheck: "Clear",
      status: KycStatus.PENDING,
      notes: "Resubmitted with a clearer deed scan. Deed number 1042/2019.",
      documents: {
        create: {
          fileId: demoKycFile.id,
          label: "Title deed (resubmission)",
        },
      },
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
    },
  });

  await db.kycSubmission.upsert({
    where: { id: "demo-kyc-verified" },
    update: {},
    create: {
      id: "demo-kyc-verified",
      userId: seller.id,
      idType: "Bangladesh Passport",
      idNumberMasked: "••••8821",
      ownershipDocType: "Title deed",
      propertyAddress: "Road 11, Banani, Dhaka",
      tamperRiskScore: "Low risk (4%)",
      nameMatchScore: "99% match",
      pepSanctionsCheck: "Clear",
      status: KycStatus.VERIFIED,
      notes: "Reviewer: Documents match the registered owner.",
      reviewerId: admin.id,
      reviewedAt: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
    },
  });

  const auditEntries = [
    {
      id: "demo-audit-1",
      actorId: admin.id,
      action: "KYC_VERIFIED",
      module: "KYC / Verification",
      target: "Rafiq Chowdhury",
      details: "Submission demo-kyc-verified approved after document review.",
      ip: "103.108.144.21",
      createdAt: new Date(Date.now() - 29 * 24 * 60 * 60 * 1000),
    },
    {
      id: "demo-audit-2",
      actorId: admin.id,
      action: "LISTING_APPROVED",
      module: "Listing Moderation",
      target: "The Gulshan Residence",
      details: "Photos, pricing and deed checked.",
      ip: "103.108.144.21",
      createdAt: new Date(Date.now() - 27 * 24 * 60 * 60 * 1000),
    },
    {
      id: "demo-audit-3",
      actorId: admin.id,
      action: "KYC_REJECTED",
      module: "KYC / Verification",
      target: "Tanvir Ahmed",
      details: "Deed page 2 unreadable; resubmission requested.",
      ip: "103.108.144.21",
      createdAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    },
    {
      id: "demo-audit-4",
      actorId: admin.id,
      action: "BROADCAST_SENT",
      module: "Communications",
      target: "Winter open-house schedule",
      details: "Sent to ALL (4 recipients).",
      ip: "103.108.144.21",
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
    {
      id: "demo-audit-5",
      actorId: pendingSeller.id,
      action: "KYC_SUBMITTED",
      module: "KYC / Verification",
      target: "Tanvir Ahmed",
      details: "KYC submission demo-kyc-pending created.",
      ip: "103.108.144.88",
      createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
    },
  ];

  for (const entry of auditEntries) {
    await db.auditLog.upsert({
      where: { id: entry.id },
      update: {},
      create: entry,
    });
  }

  await db.savedListing.upsert({
    where: {
      userId_listingId: { userId: buyer.id, listingId: "demo-listing-1" },
    },
    update: {},
    create: { userId: buyer.id, listingId: "demo-listing-1" },
  });

  console.log("Seed complete.");
  console.log("Demo logins (password: password123):");
  console.log("  buyer@estatex.test");
  console.log("  seller@estatex.test");
  console.log("  seller2@estatex.test (pending KYC)");
  console.log("  admin@estatex.test");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db.$disconnect();
  });
