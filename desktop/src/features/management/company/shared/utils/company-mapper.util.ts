import type { Company } from "../types/company.type";

/**
 * Map the Rust/local `CompanyFull` shape ({ company, locations, contacts })
 * into the UI `Company` model. Shared by the list store and the legacy store.
 */
export function mapCompanyFullToCompany(cf: any): Company {
    const emailCon = cf.contacts?.find(
        (c: any) => (c.type || c.contact_type || "").toLowerCase() === "email",
    );
    const phoneCon = cf.contacts?.find(
        (c: any) => (c.type || c.contact_type || "").toLowerCase() === "phone",
    );
    const faxCon = cf.contacts?.find(
        (c: any) => (c.type || c.contact_type || "").toLowerCase() === "fax",
    );

    const loc = cf.locations?.[0];
    const fullAddress = loc
        ? [loc.address_line1 || loc.addressLine1, loc.city]
              .filter(Boolean)
              .join(", ")
        : "";
    const c = cf.company || {};

    return {
        id: c.id,
        name: c.name,
        code: c.code || undefined,
        fullAddress: fullAddress || undefined,
        email: emailCon
            ? { id: String(emailCon.id), censored: emailCon.value, type: "Email" }
            : null,
        phone: phoneCon
            ? { id: String(phoneCon.id), censored: phoneCon.value, type: "Phone" }
            : null,
        fax: faxCon
            ? { id: String(faxCon.id), censored: faxCon.value, type: "Fax" }
            : null,
        website: c.website || undefined,
        industry: c.industry || undefined,
        city: c.city || undefined,
        province: c.province || undefined,
        country: c.country || undefined,
        postalCode: c.postal_code || c.postalCode || undefined,
        legalEntity: c.legal_entity || c.legalEntity || undefined,
        foundedYear: c.founded_year ?? c.foundedYear ?? undefined,
        employeesCount: c.employees_count ?? c.employeesCount ?? undefined,
        status: c.status || undefined,
        description: c.description || undefined,
        logo: c.logo || undefined,
        taxId: c.tax_id || c.taxId || undefined,
        createdAt: c.created_at || undefined,
        updatedAt: c.updated_at || undefined,
    };
}
