import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { Upload, FileSpreadsheet, CheckCircle2, XCircle, AlertCircle, Download, Eye } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

interface PreviewData {
  code?: string | null;
  nameTh: string;
  nameEn?: string | null;
  numeratorLabel?: string | null;
  denominatorLabel?: string | null;
  unit?: string | null;
  targetValue?: string | null;
  actualValue?: string | null;
  responsibleUnit?: string | null;
}

export default function ImportData() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("2568");
  const [selectedSheet, setSelectedSheet] = useState<string>("");
  const [isImporting, setIsImporting] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [sheetNames, setSheetNames] = useState<string[]>([]);
  const [previewData, setPreviewData] = useState<PreviewData[]>([]);
  const [importResult, setImportResult] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: categories } = trpc.categories.list.useQuery();
  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: importLogs } = trpc.imports.list.useQuery();

  const parseFileMutation = trpc.excel.parseFile.useMutation();
  const importMutation = trpc.excel.importIndicators.useMutation();
  const { data: templateData } = trpc.excel.downloadTemplate.useQuery();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/");
    }
  }, [authLoading, isAuthenticated, setLocation]);

  if (authLoading || !isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary">กำลังโหลด...</div>
      </div>
    );
  }

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        toast.error("กรุณาเลือกไฟล์ Excel (.xlsx หรือ .xls)");
        return;
      }
      setSelectedFile(file);
      setImportResult(null);
      setPreviewData([]);
      setSheetNames([]);
      setSelectedSheet("");

      // Parse file to get sheet names
      setIsParsing(true);
      try {
        const arrayBuffer = await file.arrayBuffer();
        const base64 = btoa(
          new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
        );
        
        const result = await parseFileMutation.mutateAsync({ fileData: base64 });
        setSheetNames(result.sheetNames);
        if (result.sheetNames.length > 0) {
          setSelectedSheet(result.sheetNames[0]);
        }
        if (result.preview.data.length > 0) {
          setPreviewData(result.preview.data as unknown as PreviewData[]);
        }
        toast.success(`พบ ${result.sheetNames.length} sheets, ${result.preview.success} รายการ`);
      } catch (error) {
        toast.error("ไม่สามารถอ่านไฟล์ได้");
        console.error(error);
      } finally {
        setIsParsing(false);
      }
    }
  };

  const handleSheetChange = async (sheetName: string) => {
    setSelectedSheet(sheetName);
    if (!selectedFile) return;

    setIsParsing(true);
    try {
      const arrayBuffer = await selectedFile.arrayBuffer();
      const base64 = btoa(
        new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
      );
      
      const result = await parseFileMutation.mutateAsync({ fileData: base64, sheetName });
      setPreviewData(result.preview.data as unknown as PreviewData[]);
      toast.success(`พบ ${result.preview.success} รายการใน sheet "${sheetName}"`);
    } catch (error) {
      toast.error("ไม่สามารถอ่าน sheet ได้");
    } finally {
      setIsParsing(false);
    }
  };

  const handleImport = async () => {
    if (!selectedFile) {
      toast.error("กรุณาเลือกไฟล์");
      return;
    }
    if (!selectedCategory) {
      toast.error("กรุณาเลือกด้านที่ต้องการ Import");
      return;
    }
    if (previewData.length === 0) {
      toast.error("ไม่มีข้อมูลที่จะ Import");
      return;
    }

    setIsImporting(true);
    setImportProgress(0);

    // Progress simulation
    const progressInterval = setInterval(() => {
      setImportProgress(prev => Math.min(prev + 5, 90));
    }, 100);

    try {
      const result = await importMutation.mutateAsync({
        categoryId: parseInt(selectedCategory),
        fiscalYear: parseInt(selectedYear),
        data: previewData.map(row => ({
          code: row.code || null,
          nameTh: row.nameTh,
          nameEn: row.nameEn || null,
          numeratorLabel: row.numeratorLabel || null,
          denominatorLabel: row.denominatorLabel || null,
          unit: row.unit || null,
          targetValue: row.targetValue || null,
          actualValue: row.actualValue || null,
          responsibleUnit: row.responsibleUnit || null,
        })),
      });

      clearInterval(progressInterval);
      setImportProgress(100);
      setImportResult(result);
      
      if (result.success > 0) {
        toast.success(`Import สำเร็จ ${result.success} รายการ`);
      }
      if (result.failed > 0) {
        toast.warning(`Import ล้มเหลว ${result.failed} รายการ`);
      }
    } catch (error) {
      clearInterval(progressInterval);
      toast.error("เกิดข้อผิดพลาดในการ Import");
      console.error(error);
    } finally {
      setIsImporting(false);
    }
  };

  const handleDownloadTemplate = () => {
    if (!templateData) {
      toast.error("ไม่สามารถดาวน์โหลดไฟล์ตัวอย่างได้");
      return;
    }

    // Convert base64 to blob and download
    const byteCharacters = atob(templateData.data);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const blob = new Blob([byteArray], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = templateData.filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    toast.success("ดาวน์โหลดไฟล์ตัวอย่างสำเร็จ");
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-lg bg-teal-100 flex items-center justify-center">
              <Upload className="h-6 w-6 text-teal-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">นำเข้าข้อมูล</h1>
              <p className="text-muted-foreground">Import Data from Excel</p>
            </div>
          </div>
          <Button variant="outline" onClick={handleDownloadTemplate}>
            <Download className="h-4 w-4 mr-2" />
            ดาวน์โหลดไฟล์ตัวอย่าง
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Import Form */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>อัปโหลดไฟล์ Excel</CardTitle>
                <CardDescription>
                  รองรับไฟล์ .xlsx และ .xls ตามรูปแบบที่กำหนด
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* File Upload Area */}
                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
                    selectedFile ? "border-primary bg-primary/5" : "border-muted-foreground/25 hover:border-primary/50"
                  }`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileSelect}
                    className="hidden"
                  />
                  {selectedFile ? (
                    <div className="space-y-2">
                      <FileSpreadsheet className="h-12 w-12 mx-auto text-primary" />
                      <p className="font-medium">{selectedFile.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </p>
                      <Button variant="outline" size="sm" onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        setImportResult(null);
                        setPreviewData([]);
                        setSheetNames([]);
                      }}>
                        เลือกไฟล์ใหม่
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-12 w-12 mx-auto text-muted-foreground" />
                      <p className="font-medium">คลิกเพื่อเลือกไฟล์</p>
                      <p className="text-sm text-muted-foreground">
                        หรือลากไฟล์มาวางที่นี่
                      </p>
                    </div>
                  )}
                </div>

                {/* Options */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {sheetNames.length > 0 && (
                    <div className="space-y-2">
                      <Label>เลือก Sheet</Label>
                      <Select value={selectedSheet} onValueChange={handleSheetChange}>
                        <SelectTrigger>
                          <SelectValue placeholder="เลือก Sheet" />
                        </SelectTrigger>
                        <SelectContent>
                          {sheetNames.map((name) => (
                            <SelectItem key={name} value={name}>
                              {name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                  <div className="space-y-2">
                    <Label>ด้านที่ต้องการ Import</Label>
                    <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือกด้าน" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            {cat.nameTh}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>ปีงบประมาณ</Label>
                    <Select value={selectedYear} onValueChange={setSelectedYear}>
                      <SelectTrigger>
                        <SelectValue placeholder="เลือกปี" />
                      </SelectTrigger>
                      <SelectContent>
                        {fiscalYears?.map((fy) => (
                          <SelectItem key={fy.id} value={fy.year.toString()}>
                            ปี {fy.year}
                          </SelectItem>
                        ))}
                        <SelectItem value="2567">ปี 2567</SelectItem>
                        <SelectItem value="2568">ปี 2568</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Preview Data */}
                {previewData.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Eye className="h-4 w-4" />
                      <Label>ตัวอย่างข้อมูล ({previewData.length} รายการ)</Label>
                    </div>
                    <div className="border rounded-lg overflow-auto max-h-64">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="w-12">#</TableHead>
                            <TableHead>รหัส</TableHead>
                            <TableHead>ชื่อตัวชี้วัด</TableHead>
                            <TableHead>เป้าหมาย</TableHead>
                            <TableHead>ค่าจริง</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {previewData.slice(0, 10).map((row, index) => (
                            <TableRow key={index}>
                              <TableCell>{index + 1}</TableCell>
                              <TableCell>{row.code || '-'}</TableCell>
                              <TableCell className="max-w-xs truncate">{row.nameTh}</TableCell>
                              <TableCell>{row.targetValue || '-'}</TableCell>
                              <TableCell>{row.actualValue || '-'}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    {previewData.length > 10 && (
                      <p className="text-sm text-muted-foreground text-center">
                        แสดง 10 จาก {previewData.length} รายการ
                      </p>
                    )}
                  </div>
                )}

                {/* Progress */}
                {(isImporting || isParsing) && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>{isParsing ? 'กำลังอ่านไฟล์...' : 'กำลังนำเข้าข้อมูล...'}</span>
                      <span>{importProgress}%</span>
                    </div>
                    <Progress value={isParsing ? undefined : importProgress} />
                  </div>
                )}

                {/* Import Result */}
                {importResult && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-green-50 border border-green-200">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="h-5 w-5 text-green-600" />
                          <span className="font-medium text-green-800">สำเร็จ</span>
                        </div>
                        <p className="text-2xl font-bold text-green-600 mt-1">
                          {importResult.success} รายการ
                        </p>
                      </div>
                      <div className="p-4 rounded-lg bg-red-50 border border-red-200">
                        <div className="flex items-center gap-2">
                          <XCircle className="h-5 w-5 text-red-600" />
                          <span className="font-medium text-red-800">ล้มเหลว</span>
                        </div>
                        <p className="text-2xl font-bold text-red-600 mt-1">
                          {importResult.failed} รายการ
                        </p>
                      </div>
                    </div>
                    {importResult.errors.length > 0 && (
                      <div className="p-4 rounded-lg bg-amber-50 border border-amber-200">
                        <div className="flex items-center gap-2 mb-2">
                          <AlertCircle className="h-5 w-5 text-amber-600" />
                          <span className="font-medium text-amber-800">รายการที่มีปัญหา</span>
                        </div>
                        <ul className="text-sm text-amber-700 space-y-1 max-h-32 overflow-auto">
                          {importResult.errors.map((error, index) => (
                            <li key={index}>• {error}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}

                {/* Submit Button */}
                <Button 
                  className="w-full" 
                  size="lg"
                  onClick={handleImport}
                  disabled={!selectedFile || !selectedCategory || isImporting || isParsing || previewData.length === 0}
                >
                  {isImporting ? (
                    <>กำลังนำเข้าข้อมูล...</>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      เริ่มนำเข้าข้อมูล ({previewData.length} รายการ)
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Import History */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>ประวัติการนำเข้า</CardTitle>
                <CardDescription>รายการ Import ล่าสุด</CardDescription>
              </CardHeader>
              <CardContent>
                {importLogs && importLogs.length > 0 ? (
                  <div className="space-y-3">
                    {importLogs.slice(0, 5).map((log) => (
                      <div key={log.id} className="p-3 rounded-lg border">
                        <div className="flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            <FileSpreadsheet className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium text-sm truncate max-w-[150px]">
                              {log.fileName}
                            </span>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            log.status === 'completed' ? 'bg-green-100 text-green-700' :
                            log.status === 'failed' ? 'bg-red-100 text-red-700' :
                            'bg-yellow-100 text-yellow-700'
                          }`}>
                            {log.status === 'completed' ? 'สำเร็จ' :
                             log.status === 'failed' ? 'ล้มเหลว' : 'กำลังดำเนินการ'}
                          </span>
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">
                          <p>{formatDate(log.createdAt)}</p>
                          {log.successRows !== null && (
                            <p className="text-green-600">สำเร็จ: {log.successRows} รายการ</p>
                          )}
                          {log.errorRows !== null && log.errorRows > 0 && (
                            <p className="text-red-600">ล้มเหลว: {log.errorRows} รายการ</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    ยังไม่มีประวัติการนำเข้า
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Instructions */}
            <Card>
              <CardHeader>
                <CardTitle>คำแนะนำ</CardTitle>
              </CardHeader>
              <CardContent className="text-sm space-y-2 text-muted-foreground">
                <p>1. ดาวน์โหลดไฟล์ตัวอย่างเพื่อดูรูปแบบที่ถูกต้อง</p>
                <p>2. เตรียมข้อมูลตามรูปแบบในไฟล์ตัวอย่าง</p>
                <p>3. เลือกไฟล์ Excel ที่ต้องการ Import</p>
                <p>4. เลือก Sheet และด้านที่ต้องการ</p>
                <p>5. ตรวจสอบข้อมูลตัวอย่างก่อนกด Import</p>
                <p>6. รอระบบประมวลผลจนเสร็จสิ้น</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
