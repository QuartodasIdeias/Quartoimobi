import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { generateOtpCode, sendOtpEmail, setSessionCookie } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    await ensureSeeded();
    const body = await req.json();
    const { name, email, password, phone, twoFactorEnabled } = body;

    if (!name || !email || !password) {
      return NextResponse.json(
        { error: "Nome, e-mail e senha são obrigatórios." },
        { status: 400 }
      );
    }

    if (String(password).length < 6) {
      return NextResponse.json(
        { error: "A senha deve ter pelo menos 6 caracteres." },
        { status: 400 }
      );
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "Este e-mail já está cadastrado." },
        { status: 409 }
      );
    }

    const clientRole = await prisma.role.findUnique({
      where: { slug: "cliente" },
    });
    if (!clientRole) {
      return NextResponse.json(
        { error: "Cargo base de cliente não encontrado." },
        { status: 500 }
      );
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const enable2FA = Boolean(twoFactorEnabled);

    const user = await prisma.user.create({
      data: {
        name: String(name).trim(),
        email: normalizedEmail,
        passwordHash,
        phone: phone ? String(phone).trim() : null,
        twoFactorEnabled: enable2FA,
        roleId: clientRole.id,
      },
      include: { role: true },
    });

    if (enable2FA) {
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
    console.error("Register error:", err);
    return NextResponse.json(
      { error: "Erro interno ao cadastrar usuário." },
      { status: 500 }
    );
  }
}
