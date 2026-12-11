import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Recife: { lat: -8.0476, lng: -34.877 },
  Olinda: { lat: -7.9986, lng: -34.8459 },
  Paulista: { lat: -7.9408, lng: -34.8731 },
  Igarassu: { lat: -7.8342, lng: -34.9061 },
  "Abreu e Lima": { lat: -7.9082, lng: -34.9019 },
};

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const user = await getCurrentUser();
  const canViewAll = user ? hasPermission(user.role.permissions, "properties:view_all") : false;

  const sp = req.nextUrl.searchParams;
  const purpose = sp.get("purpose");
  const type = sp.get("type");
  const city = sp.get("city");
  const neighborhood = sp.get("neighborhood");
  const minPrice = sp.get("minPrice");
  const maxPrice = sp.get("maxPrice");
  const bedrooms = sp.get("bedrooms");
  const parkingSpaces = sp.get("parkingSpaces");
  const minArea = sp.get("minArea");
  const search = sp.get("search");
  const status = sp.get("status");
  const mine = sp.get("mine");

  const where: Record<string, unknown> = {};

  if (mine === "true" && user) {
    where.ownerId = user.id;
  } else if (canViewAll && status && status !== "ALL") {
    where.status = status;
  } else if (!canViewAll || !status) {
    where.status = "APPROVED";
  }

  if (purpose && purpose !== "ALL") where.purpose = purpose;
  if (type && type !== "ALL") where.type = type;
  if (city && city !== "ALL") where.city = city;
  if (neighborhood) {
    where.neighborhood = { contains: neighborhood };
  }
  if (minPrice || maxPrice) {
    const priceFilter: Record<string, number> = {};
    if (minPrice) priceFilter.gte = Number(minPrice);
    if (maxPrice) priceFilter.lte = Number(maxPrice);
    where.price = priceFilter;
  }
  if (bedrooms && Number(bedrooms) > 0) {
    where.bedrooms = { gte: Number(bedrooms) };
  }
  if (parkingSpaces && Number(parkingSpaces) > 0) {
    where.parkingSpaces = { gte: Number(parkingSpaces) };
  }
  if (minArea && Number(minArea) > 0) {
    where.area = { gte: Number(minArea) };
  }
  if (search) {
    where.OR = [
      { code: { contains: search } },
      { title: { contains: search } },
      { neighborhood: { contains: search } },
      { address: { contains: search } },
      { city: { contains: search } },
    ];
  }

  const properties = await prisma.property.findMany({
    where,
    orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
    include: {
      owner: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  const formatted = properties.map((p) => ({
    ...p,
    images: safeJsonArray(p.images),
    amenities: safeJsonArray(p.amenities),
  }));

  return NextResponse.json({ properties: formatted });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Você precisa estar logado para cadastrar um imóvel." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const {
      title,
      description,
      purpose,
      type,
      price,
      condoFee,
      iptu,
      area,
      bedrooms,
      bathrooms,
      suites,
      parkingSpaces,
      address,
      neighborhood,
      city,
      zipCode,
      latitude,
      longitude,
      images,
      amenities,
      featured,
    } = body;

    if (!title || !description || !purpose || !type || !price || !area || !address || !neighborhood || !city) {
      return NextResponse.json(
        { error: "Preencha todos os campos obrigatórios do imóvel." },
        { status: 400 }
      );
    }

    const canCreateDirectly = hasPermission(user.role.permissions, "properties:create");
    const status = canCreateDirectly && body.status === "APPROVED" ? "APPROVED" : "PENDING";

    const baseCoords = CITY_COORDS[city] || CITY_COORDS.Recife;
    const lat = latitude ? Number(latitude) : baseCoords.lat + (Math.random() - 0.5) * 0.015;
    const lng = longitude ? Number(longitude) : baseCoords.lng + (Math.random() - 0.5) * 0.015;

    const count = await prisma.property.count();
    const code = `LIA-${1001 + count + Math.floor(Math.random() * 90)}`;

    const defaultImages =
      Array.isArray(images) && images.length > 0
        ? images
        : [
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=80",
          ];

    const created = await prisma.property.create({
      data: {
        code,
        title: String(title).trim(),
        description: String(description).trim(),
        purpose: purpose === "RENT" ? "RENT" : "BUY",
        type: String(type),
        status,
        price: Number(price),
        condoFee: Number(condoFee || 0),
        iptu: Number(iptu || 0),
        area: Number(area),
        bedrooms: Number(bedrooms || 0),
        bathrooms: Number(bathrooms || 1),
        suites: Number(suites || 0),
        parkingSpaces: Number(parkingSpaces || 0),
        address: String(address).trim(),
        neighborhood: String(neighborhood).trim(),
        city: String(city).trim(),
        state: "PE",
        zipCode: zipCode ? String(zipCode).trim() : null,
        latitude: lat,
        longitude: lng,
        images: JSON.stringify(defaultImages),
        amenities: JSON.stringify(Array.isArray(amenities) ? amenities : []),
        featured: canCreateDirectly ? Boolean(featured) : false,
        ownerId: user.id,
      },
    });

    return NextResponse.json(
      {
        property: {
          ...created,
          images: safeJsonArray(created.images),
          amenities: safeJsonArray(created.amenities),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("Create property error:", err);
    return NextResponse.json(
      { error: "Erro ao cadastrar imóvel." },
      { status: 500 }
    );
  }
}

function safeJsonArray(val: string): string[] {
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}
