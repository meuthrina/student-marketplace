/**
 * File app/api/v1/verifikasi/ktm/route.ts berfungsi sebagai endpoint REST API
 * (POST /api/v1/verifikasi/ktm) bagi mahasiswa untuk mengajukan verifikasi manual
 * dengan mengunggah berkas KTM (multipart/form-data) dan metadata kampus, yang
 * akan divalidasi magic bytes-nya serta dienkripsi AES-256-GCM sebelum disimpan.
 */

import { NextRequest } from 'next/server';
import { submitKtmVerification } from '@/lib/dal/verifikasi';
import { mapErrorToProblem } from '@/lib/dal/errors';
import { problemBadRequest, problemUnprocessable } from '@/lib/api/problem';
import { validateSameOrigin } from '@/lib/api/origin';

// Handler POST /api/v1/verifikasi/ktm: menerima unggahan berkas KTM & metadata akademik mahasiswa
export async function POST(request: NextRequest) {
  // Validasi proteksi CSRF (Same-Origin) sebelum memproses mutasi
  const originError = validateSameOrigin(request);
  if (originError) return originError;

  const instance = '/api/v1/verifikasi/ktm';

  try {
    // 1. Parse payload multipart/form-data secara aman (return 400 jika format form rusak)
    const formData = await request.formData().catch(() => null);
    if (!formData) {
      return problemBadRequest('Permintaan harus berupa multipart/form-data yang valid.', {
        instance,
      });
    }

    // 2. Ambil field berkas (`ktmFile`) dan metadata teks kampus dari form data
    const ktmFile = formData.get('ktmFile');
    const campusName = formData.get('campusName');
    const campusDomain = formData.get('campusDomain');
    const nim = formData.get('nim');

    // Pastikan field `ktmFile` benar-benar berupa objek File biner unggahan
    if (!(ktmFile instanceof File)) {
      return problemUnprocessable(
        'Berkas foto KTM (field `ktmFile`) wajib disertakan.',
        { ktmFile: ['Field ktmFile wajib berupa berkas biner (.pdf, .png, .jpg).'] },
        { instance }
      );
    }

    // 3. Konversi File ke Buffer biner & teruskan ke DAL untuk validasi, enkripsi AES-256-GCM, & simpan
    const fileBuffer = Buffer.from(await ktmFile.arrayBuffer());
    const result = await submitKtmVerification(
      {
        meta: {
          campusName: typeof campusName === 'string' ? campusName : '',
          campusDomain: typeof campusDomain === 'string' ? campusDomain : '',
          nim: typeof nim === 'string' ? nim : '',
        },
        fileName: ktmFile.name,
        fileBuffer,
      },
      request.headers
    );

    return Response.json(result, { status: 201 });
  } catch (error) {
    // 4. Petakan error (401, 409 duplikat pending, 413 file kebesaran, 422, 500) ke RFC 9457
    return mapErrorToProblem(error, instance);
  }
}
