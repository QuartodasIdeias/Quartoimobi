import { NextRequest, NextResponse } from "next/server";
import { clearSessionCookie, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const user = await getCurrentUser();
  return NextResponse.json({ user });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }

  const body = await req.json();
  const data: { name?: string; phone?: string | null; twoFactorEnabled?: boolean } = {};

  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim();
  }
  if (typeof body.phone === "string") {
    data.phone = body.phone.trim() || null;
  }
  if (typeof body.twoFactorEnabled === "boolean") {
    data.twoFactorEnabled = body.twoFactorEnabled;
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data,
    include: { role: true },
  });

  return NextResponse.json({
    user: {
      id: updated.id,
      name: updated.name,
      email: updated.email,
      phone: updated.phone,
      twoFactorEnabled: updated.twoFactorEnabled,
      role: updated.role.name,
    },
  });
}

export async function DELETE() {
  await clearSessionCookie();
  return NextResponse.json({ success: true });
}
