import { z } from "zod";
import { skemaId } from "@/lib/skema";

export type ProblemExtra = Record<string, unknown>;

/**
 * Mengembalikan respons error berstandar RFC 9457 (Problem Details for HTTP APIs).
 */
export function problem(status: number, title: string, extra?: ProblemExtra): Response {
  return Response.json(
    {
      type: "about:blank",
      title,
      status,
      ...extra,
    },
    {
      status,
      headers: {
        "Content-Type": "application/problem+json",
      },
    }
  );
}

/**
 * Mengonversi ZodError menjadi respons 422 Unprocessable Content berformat Problem Details.
 */
export function galatValidasi(error: z.ZodError): Response {
  const { formErrors, fieldErrors } = z.flattenError(error);
  return problem(422, "Unprocessable Content", {
    detail: formErrors[0] ?? "Data permintaan tidak memenuhi aturan validasi.",
    errors: fieldErrors,
  });
}

export type BacaJsonResult =
  | { ok: true; data: unknown }
  | { ok: false; res: Response };

/**
 * Mem-parsing body JSON secara aman. Jika JSON rusak/tidak valid, mengembalikan 400 Bad Request.
 */
export async function bacaJson(request: Request): Promise<BacaJsonResult> {
  try {
    const data: unknown = await request.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      res: problem(400, "Bad Request", {
        detail: "Body permintaan harus berupa JSON yang valid.",
      }),
    };
  }
}

/**
 * Mengekstrak dan memvalidasi parameter dinamis `id` dengan `skemaId`.
 */
export async function bacaId(params: Promise<{ id: string }>): Promise<string | null> {
  const { id } = await params;
  const parsed = skemaId.safeParse(id);
  return parsed.success ? parsed.data : null;
}
