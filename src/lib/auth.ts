import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import nodemailer from "nodemailer";
import { prisma } from "./prisma";
import { ensureSeeded } from "./seed";
import { parsePermissions, PermissionKey } from "./permissions";

const COOKIE_NAME = "lia_imobi_session";

function getSecretKey() {
  const secret =
    process.env.JWT_SECRET || "lia-imobi-dev-secret-key-change-in-production";
  return new TextEncoder().encode(secret);
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  phone: string | null;
  twoFactorEnabled: boolean;
  role: {
    id: string;
    name: string;
    slug: string;
    level: number;
    permissions: PermissionKey[];
  };
}

export async function createSessionToken(userId: string): Promise<string> {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecretKey());
}

export async function setSessionCookie(userId: string): Promise<void> {
  const token = await createSessionToken(userId);
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  await ensureSeeded();
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (!payload.sub) return null;

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      include: { role: true },
    });

    if (!user) return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      twoFactorEnabled: user.twoFactorEnabled,
      role: {
        id: user.role.id,
        name: user.role.name,
        slug: user.role.slug,
        level: user.role.level,
        permissions: parsePermissions(user.role.permissions),
      },
    };
  } catch {
    return null;
  }
}

export function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function sendOtpEmail(
  to: string,
  name: string,
  code: string
): Promise<{ deliveredVia: "smtp" | "dev_fallback" }> {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (host && user && pass) {
    const transporter = nodemailer.createTransport({
      host,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: { user, pass },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || "LIA Imobi <noreply@liaimobi.com.br>",
      to,
      subject: `[LIA Imobi] Seu código de verificação: ${code}`,
      html: `
        <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #0f172a; margin-bottom: 8px;">Olá, ${name}!</h2>
          <p style="color: #475569; font-size: 15px;">Use o código abaixo para concluir sua autenticação em duas etapas na <strong>LIA Imobi</strong>:</p>
          <div style="background: #f8fafc; border: 1px dashed #94a3b8; border-radius: 8px; padding: 16px; text-align: center; font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #0f172a; margin: 20px 0;">
            ${code}
          </div>
          <p style="color: #64748b; font-size: 13px;">Este código expira em 10 minutos. Se você não solicitou este acesso, ignore este e-mail.</p>
        </div>
      `,
    });

    return { deliveredVia: "smtp" };
  }

  // Fallback seguro quando SMTP não está configurado
  console.log(`\n[LIA IMOBI - 2FA E-MAIL FALLBACK] Para: ${to} | Código OTP: ${code}\n`);
  return { deliveredVia: "dev_fallback" };
}
