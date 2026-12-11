"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, ShieldCheck, ArrowRight, KeyRound } from "lucide-react";
import { useAuth } from "@/components/AuthContext";

export default function LoginPage() {
  const router = useRouter();
  const { refreshUser } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Estado 2FA
  const [twoFAUserId, setTwoFAUserId] = useState<string | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Falha ao entrar.");
        return;
      }

      if (data.requires2FA) {
        setTwoFAUserId(data.userId);
        if (data.devCode) setDevCodeHint(data.devCode);
        return;
      }

      await refreshUser();
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: twoFAUserId, code: otpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Código inválido.");
        return;
      }
      await refreshUser();
      router.push("/");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const check = await fetch("/api/auth/google");
      const contentType = check.headers.get("content-type") || "";
      if (check.redirected) {
        window.location.href = check.url;
        return;
      }
      if (contentType.includes("application/json")) {
        const res = await fetch("/api/auth/google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: "Cliente Google PE",
            email: "cliente.google@gmail.com",
          }),
        });
        const data = await res.json();
        if (data.requires2FA) {
          setTwoFAUserId(data.userId);
          if (data.devCode) setDevCodeHint(data.devCode);
          return;
        }
        await refreshUser();
        router.push("/");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-lg p-8 space-y-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            {twoFAUserId ? "Verificação em Duas Etapas" : "Entrar na LIA Imobi"}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {twoFAUserId
              ? "Digite o código de 6 dígitos enviado para o seu e-mail."
              : "Acesse sua conta para favoritar imóveis, anunciar ou gerenciar o portal."}
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {devCodeHint && (
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            <strong>Modo Desenvolvimento (sem SMTP):</strong> seu código 2FA é{" "}
            <span className="font-mono font-bold text-sm">{devCodeHint}</span>
          </div>
        )}

        {twoFAUserId ? (
          <form onSubmit={handleVerify2FA} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Código 2FA (6 dígitos)
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  maxLength={6}
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder="000000"
                  className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-center font-mono text-lg tracking-widest"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 disabled:opacity-60"
            >
              {loading ? "Validando..." : "Confirmar Código"}
            </button>
          </form>
        ) : (
          <>
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-2.5 px-4 border border-slate-300 rounded-lg font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 text-sm"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continuar com Google
            </button>

            <div className="relative flex items-center justify-center">
              <div className="border-t border-slate-200 w-full" />
              <span className="bg-white px-3 text-xs text-slate-400 uppercase">
                ou e-mail
              </span>
              <div className="border-t border-slate-200 w-full" />
            </div>

            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 bg-slate-900 text-white rounded-lg font-semibold hover:bg-slate-800 flex items-center justify-center gap-2 text-sm disabled:opacity-60"
              >
                {loading ? "Entrando..." : "Entrar"}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
              <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                <ShieldCheck className="w-4 h-4 text-amber-600" />
                Acesso Rápido — Conta Teste Admin
              </div>
              <p>
                E-mail: <code className="font-mono">contateste@gmail.com</code> | Senha:{" "}
                <code className="font-mono">oquartodasideias</code>
              </p>
              <button
                type="button"
                onClick={() => {
                  setEmail("contateste@gmail.com");
                  setPassword("oquartodasideias");
                }}
                className="text-amber-700 font-semibold hover:underline"
              >
                Preencher credenciais admin
              </button>
            </div>

            <p className="text-center text-sm text-slate-600">
              Ainda não tem conta?{" "}
              <Link
                href="/cadastro"
                className="font-semibold text-amber-700 hover:underline"
              >
                Cadastre-se grátis
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
