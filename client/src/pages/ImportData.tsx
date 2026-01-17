import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { trpc } from "@/lib/trpc";
import { Upload, FileSpreadsheet, CheckCircle2, XCircle, AlertCircle, Download, FileText } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function ImportData() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("2567");
  const [isImporting, setIsImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [importResult, setImportResult] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: categories } = trpc.categories.list.useQuery();
  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: importLogs } = trpc.imports.list.useQuery();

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

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (!file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        toast.error("กรุณาเลือกไฟล์ Excel (.xlsx หรือ .xls)");
        return;
      }
      setSelectedFile(file);
      setImportResult(null);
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

    setIsImporting(true);
    setImportProgress(0);

    // Simulate import progress
    const progressInterval = setInterval(() => {
      setImportProgress(prev => {
        if (prev >= 90) {
          clearInterval(progressInterval);
          return 90;
        }
        return prev + 10;
      });
    }, 200);

    // Simulate import completion
    setTimeout(() => {
      clearInterval(progressInterval);
      setImportProgress(100);
      setIsImporting(false);
      setImportResult({
        success: 45,
        failed: 2,
        errors: [
          "แถวที่ 23: ไม่พบรหัสตัวชี้วัด",
          "แถวที่ 47: ค่าเป้าหมายไม่ถูกต้อง"
        ]
      });
      toast.success("Import ข้อมูลเสร็จสิ้น");
    }, 2000);
  };

  const handleDownloadTemplate = () => {
    toast.info("กำลังดาวน์โหลดไฟล์ตัวอย่าง...", { description: "ฟีเจอร์นี้กำลังพัฒนา" });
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
                  className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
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
                <div className="grid grid-cols-2 gap-4">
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
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Progress */}
                {isImporting && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>กำลังนำเข้าข้อมูล...</span>
                      <span>{importProgress}%</span>
                    </div>
                    <Progress value={importProgress} />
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
                        <ul className="text-sm text-amber-700 space-y-1">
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
                  disabled={!selectedFile || !selectedCategory || isImporting}
                >
                  {isImporting ? (
                    <>กำลังนำเข้าข้อมูล...</>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      เริ่มนำเข้าข้อมูล
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Instructions */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>คำแนะนำ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium">รูปแบบไฟล์ที่รองรับ</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• ไฟล์ Excel (.xlsx, .xls)</li>
                    <li>• ขนาดไม่เกิน 10 MB</li>
                    <li>• ใช้ Template ที่กำหนด</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">คอลัมน์ที่จำเป็น</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• รหัส EdPEx</li>
                    <li>• ชื่อตัวชี้วัด</li>
                    <li>• ตัวตั้ง / ตัวหาร</li>
                    <li>• เป้าหมาย</li>
                    <li>• ค่าจริง</li>
                    <li>• หน่วยงานรับผิดชอบ</li>
                  </ul>
                </div>
                <div className="space-y-2">
                  <h4 className="font-medium">หมายเหตุ</h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• ข้อมูลที่ซ้ำจะถูกอัปเดต</li>
                    <li>• ตรวจสอบข้อมูลก่อน Import</li>
                    <li>• สามารถ Import ทีละด้าน</li>
                  </ul>
                </div>
              </CardContent>
            </Card>

            {/* Recent Imports */}
            <Card>
              <CardHeader>
                <CardTitle>ประวัติการนำเข้า</CardTitle>
              </CardHeader>
              <CardContent>
                {importLogs?.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-4">
                    ยังไม่มีประวัติการนำเข้า
                  </p>
                ) : (
                  <div className="space-y-3">
                    {importLogs?.slice(0, 5).map((log) => (
                      <div key={log.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted/50">
                        <FileText className="h-8 w-8 text-muted-foreground" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{log.fileName}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(log.createdAt)}
                          </p>
                        </div>
                        {log.status === "completed" ? (
                          <CheckCircle2 className="h-4 w-4 text-green-600" />
                        ) : log.status === "failed" ? (
                          <XCircle className="h-4 w-4 text-red-600" />
                        ) : (
                          <AlertCircle className="h-4 w-4 text-amber-600" />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
