"use server";

import { createServerClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import {
  kelasSchema,
  mapelSchema,
  santriSchema,
  pengampuSchema,
  type KelasInput,
  type MapelInput,
  type SantriInput,
  type PengampuInput,
} from "@/lib/validations/master";

// Supabase client dibuat per-request (cookies() hanya valid di dalam request)
async function db() {
  return createServerClient();
}

// Client service role (khusus admin) untuk membuat akun auth santri.
// Kembalikan null bila key belum dikonfigurasi.
const PLACEHOLDER_SERVICE_KEY = "your_service_role_key_here";

function adminDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_KEY;

  if (!url || !key || key === PLACEHOLDER_SERVICE_KEY) {
    return null;
  }

  return createSupabaseClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// ==========================================
// Aksi Kelas
// ==========================================
export async function createKelas(data: KelasInput) {
  const validated = kelasSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { error } = await (await db()).from("kelas").insert([validated.data]);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/kelas");
  return { success: true };
}

export async function updateKelas(id: string, data: KelasInput) {
  const validated = kelasSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { error } = await (await db())
    .from("kelas")
    .update(validated.data)
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/kelas");
  return { success: true };
}

export async function deleteKelas(id: string) {
  const { error } = await (await db()).from("kelas").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/kelas");
  return { success: true };
}

// ==========================================
// Aksi Mata Pelajaran
// ==========================================
export async function createMapel(data: MapelInput) {
  const validated = mapelSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { error } = await (await db()).from("mata_pelajaran").insert([validated.data]);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/mapel");
  return { success: true };
}

export async function updateMapel(id: string, data: MapelInput) {
  const validated = mapelSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { error } = await (await db())
    .from("mata_pelajaran")
    .update(validated.data)
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/mapel");
  return { success: true };
}

export async function deleteMapel(id: string) {
  const { error } = await (await db()).from("mata_pelajaran").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/mapel");
  return { success: true };
}

// ==========================================
// Aksi Santri
// ==========================================
export async function createSantri(data: SantriInput) {
  const validated = santriSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { nis, full_name, email, kelas_id, wali_profile_id } = validated.data;
  let profileId = validated.data.profile_id || null;

  // profil.id terhubung ke auth.users, jadi santri baru harus punya akun auth.
  if (!profileId) {
    // 1) Pakai akun yang sudah terdaftar dengan email tersebut (tanpa service key).
    const { data: existingProfile } = await (await db())
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    if (existingProfile?.id) {
      const { data: linked } = await (await db())
        .from("santri")
        .select("id")
        .eq("profile_id", existingProfile.id)
        .maybeSingle();

      if (linked) {
        return { error: "Akun dengan email ini sudah terdaftar sebagai santri." };
      }

      profileId = existingProfile.id;
    } else {
      // 2) Belum ada akun → butuh service role untuk membuat auth user.
      const admin = adminDb();
      if (!admin) {
        return {
          error:
            "Belum bisa membuat akun santri: SUPABASE_SERVICE_KEY belum di-set di .env.local. " +
            "Isi service role key, atau daftarkan akun santri terlebih dahulu.",
        };
      }

      const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password: "Password123!",
        email_confirm: true,
        user_metadata: { full_name, role: "santri" },
      });

      if (createError || !created.user) {
        return { error: createError?.message || "Gagal membuat akun santri" };
      }

      // Trigger handle_new_user membuat baris profiles secara otomatis.
      profileId = created.user.id;
    }
  }

  const { error } = await (await db()).from("santri").insert([
    {
      profile_id: profileId,
      kelas_id,
      nis,
      wali_profile_id: wali_profile_id || null,
    },
  ]);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/santri");
  return { success: true };
}

export async function updateSantri(id: string, data: SantriInput) {
  const validated = santriSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { nis, full_name, email, kelas_id, wali_profile_id } = validated.data;

  // Ambil profile_id milik santri agar nama bisa diperbarui di profiles
  const { data: existing, error: findError } = await (await db())
    .from("santri")
    .select("profile_id")
    .eq("id", id)
    .single();

  if (findError) {
    return { error: findError.message };
  }

  const { error } = await (await db())
    .from("santri")
    .update({
      nis,
      kelas_id,
      wali_profile_id: wali_profile_id || null,
    })
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  if (existing?.profile_id) {
    const { error: profileError } = await (await db())
      .from("profiles")
      .update({ full_name, email })
      .eq("id", existing.profile_id);

    if (profileError) {
      return { error: profileError.message };
    }
  }

  revalidatePath("/admin/santri");
  return { success: true };
}

export async function deleteSantri(id: string) {
  const { error } = await (await db()).from("santri").delete().eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/santri");
  return { success: true };
}

// ==========================================
// Aksi Plotting Ustadz Pengampu
// ==========================================
export async function createPengampu(data: PengampuInput) {
  const validated = pengampuSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { error } = await (await db())
    .from("ustadz_pengampu")
    .insert([validated.data]);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/pengampu");
  return { success: true };
}

export async function deletePengampu(id: string) {
  const { error } = await (await db())
    .from("ustadz_pengampu")
    .delete()
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/pengampu");
  return { success: true };
}