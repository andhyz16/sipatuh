"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Droplets, Menu, X, LogIn, UserPlus, CheckCircle2 } from "lucide-react";

export function PublicNavbar() {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-600 to-teal-600 text-white shadow-sm">
            <Droplets className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="text-base font-extrabold tracking-tight text-slate-900 leading-none">
              AKUIFER
            </div>
            <div className="text-[11px] font-medium text-teal-700 mt-0.5 truncate">
              Patuh, Mudah, Terjaga
            </div>
          </div>
        </Link>

        {/* Desktop Actions */}
        <div className="hidden sm:flex items-center gap-2.5">
          <a
            href="#indikator"
            className="rounded-xl px-3 py-2 text-sm font-medium text-slate-600 hover:text-sky-700 transition"
          >
            Indikator
          </a>
          <Link
            href="/login"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-800 transition"
          >
            Daftar WP
          </Link>
        </div>

        {/* Mobile Hamburger Button (Menu Baris Tiga) */}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label="Buka menu navigasi"
          className="sm:hidden inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 active:scale-95 transition cursor-pointer"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Dropdown Menu */}
      {open && (
        <div className="sm:hidden border-t border-slate-100 bg-white px-4 py-3 shadow-lg space-y-2">
          <a
            href="#indikator"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCircle2 className="h-4 w-4 text-sky-600" />
            Indikator &amp; Status Kepatuhan
          </a>
          <Link
            href="/login"
            onClick={() => setOpen(false)}
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800"
          >
            <LogIn className="h-4 w-4 text-sky-700" />
            Masuk ke Portal (WP / Admin)
          </Link>
          <Link
            href="/register"
            onClick={() => setOpen(false)}
            className="flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-4 py-2.5 text-sm font-semibold text-white"
          >
            <UserPlus className="h-4 w-4" />
            Daftar Pelaku Usaha (WP)
          </Link>
        </div>
      )}
    </header>
  );
}
