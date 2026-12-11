import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { canManageLevel, hasPermission, parsePermissions } from "@/lib/permissions";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "admin:access")) {
    return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  }

  const roles = await prisma.role.findMany({
    orderBy: { level: "asc" },
    include: {
      _count: { select: { users: true } },
    },
  });

  return NextResponse.json({
    roles: roles.map((r) => ({
      ...r,
      permissions: parsePermissions(r.permissions),
    })),
  });
}

export async function POST(req: NextRequest) {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "roles:manage")) {
    return NextResponse.json(
      { error: "Sem permissão para criar cargos." },
      { status: 403 }
    );
  }

  const { name, level, description, permissions } = await req.json();
  const numericLevel = Number(level);

  if (!name || !Number.isInteger(numericLevel) || numericLevel < 1) {
    return NextResponse.json(
      { error: "Nome do cargo e nível hierárquico válido (>= 1) são obrigatórios." },
      { status: 400 }
    );
  }

  if (!canManageLevel(user.role.level, numericLevel)) {
    return NextResponse.json(
      {
        error: `Hierarquia estrita: seu cargo (nível ${user.role.level}) só pode criar cargos de nível inferior (> ${user.role.level}).`,
      },
      { status: 403 }
    );
  }

  const slug =
    String(name)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Date.now().toString().slice(-3);

  const created = await prisma.role.create({
    data: {
      name: String(name).trim(),
      slug,
      level: numericLevel,
      description: description ? String(description).trim() : null,
      permissions: JSON.stringify(Array.isArray(permissions) ? permissions : []),
      isSystem: false,
    },
  });

  return NextResponse.json(
    {
      role: {
        ...created,
        permissions: parsePermissions(created.permissions),
      },
    },
    { status: 201 }
  );
}
