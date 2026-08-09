import type { FormStatus } from "@shared/type/response.type";

export enum ContactType {
    Email = "Email",
    Phone = "Phone",
    Fax = "Fax"
}

export interface Contact {
    id: string;
    censored: string;
    encrypted?: string;
    type: ContactType | string;
    createdAt?: string;
}

export interface Company {
    id: string;
    code?: string;
    name: string;
    fullAddress?: string;
    emailContactId?: string;
    phoneContactId?: string;
    faxContactId?: string;
    email?: Contact | null;
    phone?: Contact | null;
    fax?: Contact | null;
    website?: string;
    industry?: string;
    city?: string;
    province?: string;
    country?: string;
    postalCode?: string;
    legalEntity?: string;
    foundedYear?: number;
    employeesCount?: number;
    status?: string;
    description?: string;
    logo?: string;
    taxId?: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface CreateCompanyInput {
    code?: string;
    name: string;
    fullAddress?: string;
    email?: string;
    phone?: string;
    fax?: string;
    website?: string;
    industry?: string;
    city?: string;
    province?: string;
    country?: string;
    postalCode?: string;
    legalEntity?: string;
    foundedYear?: number;
    employeesCount?: number;
    status?: string;
    description?: string;
    logo?: string;
    taxId?: string;
}

export interface UpdateCompanyInput {
    code?: string;
    name?: string;
    fullAddress?: string;
    email?: string;
    phone?: string;
    fax?: string;
    website?: string;
    industry?: string;
    city?: string;
    province?: string;
    country?: string;
    postalCode?: string;
    legalEntity?: string;
    foundedYear?: number;
    employeesCount?: number;
    status?: string;
    description?: string;
    logo?: string;
    taxId?: string;
}

export interface ListCompaniesQueryData {
    companies: Company[];
}

export interface ListCompaniesQueryVariables {
    limit?: number;
}

export interface GetCompanyQueryData {
    company: Company;
}

export interface GetCompanyQueryVariables {
    id: string;
}

export interface CreateCompanyMutationData {
    createCompany: Company;
}

export interface CreateCompanyMutationVariables {
    data: CreateCompanyInput;
}

export interface UpdateCompanyMutationData {
    updateCompany: Company;
}

export interface UpdateCompanyMutationVariables {
    id: string;
    data: UpdateCompanyInput;
}

export interface DeleteCompanyMutationData {
    deleteCompany: boolean;
}

export interface DeleteCompanyMutationVariables {
    id: string;
}

export interface CompanyState {
    companies: Company[];
    selectedCompany: Company | null;
    searchQuery: string;
    showModal: boolean;
    showDetailModal: boolean;
    showConfirmDelete: boolean;
    meta: {
        loading: boolean;
        message: string;
        status: FormStatus;
    };
}

export interface CompanyFormState {
    data: {
        id?: string;
        code: string;
        name: string;
        fullAddress: string;
        email: string;
        phone: string;
        fax: string;
        website: string;
        industry: string;
        city: string;
        province: string;
        country: string;
        postalCode: string;
        legalEntity: string;
        foundedYear: string;
        employeesCount: string;
        status: string;
        description: string;
        logo: string;
        taxId: string;
    };
    errors: Record<string, string>;
    touched: Record<string, boolean>;
    status: FormStatus;
    message: string;
}
