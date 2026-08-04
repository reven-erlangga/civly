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
    .string()
    .min(5, "Alamat lengkap minimal 5 karakter.")
    .max(500, "Alamat maksimal 500 karakter.")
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
  country: z.string().max(150, "Negara maksimal 150 karakter.").optional().or(z.literal("")),
  status: z.string().optional().or(z.literal("")),
  description: z.string().max(1000, "Deskripsi maksimal 1000 karakter.").optional().or(z.literal("")),
  logo: z.string().optional().or(z.literal("")),
  taxId: z.string().max(50, "NPWP maksimal 50 karakter.").optional().or(z.literal("")),
});

export type CompanyFormValues = z.infer<typeof companyFormSchema>;
