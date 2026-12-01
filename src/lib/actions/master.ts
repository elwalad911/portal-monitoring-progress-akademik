"use server";

import { createServerClient } from "@/lib/supabase/server";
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

const supabase = createServerClient();

// ==========================================
// Aksi Kelas
// ==========================================
export async function createKelas(data: KelasInput) {
  const validated = kelasSchema.safeParse(data);
  if (!validated.success) {
    return { error: "Validasi gagal", details: validated.error.flatten() };
  }

  const { error } = await supabase.from("kelas").insert([validated.data]);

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

  const { error } = await supabase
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
  const { error } = await supabase.from("kelas").delete().eq("id", id);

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

  const { error } = await supabase.from("mata_pelajaran").insert([validated.data]);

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

  const { error } = await supabase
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
  const { error } = await supabase.from("mata_pelajaran").delete().eq("id", id);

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

  const { error } = await supabase.from("santri").insert([validated.data]);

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

  const { error } = await supabase
    .from("santri")
    .update(validated.data)
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/santri");
  return { success: true };
}

export async function deleteSantri(id: string) {
  const { error } = await supabase.from("santri").delete().eq("id", id);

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

  const { error } = await supabase
    .from("ustadz_pengampu")
    .insert([validated.data]);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/pengampu");
  return { success: true };
}

export async function deletePengampu(id: string) {
  const { error } = await supabase
    .from("ustadz_pengampu")
    .delete()
    .eq("id", id);

  if (error) {
    return { error: error.message };
  }

  revalidatePath("/admin/pengampu");
  return { success: true };
}