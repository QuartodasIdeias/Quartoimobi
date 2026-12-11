import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canManageLevel, hasPermission, parsePermissions } from "@/lib/permissions";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "roles:manage")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const targetRole = await prisma.role.findUnique({ where: { id } });
  if (!targetRole) {
    return NextResponse.json({ error: "Cargo não encontrado." }, { status: 404 });
  }

  if (!canManageLevel(user.role.level, targetRole.level)) {
    return NextResponse.json(
      { error: "Hierarquia estrita: você não pode editar cargos de nível igual ou superior ao seu." },
      { status: 403 }
    );
  }

  const { name, level, description, permissions } = await req.json();
  const nextLevel = level !== undefined ? Number(level) : targetRole.level;

  if (!canManageLevel(user.role.level, nextLevel)) {
    return NextResponse.json(
      { error: "Você não pode promover um cargo para nível igual ou superior ao seu." },
      { status: 403 }
    );
  }

  const updated = await prisma.role.update({
    where: { id },
    data: {
      name: name ? String(name).trim() : targetRole.name,
      level: nextLevel,
      description: description !== undefined ? String(description).trim() : targetRole.description,
      permissions: Array.isArray(permissions)
        ? JSON.stringify(permissions)
        : targetRole.permissions,
    },
  });

  return NextResponse.json({
    role: {
      ...updated,
      permissions: parsePermissions(updated.permissions),
    },
  });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "roles:manage")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const targetRole = await prisma.role.findUnique({
    where: { id },
    include: { _count: { select: { users: true } } },
  });
  if (!targetRole) {
    return NextResponse.json({ error: "Cargo não encontrado." }, { status: 404 });
  }

  if (targetRole.isSystem) {
    return NextResponse.json(
      { error: "Cargos base do sistema não podem ser removidos." },
      { status: 400 }
    );
  }

  if (!canManageLevel(user.role.level, targetRole.level)) {
    return NextResponse.json(
      { error: "Hierarquia estrita: não é possível remover cargo de nível igual ou superior." },
      { status: 403 }
    );
  }

  if (targetRole._count.users > 0) {
    return NextResponse.json(
      { error: "Reatribua os usuários deste cargo antes de excluí-lo." },
      { status: 400 }
    );
  }

  await prisma.role.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
