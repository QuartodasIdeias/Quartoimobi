import * as cheerio from "cheerio";
import { prisma } from "./prisma";

interface ScrapedItem {
  title: string;
  summary: string;
  content: string;
  imageUrl: string | null;
  sourceName: string;
  sourceUrl: string;
  category: string;
}

const PE_SOURCES = [
  {
    name: "JC Online / NE10",
    url: "https://jc.ne10.uol.com.br/economia",
    category: "Mercado Imobiliário",
    baseUrl: "https://jc.ne10.uol.com.br",
  },
  {
    name: "Folha de Pernambuco",
    url: "https://www.folhape.com.br/economia/",
    category: "Mercado Imobiliário",
    baseUrl: "https://www.folhape.com.br",
  },
  {
    name: "Moura Dubeux",
    url: "https://www.mouradubeux.com.br/blog",
    category: "Construtoras PE",
    baseUrl: "https://www.mouradubeux.com.br",
  },
  {
    name: "ADEMI-PE",
    url: "https://ademi-pe.com.br/",
    category: "Construtoras PE",
    baseUrl: "https://ademi-pe.com.br",
  },
];

const KEYWORDS = [
  "imóv",
  "imob",
  "apartamento",
  "casa",
  "residencial",
  "construtor",
  "lançamento",
  "recife",
  "olinda",
  "paulista",
  "igarassu",
  "abreu",
  "pernambuco",
  "habita",
  "obra",
  "empreendimento",
  "financiamento",
  "aluguel",
  "condomínio",
];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

async function fetchWithTimeout(url: string, timeoutMs = 6000): Promise<string | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function runPernambucoScraper(): Promise<{
  added: number;
  sourcesChecked: number;
  details: { source: string; found: number; status: string }[];
}> {
  let added = 0;
  const details: { source: string; found: number; status: string }[] = [];

  for (const source of PE_SOURCES) {
    const html = await fetchWithTimeout(source.url);
    if (!html) {
      details.push({ source: source.name, found: 0, status: "indisponível/timeout" });
      continue;
    }

    const $ = cheerio.load(html);
    const items: ScrapedItem[] = [];
    const seenUrls = new Set<string>();

    $("a").each((_, el) => {
      if (items.length >= 4) return;
      const $el = $(el);
      const rawTitle =
        $el.find("h1, h2, h3, h4").first().text().trim() || $el.text().trim();
      const title = rawTitle.replace(/\s+/g, " ");
      let href = $el.attr("href") || "";

      if (!title || title.length < 28 || title.length > 180) return;
      if (!href || href.startsWith("#") || href.startsWith("javascript")) return;

      if (href.startsWith("/")) {
        href = `${source.baseUrl}${href}`;
      }
      if (!href.startsWith("http")) return;
      if (seenUrls.has(href)) return;

      const lower = title.toLowerCase();
      const isRelevant =
        source.category === "Construtoras PE" ||
        KEYWORDS.some((kw) => lower.includes(kw));
      if (!isRelevant) return;

      seenUrls.add(href);
      const imgSrc =
        $el.find("img").first().attr("src") ||
        $el.closest("article, div").find("img").first().attr("src") ||
        null;

      const resolvedImg =
        imgSrc && imgSrc.startsWith("/")
          ? `${source.baseUrl}${imgSrc}`
          : imgSrc && imgSrc.startsWith("http")
          ? imgSrc
          : "https://images.unsplash.com/photo-1560518883-ce09059eeffa?auto=format&fit=crop&w=1000&q=80";

      items.push({
        title,
        summary: `Matéria coletada de ${source.name} sobre o mercado e empreendimentos em Pernambuco.`,
        content: `${title}. Conteúdo indexado automaticamente pela LIA Imobi a partir da cobertura regional de ${source.name}. Clique no link da fonte original abaixo para ler a reportagem completa.`,
        imageUrl: resolvedImg,
        sourceName: source.name,
        sourceUrl: href,
        category: source.category,
      });
    });

    for (const item of items) {
      const slugBase = slugify(item.title) || "noticia-pe";
      const existingByUrl = await prisma.blogPost.findUnique({
        where: { sourceUrl: item.sourceUrl },
      });

      if (!existingByUrl) {
        const uniqueSlug = `${slugBase}-${Date.now().toString().slice(-4)}`;
        await prisma.blogPost.create({
          data: {
            title: item.title,
            slug: uniqueSlug,
            summary: item.summary,
            content: item.content,
            imageUrl: item.imageUrl,
            sourceName: item.sourceName,
            sourceUrl: item.sourceUrl,
            category: item.category,
            publishedAt: new Date(),
          },
        });
        added++;
      }
    }

    details.push({ source: source.name, found: items.length, status: "ok" });
  }

  return {
    added,
    sourcesChecked: PE_SOURCES.length,
    details,
  };
}
