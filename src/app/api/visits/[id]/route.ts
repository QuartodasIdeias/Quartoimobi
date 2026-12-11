import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission, parsePermissions } from "@/lib/permissions";

const VALID_STAGES = [
  "MARCACAO",
  "VISITA",
  "DOCUMENTACAO",
  "PROCESSAMENTO",
  "ASSINATURA",
];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (
    !user ||
    (!hasPermission(user.role.permissions, "visits:manage") &&
      !hasPermission(user.role.permissions, "admin:access"))
  ) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};

  // 1. Fila de Atendimento Round-Robin (1 visita por funcionário antes de repetir o primeiro)
  if (body.action === "queue") {
    const staffCandidates = await prisma.user.findMany({
      where: { role: { level: { lt: 99 } } },
      include: { role: true },
      orderBy: [{ lastAssignedAt: "asc" }, { createdAt: "asc" }],
    });

    const eligible = staffCandidates.filter((u) => {
      const p = parsePermissions(u.role.permissions);
      return p.includes("visits:manage") || p.includes("admin:access");
    });

    // Prioriza quem ainda nunca recebeu (lastAssignedAt === null), depois quem recebeu há mais tempo
    eligible.sort((a, b) => {
      if (!a.lastAssignedAt && b.lastAssignedAt) return -1;
      if (a.lastAssignedAt && !b.lastAssignedAt) return 1;
      if (a.lastAssignedAt && b.lastAssignedAt) {
        return a.lastAssignedAt.getTime() - b.lastAssignedAt.getTime();
      }
      return a.createdAt.getTime() - b.createdAt.getTime();
    });

    const nextStaff = eligible[0];
    if (!nextStaff) {
      return NextResponse.json(
        { error: "Nenhum funcionário disponível na fila." },
        { status: 400 }
      );
    }

    data.assignedToId = nextStaff.id;
    data.status = "IN_PROGRESS";

    await prisma.user.update({
      where: { id: nextStaff.id },
      data: { lastAssignedAt: new Date() },
    });
  } else if (body.assume === true) {
    data.assignedToId = user.id;
    if (!body.status) {
      data.status = "IN_PROGRESS";
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { lastAssignedAt: new Date() },
    });
  } else if (body.assignedToId !== undefined) {
    if (body.assignedToId === null || body.assignedToId === "") {
      data.assignedToId = null;
    } else {
      data.assignedToId = String(body.assignedToId);
      data.status = body.status || "IN_PROGRESS";
      await prisma.user.update({
        where: { id: String(body.assignedToId) },
        data: { lastAssignedAt: new Date() },
      });
    }
  }

  // 2. Edição dos campos do card de atendimento
  if (typeof body.clientName === "string" && body.clientName.trim()) {
    data.clientName = body.clientName.trim();
  }
  if (typeof body.clientEmail === "string" && body.clientEmail.trim()) {
    data.clientEmail = body.clientEmail.trim();
  }
  if (typeof body.clientPhone === "string" && body.clientPhone.trim()) {
    data.clientPhone = body.clientPhone.trim();
  }
  if (typeof body.preferredDate === "string" && body.preferredDate.trim()) {
    data.preferredDate = body.preferredDate.trim();
  }
  if (typeof body.notes === "string") {
    data.notes = body.notes.trim() || null;
  }

  // 3. Etapa do Kanban
  if (typeof body.stage === "string" && VALID_STAGES.includes(body.stage)) {
    data.stage = body.stage;
    if (body.stage === "ASSINATURA" && !body.status) {
      data.status = "COMPLETED";
    } else if (body.stage !== "MARCACAO" && !body.status && !data.status) {
      data.status = "IN_PROGRESS";
    }
  }

  // 4. Status geral
  if (
    body.status &&
    ["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"].includes(body.status)
  ) {
    data.status = body.status;
    if (body.status !== "PENDING" && data.assignedToId === undefined) {
      const existing = await prisma.visitRequest.findUnique({ where: { id } });
      if (existing && !existing.assignedToId) {
        data.assignedToId = user.id;
      }
    }
  }

  const updated = await prisma.visitRequest.update({
    where: { id },
    data,
    include: {
      property: {
        select: {
          id: true,
          code: true,
          title: true,
          city: true,
          neighborhood: true,
        },
      },
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ visit: updated });
}
