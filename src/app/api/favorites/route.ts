import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ favoriteIds: [] });
  }

  const favs = await prisma.favorite.findMany({
    where: { userId: user.id },
    select: { propertyId: true },
  });

  return NextResponse.json({ favoriteIds: favs.map((f) => f.propertyId) });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Faça login para favoritar." }, { status: 401 });
  }

  const { propertyId } = await req.json();
  if (!propertyId) {
    return NextResponse.json({ error: "propertyId obrigatório." }, { status: 400 });
  }

  const existing = await prisma.favorite.findUnique({
    where: {
      userId_propertyId: {
        userId: user.id,
        propertyId: String(propertyId),
      },
    },
  });

  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    return NextResponse.json({ favorited: false });
  }

  await prisma.favorite.create({
    data: {
      userId: user.id,
      propertyId: String(propertyId),
    },
  });

  return NextResponse.json({ favorited: true });
}
