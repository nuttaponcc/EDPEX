import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { Plus, Search, ExternalLink, CheckCircle2, XCircle, Clock, FlaskConical, Link2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function ResearchIndicators() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedYear, setSelectedYear] = useState<string>("2567");
  const [searchTerm, setSearchTerm] = useState("");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();
  const researchCategory = categories?.find(c => c.code === "research");
  
  const { data: indicators, refetch: refetchIndicators } = trpc.indicators.getWithValues.useQuery(
    { categoryId: researchCategory?.id || 0, fiscalYear: parseInt(selectedYear) },
    { enabled: !!researchCategory?.id }
  );
  const { data: subcategories } = trpc.subcategories.listByCategory.useQuery(
    { categoryId: researchCategory?.id || 0 },
    { enabled: !!researchCategory?.id }
  );

  const createIndicator = trpc.indicators.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มตัวชี้วัดสำเร็จ");
      refetchIndicators();
      setIsAddDialogOpen(false);
    },
    onError: (error) => toast.error(error.message),
  });

  const upsertValue = trpc.values.upsert.useMutation({
    onSuccess: () => {
      toast.success("บันทึกค่าสำเร็จ");
      refetchIndicators();
    },
    onError: (error) => toast.error(error.message),
  });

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

  const filteredIndicators = indicators?.filter(ind => 
    ind.nameTh.toLowerCase().includes(searchTerm.toLowerCase()) ||
    ind.edpexCode?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddIndicator = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createIndicator.mutate({
      categoryId: researchCategory?.id || 0,
      subcategoryId: formData.get("subcategoryId") ? parseInt(formData.get("subcategoryId") as string) : undefined,
      edpexCode: formData.get("edpexCode") as string || undefined,
      nameTh: formData.get("nameTh") as string,
      numeratorLabel: formData.get("numeratorLabel") as string || undefined,
      denominatorLabel: formData.get("denominatorLabel") as string || undefined,
      unit: formData.get("unit") as string || undefined,
      responsibleUnit: formData.get("responsibleUnit") as string || undefined,
    });
  };

  const handleUpdateValue = (indicatorId: number, value: string, status: string) => {
    upsertValue.mutate({
      indicatorId,
      fiscalYear: parseInt(selectedYear),
      actualValue: value || undefined,
      status: status as any,
    });
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-lg bg-emerald-100 flex items-center justify-center">
              <FlaskConical className="h-6 w-6 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">ด้านวิจัยและบริการวิชาการ-ทำนุ</h1>
              <p className="text-muted-foreground">Research & Academic Services</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="ปีงบประมาณ" />
              </SelectTrigger>
              <SelectContent>
                {fiscalYears?.map((fy) => (
                  <SelectItem key={fy.id} value={fy.year.toString()}>
                    ปี {fy.year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {user?.role === "admin" && (
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4 mr-2" />
                    เพิ่มตัวชี้วัด
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>เพิ่มตัวชี้วัดใหม่</DialogTitle>
                    <DialogDescription>กรอกข้อมูลตัวชี้วัดด้านวิจัยและบริการวิชาการ</DialogDescription>
                  </DialogHeader>
                  <form onSubmit={handleAddIndicator}>
                    <div className="grid gap-4 py-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="edpexCode">รหัส EdPEx</Label>
                          <Input id="edpexCode" name="edpexCode" placeholder="เช่น 7.1-32" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="subcategoryId">หมวดหมู่ย่อย</Label>
                          <Select name="subcategoryId">
                            <SelectTrigger>
                              <SelectValue placeholder="เลือกหมวดหมู่" />
                            </SelectTrigger>
                            <SelectContent>
                              {subcategories?.map((sub) => (
                                <SelectItem key={sub.id} value={sub.id.toString()}>
                                  {sub.nameTh}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="nameTh">ชื่อตัวชี้วัด *</Label>
                        <Textarea id="nameTh" name="nameTh" required placeholder="ระบุชื่อตัวชี้วัด" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="numeratorLabel">ตัวตั้ง</Label>
                          <Input id="numeratorLabel" name="numeratorLabel" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="denominatorLabel">ตัวหาร</Label>
                          <Input id="denominatorLabel" name="denominatorLabel" />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="unit">หน่วย</Label>
                          <Input id="unit" name="unit" placeholder="เช่น เรื่อง, ครั้ง, บาท" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="responsibleUnit">หน่วยงานรับผิดชอบ</Label>
                          <Input id="responsibleUnit" name="responsibleUnit" placeholder="เช่น กพร, E, แผน" />
                        </div>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                        ยกเลิก
                      </Button>
                      <Button type="submit" disabled={createIndicator.isPending} className="bg-emerald-600 hover:bg-emerald-700">
                        {createIndicator.isPending ? "กำลังบันทึก..." : "บันทึก"}
                      </Button>
                    </DialogFooter>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="ค้นหาตัวชี้วัด..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Subcategory Tabs */}
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" className="bg-emerald-50 border-emerald-200">
            ทั้งหมด ({filteredIndicators?.length || 0})
          </Button>
          {subcategories?.map((sub) => {
            const count = filteredIndicators?.filter(i => i.subcategoryId === sub.id).length || 0;
            return (
              <Button key={sub.id} variant="ghost" size="sm">
                {sub.nameTh} ({count})
              </Button>
            );
          })}
        </div>

        {/* Indicators Table */}
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-24">รหัส</th>
                    <th>ตัวชี้วัด</th>
                    <th className="w-32">เป้าหมาย</th>
                    <th className="w-32">ค่าจริง {selectedYear}</th>
                    <th className="w-24">หน่วย</th>
                    <th className="w-28">สถานะ</th>
                    <th className="w-24">งาน</th>
                    <th className="w-20"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredIndicators?.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="text-center py-8 text-muted-foreground">
                        ยังไม่มีตัวชี้วัด กรุณาเพิ่มตัวชี้วัดหรือ Import ข้อมูล
                      </td>
                    </tr>
                  ) : (
                    filteredIndicators?.map((ind) => {
                      const currentValue = ind.values?.find((v: any) => v.fiscalYear === parseInt(selectedYear));
                      const currentTarget = ind.targets?.find((t: any) => t.fiscalYear === parseInt(selectedYear));
                      
                      return (
                        <tr key={ind.id}>
                          <td className="font-mono text-sm">{ind.edpexCode || "-"}</td>
                          <td>
                            <div className="max-w-md">
                              <p className="font-medium line-clamp-2">{ind.nameTh}</p>
                            </div>
                          </td>
                          <td className="font-medium">
                            {currentTarget?.targetText || currentTarget?.targetValue || "-"}
                          </td>
                          <td>
                            <Input
                              type="text"
                              defaultValue={currentValue?.actualValue || currentValue?.actualText || ""}
                              className="h-8 w-24"
                              onBlur={(e) => {
                                if (e.target.value !== (currentValue?.actualValue || "")) {
                                  handleUpdateValue(ind.id, e.target.value, currentValue?.status || "pending");
                                }
                              }}
                            />
                          </td>
                          <td className="text-sm">{ind.unit || "-"}</td>
                          <td>
                            <Select
                              value={currentValue?.status || "pending"}
                              onValueChange={(status) => handleUpdateValue(
                                ind.id, 
                                currentValue?.actualValue || "", 
                                status
                              )}
                            >
                              <SelectTrigger className="h-8 w-28">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="achieved">บรรลุ</SelectItem>
                                <SelectItem value="not_achieved">ไม่บรรลุ</SelectItem>
                                <SelectItem value="pending">รอดำเนินการ</SelectItem>
                                <SelectItem value="na">N/A</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="text-sm">{ind.responsibleUnit || "-"}</td>
                          <td>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setLocation(`/indicator/${ind.id}`)}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
