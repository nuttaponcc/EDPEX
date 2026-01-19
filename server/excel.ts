import * as XLSX from 'xlsx';

// Types for Excel data
export interface ExcelRow {
  [key: string]: string | number | null | undefined;
}

export interface ImportResult {
  success: number;
  failed: number;
  errors: string[];
  data: ExcelRow[];
}

export interface IndicatorImportRow {
  code?: string;
  nameTh: string;
  nameEn?: string;
  numeratorLabel?: string;
  denominatorLabel?: string;
  unit?: string;
  targetValue?: string;
  actualValue?: string;
  responsibleUnit?: string;
  subcategory?: string;
}

// Parse Excel file buffer and return data
export function parseExcelBuffer(buffer: Buffer, sheetName?: string): ExcelRow[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  
  // Get sheet name - use provided or first sheet
  const targetSheet = sheetName || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[targetSheet];
  
  if (!worksheet) {
    throw new Error(`Sheet "${targetSheet}" not found`);
  }
  
  // Convert to JSON
  const data = XLSX.utils.sheet_to_json<ExcelRow>(worksheet, {
    defval: null,
    raw: false,
  });
  
  return data;
}

// Get list of sheet names from Excel buffer
export function getSheetNames(buffer: Buffer): string[] {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  return workbook.SheetNames;
}

// Map Thai column headers to standard field names
const columnMapping: Record<string, string> = {
  // Common variations
  'รหัส': 'code',
  'รหัสตัวชี้วัด': 'code',
  'ชื่อตัวชี้วัด': 'nameTh',
  'ตัวชี้วัด': 'nameTh',
  'ชื่อ': 'nameTh',
  'ชื่อภาษาไทย': 'nameTh',
  'ชื่อภาษาอังกฤษ': 'nameEn',
  'Name': 'nameEn',
  'ตัวตั้ง': 'numeratorLabel',
  'ตัวหาร': 'denominatorLabel',
  'หน่วย': 'unit',
  'หน่วยวัด': 'unit',
  'เป้าหมาย': 'targetValue',
  'ค่าเป้าหมาย': 'targetValue',
  'ค่าจริง': 'actualValue',
  'ผลการดำเนินงาน': 'actualValue',
  'ผู้รับผิดชอบ': 'responsibleUnit',
  'หน่วยงานรับผิดชอบ': 'responsibleUnit',
  'หมวดหมู่ย่อย': 'subcategory',
  'ด้าน': 'subcategory',
  // EdPEx specific
  'หมวด': 'category',
  'คะแนน': 'score',
  'คะแนนเต็ม': 'maxScore',
  'น้ำหนัก': 'weight',
};

// Normalize column headers
export function normalizeHeaders(row: ExcelRow): ExcelRow {
  const normalized: ExcelRow = {};
  
  for (const [key, value] of Object.entries(row)) {
    const normalizedKey = columnMapping[key.trim()] || key.trim().toLowerCase().replace(/\s+/g, '_');
    normalized[normalizedKey] = value;
  }
  
  return normalized;
}

// Parse and validate indicator import data
export function parseIndicatorData(data: ExcelRow[]): ImportResult {
  const result: ImportResult = {
    success: 0,
    failed: 0,
    errors: [],
    data: [],
  };
  
  data.forEach((row, index) => {
    const rowNum = index + 2; // Excel rows start at 1, plus header row
    const normalized = normalizeHeaders(row);
    
    // Validate required fields
    if (!normalized.nameTh && !normalized.name) {
      result.failed++;
      result.errors.push(`แถวที่ ${rowNum}: ไม่พบชื่อตัวชี้วัด`);
      return;
    }
    
    // Clean and prepare data
    const cleanedRow: ExcelRow = {
      code: normalized.code?.toString() || null,
      nameTh: (normalized.nameTh || normalized.name)?.toString() || '',
      nameEn: normalized.nameEn?.toString() || null,
      numeratorLabel: normalized.numeratorLabel?.toString() || null,
      denominatorLabel: normalized.denominatorLabel?.toString() || null,
      unit: normalized.unit?.toString() || null,
      targetValue: normalized.targetValue?.toString() || null,
      actualValue: normalized.actualValue?.toString() || null,
      responsibleUnit: normalized.responsibleUnit?.toString() || null,
      subcategory: normalized.subcategory?.toString() || null,
    };
    
    result.success++;
    result.data.push(cleanedRow);
  });
  
  return result;
}

// Generate Excel file for export
export function generateExcelBuffer(data: ExcelRow[], sheetName: string = 'Sheet1'): Buffer {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  
  // Generate buffer
  const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  return buffer;
}

// Generate indicator template
export function generateIndicatorTemplate(): Buffer {
  const templateData = [
    {
      'รหัสตัวชี้วัด': 'KPI001',
      'ชื่อตัวชี้วัด': 'ตัวอย่างตัวชี้วัด',
      'ชื่อภาษาอังกฤษ': 'Example Indicator',
      'ตัวตั้ง': 'จำนวนที่ผ่านเกณฑ์',
      'ตัวหาร': 'จำนวนทั้งหมด',
      'หน่วยวัด': 'ร้อยละ',
      'เป้าหมาย': '80',
      'ค่าจริง': '',
      'ผู้รับผิดชอบ': 'งานประกันคุณภาพ',
    },
  ];
  
  return generateExcelBuffer(templateData, 'ตัวชี้วัด');
}

// Generate report export
export interface ReportRow {
  category: string;
  subcategory?: string;
  indicatorName: string;
  target: string;
  actual: string;
  percentage: string;
  status: string;
}

export function generateReportExcel(data: ReportRow[], title: string = 'รายงานตัวชี้วัด'): Buffer {
  const exportData = data.map(row => ({
    'ด้าน': row.category,
    'หมวดหมู่ย่อย': row.subcategory || '-',
    'ตัวชี้วัด': row.indicatorName,
    'เป้าหมาย': row.target,
    'ค่าจริง': row.actual,
    'ร้อยละ': row.percentage,
    'สถานะ': row.status === 'achieved' ? 'บรรลุ' : row.status === 'not_achieved' ? 'ไม่บรรลุ' : 'รอดำเนินการ',
  }));
  
  return generateExcelBuffer(exportData, title);
}

// Generate EdPEx score report
export interface EdpexScoreRow {
  category: string;
  categoryName: string;
  itemCode: string;
  itemName: string;
  score: number;
  maxScore: number;
  percentage: number;
}

export function generateEdpexScoreExcel(data: EdpexScoreRow[]): Buffer {
  const exportData = data.map(row => ({
    'หมวด': row.category,
    'ชื่อหมวด': row.categoryName,
    'รหัสข้อ': row.itemCode,
    'ชื่อข้อ': row.itemName,
    'คะแนนที่ได้': row.score,
    'คะแนนเต็ม': row.maxScore,
    'ร้อยละ': row.percentage.toFixed(2),
  }));
  
  return generateExcelBuffer(exportData, 'คะแนน EdPEx');
}
