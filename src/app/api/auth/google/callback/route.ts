import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { setSessionCookie } from "@/lib/auth";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const code = req.nextUrl.searchParams.get("code");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || req.nextUrl.origin;

  if (
    !code ||
    !process.env.GOOGLE_CLIENT_ID ||
    !process.env.GOOGLE_CLIENT_SECRET
  ) {
    return NextResponse.redirect(`${appUrl}/login?error=google_oauth_config`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = await tokenRes.json();
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${appUrl}/login?error=google_token`);
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const profile = await profileRes.json();

    const clientRole = await prisma.role.findUnique({
      where: { slug: "cliente" },
    });
    if (!clientRole) {
      return NextResponse.redirect(`${appUrl}/login?error=role_missing`);
    }

    let user = await prisma.user.findUnique({
      where: { email: String(profile.email).toLowerCase() },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          name: profile.name || "Cliente Google",
          email: String(profile.email).toLowerCase(),
          googleId: String(profile.id),
          avatarUrl: profile.picture || null,
          roleId: clientRole.id,
        },
      });
    } else if (!user.googleId) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: String(profile.id),
          avatarUrl: user.avatarUrl || profile.picture || null,
        },
      });
    }

    await setSessionCookie(user.id);
    return NextResponse.redirect(`${appUrl}/`);
  } catch (err) {
    console.error("Google callback error:", err);
    return NextResponse.redirect(`${appUrl}/login?error=google_callback`);
  }
}
