import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { ArrowLeft, Edit, Save, Plus, Trash2, Link2, CheckCircle2, XCircle, Clock, TrendingUp } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from "recharts";

export default function IndicatorDetail() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const params = useParams<{ id: string }>();
  const indicatorId = parseInt(params.id || "0");
  
  const [isEditing, setIsEditing] = useState(false);
  const [isAddLinkOpen, setIsAddLinkOpen] = useState(false);
  const [selectedValueId, setSelectedValueId] = useState<number | null>(null);

  const { data: indicator, refetch: refetchIndicator } = trpc.indicators.getById.useQuery(
    { id: indicatorId },
    { enabled: indicatorId > 0 }
  );
  const { data: targets, refetch: refetchTargets } = trpc.targets.listByIndicator.useQuery(
    { indicatorId },
    { enabled: indicatorId > 0 }
  );
  const { data: values, refetch: refetchValues } = trpc.values.listByIndicator.useQuery(
    { indicatorId },
    { enabled: indicatorId > 0 }
  );
  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();

  const updateIndicator = trpc.indicators.update.useMutation({
    onSuccess: () => {
      toast.success("บันทึกข้อมูลสำเร็จ");
      refetchIndicator();
      setIsEditing(false);
    },
    onError: (error) => toast.error(error.message),
  });

  const upsertTarget = trpc.targets.upsert.useMutation({
    onSuccess: () => {
      toast.success("บันทึกเป้าหมายสำเร็จ");
      refetchTargets();
    },
    onError: (error) => toast.error(error.message),
  });

  const upsertValue = trpc.values.upsert.useMutation({
    onSuccess: () => {
      toast.success("บันทึกค่าสำเร็จ");
      refetchValues();
    },
    onError: (error) => toast.error(error.message),
  });

  const createLink = trpc.links.create.useMutation({
    onSuccess: () => {
      toast.success("เพิ่มลิงก์สำเร็จ");
      setIsAddLinkOpen(false);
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

  if (!indicator) {
    return (
      <DashboardLayout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">ไม่พบตัวชี้วัด</p>
          <Button variant="outline" className="mt-4" onClick={() => setLocation("/dashboard")}>
            กลับหน้าหลัก
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const category = categories?.find(c => c.id === indicator.categoryId);

  const handleSaveIndicator = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    updateIndicator.mutate({
      id: indicatorId,
      data: {
        nameTh: formData.get("nameTh") as string,
        edpexCode: formData.get("edpexCode") as string || undefined,
        numeratorLabel: formData.get("numeratorLabel") as string || undefined,
        denominatorLabel: formData.get("denominatorLabel") as string || undefined,
        unit: formData.get("unit") as string || undefined,
        responsibleUnit: formData.get("responsibleUnit") as string || undefined,
      },
    });
  };

  const handleSaveTarget = (fiscalYear: number, targetValue: string) => {
    upsertTarget.mutate({
      indicatorId,
      fiscalYear,
      targetValue,
    });
  };

  const handleSaveValue = (fiscalYear: number, actualValue: string, status: string) => {
    upsertValue.mutate({
      indicatorId,
      fiscalYear,
      actualValue,
      status: status as any,
    });
  };

  const handleAddLink = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedValueId) return;
    const formData = new FormData(e.currentTarget);
    createLink.mutate({
      indicatorValueId: selectedValueId,
      url: formData.get("url") as string,
      title: formData.get("title") as string || undefined,
    });
  };

  // Prepare chart data
  const chartData = fiscalYears?.map(fy => {
    const target = targets?.find(t => t.fiscalYear === fy.year);
    const value = values?.find(v => v.fiscalYear === fy.year);
    return {
      year: fy.year,
      เป้าหมาย: target?.targetValue ? parseFloat(target.targetValue) : null,
      ค่าจริง: value?.actualValue ? parseFloat(value.actualValue) : null,
    };
  }).filter(d => d.เป้าหมาย !== null || d.ค่าจริง !== null) || [];

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case "achieved":
        return <span className="badge-achieved"><CheckCircle2 className="h-3 w-3 mr-1" />บรรลุ</span>;
      case "not_achieved":
        return <span className="badge-not-achieved"><XCircle className="h-3 w-3 mr-1" />ไม่บรรลุ</span>;
      default:
        return <span className="badge-pending"><Clock className="h-3 w-3 mr-1" />รอดำเนินการ</span>;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => window.history.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
              <span>{category?.nameTh}</span>
              <span>•</span>
              <span>{indicator.edpexCode || "ไม่มีรหัส"}</span>
            </div>
            <h1 className="text-xl font-bold line-clamp-2">{indicator.nameTh}</h1>
          </div>
          {user?.role === "admin" && (
            <Button variant="outline" onClick={() => setIsEditing(!isEditing)}>
              <Edit className="h-4 w-4 mr-2" />
              {isEditing ? "ยกเลิก" : "แก้ไข"}
            </Button>
          )}
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList>
            <TabsTrigger value="overview">ภาพรวม</TabsTrigger>
            <TabsTrigger value="data">ข้อมูลรายปี</TabsTrigger>
            <TabsTrigger value="settings">ตั้งค่า</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Info Card */}
              <Card className="lg:col-span-1">
                <CardHeader>
                  <CardTitle>ข้อมูลตัวชี้วัด</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-muted-foreground">รหัส EdPEx</Label>
                    <p className="font-mono">{indicator.edpexCode || "-"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">ตัวตั้ง</Label>
                    <p>{indicator.numeratorLabel || "-"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">ตัวหาร</Label>
                    <p>{indicator.denominatorLabel || "-"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">หน่วย</Label>
                    <p>{indicator.unit || "-"}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">หน่วยงานรับผิดชอบ</Label>
                    <p>{indicator.responsibleUnit || "-"}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Chart */}
              <Card className="lg:col-span-2">
                <CardHeader>
                  <CardTitle>แนวโน้มผลการดำเนินงาน</CardTitle>
                  <CardDescription>เปรียบเทียบเป้าหมายกับค่าจริงรายปี</CardDescription>
                </CardHeader>
                <CardContent>
                  {chartData.length > 0 ? (
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="year" />
                          <YAxis />
                          <Tooltip labelFormatter={(label) => `ปีงบประมาณ ${label}`} />
                          <Legend />
                          <Bar dataKey="เป้าหมาย" fill="#94a3b8" />
                          <Bar dataKey="ค่าจริง" fill="#3b82f6" />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      ยังไม่มีข้อมูล
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Data Tab */}
          <TabsContent value="data" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>ข้อมูลรายปีงบประมาณ</CardTitle>
                <CardDescription>บันทึกเป้าหมายและค่าจริงของแต่ละปี</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>ปีงบประมาณ</th>
                        <th>เป้าหมาย</th>
                        <th>ตัวตั้ง</th>
                        <th>ตัวหาร</th>
                        <th>ค่าจริง</th>
                        <th>สถานะ</th>
                        <th>หมายเหตุ</th>
                        <th></th>
                      </tr>
                    </thead>
                    <tbody>
                      {fiscalYears?.map((fy) => {
                        const target = targets?.find(t => t.fiscalYear === fy.year);
                        const value = values?.find(v => v.fiscalYear === fy.year);
                        
                        return (
                          <tr key={fy.id}>
                            <td className="font-medium">{fy.year}</td>
                            <td>
                              <Input
                                type="text"
                                defaultValue={target?.targetValue || target?.targetText || ""}
                                className="h-8 w-24"
                                onBlur={(e) => {
                                  if (e.target.value !== (target?.targetValue || "")) {
                                    handleSaveTarget(fy.year, e.target.value);
                                  }
                                }}
                              />
                            </td>
                            <td>
                              <Input
                                type="text"
                                defaultValue={value?.numerator || ""}
                                className="h-8 w-20"
                                placeholder="-"
                              />
                            </td>
                            <td>
                              <Input
                                type="text"
                                defaultValue={value?.denominator || ""}
                                className="h-8 w-20"
                                placeholder="-"
                              />
                            </td>
                            <td>
                              <Input
                                type="text"
                                defaultValue={value?.actualValue || value?.actualText || ""}
                                className="h-8 w-24"
                                onBlur={(e) => {
                                  if (e.target.value !== (value?.actualValue || "")) {
                                    handleSaveValue(fy.year, e.target.value, value?.status || "pending");
                                  }
                                }}
                              />
                            </td>
                            <td>
                              <Select
                                value={value?.status || "pending"}
                                onValueChange={(status) => handleSaveValue(
                                  fy.year, 
                                  value?.actualValue || "", 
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
                            <td>
                              <Input
                                type="text"
                                defaultValue={value?.note || ""}
                                className="h-8 w-32"
                                placeholder="หมายเหตุ"
                              />
                            </td>
                            <td>
                              {value && (
                                <Dialog open={isAddLinkOpen && selectedValueId === value.id} onOpenChange={(open) => {
                                  setIsAddLinkOpen(open);
                                  if (open) setSelectedValueId(value.id);
                                }}>
                                  <DialogTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      <Link2 className="h-4 w-4" />
                                    </Button>
                                  </DialogTrigger>
                                  <DialogContent>
                                    <DialogHeader>
                                      <DialogTitle>เพิ่มลิงก์อ้างอิง</DialogTitle>
                                      <DialogDescription>
                                        เพิ่มลิงก์เอกสารหรือหลักฐานอ้างอิง
                                      </DialogDescription>
                                    </DialogHeader>
                                    <form onSubmit={handleAddLink}>
                                      <div className="space-y-4 py-4">
                                        <div className="space-y-2">
                                          <Label htmlFor="url">URL *</Label>
                                          <Input id="url" name="url" required placeholder="https://..." />
                                        </div>
                                        <div className="space-y-2">
                                          <Label htmlFor="title">ชื่อลิงก์</Label>
                                          <Input id="title" name="title" placeholder="เอกสารอ้างอิง" />
                                        </div>
                                      </div>
                                      <DialogFooter>
                                        <Button type="button" variant="outline" onClick={() => setIsAddLinkOpen(false)}>
                                          ยกเลิก
                                        </Button>
                                        <Button type="submit">เพิ่มลิงก์</Button>
                                      </DialogFooter>
                                    </form>
                                  </DialogContent>
                                </Dialog>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>แก้ไขข้อมูลตัวชี้วัด</CardTitle>
                <CardDescription>แก้ไขรายละเอียดของตัวชี้วัด</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveIndicator} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="edpexCode">รหัส EdPEx</Label>
                      <Input 
                        id="edpexCode" 
                        name="edpexCode" 
                        defaultValue={indicator.edpexCode || ""} 
                        disabled={!isEditing}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="unit">หน่วย</Label>
                      <Input 
                        id="unit" 
                        name="unit" 
                        defaultValue={indicator.unit || ""} 
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="nameTh">ชื่อตัวชี้วัด *</Label>
                    <Textarea 
                      id="nameTh" 
                      name="nameTh" 
                      defaultValue={indicator.nameTh} 
                      disabled={!isEditing}
                      required
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="numeratorLabel">ตัวตั้ง</Label>
                      <Input 
                        id="numeratorLabel" 
                        name="numeratorLabel" 
                        defaultValue={indicator.numeratorLabel || ""} 
                        disabled={!isEditing}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="denominatorLabel">ตัวหาร</Label>
                      <Input 
                        id="denominatorLabel" 
                        name="denominatorLabel" 
                        defaultValue={indicator.denominatorLabel || ""} 
                        disabled={!isEditing}
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="responsibleUnit">หน่วยงานรับผิดชอบ</Label>
                    <Input 
                      id="responsibleUnit" 
                      name="responsibleUnit" 
                      defaultValue={indicator.responsibleUnit || ""} 
                      disabled={!isEditing}
                    />
                  </div>
                  {isEditing && (
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="outline" onClick={() => setIsEditing(false)}>
                        ยกเลิก
                      </Button>
                      <Button type="submit" disabled={updateIndicator.isPending}>
                        <Save className="h-4 w-4 mr-2" />
                        {updateIndicator.isPending ? "กำลังบันทึก..." : "บันทึก"}
                      </Button>
                    </div>
                  )}
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
