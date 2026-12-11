import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { runPernambucoScraper } from "@/lib/scraper";

export async function POST() {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role.permissions, "blog:scrape")) {
    return NextResponse.json(
      { error: "Sem permissão para executar o scraper." },
      { status: 403 }
    );
  }

  const result = await runPernambucoScraper();
  return NextResponse.json(result);
}
