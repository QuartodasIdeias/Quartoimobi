"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Newspaper, ExternalLink, RefreshCw, Calendar, PlusCircle } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

interface BlogPostDTO {
  id: string;
  title: string;
  slug: string;
  summary: string;
  content: string;
  imageUrl: string | null;
  sourceName: string;
  sourceUrl: string;
  category: string;
  publishedAt: string;
}

const CATEGORIES = [
  "ALL",
  "Mercado Imobiliário",
  "Construtoras PE",
  "Infraestrutura PE",
];

export default function BlogPage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<BlogPostDTO[]>([]);
  const [category, setCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [scraping, setScraping] = useState(false);
  const [scrapeMsg, setScrapeMsg] = useState<string | null>(null);

  const canScrape = user?.role.permissions.includes("blog:scrape");

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const qs = category !== "ALL" ? `?category=${encodeURIComponent(category)}` : "";
      const res = await fetch(`/api/blog${qs}`);
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const handleScrape = async () => {
    setScraping(true);
    setScrapeMsg(null);
    try {
      const res = await fetch("/api/blog/scrape", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setScrapeMsg(
          `Coleta concluída em ${data.sourcesChecked} fontes de PE: ${data.added} novas matérias adicionadas.`
        );
        await loadPosts();
      } else {
        setScrapeMsg(data.error || "Falha ao executar scraper.");
      }
    } finally {
      setScraping(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2.5">
            <Newspaper className="w-7 h-7 text-amber-600" />
            Blog Imobiliário de Pernambuco
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Notícias, lançamentos e movimentações de construtoras e portais pernambucanos.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user?.role.permissions.includes("blog:manage") && (
            <Link
              href="/admin?tab=blog"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-amber-600 text-white rounded-xl text-sm font-semibold hover:bg-amber-700 shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              Gerar Post (Site/IG/FB)
            </Link>
          )}
          {canScrape && (
            <button
              type="button"
              onClick={handleScrape}
              disabled={scraping}
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${scraping ? "animate-spin" : ""}`} />
              {scraping ? "Coletando fontes PE..." : "Atualizar Notícias (Scraper)"}
            </button>
          )}
        </div>
      </div>

      {scrapeMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
          {scrapeMsg}
        </div>
      )}

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors ${
              category === cat
                ? "bg-amber-600 text-white"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
            }`}
          >
            {cat === "ALL" ? "Todas as Editorias" : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-72 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : posts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-500">
          Nenhuma matéria encontrada nesta categoria.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {posts.map((post) => (
            <article
              key={post.id}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow"
            >
              {post.imageUrl && (
                <div className="h-48 bg-slate-200 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                      {post.category}
                    </span>
                    <span className="flex items-center gap-1 text-slate-500">
                      <Calendar className="w-3.5 h-3.5" />
                      {new Date(post.publishedAt).toLocaleDateString("pt-BR")}
                    </span>
                  </div>
                  <h2 className="text-lg font-bold text-slate-900 leading-snug">
                    {post.title}
                  </h2>
                  <p className="text-sm text-slate-600 line-clamp-3">
                    {post.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Fonte: <strong className="text-slate-800">{post.sourceName}</strong>
                  </span>
                  <a
                    href={post.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:text-amber-800"
                  >
                    Ler na fonte original <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
