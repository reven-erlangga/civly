import { z } from "zod";
import { t } from "$lib/utils/i18n";

export const companyFormSchema = z.object({
  id: z.string().optional(),
  code: z
    .string()
    .max(20, t('companySchema.codeMax'))
    .optional()
    .or(z.literal("")),
  name: z
    .string()
    .min(2, t('companySchema.nameMin'))
    .max(150, t('companySchema.nameMax')),
  fullAddress: z
    // Optional: empty stays empty (no weird 1-4 character rejection zone).
    .string()
    .max(500, t('companySchema.addressMax'))
    .refine((v) => v.length === 0 || v.length >= 5, {
      message: t('companySchema.addressMin'),
    })
    .optional()
    .or(z.literal("")),
  email: z
    .string()
    .email(t('companySchema.emailInvalid'))
    .optional()
    .or(z.literal("")),
  phone: z
    .string()
    .regex(
      /^[\d\s+\-()]*$/,
      t('companySchema.phoneInvalid'),
    )
    .max(30, t('companySchema.phoneMax'))
    .optional()
    .or(z.literal("")),
  fax: z
    .string()
    .regex(
      /^[\d\s+\-()]*$/,
      t('companySchema.faxInvalid'),
    )
    .max(30, t('companySchema.faxMax'))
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
        t('company.websiteInvalid'),
      )
      .optional()
      .or(z.literal("")),
  ),
  industry: z.string().optional().or(z.literal("")),
  city: z.string().max(150, t('companySchema.cityMax')).optional().or(z.literal("")),
  province: z.string().max(150, t('companySchema.provinceMax')).optional().or(z.literal("")),
  country: z.string().max(150, t('companySchema.countryMax')).optional().or(z.literal("")),
  postalCode: z
    .string()
    .regex(/^[\d\s-]*$/, t('companySchema.postalInvalid'))
    .max(20, t('companySchema.postalMax'))
    .optional()
    .or(z.literal("")),
  legalEntity: z.string().max(50, t('companySchema.legalEntityMax')).optional().or(z.literal("")),
  foundedYear: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
    z.number().int(t('companySchema.foundedYearInt')).min(1800, t('companySchema.foundedYearMin')).max(2100, t('companySchema.foundedYearMax')).optional(),
  ),
  employeesCount: z.preprocess(
    (val) => (val === "" || val === null || val === undefined ? undefined : Number(val)),
    z.number().int(t('companySchema.employeesInt')).min(0, t('companySchema.employeesMin')).max(1000000, t('companySchema.employeesMax')).optional(),
  ),
  status: z.string().optional().or(z.literal("")),
  description: z.string().max(1000, "Deskripsi maksimal 1000 karakter.").optional().or(z.literal("")),
  logo: z.string().optional().or(z.literal("")),
  taxId: z.string().max(50, "NPWP maksimal 50 karakter.").optional().or(z.literal("")),
});

export type CompanyFormValues = z.infer<typeof companyFormSchema>;
