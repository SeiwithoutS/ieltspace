import type { SampleSkill, SampleType } from "./sample-types";
import { readWorkbookSheets } from "../shared/xlsx-workbook";

const dataSheets = ["Writing", "Speaking"] as const;
type Sheet = typeof dataSheets[number];

export interface SampleImportWorkbook {
  schemaVersion: 1;
  fileName: string;
  sheets: Record<Sheet, string[][]>;
}

export interface SampleImportIssue {
  sheet: Sheet;
  row: number;
  column: string;
  field: string;
  severity: "ERROR" | "WARNING";
  message: string;
}

export interface SampleImportPreview {
  canConfirm: boolean;
  dataRows: number;
  issues: SampleImportIssue[];
  samples: { sampleKey: string; title: string; sampleType: SampleType; itemCount: number }[];
}

export interface SampleImportResult {
  requestKey: string;
  replayed: boolean;
  createdCount: number;
  samples: { sampleKey: string; id: string; skill: SampleSkill; status: "DRAFT" }[];
}

export async function readSampleWorkbook(file: File): Promise<SampleImportWorkbook> {
  const sheets = await readWorkbookSheets(file, dataSheets);
  const workbook: SampleImportWorkbook = { schemaVersion: 1, fileName: file.name, sheets };
  if (new Blob([JSON.stringify(workbook)]).size > 1024 ** 2 - 100) {
    throw new Error("Dữ liệu vượt quá 1 MiB. Hãy chia thành các tệp nhỏ hơn.");
  }
  return workbook;
}
