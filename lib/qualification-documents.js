import { createPrivateDocumentLink, removePrivateDocuments } from "@/lib/work-experience-documents";

const BUCKET = "work-experience-documents";

export const createQualificationDocumentLink = (path) => createPrivateDocumentLink(path, BUCKET);
export const removeQualificationDocuments = (paths) => removePrivateDocuments(paths, BUCKET, "qualification");
