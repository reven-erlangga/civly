import { describe, it, expect } from "vitest";
import { UPLOAD_FILE_MUTATION } from "../upload-file.graphql";

describe("UPLOAD_FILE_MUTATION", () => {
    it("is a gql tagged template literal (DocumentNode)", () => {
        expect(UPLOAD_FILE_MUTATION).toBeDefined();
        expect(UPLOAD_FILE_MUTATION.kind).toBe("Document");
        expect(UPLOAD_FILE_MUTATION.definitions).toBeDefined();
        expect(Array.isArray(UPLOAD_FILE_MUTATION.definitions)).toBe(true);
        expect(UPLOAD_FILE_MUTATION.definitions.length).toBe(1);
    });

    it("defines a mutation named UploadFile", () => {
        const [def] = UPLOAD_FILE_MUTATION.definitions as any[];
        expect(def.kind).toBe("OperationDefinition");
        expect(def.operation).toBe("mutation");
        expect(def.name?.value).toBe("UploadFile");
    });

    it("accepts a $input: UploadFileInput! variable", () => {
        const [def] = UPLOAD_FILE_MUTATION.definitions as any[];
        expect(def.variableDefinitions).toHaveLength(1);
        const [varDef] = def.variableDefinitions;
        expect(varDef.variable.name.value).toBe("input");
        expect(varDef.type.kind).toBe("NonNullType");
        expect(varDef.type.type.kind).toBe("NamedType");
        expect(varDef.type.type.name.value).toBe("UploadFileInput");
    });

    it("queries uploadFile with id, name, filePath, fileSize, and mimeType fields", () => {
        const [def] = UPLOAD_FILE_MUTATION.definitions as any[];
        const selections = def.selectionSet.selections;
        expect(selections).toHaveLength(1);
        const [field] = selections;
        expect(field.name.value).toBe("uploadFile");
        expect(field.selectionSet.selections).toHaveLength(5);
        const fieldNames = field.selectionSet.selections.map(
            (s: any) => s.name.value,
        );
        expect(fieldNames).toContain("id");
        expect(fieldNames).toContain("name");
        expect(fieldNames).toContain("filePath");
        expect(fieldNames).toContain("fileSize");
        expect(fieldNames).toContain("mimeType");
    });
});
