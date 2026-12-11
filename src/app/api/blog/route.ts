import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  await ensureSeeded();
  const category = req.nextUrl.searchParams.get("category");
  const where = category && category !== "ALL" ? { category } : {};

  const posts = await prisma.blogPost.findMany({
    where,
    orderBy: { publishedAt: "desc" },
  });

  return NextResponse.json({
    posts: posts.map((p) => ({
      ...p,
      channels: safeChannels(p.channels),
    })),
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "blog:manage")) {
    return NextResponse.json({ error: "Sem permissão." }, { status: 403 });
  }

  const {
    title,
    summary,
    content,
    sourceName,
    sourceUrl,
    category,
    imageUrl,
    channels,
  } = await req.json();

  if (!title || !summary) {
    return NextResponse.json(
      { error: "Título e resumo/legenda são obrigatórios." },
      { status: 400 }
    );
  }

  const slug =
    String(title)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") +
    "-" +
    Date.now().toString().slice(-4);

  const selectedChannels =
    Array.isArray(channels) && channels.length > 0
      ? channels
      : ["SITE", "INSTAGRAM", "FACEBOOK"];

  const post = await prisma.blogPost.create({
    data: {
      title: String(title).trim(),
      slug,
      summary: String(summary).trim(),
      content: String(content || summary).trim(),
      sourceName: String(sourceName || "LIA Imobi").trim(),
      sourceUrl: String(
        sourceUrl || `https://lia-imobi.onrender.com/blog/${slug}`
      ).trim(),
      category: String(category || "Mercado Imobiliário"),
      imageUrl: imageUrl ? String(imageUrl).trim() : null,
      channels: JSON.stringify(selectedChannels),
      publishedAt: new Date(),
    },
  });

  return NextResponse.json(
    {
      post: {
        ...post,
        channels: selectedChannels,
      },
    },
    { status: 201 }
  );
}

function safeChannels(raw: string | null | undefined): string[] {
  if (!raw) return ["SITE", "INSTAGRAM", "FACEBOOK"];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : ["SITE", "INSTAGRAM", "FACEBOOK"];
  } catch {
    return ["SITE", "INSTAGRAM", "FACEBOOK"];
  }
}
