import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ensureSeeded } from "@/lib/seed";

const CITIES = ["Recife", "Olinda", "Paulista", "Igarassu", "Abreu e Lima"];

export async function POST(req: NextRequest) {
  await ensureSeeded();
  try {
    const { message } = await req.json();
    const text = String(message || "").trim();
    const lower = text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

    if (!lower) {
      return NextResponse.json({
        reply:
          "Olá! Eu sou a LIA, sua assistente virtual da LIA Imobi. Como posso ajudar você hoje em Pernambuco?",
        properties: [],
        quickActions: [
          { label: "Ver imóveis em Recife", prompt: "Imóveis em Recife" },
          { label: "Aluguel em Olinda", prompt: "Alugar em Olinda" },
          { label: "Casas em Paulista ou Igarassu", prompt: "Casas em Paulista ou Igarassu" },
          { label: "Quero anunciar meu imóvel", prompt: "Como faço para anunciar meu imóvel?" },
        ],
      });
    }

    // Intenção: anunciar / vender / alugar meu imóvel
    if (
      lower.includes("anunciar") ||
      lower.includes("vender meu") ||
      lower.includes("colocar para alugar") ||
      lower.includes("cadastrar imovel")
    ) {
      return NextResponse.json({
        reply:
          "Você pode anunciar seu imóvel para venda ou locação diretamente na nossa área de captação! Basta estar logado com sua conta, preencher os dados e fotos. O anúncio vai para a fila de aprovação da nossa equipe antes de ir ao ar.",
        links: [{ label: "Ir para Anuncie seu Imóvel", href: "/anunciar" }],
        properties: [],
      });
    }

    // Intenção: blog / notícias
    if (lower.includes("blog") || lower.includes("noticia") || lower.includes("construtora")) {
      return NextResponse.json({
        reply:
          "No nosso Blog PE reunimos notícias do mercado imobiliário pernambucano e lançamentos de construtoras locais como Moura Dubeux, Rio Ave e ADEMI-PE.",
        links: [{ label: "Acessar Blog PE", href: "/blog" }],
        properties: [],
      });
    }

    // Intenção: 2FA / login / conta
    if (lower.includes("2fa") || lower.includes("duas etapas") || lower.includes("login") || lower.includes("cadastro")) {
      return NextResponse.json({
        reply:
          "Você pode criar sua conta com e-mail ou Google e ativar a Autenticação em Duas Etapas (2FA) por código enviado no e-mail diretamente no seu Perfil!",
        links: [
          { label: "Entrar / Login", href: "/login" },
          { label: "Criar Conta", href: "/cadastro" },
        ],
        properties: [],
      });
    }

    // Intenção: falar com corretor / whatsapp / visita
    if (
      lower.includes("corretor") ||
      lower.includes("whatsapp") ||
      lower.includes("visita") ||
      lower.includes("atendente") ||
      lower.includes("contato")
    ) {
      return NextResponse.json({
        reply:
          "Nossos corretores atendem Recife, Olinda, Paulista, Igarassu e Abreu e Lima! Você também pode agendar uma visita diretamente na página de qualquer imóvel ou falar conosco pelo WhatsApp.",
        links: [
          { label: "Falar no WhatsApp", href: "https://wa.me/5581999990001", external: true },
        ],
        properties: [],
      });
    }

    // Busca inteligente no catálogo de imóveis
    const where: Record<string, unknown> = { status: "APPROVED" };

    const matchedCities = CITIES.filter((c) =>
      lower.includes(
        c
          .toLowerCase()
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
      )
    );
    if (matchedCities.length === 1) {
      where.city = matchedCities[0];
    } else if (matchedCities.length > 1) {
      where.city = { in: matchedCities };
    }

    if (lower.includes("alug") || lower.includes("loca")) {
      where.purpose = "RENT";
    } else if (lower.includes("compr") || lower.includes("vend")) {
      where.purpose = "BUY";
    }

    if (lower.includes("apartamento") || lower.includes("apto") || lower.includes("studio")) {
      where.type = "APARTMENT";
    } else if (lower.includes("casa")) {
      where.type = "HOUSE";
    } else if (lower.includes("cobertura")) {
      where.type = "PENTHOUSE";
    } else if (lower.includes("comercial") || lower.includes("sala")) {
      where.type = "COMMERCIAL";
    } else if (lower.includes("terreno") || lower.includes("lote")) {
      where.type = "LAND";
    }

    const bedroomMatch = lower.match(/(\d+)\s*quarto/);
    if (bedroomMatch) {
      where.bedrooms = { gte: Number(bedroomMatch[1]) };
    }

    const properties = await prisma.property.findMany({
      where,
      take: 3,
      orderBy: [{ featured: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        code: true,
        title: true,
        purpose: true,
        price: true,
        city: true,
        neighborhood: true,
        bedrooms: true,
        area: true,
        images: true,
      },
    });

    const formattedProps = properties.map((p) => {
      let image = "";
      try {
        const arr = JSON.parse(p.images);
        if (Array.isArray(arr) && arr[0]) image = arr[0];
      } catch {}
      return { ...p, image };
    });

    if (formattedProps.length > 0) {
      const cityLabel =
        matchedCities.length > 0 ? matchedCities.join(", ") : "Pernambuco";
      return NextResponse.json({
        reply: `Encontrei ${formattedProps.length} ${
          formattedProps.length === 1 ? "opção" : "opções"
        } em ${cityLabel} que combinam com a sua busca:`,
        properties: formattedProps,
      });
    }

    return NextResponse.json({
      reply:
        "Não encontrei um imóvel exato com esses critérios no momento, mas você pode explorar todas as opções no mapa interativo de Recife, Olinda, Paulista, Igarassu e Abreu e Lima!",
      links: [{ label: "Explorar Mapa de Imóveis", href: "/" }],
      properties: [],
    });
  } catch (err) {
    console.error("Chatbot error:", err);
    return NextResponse.json(
      { reply: "Desculpe, tive um problema momentâneo. Tente novamente em instantes." },
      { status: 500 }
    );
  }
}
