import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const isStaff =
    hasPermission(user.role.permissions, "visits:manage") ||
    hasPermission(user.role.permissions, "admin:access");

  const visits = await prisma.visitRequest.findMany({
    where: isStaff ? {} : { clientId: user.id },
    orderBy: { createdAt: "desc" },
    include: {
      property: {
        select: {
          id: true,
          code: true,
          title: true,
          city: true,
          neighborhood: true,
          address: true,
          price: true,
        },
      },
      assignedTo: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  return NextResponse.json({ visits });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Faça login para confirmar o agendamento da visita." },
      { status: 401 }
    );
  }

  try {
    const { propertyId, preferredDate, clientPhone, notes, source } =
      await req.json();

    if (!propertyId || !preferredDate) {
      return NextResponse.json(
        { error: "Imóvel e data/horário preferido são obrigatórios." },
        { status: 400 }
      );
    }

    const visit = await prisma.visitRequest.create({
      data: {
        propertyId: String(propertyId),
        clientId: user.id,
        clientName: user.name,
        clientEmail: user.email,
        clientPhone: String(clientPhone || user.phone || "Não informado").trim(),
        preferredDate: String(preferredDate).trim(),
        notes: notes ? String(notes).trim() : null,
        source: source === "CHATBOT" ? "CHATBOT" : "SITE",
        status: "PENDING",
      },
      include: {
        property: {
          select: { id: true, code: true, title: true, city: true },
        },
      },
    });

    return NextResponse.json({ visit }, { status: 201 });
  } catch (err) {
    console.error("Create visit error:", err);
    return NextResponse.json(
      { error: "Erro ao agendar visita." },
      { status: 500 }
    );
  }
}
