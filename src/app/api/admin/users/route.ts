import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (
    !user ||
    (!hasPermission(user.role.permissions, "users:view") &&
      !hasPermission(user.role.permissions, "users:manage"))
  ) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: [{ role: { level: "asc" } }, { createdAt: "desc" }],
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      twoFactorEnabled: true,
      createdAt: true,
      role: {
        select: { id: true, name: true, level: true, slug: true },
      },
    },
  });

  return NextResponse.json({ users });
}
