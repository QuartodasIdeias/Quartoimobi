import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { userId, code } = await req.json();

    if (!userId || !code) {
      return NextResponse.json(
        { error: "Código de verificação obrigatório." },
        { status: 400 }
      );
    }

    const otp = await prisma.otpCode.findFirst({
      where: {
        userId: String(userId),
        code: String(code).trim(),
        used: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otp) {
      return NextResponse.json(
        { error: "Código inválido ou expirado." },
        { status: 401 }
      );
    }

    await prisma.otpCode.update({
      where: { id: otp.id },
      data: { used: true },
    });

    await setSessionCookie(String(userId));

    const user = await prisma.user.findUnique({
      where: { id: String(userId) },
      include: { role: true },
    });

    return NextResponse.json({
      success: true,
      user: user
        ? {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role.name,
          }
        : null,
    });
  } catch (err) {
    console.error("Verify 2FA error:", err);
    return NextResponse.json(
      { error: "Erro ao verificar código 2FA." },
      { status: 500 }
    );
  }
}
