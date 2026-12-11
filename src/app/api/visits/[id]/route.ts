import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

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

  if (body.assume === true) {
    data.assignedToId = user.id;
    if (!body.status) {
      data.status = "IN_PROGRESS";
    }
  }

  if (
    body.status &&
    ["PENDING", "IN_PROGRESS", "COMPLETED", "CANCELLED"].includes(body.status)
  ) {
    data.status = body.status;
    if (body.status !== "PENDING" && !data.assignedToId) {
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
        select: { id: true, code: true, title: true, city: true, neighborhood: true },
      },
      assignedTo: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ visit: updated });
}
