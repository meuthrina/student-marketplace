// @vitest-environment jsdom
/**
 * Pengujian unit komponen klien `LoginForm` menggunakan React Testing Library
 * dan jsdom untuk memastikan aksesibilitas label semantik serta kemunculan
 * pesan galat `role="alert"` saat validasi atau login gagal.
 * Acuan: docs/kebutuhan.md & docs/arsitektur.md
 */

import "@testing-library/jest-dom/vitest";
import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

// Mock navigasi Next.js App Router agar komponen dapat dirender di luar runtime Next.js
const pushMock = vi.fn();
const refreshMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    refresh: refreshMock,
  }),
}));

import { LoginForm } from "@/components/features/auth/LoginForm";

describe("Komponen Klien LoginForm", () => {
  beforeEach(() => {
    pushMock.mockReset();
    refreshMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  // Kasus 1: Merender input & tombol menggunakan semantic locator
  it("merender form masuk dengan label aksesibel dan tombol Masuk", () => {
    render(<LoginForm />);

    expect(screen.getByLabelText(/email akun/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^kata sandi$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^masuk$/i })).toBeInTheDocument();
  });

  // Kasus 2: Menampilkan pesan galat validasi klien saat input tidak valid
  it("menampilkan pesan validasi klien untuk email/kata sandi tidak valid", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email akun/i), "email-salah");
    await user.type(screen.getByLabelText(/^kata sandi$/i), "123");
    await user.click(screen.getByRole("button", { name: /^masuk$/i }));

    expect(screen.getByText(/alamat email yang valid/i)).toBeInTheDocument();
    expect(screen.getByText(/minimal 8 karakter/i)).toBeInTheDocument();
  });

  // Kasus 3: Menampilkan alert role="alert" saat server login menolak kredensial (401)
  it("menampilkan banner role='alert' ketika autentikasi server gagal", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({ message: "Email atau kata sandi salah." }),
        { status: 401, headers: { "Content-Type": "application/json" } }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText(/email akun/i), "uji@studance.test");
    await user.type(screen.getByLabelText(/^kata sandi$/i), "Rahasia123!");
    await user.click(screen.getByRole("button", { name: /^masuk$/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/email atau kata sandi salah/i);
    expect(pushMock).not.toHaveBeenCalled();
  });
});
