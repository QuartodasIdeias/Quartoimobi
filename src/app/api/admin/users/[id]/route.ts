import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canManageLevel, hasPermission } from "@/lib/permissions";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const actor = await getCurrentUser();
  if (!actor || !hasPermission(actor.role.permissions, "users:manage")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const targetUser = await prisma.user.findUnique({
    where: { id },
    include: { role: true },
  });

  if (!targetUser) {
    return NextResponse.json({ error: "Usuário não encontrado." }, { status: 404 });
  }

  if (targetUser.id === actor.id) {
    return NextResponse.json(
      { error: "Você não pode alterar seu próprio cargo." },
      { status: 400 }
    );
  }

  if (!canManageLevel(actor.role.level, targetUser.role.level)) {
    return NextResponse.json(
      {
        error: `Hierarquia estrita: você (nível ${actor.role.level}) não pode gerenciar um usuário de nível ${targetUser.role.level}.`,
      },
      { status: 403 }
    );
  }

  const { roleId } = await req.json();
  const nextRole = await prisma.role.findUnique({ where: { id: String(roleId) } });
  if (!nextRole) {
    return NextResponse.json({ error: "Cargo destino inválido." }, { status: 404 });
  }

  if (!canManageLevel(actor.role.level, nextRole.level)) {
    return NextResponse.json(
      {
        error: `Hierarquia estrita: você não pode atribuir um cargo de nível igual ou superior ao seu (nível ${nextRole.level}).`,
      },
      { status: 403 }
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { roleId: nextRole.id },
    select: {
      id: true,
      name: true,
      email: true,
      role: { select: { id: true, name: true, level: true } },
    },
  });

  return NextResponse.json({ user: updated });
}
