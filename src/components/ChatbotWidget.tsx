"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { MessageCircle, X, Send, Bot, ExternalLink } from "lucide-react";
import { formatCurrency } from "@/types/property";

interface ChatPropertyCard {
  id: string;
  code: string;
  title: string;
  purpose: string;
  price: number;
  city: string;
  neighborhood: string;
  bedrooms: number;
  area: number;
  image: string;
}

interface ChatLink {
  label: string;
  href: string;
  external?: boolean;
}

interface ChatMessage {
  id: string;
  sender: "bot" | "user";
  text: string;
  properties?: ChatPropertyCard[];
  links?: ChatLink[];
}

const INITIAL_SUGGESTIONS = [
  "Imóveis em Recife",
  "Alugar em Olinda",
  "Casas em Paulista ou Igarassu",
  "Como anunciar meu imóvel?",
  "Falar com corretor",
];

export function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      sender: "bot",
      text: "Olá! Eu sou a LIA, assistente da LIA Imobi. Posso buscar imóveis em Recife, Olinda, Paulista, Igarassu e Abreu e Lima ou tirar dúvidas sobre venda, aluguel e visitas!",
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = await res.json();
      const botMsg: ChatMessage = {
        id: `b_${Date.now()}`,
        sender: "bot",
        text: data.reply || "Como posso ajudar?",
        properties: data.properties || [],
        links: data.links || [],
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          sender: "bot",
          text: "Não consegui responder agora. Tente novamente em alguns segundos.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[340px] sm:w-[380px] h-[510px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-slate-900 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-amber-500 text-slate-900 flex items-center justify-center">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="text-sm font-bold leading-tight">
                  LIA Atendimento
                </div>
                <div className="text-[11px] text-emerald-400">
                  ● Online • Pernambuco
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar chat"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Mensagens */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === "user" ? "items-end" : "items-start"
                }`}
              >
                <div
                  className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-slate-900 text-white rounded-br-sm"
                      : "bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-sm"
                  }`}
                >
                  {msg.text}
                </div>

                {msg.properties && msg.properties.length > 0 && (
                  <div className="mt-2 space-y-2 w-[90%]">
                    {msg.properties.map((p) => (
                      <Link
                        key={p.id}
                        href={`/imoveis/${p.id}`}
                        onClick={() => setOpen(false)}
                        className="flex gap-2.5 p-2 bg-white rounded-xl border border-slate-200 hover:border-amber-500 transition-colors shadow-sm"
                      >
                        {p.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={p.image}
                            alt={p.title}
                            className="w-14 h-14 rounded-lg object-cover shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900">
                            {formatCurrency(p.price)}
                            {p.purpose === "RENT" && "/mês"}
                          </div>
                          <div className="text-[11px] font-medium text-slate-800 truncate">
                            {p.title}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate">
                            {p.neighborhood}, {p.city}/PE • {p.area}m²
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}

                {msg.links && msg.links.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.links.map((lk) =>
                      lk.external ? (
                        <a
                          key={lk.href}
                          href={lk.href}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                        >
                          {lk.label} <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <Link
                          key={lk.href}
                          href={lk.href}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                        >
                          {lk.label}
                        </Link>
                      )
                    )}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div className="text-xs text-slate-400 italic">
                LIA está digitando...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Sugestões rápidas */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex gap-1.5 overflow-x-auto">
            {INITIAL_SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => sendMessage(s)}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-900 text-[11px] font-medium shrink-0 transition-colors"
              >
                {s}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-2.5 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Pergunte sobre imóveis em PE..."
              className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Enviar mensagem"
              className="p-2 rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir atendimento LIA"
          className="flex items-center gap-2 px-4 py-3 rounded-full bg-slate-900 text-white shadow-xl hover:bg-slate-800 border border-amber-500/40 transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="w-5 h-5 text-amber-400" />
          <span className="text-sm font-semibold hidden sm:inline">
            Falar com a LIA
          </span>
        </button>
      )}
    </div>
  );
}
