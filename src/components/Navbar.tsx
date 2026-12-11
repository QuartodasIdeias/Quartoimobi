"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  MapPin,
  PlusCircle,
  Newspaper,
  ShieldCheck,
  UserCircle,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "./AuthContext";

export function Navbar() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const canAccessAdmin = user?.role.permissions.includes("admin:access");

  const navItems = [
    { href: "/", label: "Imóveis", icon: MapPin },
    { href: "/anunciar", label: "Anuncie seu Imóvel", icon: PlusCircle },
    { href: "/blog", label: "Blog PE", icon: Newspaper },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-slate-900 text-amber-400 flex items-center justify-center shadow-sm">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="font-bold text-lg tracking-tight text-slate-900">
              LIA <span className="text-amber-600">Imobi</span>
            </span>
            <p className="text-[10px] uppercase tracking-widest text-slate-500 hidden sm:block">
              Pernambuco
            </p>
          </div>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/" || pathname.startsWith("/imoveis")
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}

          {canAccessAdmin && (
            <Link
              href="/admin"
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-amber-600 text-white"
                  : "text-amber-700 bg-amber-50 hover:bg-amber-100"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              Área Admin
            </Link>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <div className="flex items-center gap-2.5">
              <Link
                href="/perfil"
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 hover:border-slate-300 bg-slate-50 text-sm"
              >
                <UserCircle className="w-4 h-4 text-slate-700" />
                <div className="text-left leading-tight">
                  <div className="font-medium text-slate-900 max-w-[140px] truncate">
                    {user.name}
                  </div>
                  <div className="text-[10px] text-slate-500">
                    {user.role.name} (Nível {user.role.level})
                  </div>
                </div>
              </Link>
              <button
                onClick={logout}
                title="Sair"
                className="p-2 rounded-lg text-slate-500 hover:text-red-600 hover:bg-red-50 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
              >
                Entrar
              </Link>
              <Link
                href="/cadastro"
                className="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                Criar Conta
              </Link>
            </div>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100"
          aria-label="Abrir menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-3 space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
          {canAccessAdmin && (
            <Link
              href="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium text-amber-700 bg-amber-50"
            >
              <ShieldCheck className="w-4 h-4" />
              Área Admin
            </Link>
          )}
          <div className="pt-2 border-t border-slate-200">
            {user ? (
              <div className="flex items-center justify-between">
                <Link
                  href="/perfil"
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-slate-900"
                >
                  {user.name} ({user.role.name})
                </Link>
                <button
                  onClick={logout}
                  className="text-sm text-red-600 font-medium"
                >
                  Sair
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 border border-slate-300 rounded-lg text-sm font-medium"
                >
                  Entrar
                </Link>
                <Link
                  href="/cadastro"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 bg-slate-900 text-white rounded-lg text-sm font-medium"
                >
                  Criar Conta
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
