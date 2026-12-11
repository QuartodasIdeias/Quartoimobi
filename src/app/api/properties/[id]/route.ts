import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  if (!property) {
    return NextResponse.json({ error: "Imóvel não encontrado." }, { status: 404 });
  }

  // Busca sugestões semelhantes na mesma faixa de preço (+/- 40%) e mesma cidade / região
  const minPrice = property.price * 0.6;
  const maxPrice = property.price * 1.4;

  const candidates = await prisma.property.findMany({
    where: {
      id: { not: property.id },
      status: "APPROVED",
      purpose: property.purpose,
      price: { gte: minPrice, lte: maxPrice },
    },
    take: 12,
  });

  const sortedSimilar = candidates
    .sort((a, b) => {
      const aSameCity = a.city === property.city ? 0 : 1;
      const bSameCity = b.city === property.city ? 0 : 1;
      if (aSameCity !== bSameCity) return aSameCity - bSameCity;
      return Math.abs(a.price - property.price) - Math.abs(b.price - property.price);
    })
    .slice(0, 3)
    .map((p) => ({
      ...p,
      images: JSON.parse(p.images || "[]"),
      amenities: JSON.parse(p.amenities || "[]"),
    }));

  return NextResponse.json({
    property: {
      ...property,
      images: JSON.parse(property.images || "[]"),
      amenities: JSON.parse(property.amenities || "[]"),
    },
    similarProperties: sortedSimilar,
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const body = await req.json();
  const canEdit = hasPermission(user.role.permissions, "properties:edit");
  const canApprove = hasPermission(user.role.permissions, "properties:approve");

  if (!canEdit && !canApprove) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const updateData: Record<string, unknown> = {};

  if (body.status && canApprove) {
    if (["APPROVED", "PENDING", "REJECTED"].includes(body.status)) {
      updateData.status = body.status;
    }
  }

  if (canEdit) {
    if (body.title !== undefined) updateData.title = String(body.title).trim();
    if (body.description !== undefined) updateData.description = String(body.description).trim();
    if (body.purpose !== undefined && ["BUY", "RENT"].includes(body.purpose)) {
      updateData.purpose = body.purpose;
    }
    if (body.type !== undefined) updateData.type = String(body.type);
    if (body.price !== undefined) updateData.price = Number(body.price);
    if (body.condoFee !== undefined) updateData.condoFee = Number(body.condoFee);
    if (body.iptu !== undefined) updateData.iptu = Number(body.iptu);
    if (body.area !== undefined) updateData.area = Number(body.area);
    if (body.bedrooms !== undefined) updateData.bedrooms = Number(body.bedrooms);
    if (body.bathrooms !== undefined) updateData.bathrooms = Number(body.bathrooms);
    if (body.suites !== undefined) updateData.suites = Number(body.suites);
    if (body.parkingSpaces !== undefined) updateData.parkingSpaces = Number(body.parkingSpaces);
    if (body.address !== undefined) updateData.address = String(body.address).trim();
    if (body.neighborhood !== undefined) updateData.neighborhood = String(body.neighborhood).trim();
    if (body.city !== undefined) updateData.city = String(body.city).trim();
    if (body.featured !== undefined) updateData.featured = Boolean(body.featured);
  }

  const updated = await prisma.property.update({
    where: { id },
    data: updateData,
    include: {
      owner: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({
    property: {
      ...updated,
      images: JSON.parse(updated.images || "[]"),
      amenities: JSON.parse(updated.amenities || "[]"),
    },
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "properties:delete")) {
    return NextResponse.json({ error: "Sem permissão para excluir." }, { status: 403 });
  }

  await prisma.property.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
