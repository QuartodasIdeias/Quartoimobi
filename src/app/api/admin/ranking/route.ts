import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export async function GET() {
  await ensureSeeded();
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "admin:access")) {
    return NextResponse.json({ error: "Acesso negado." }, { status: 403 });
  }

  const staffUsers = await prisma.user.findMany({
    where: { role: { level: { lt: 99 } } },
    include: {
      role: { select: { name: true, level: true } },
      assignedVisits: { select: { status: true } },
      properties: { select: { status: true } },
    },
  });

  const ranking = staffUsers
    .map((u) => {
      const completedVisits = u.assignedVisits.filter(
        (v) => v.status === "COMPLETED"
      ).length;
      const activeVisits = u.assignedVisits.filter(
        (v) => v.status === "IN_PROGRESS"
      ).length;
      const approvedProperties = u.properties.filter(
        (p) => p.status === "APPROVED"
      ).length;
      const score =
        completedVisits * 30 + activeVisits * 10 + approvedProperties * 15;

      return {
        id: u.id,
        name: u.name,
        email: u.email,
        roleName: u.role.name,
        roleLevel: u.role.level,
        completedVisits,
        activeVisits,
        approvedProperties,
        score,
      };
    })
    .sort((a, b) => b.score - a.score);

  return NextResponse.json({ ranking });
}
