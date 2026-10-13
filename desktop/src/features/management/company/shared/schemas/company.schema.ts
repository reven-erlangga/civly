import { z } from "zod";

export const companyFormSchema = z.object({
  id: z.string().optional(),
  code: z
    .string()
    .max(20, "Kode perusahaan maksimal 20 karakter.")
    .optional()
    .or(z.literal("")),
  name: z
    .string()
    .min(2, "Nama perusahaan minimal 2 karakter.")
    .max(150, "Nama perusahaan maksimal 150 karakter."),
  fullAddress: z
    // Optional: empty stays empty (no weird 1-4 character rejection zone).
    .string()
    .max(500, "Alamat maksimal 500 karakter.")
    .refine((v) => v.length === 0 || v.length >= 5, {
      message: "Alamat lengkap minimal 5 karakter, atau kosongkan.",
    })
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .email("Format email tidak valid.")
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .regex(
      /^[\d\s+\-()]*$/,
      "Nomor telepon hanya boleh berisi angka, +, -, (, ), dan spasi.",
    )
    .max(30, "Nomor telepon maksimal 30 karakter.")
    .optional()
    .or(z.literal("")),
  fax: z
    .string()
    .regex(
      /^[\d\s+\-()]*$/,
      "Nomor fax hanya boleh berisi angka, +, -, (, ), dan spasi.",
    )
    .max(30, "Nomor fax maksimal 30 karakter.")
    .optional()
    .or(z.literal("")),
  website: z.preprocess(
    (val) => {
      if (
        typeof val === "string" &&
        val &&
        !val.startsWith("http://") &&
        !val.startsWith("https://")
      ) {
        return `https://${val}`;
      }
      return val;
    },
    z
      .string()
      .url(
        "Format website URL tidak valid (harus diawali http:// atau https://).",
      )
      .optional()
      .or(z.literal("")),
  ),
  industry: z.string().optional().or(z.literal("")),
  city: z.string().max(150, "Kota maksimal 150 karakter.").optional().or(z.literal("")),
  province: z.string().max(150, "Provinsi maksimal 150 karakter.").optional().or(z.literal("")),
  country: z.string().max(150, "Negara maksimal 150 karakter.").optional().or(z.literal("")),
  postalCode: z
    .string()
    .regex(/^[\d\s-]*$/, "Kode pos hanya boleh berisi angka, spasi, dan tanda strip.")
    .max(20, "Kode pos maksimal 20 karakter.")
    .optional()
    .or(z.literal("")),
  legalEntity: z.string().max(50, "Bentuk usaha maksimal 50 karakter.").optional().or(z.literal("")),
  foundedYear: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
    z.number().int("Tahun berdiri harus bilangan bulat.").min(1800, "Tahun berdiri minimal 1800.").max(2100, "Tahun berdiri maksimal 2100.").optional(),
  ),
  employeesCount: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
    z.number().int("Jumlah karyawan harus bilangan bulat.").min(0, "Jumlah karyawan tidak boleh negatif.").max(1000000, "Jumlah karyawan terlalu besar.").optional(),
  ),
  status: z.string().optional().or(z.literal("")),
  description: z.string().max(1000, "Deskripsi maksimal 1000 karakter.").optional().or(z.literal("")),
  logo: z.string().optional().or(z.literal("")),
  taxId: z.string().max(50, "NPWP maksimal 50 karakter.").optional().or(z.literal("")),
});

export type CompanyFormValues = z.infer<typeof companyFormSchema>;
