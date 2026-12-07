export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      akademik_scores: {
        Row: {
          catatan: string | null;
          created_at: string | null;
          id: string;
          mapel_id: string;
          nilai_akhir: number | null;
          nilai_harian: number | null;
          nilai_uas: number | null;
          nilai_uts: number | null;
          santri_id: string;
          semester: string;
          updated_at: string | null;
          ustadz_id: string;
        };
        Insert: {
          catatan?: string | null;
          created_at?: string | null;
          id?: string;
          mapel_id: string;
          nilai_harian?: number | null;
          nilai_uas?: number | null;
          nilai_uts?: number | null;
          santri_id: string;
          semester: string;
          updated_at?: string | null;
          ustadz_id: string;
        };
        Update: {
          catatan?: string | null;
          created_at?: string | null;
          id?: string;
          mapel_id?: string;
          nilai_harian?: number | null;
          nilai_uas?: number | null;
          nilai_uts?: number | null;
          santri_id?: string;
          semester?: string;
          updated_at?: string | null;
          ustadz_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "akademik_scores_mapel_id_fkey";
            columns: ["mapel_id"];
            isOneToOne: false;
            referencedRelation: "mata_pelajaran";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "akademik_scores_santri_id_fkey";
            columns: ["santri_id"];
            isOneToOne: false;
            referencedRelation: "santri";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "akademik_scores_ustadz_id_fkey";
            columns: ["ustadz_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      kelas: {
        Row: {
          created_at: string | null;
          id: string;
          nama_kelas: string;
          tahun_ajaran: string;
          tingkat: number;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          nama_kelas: string;
          tahun_ajaran: string;
          tingkat: number;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          nama_kelas?: string;
          tahun_ajaran?: string;
          tingkat?: number;
        };
        Relationships: [];
      };
      mata_pelajaran: {
        Row: {
          created_at: string | null;
          id: string;
          kategori: Database["public"]["Enums"]["mapel_kategori"];
          kkm: number;
          kode_mapel: string;
          nama_mapel: string;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          kategori: Database["public"]["Enums"]["mapel_kategori"];
          kkm?: number;
          kode_mapel: string;
          nama_mapel: string;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          kategori?: Database["public"]["Enums"]["mapel_kategori"];
          kkm?: number;
          kode_mapel?: string;
          nama_mapel?: string;
        };
        Relationships: [];
      };
      profiles: {
        Row: {
          created_at: string | null;
          email: string;
          full_name: string;
          id: string;
          phone: string | null;
          role: Database["public"]["Enums"]["user_role"];
          updated_at: string | null;
        };
        Insert: {
          created_at?: string | null;
          email: string;
          full_name: string;
          id: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string | null;
        };
        Update: {
          created_at?: string | null;
          email?: string;
          full_name?: string;
          id?: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
          updated_at?: string | null;
        };
        Relationships: [];
      };
      santri: {
        Row: {
          created_at: string | null;
          id: string;
          kelas_id: string | null;
          nis: string;
          profile_id: string;
          wali_profile_id: string | null;
        };
        Insert: {
          created_at?: string | null;
          id?: string;
          kelas_id?: string | null;
          nis: string;
          profile_id: string;
          wali_profile_id?: string | null;
        };
        Update: {
          created_at?: string | null;
          id?: string;
          kelas_id?: string | null;
          nis?: string;
          profile_id?: string;
          wali_profile_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "santri_kelas_id_fkey";
            columns: ["kelas_id"];
            isOneToOne: false;
            referencedRelation: "kelas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "santri_profile_id_fkey";
            columns: ["profile_id"];
            isOneToOne: true;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "santri_wali_profile_id_fkey";
            columns: ["wali_profile_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      ustadz_pengampu: {
        Row: {
          id: string;
          kelas_id: string;
          mapel_id: string;
          ustadz_id: string;
        };
        Insert: {
          id?: string;
          kelas_id: string;
          mapel_id: string;
          ustadz_id: string;
        };
        Update: {
          id?: string;
          kelas_id?: string;
          mapel_id?: string;
          ustadz_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "ustadz_pengampu_kelas_id_fkey";
            columns: ["kelas_id"];
            isOneToOne: false;
            referencedRelation: "kelas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ustadz_pengampu_mapel_id_fkey";
            columns: ["mapel_id"];
            isOneToOne: false;
            referencedRelation: "mata_pelajaran";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "ustadz_pengampu_ustadz_id_fkey";
            columns: ["ustadz_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      mapel_kategori: "UMUM" | "DINIYAH";
      user_role: "super_admin" | "ustadz" | "santri" | "wali_santri";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DefaultSchema = Database["public"];

export type Tables<
  TableName extends keyof DefaultSchema["Tables"],
> = DefaultSchema["Tables"][TableName]["Row"];

export type TablesInsert<
  TableName extends keyof DefaultSchema["Tables"],
> = DefaultSchema["Tables"][TableName]["Insert"];

export type TablesUpdate<
  TableName extends keyof DefaultSchema["Tables"],
> = DefaultSchema["Tables"][TableName]["Update"];

export type Enums<
  EnumName extends keyof DefaultSchema["Enums"],
> = DefaultSchema["Enums"][EnumName];
