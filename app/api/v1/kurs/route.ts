import { ambilKurs } from "@/lib/eksternal/kurs";
import { problem } from "@/lib/api/problem";

export async function GET() {
  const kurs = await ambilKurs();
  if (!kurs) {
    return problem(503, "Service Unavailable", {
      detail:
        "Layanan kurs referensi belum dapat dihubungi. Coba lagi beberapa saat.",
    });
  }

  return Response.json(kurs, {
    headers: { "Cache-Control": "no-store" },
  });
}
