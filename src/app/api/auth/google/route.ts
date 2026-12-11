import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { generateOtpCode, sendOtpEmail, setSessionCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

  if (!clientId) {
    return NextResponse.json({
      mode: "simulated",
      message:
        "GOOGLE_CLIENT_ID não configurado; utilize o fluxo simulado via POST.",
    });
  }

  const redirectUri = `${appUrl}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    access_type: "offline",
    prompt: "select_account",
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}

/**
 * Fluxo fallback para desenvolvimento quando GOOGLE_CLIENT_ID não está no .env
 */
export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const { name, email } = await req.json();

    const normalizedEmail = String(
      email || "usuario.google@gmail.com"
    )
      .trim()
      .toLowerCase();
    const displayName = String(name || "Cliente Google").trim();

    const clientRole = await prisma.role.findUnique({
      where: { slug: "cliente" },
    });
    if (!clientRole) {
      return NextResponse.json(
        { error: "Cargo cliente não encontrado." },
        { status: 500 }
      );
    }

    let user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
      include: { role: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: displayName,
          email: normalizedEmail,
          googleId: `sim_google_${Date.now()}`,
          avatarUrl: `https://ui-avatars.com/api/?name=${encodeURIComponent(
            displayName
          )}&background=0f172a&color=fff`,
          roleId: clientRole.id,
        },
        include: { role: true },
      });
    }

    if (user.twoFactorEnabled) {
      const code = generateOtpCode();
      await prisma.otpCode.create({
        data: {
          userId: user.id,
          code,
          expiresAt: new Date(Date.now() + 10 * 60 * 1000),
        },
      });
      const delivery = await sendOtpEmail(user.email, user.name, code);
      return NextResponse.json({
        requires2FA: true,
        userId: user.id,
        email: user.email,
        deliveredVia: delivery.deliveredVia,
        devCode: delivery.deliveredVia === "dev_fallback" ? code : undefined,
      });
    }

    await setSessionCookie(user.id);
    return NextResponse.json({
      requires2FA: false,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role.name,
      },
    });
  } catch (err) {
    console.error("Google simulated auth error:", err);
    return NextResponse.json(
      { error: "Erro no login com Google." },
      { status: 500 }
    );
  }
}
