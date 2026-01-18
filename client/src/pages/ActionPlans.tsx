import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Lightbulb, Plus, Trash2, Edit, Calendar, User, CheckCircle2, Clock, AlertTriangle, XCircle } from "lucide-react";

export default function ActionPlans() {
  const { user, loading: authLoading } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);
  const [newPlan, setNewPlan] = useState({
    title: "",
    description: "",
    ofiSource: "",
    actionRequired: "",
    responsiblePerson: "",
    responsibleUnit: "",
    dueDate: "",
    priority: "medium" as const,
  });

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: edpexCategories } = trpc.edpexCategories.list.useQuery();
  const { data: actionPlans, isLoading, refetch } = trpc.actionPlan.listByYear.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );

  const createPlan = trpc.actionPlan.create.useMutation({
    onSuccess: () => {
      toast.success("สร้างแผนปฏิบัติการสำเร็จ");
      setIsAddDialogOpen(false);
      resetForm();
      refetch();
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  const updatePlan = trpc.actionPlan.update.useMutation({
    onSuccess: () => {
      toast.success("อัปเดตแผนปฏิบัติการสำเร็จ");
      setEditingPlan(null);
      refetch();
    },
  });

  const deletePlan = trpc.actionPlan.delete.useMutation({
    onSuccess: () => {
      toast.success("ลบแผนปฏิบัติการสำเร็จ");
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

  const resetForm = () => {
    setNewPlan({
      title: "",
      description: "",
      ofiSource: "",
      actionRequired: "",
      responsiblePerson: "",
      responsibleUnit: "",
      dueDate: "",
      priority: "medium",
    });
  };

  const handleCreate = async () => {
    if (!newPlan.title) {
      toast.error("กรุณากรอกชื่อแผนปฏิบัติการ");
      return;
    }
    await createPlan.mutateAsync({
      fiscalYear: selectedYear,
      ...newPlan,
    });
  };

  const handleUpdateStatus = async (id: number, status: string, progress: number) => {
    await updatePlan.mutateAsync({
      id,
      data: { status: status as any, progress },
    });
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
      planned: { color: "bg-gray-100 text-gray-700", icon: <Clock className="h-3 w-3" />, label: "วางแผน" },
      in_progress: { color: "bg-blue-100 text-blue-700", icon: <Clock className="h-3 w-3" />, label: "กำลังดำเนินการ" },
      completed: { color: "bg-green-100 text-green-700", icon: <CheckCircle2 className="h-3 w-3" />, label: "เสร็จสิ้น" },
      delayed: { color: "bg-amber-100 text-amber-700", icon: <AlertTriangle className="h-3 w-3" />, label: "ล่าช้า" },
      cancelled: { color: "bg-red-100 text-red-700", icon: <XCircle className="h-3 w-3" />, label: "ยกเลิก" },
    };
    const badge = badges[status] || badges.planned;
    return (
      <Badge className={`${badge.color} flex items-center gap-1`}>
        {badge.icon}
        {badge.label}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const colors: Record<string, string> = {
      low: "bg-gray-100 text-gray-600",
      medium: "bg-blue-100 text-blue-600",
      high: "bg-amber-100 text-amber-600",
      critical: "bg-red-100 text-red-600",
    };
    const labels: Record<string, string> = {
      low: "ต่ำ",
      medium: "ปานกลาง",
      high: "สูง",
      critical: "วิกฤต",
    };
    return <Badge className={colors[priority] || colors.medium}>{labels[priority] || priority}</Badge>;
  };

  const stats = {
    total: actionPlans?.length || 0,
    planned: actionPlans?.filter(p => p.status === 'planned').length || 0,
    inProgress: actionPlans?.filter(p => p.status === 'in_progress').length || 0,
    completed: actionPlans?.filter(p => p.status === 'completed').length || 0,
    delayed: actionPlans?.filter(p => p.status === 'delayed').length || 0,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Lightbulb className="h-7 w-7 text-purple-600" />
              แผนปฏิบัติการ (Action Plans)
            </h1>
            <p className="text-gray-600">จัดการแผนปรับปรุงจากโอกาสในการพัฒนา (OFI)</p>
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
                  สร้างแผนใหม่
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>สร้างแผนปฏิบัติการใหม่</DialogTitle>
                  <DialogDescription>กรอกรายละเอียดแผนปรับปรุงจาก OFI</DialogDescription>
                </DialogHeader>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">ชื่อแผนปฏิบัติการ *</label>
                    <Input
                      value={newPlan.title}
                      onChange={(e) => setNewPlan(prev => ({ ...prev, title: e.target.value }))}
                      placeholder="ระบุชื่อแผน"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">ที่มาของ OFI</label>
                    <Input
                      value={newPlan.ofiSource}
                      onChange={(e) => setNewPlan(prev => ({ ...prev, ofiSource: e.target.value }))}
                      placeholder="เช่น หมวด 1.1 การนำองค์กร"
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">รายละเอียด</label>
                    <Textarea
                      value={newPlan.description}
                      onChange={(e) => setNewPlan(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="อธิบายรายละเอียดแผน..."
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2 md:col-span-2">
                    <label className="text-sm font-medium">สิ่งที่ต้องดำเนินการ</label>
                    <Textarea
                      value={newPlan.actionRequired}
                      onChange={(e) => setNewPlan(prev => ({ ...prev, actionRequired: e.target.value }))}
                      placeholder="ระบุกิจกรรมที่ต้องทำ..."
                      rows={2}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ผู้รับผิดชอบ</label>
                    <Input
                      value={newPlan.responsiblePerson}
                      onChange={(e) => setNewPlan(prev => ({ ...prev, responsiblePerson: e.target.value }))}
                      placeholder="ชื่อผู้รับผิดชอบ"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">หน่วยงาน</label>
                    <Input
                      value={newPlan.responsibleUnit}
                      onChange={(e) => setNewPlan(prev => ({ ...prev, responsibleUnit: e.target.value }))}
                      placeholder="หน่วยงานที่รับผิดชอบ"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">กำหนดเสร็จ</label>
                    <Input
                      type="date"
                      value={newPlan.dueDate}
                      onChange={(e) => setNewPlan(prev => ({ ...prev, dueDate: e.target.value }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">ความสำคัญ</label>
                    <Select 
                      value={newPlan.priority} 
                      onValueChange={(v: any) => setNewPlan(prev => ({ ...prev, priority: v }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">ต่ำ</SelectItem>
                        <SelectItem value="medium">ปานกลาง</SelectItem>
                        <SelectItem value="high">สูง</SelectItem>
                        <SelectItem value="critical">วิกฤต</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>ยกเลิก</Button>
                  <Button onClick={handleCreate} disabled={createPlan.isPending}>
                    {createPlan.isPending ? "กำลังบันทึก..." : "สร้างแผน"}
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
              <div className="text-sm text-gray-500">แผนทั้งหมด</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-gray-600">{stats.planned}</div>
              <div className="text-sm text-gray-500">วางแผน</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-blue-600">{stats.inProgress}</div>
              <div className="text-sm text-gray-500">กำลังดำเนินการ</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-green-600">{stats.completed}</div>
              <div className="text-sm text-gray-500">เสร็จสิ้น</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-amber-600">{stats.delayed}</div>
              <div className="text-sm text-gray-500">ล่าช้า</div>
            </CardContent>
          </Card>
        </div>

        {/* Action Plans List */}
        <div className="space-y-4">
          {actionPlans && actionPlans.length > 0 ? (
            actionPlans.map((plan) => (
              <Card key={plan.id} className="overflow-hidden">
                <CardHeader className="bg-gray-50 border-b pb-3">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <CardTitle className="text-lg">{plan.title}</CardTitle>
                        {getStatusBadge(plan.status || 'planned')}
                        {getPriorityBadge(plan.priority || 'medium')}
                      </div>
                      {plan.ofiSource && (
                        <CardDescription>ที่มา: {plan.ofiSource}</CardDescription>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <Button 
                        size="sm" 
                        variant="ghost"
                        className="text-red-600"
                        onClick={() => {
                          if (confirm("ต้องการลบแผนนี้?")) {
                            deletePlan.mutate({ id: plan.id });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-4">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-3">
                      {plan.description && (
                        <div>
                          <label className="text-sm font-medium text-gray-500">รายละเอียด</label>
                          <p className="text-sm">{plan.description}</p>
                        </div>
                      )}
                      {plan.actionRequired && (
                        <div>
                          <label className="text-sm font-medium text-gray-500">สิ่งที่ต้องดำเนินการ</label>
                          <p className="text-sm">{plan.actionRequired}</p>
                        </div>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div className="flex items-center gap-4 text-sm">
                        {plan.responsiblePerson && (
                          <div className="flex items-center gap-1">
                            <User className="h-4 w-4 text-gray-400" />
                            <span>{plan.responsiblePerson}</span>
                          </div>
                        )}
                        {plan.dueDate && (
                          <div className="flex items-center gap-1">
                            <Calendar className="h-4 w-4 text-gray-400" />
                            <span>{new Date(plan.dueDate).toLocaleDateString('th-TH')}</span>
                          </div>
                        )}
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-gray-500">ความคืบหน้า</span>
                          <span className="font-medium">{plan.progress || 0}%</span>
                        </div>
                        <Progress value={plan.progress || 0} className="h-2" />
                      </div>
                      <div className="flex items-center gap-2">
                        <Select 
                          value={plan.status || 'planned'} 
                          onValueChange={(v) => handleUpdateStatus(plan.id, v, plan.progress || 0)}
                        >
                          <SelectTrigger className="w-[150px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="planned">วางแผน</SelectItem>
                            <SelectItem value="in_progress">กำลังดำเนินการ</SelectItem>
                            <SelectItem value="completed">เสร็จสิ้น</SelectItem>
                            <SelectItem value="delayed">ล่าช้า</SelectItem>
                            <SelectItem value="cancelled">ยกเลิก</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          value={plan.progress || 0}
                          onChange={(e) => handleUpdateStatus(plan.id, plan.status || 'planned', parseInt(e.target.value) || 0)}
                          className="w-20"
                          placeholder="%"
                        />
                        <span className="text-sm text-gray-500">%</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Lightbulb className="h-16 w-16 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีแผนปฏิบัติการ</h3>
                <p className="text-gray-500 mb-4">กดปุ่ม "สร้างแผนใหม่" เพื่อเริ่มต้น</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
