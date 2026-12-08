"use client";

import React, { useEffect, useState } from "react";
import {
  UserCog,
  KeyRound,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { PasswordInput } from "@/components/PasswordInput";

interface AccountSettingsPanelProps {
  onProfileUpdated?: (updated: {
    fullName: string;
    email: string;
    phone: string;
  }) => void;
}

export function AccountSettingsPanel({
  onProfileUpdated,
}: AccountSettingsPanelProps) {
  const [loading, setLoading] = useState(true);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/account", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (active && json.user) {
          setFullName(json.user.fullName || "");
          setEmail(json.user.email || "");
          setPhone(json.user.phone || "");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileNotice(null);
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "profile",
          fullName,
          email,
          phone,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setProfileNotice({
          type: "error",
          text: json.error || "Gagal menyimpan profil akun.",
        });
      } else {
        setProfileNotice({
          type: "success",
          text: json.message || "Profil akun diperbarui.",
        });
        if (json.user && onProfileUpdated) {
          onProfileUpdated(json.user);
        }
      }
    } catch {
      setProfileNotice({
        type: "error",
        text: "Gagal terhubung ke server.",
      });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordNotice(null);

    if (newPassword !== confirmPassword) {
      setPasswordNotice({
        type: "error",
        text: "Konfirmasi password baru belum cocok.",
      });
      return;
    }

    setSavingPassword(true);
    try {
      const res = await fetch("/api/auth/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "password",
          currentPassword,
          newPassword,
          confirmPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setPasswordNotice({
          type: "error",
          text: json.error || "Gagal mengganti password.",
        });
      } else {
        setPasswordNotice({
          type: "success",
          text: json.message || "Password berhasil diganti.",
        });
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      setPasswordNotice({
        type: "error",
        text: "Gagal terhubung ke server.",
      });
    } finally {
      setSavingPassword(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
        <RefreshCw className="h-4 w-4 animate-spin text-sky-600" />
        Memuat pengaturan akun...
      </div>
    );
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2 min-w-0">
      {/* Card 1: Ubah Profil Akun */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs min-w-0">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 mb-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <UserCog className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Ubah Profil Akun Login
            </h3>
            <p className="text-xs text-slate-500">
              Perbarui nama, alamat email, dan nomor HP/WhatsApp untuk login
            </p>
          </div>
        </div>

        {profileNotice && (
          <div
            className={`mb-4 flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
              profileNotice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {profileNotice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{profileNotice.text}</span>
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Alamat Email Login *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Nomor HP / WhatsApp Login *
            </label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/20"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-sky-800 disabled:opacity-60 transition cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? "Menyimpan..." : "Simpan Profil Akun"}
          </button>
        </form>
      </div>

      {/* Card 2: Ubah Password */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs min-w-0">
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3.5 mb-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <KeyRound className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">
              Ubah Password
            </h3>
            <p className="text-xs text-slate-500">
              Gunakan password minimal 6 karakter demi keamanan akun Anda
            </p>
          </div>
        </div>

        {passwordNotice && (
          <div
            className={`mb-4 flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
              passwordNotice.type === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-rose-200 bg-rose-50 text-rose-700"
            }`}
          >
            {passwordNotice.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            )}
            <span>{passwordNotice.text}</span>
          </div>
        )}

        <form onSubmit={handleSavePassword} className="space-y-4">
          <PasswordInput
            id="current-password"
            label="Password Lama"
            value={currentPassword}
            onChange={setCurrentPassword}
            placeholder="Masukkan password saat ini"
            required
            autoComplete="current-password"
          />

          <PasswordInput
            id="new-password"
            label="Password Baru"
            value={newPassword}
            onChange={setNewPassword}
            placeholder="Minimal 6 karakter"
            required
            autoComplete="new-password"
          />

          <div>
            <PasswordInput
              id="confirm-new-password"
              label="Konfirmasi Password Baru"
              value={confirmPassword}
              onChange={setConfirmPassword}
              placeholder="Ulangi password baru"
              required
              autoComplete="new-password"
            />
            {confirmPassword.length > 0 && newPassword === confirmPassword && (
              <p className="mt-1 text-xs font-medium text-emerald-600">
                Konfirmasi password cocok.
              </p>
            )}
            {confirmPassword.length > 0 && newPassword !== confirmPassword && (
              <p className="mt-1 text-xs font-medium text-rose-600">
                Konfirmasi password belum cocok.
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={savingPassword}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 transition cursor-pointer"
          >
            <KeyRound className="h-4 w-4" />
            {savingPassword ? "Memperbarui..." : "Perbarui Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
