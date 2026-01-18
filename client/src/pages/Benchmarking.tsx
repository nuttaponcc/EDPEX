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
import { BarChart3, Plus, Trash2, ExternalLink, Building, Globe, Award, TrendingUp } from "lucide-react";

export default function Benchmarking() {
  const { user, loading: authLoading } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [newBenchmark, setNewBenchmark] = useState({
    institutionName: "",
    institutionType: "national" as const,
    value: "",
    valueText: "",
    sourceDescription: "",
    sourceUrl: "",
    dataYear: new Date().getFullYear(),
  });

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: indicators } = trpc.indicators.list.useQuery();
  const { data: benchmarks, isLoading, refetch } = trpc.benchmarking.listByYear.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );

  const createBenchmark = trpc.benchmarking.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มข้อมูลเปรียบเทียบสำเร็จ");
      setIsAddDialogOpen(false);
      setNewBenchmark({
        institutionName: "",
        institutionType: "national",
        value: "",
        valueText: "",
        sourceDescription: "",
        sourceUrl: "",
        dataYear: new Date().getFullYear(),
      });
      refetch();
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  const deleteBenchmark = trpc.benchmarking.delete.useMutation({
    onSuccess: () => {
      toast.success("ลบข้อมูลสำเร็จ");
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

  const handleCreate = async () => {
    if (!newBenchmark.institutionName) {
      toast.error("กรุณากรอกชื่อสถาบัน");
      return;
    }
    await createBenchmark.mutateAsync({
      fiscalYear: selectedYear,
      ...newBenchmark,
    });
  };

  const getTypeBadge = (type: string) => {
    const badges: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
      internal: { color: "bg-blue-100 text-blue-700", icon: <Building className="h-3 w-3" />, label: "ภายใน" },
      national: { color: "bg-green-100 text-green-700", icon: <Award className="h-3 w-3" />, label: "ระดับชาติ" },
      international: { color: "bg-purple-100 text-purple-700", icon: <Globe className="h-3 w-3" />, label: "นานาชาติ" },
      best_practice: { color: "bg-amber-100 text-amber-700", icon: <TrendingUp className="h-3 w-3" />, label: "Best Practice" },
    };
    const badge = badges[type] || badges.national;
    return (
      <Badge className={`${badge.color} flex items-center gap-1`}>
        {badge.icon}
        {badge.label}
      </Badge>
    );
  };

  const stats = {
    total: benchmarks?.length || 0,
    internal: benchmarks?.filter(b => b.institutionType === 'internal').length || 0,
    national: benchmarks?.filter(b => b.institutionType === 'national').length || 0,
    international: benchmarks?.filter(b => b.institutionType === 'international').length || 0,
    bestPractice: benchmarks?.filter(b => b.institutionType === 'best_practice').length || 0,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <BarChart3 className="h-7 w-7 text-indigo-600" />
              Benchmarking
            </h1>
            <p className="text-gray-600">เปรียบเทียบผลการดำเนินงานกับสถาบันอื่น</p>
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
                  เพิ่มข้อมูลเปรียบเทียบ
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>เพิ่มข้อมูล Benchmarking</DialogTitle>
                  <DialogDescription>กรอกข้อมูลเปรียบเทียบกับสถาบันอื่น</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">ชื่อสถาบัน/องค์กร *</label>
                    <Input
                      value={newBenchmark.institutionName}
                      onChange={(e) => setNewBenchmark(prev => ({ ...prev, institutionName: e.target.value }))}
                      placeholder="เช่น มหาวิทยาลัยมหิดล, จุฬาลงกรณ์มหาวิทยาลัย"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ประเภท</label>
                    <Select 
                      value={newBenchmark.institutionType} 
                      onValueChange={(v: any) => setNewBenchmark(prev => ({ ...prev, institutionType: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="internal">ภายในองค์กร</SelectItem>
                        <SelectItem value="national">ระดับชาติ</SelectItem>
                        <SelectItem value="international">นานาชาติ</SelectItem>
                        <SelectItem value="best_practice">Best Practice</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ปีข้อมูล</label>
                    <Input
                      type="number"
                      value={newBenchmark.dataYear}
                      onChange={(e) => setNewBenchmark(prev => ({ ...prev, dataYear: parseInt(e.target.value) || 0 }))}
                      placeholder="2568"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ค่าตัวเลข</label>
                    <Input
                      value={newBenchmark.value}
                      onChange={(e) => setNewBenchmark(prev => ({ ...prev, value: e.target.value }))}
                      placeholder="เช่น 85.5"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ค่าข้อความ</label>
                    <Input
                      value={newBenchmark.valueText}
                      onChange={(e) => setNewBenchmark(prev => ({ ...prev, valueText: e.target.value }))}
                      placeholder="เช่น อันดับ 1 ของประเทศ"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">แหล่งข้อมูล</label>
                    <Textarea
                      value={newBenchmark.sourceDescription}
                      onChange={(e) => setNewBenchmark(prev => ({ ...prev, sourceDescription: e.target.value }))}
                      placeholder="อธิบายแหล่งที่มาของข้อมูล..."
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">URL อ้างอิง</label>
                    <Input
                      value={newBenchmark.sourceUrl}
                      onChange={(e) => setNewBenchmark(prev => ({ ...prev, sourceUrl: e.target.value }))}
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>ยกเลิก</Button>
                  <Button onClick={handleCreate} disabled={createBenchmark.isPending}>
                    {createBenchmark.isPending ? "กำลังบันทึก..." : "บันทึก"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-gray-500">ข้อมูลทั้งหมด</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-blue-600">{stats.internal}</div>
              <div className="text-sm text-gray-500">ภายในองค์กร</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-600">{stats.national}</div>
              <div className="text-sm text-gray-500">ระดับชาติ</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-purple-600">{stats.international}</div>
              <div className="text-sm text-gray-500">นานาชาติ</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-amber-600">{stats.bestPractice}</div>
              <div className="text-sm text-gray-500">Best Practice</div>
            </CardContent>
          </Card>
        </div>

        {/* Benchmarking Table */}
        <Card>
          <CardHeader>
            <CardTitle>รายการข้อมูล Benchmarking</CardTitle>
            <CardDescription>
              พบ {benchmarks?.length || 0} รายการ
            </CardDescription>
          </CardHeader>
          <CardContent>
            {benchmarks && benchmarks.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>สถาบัน/องค์กร</TableHead>
                    <TableHead>ประเภท</TableHead>
                    <TableHead>ค่า</TableHead>
                    <TableHead>ปีข้อมูล</TableHead>
                    <TableHead>แหล่งข้อมูล</TableHead>
                    <TableHead className="text-right">จัดการ</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {benchmarks.map((benchmark) => (
                    <TableRow key={benchmark.id}>
                      <TableCell className="font-medium">
                        {benchmark.institutionName}
                      </TableCell>
                      <TableCell>
                        {getTypeBadge(benchmark.institutionType || 'national')}
                      </TableCell>
                      <TableCell>
                        {benchmark.value && <span className="font-mono">{benchmark.value}</span>}
                        {benchmark.valueText && <span className="text-gray-500 ml-2">{benchmark.valueText}</span>}
                      </TableCell>
                      <TableCell>{benchmark.dataYear || "-"}</TableCell>
                      <TableCell className="max-w-xs truncate">
                        {benchmark.sourceDescription || "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          {benchmark.sourceUrl && (
                            <Button size="sm" variant="ghost" asChild>
                              <a href={benchmark.sourceUrl} target="_blank" rel="noopener noreferrer">
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            </Button>
                          )}
                          <Button 
                            size="sm" 
                            variant="ghost" 
                            className="text-red-600 hover:text-red-700"
                            onClick={() => {
                              if (confirm("ต้องการลบข้อมูลนี้?")) {
                                deleteBenchmark.mutate({ id: benchmark.id });
                              }
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <BarChart3 className="h-16 w-16 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีข้อมูล Benchmarking</h3>
                <p className="text-gray-500 mb-4">กดปุ่ม "เพิ่มข้อมูลเปรียบเทียบ" เพื่อเริ่มต้น</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Guide */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">คำแนะนำการทำ Benchmarking</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-medium text-blue-600 mb-2">ประเภทการเปรียบเทียบ</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li><strong>ภายในองค์กร:</strong> เปรียบเทียบระหว่างหน่วยงาน/คณะภายใน</li>
                  <li><strong>ระดับชาติ:</strong> เปรียบเทียบกับสถาบันในประเทศ</li>
                  <li><strong>นานาชาติ:</strong> เปรียบเทียบกับสถาบันต่างประเทศ</li>
                  <li><strong>Best Practice:</strong> เปรียบเทียบกับองค์กรชั้นนำ</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-green-600 mb-2">แหล่งข้อมูลที่แนะนำ</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>รายงานประจำปีของสถาบันอื่น</li>
                  <li>ฐานข้อมูล QS, THE World University Rankings</li>
                  <li>รายงาน EdPEx ของสถาบันที่ได้รับรางวัล</li>
                  <li>ข้อมูลจาก สกอ. และหน่วยงานกำกับ</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
