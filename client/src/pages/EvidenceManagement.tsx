import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { FileText, Plus, Trash2, ExternalLink, Upload, Search, Filter, FolderOpen } from "lucide-react";

export default function EvidenceManagement() {
  const { user, loading: authLoading } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newEvidence, setNewEvidence] = useState({
    title: "",
    description: "",
    fileUrl: "",
    evidenceType: "document" as const,
  });

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: edpexCategories } = trpc.edpexCategories.list.useQuery();
  const { data: evidences, isLoading, refetch } = trpc.evidence.listByYear.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );

  const createEvidence = trpc.evidence.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มหลักฐานสำเร็จ");
      setIsAddDialogOpen(false);
      setNewEvidence({ title: "", description: "", fileUrl: "", evidenceType: "document" });
      refetch();
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  const deleteEvidence = trpc.evidence.delete.useMutation({
    onSuccess: () => {
      toast.success("ลบหลักฐานสำเร็จ");
      refetch();
    },
  });

  useEffect(() => {
    if (fiscalYears && fiscalYears.length > 0 && !selectedYear) {
      setSelectedYear(fiscalYears[0].year);
    }
  }, [fiscalYears]);

  if (authLoading) {
    return <DashboardLayoutSkeleton />;
  }

  const filteredEvidences = evidences?.filter(e => {
    const matchesSearch = e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      e.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = !selectedCategory || e.edpexCategoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  }) || [];

  const handleAddEvidence = async () => {
    if (!newEvidence.title) {
      toast.error("กรุณากรอกชื่อหลักฐาน");
      return;
    }

    await createEvidence.mutateAsync({
      fiscalYear: selectedYear,
      edpexCategoryId: selectedCategory || undefined,
      ...newEvidence,
    });
  };

  const getEvidenceTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      document: "เอกสาร",
      report: "รายงาน",
      image: "รูปภาพ",
      video: "วิดีโอ",
      link: "ลิงก์",
      other: "อื่นๆ",
    };
    return labels[type] || type;
  };

  const getEvidenceTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      document: "bg-blue-100 text-blue-700",
      report: "bg-green-100 text-green-700",
      image: "bg-purple-100 text-purple-700",
      video: "bg-red-100 text-red-700",
      link: "bg-amber-100 text-amber-700",
      other: "bg-gray-100 text-gray-700",
    };
    return <Badge className={colors[type] || colors.other}>{getEvidenceTypeLabel(type)}</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <FileText className="h-7 w-7 text-amber-600" />
              จัดการหลักฐาน (Evidence Management)
            </h1>
            <p className="text-gray-600">รวบรวมและจัดการหลักฐานประกอบการประเมิน EdPEx</p>
          </div>
          <div className="flex items-center gap-3">
            <Select value={selectedYear?.toString()} onValueChange={(v) => setSelectedYear(parseInt(v))}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="เลือกปีงบประมาณ" />
              </SelectTrigger>
              <SelectContent>
                {fiscalYears?.map((fy) => (
                  <SelectItem key={fy.id} value={fy.year.toString()}>
                    ปีงบประมาณ {fy.year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  เพิ่มหลักฐาน
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>เพิ่มหลักฐานใหม่</DialogTitle>
                  <DialogDescription>กรอกข้อมูลหลักฐานประกอบการประเมิน</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ชื่อหลักฐาน *</label>
                    <Input
                      value={newEvidence.title}
                      onChange={(e) => setNewEvidence(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="ระบุชื่อหลักฐาน"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">หมวด EdPEx</label>
                    <Select 
                      value={selectedCategory?.toString() || ""} 
                      onValueChange={(v) => setSelectedCategory(v ? parseInt(v) : null)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="เลือกหมวด (ไม่บังคับ)" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="">ไม่ระบุหมวด</SelectItem>
                        {edpexCategories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id.toString()}>
                            หมวด {cat.categoryNumber}: {cat.nameTh}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ประเภทหลักฐาน</label>
                    <Select 
                      value={newEvidence.evidenceType} 
                      onValueChange={(v: any) => setNewEvidence(prev => ({ ...prev, evidenceType: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="document">เอกสาร</SelectItem>
                        <SelectItem value="report">รายงาน</SelectItem>
                        <SelectItem value="image">รูปภาพ</SelectItem>
                        <SelectItem value="video">วิดีโอ</SelectItem>
                        <SelectItem value="link">ลิงก์</SelectItem>
                        <SelectItem value="other">อื่นๆ</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">URL / ลิงก์ไฟล์</label>
                    <Input
                      value={newEvidence.fileUrl}
                      onChange={(e) => setNewEvidence(prev => ({ ...prev, fileUrl: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">รายละเอียด</label>
                    <Textarea
                      value={newEvidence.description}
                      onChange={(e) => setNewEvidence(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="อธิบายรายละเอียดหลักฐาน..."
                      rows={3}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>ยกเลิก</Button>
                  <Button onClick={handleAddEvidence} disabled={createEvidence.isPending}>
                    {createEvidence.isPending ? "กำลังบันทึก..." : "บันทึก"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-center">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="ค้นหาหลักฐาน..."
                  className="pl-10"
                />
              </div>
              <Select 
                value={selectedCategory?.toString() || "all"} 
                onValueChange={(v) => setSelectedCategory(v === "all" ? null : parseInt(v))}
              >
                <SelectTrigger className="w-[250px]">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="กรองตามหมวด" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">ทุกหมวด</SelectItem>
                  {edpexCategories?.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id.toString()}>
                      หมวด {cat.categoryNumber}: {cat.nameTh}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Evidence Table */}
        <Card>
          <CardHeader>
            <CardTitle>รายการหลักฐาน</CardTitle>
            <CardDescription>
              พบ {filteredEvidences.length} รายการ
            </CardDescription>
          </CardHeader>
          <CardContent>
            {filteredEvidences.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ชื่อหลักฐาน</TableHead>
                    <TableHead>หมวด</TableHead>
                    <TableHead>ประเภท</TableHead>
                    <TableHead>รายละเอียด</TableHead>
                    <TableHead>วันที่เพิ่ม</TableHead>
                    <TableHead className="text-right">จัดการ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredEvidences.map((evidence) => {
                    const category = edpexCategories?.find(c => c.id === evidence.edpexCategoryId);
                    return (
                      <TableRow key={evidence.id}>
                        <TableCell className="font-medium">
                          <div className="flex items-center gap-2">
                            <FileText className="h-4 w-4 text-gray-400" />
                            {evidence.title}
                          </div>
                        </TableCell>
                        <TableCell>
                          {category ? (
                            <Badge variant="outline">หมวด {category.categoryNumber}</Badge>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>{getEvidenceTypeBadge(evidence.evidenceType || 'other')}</TableCell>
                        <TableCell className="max-w-xs truncate">
                          {evidence.description || "-"}
                        </TableCell>
                        <TableCell>
                          {evidence.createdAt ? new Date(evidence.createdAt).toLocaleDateString('th-TH') : "-"}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            {evidence.fileUrl && (
                              <Button size="sm" variant="ghost" asChild>
                                <a href={evidence.fileUrl} target="_blank" rel="noopener noreferrer">
                                  <ExternalLink className="h-4 w-4" />
                                </a>
                              </Button>
                            )}
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="text-red-600 hover:text-red-700"
                              onClick={() => {
                                if (confirm("ต้องการลบหลักฐานนี้?")) {
                                  deleteEvidence.mutate({ id: evidence.id });
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <FolderOpen className="h-16 w-16 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีหลักฐาน</h3>
                <p className="text-gray-500 mb-4">กดปุ่ม "เพิ่มหลักฐาน" เพื่อเริ่มต้น</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary by Category */}
        <Card>
          <CardHeader>
            <CardTitle>สรุปหลักฐานรายหมวด</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4 lg:grid-cols-7">
              {edpexCategories?.map((cat) => {
                const count = evidences?.filter(e => e.edpexCategoryId === cat.id).length || 0;
                return (
                  <Card key={cat.id} className="text-center">
                    <CardContent className="pt-4">
                      <div className="text-2xl font-bold text-blue-600">{count}</div>
                      <div className="text-xs text-gray-500">หมวด {cat.categoryNumber}</div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
