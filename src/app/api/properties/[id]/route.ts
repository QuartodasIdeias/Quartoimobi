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

  return NextResponse.json({
    property: {
      ...property,
      images: JSON.parse(property.images || "[]"),
      amenities: JSON.parse(property.amenities || "[]"),
    },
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
    if (body.title !== undefined) updateData.title = String(body.title);
    if (body.description !== undefined) updateData.description = String(body.description);
    if (body.price !== undefined) updateData.price = Number(body.price);
    if (body.condoFee !== undefined) updateData.condoFee = Number(body.condoFee);
    if (body.iptu !== undefined) updateData.iptu = Number(body.iptu);
    if (body.featured !== undefined) updateData.featured = Boolean(body.featured);
  }

  const updated = await prisma.property.update({
    where: { id },
    data: updateData,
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
