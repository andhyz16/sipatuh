import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Pendaftaran mandiri Wajib Pajak dinonaktifkan. Data WP berizin diinput dan dikelola langsung oleh Admin Dinas ESDM Provinsi Sulawesi Barat.",
    },
    { status: 403 }
  );
}
