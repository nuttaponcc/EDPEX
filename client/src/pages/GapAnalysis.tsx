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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Target, RefreshCw, AlertTriangle, TrendingDown, ArrowRight, Zap } from "lucide-react";

export default function GapAnalysis() {
  const { user, loading: authLoading } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);
  const [targetScore, setTargetScore] = useState<number>(70);

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: edpexItems } = trpc.edpexItems.list.useQuery();
  const { data: edpexCategories } = trpc.edpexCategories.list.useQuery();
  const { data: gaps, isLoading, refetch } = trpc.gapAnalysis.listByYear.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );

  const generateGaps = trpc.gapAnalysis.generate.useMutation({
    onSuccess: (data) => {
      toast.success(`วิเคราะห์ Gap สำเร็จ พบ ${data?.length || 0} รายการ`);
      refetch();
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  const updateGap = trpc.gapAnalysis.update.useMutation({
    onSuccess: () => {
      toast.success("อัปเดตข้อมูลสำเร็จ");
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

  const getPriorityBadge = (priority: string) => {
    const badges: Record<string, { color: string; label: string }> = {
      low: { color: "bg-gray-100 text-gray-700", label: "ต่ำ" },
      medium: { color: "bg-blue-100 text-blue-700", label: "ปานกลาง" },
      high: { color: "bg-amber-100 text-amber-700", label: "สูง" },
      critical: { color: "bg-red-100 text-red-700", label: "วิกฤต" },
    };
    const badge = badges[priority] || badges.medium;
    return <Badge className={badge.color}>{badge.label}</Badge>;
  };

  const getItemInfo = (edpexItemId: number | null) => {
    if (!edpexItemId) return null;
    const item = edpexItems?.find(i => i.id === edpexItemId);
    if (!item) return null;
    const category = edpexCategories?.find(c => c.id === item.edpexCategoryId);
    return { item, category };
  };

  const stats = {
    total: gaps?.length || 0,
    critical: gaps?.filter(g => g.priority === 'critical').length || 0,
    high: gaps?.filter(g => g.priority === 'high').length || 0,
    medium: gaps?.filter(g => g.priority === 'medium').length || 0,
    low: gaps?.filter(g => g.priority === 'low').length || 0,
    avgGap: gaps && gaps.length > 0 
      ? (gaps.reduce((sum, g) => sum + parseFloat(g.gapScore || '0'), 0) / gaps.length).toFixed(1)
      : '0',
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Target className="h-7 w-7 text-red-600" />
              Gap Analysis
            </h1>
            <p className="text-gray-600">วิเคราะห์ช่องว่างระหว่างผลการดำเนินงานกับเป้าหมาย</p>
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
            <div className="flex items-center gap-2">
              <span className="text-sm text-gray-500">เป้าหมาย:</span>
              <Input
                type="number"
                value={targetScore}
                onChange={(e) => setTargetScore(parseInt(e.target.value) || 70)}
                className="w-20"
                min={0}
                max={100}
              />
              <span className="text-sm text-gray-500">%</span>
            </div>
            <Button 
              onClick={() => generateGaps.mutate({ fiscalYear: selectedYear, targetScore })}
              disabled={generateGaps.isPending}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${generateGaps.isPending ? 'animate-spin' : ''}`} />
              วิเคราะห์ Gap
            </Button>
          </div>
        </div>

        {/* Stats */}
        <div className="grid gap-4 md:grid-cols-6">
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold">{stats.total}</div>
              <div className="text-sm text-gray-500">Gap ทั้งหมด</div>
            </CardContent>
          </Card>
          <Card className="border-red-200">
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-red-600">{stats.critical}</div>
              <div className="text-sm text-gray-500">วิกฤต</div>
            </CardContent>
          </Card>
          <Card className="border-amber-200">
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-amber-600">{stats.high}</div>
              <div className="text-sm text-gray-500">สูง</div>
            </CardContent>
          </Card>
          <Card className="border-blue-200">
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-blue-600">{stats.medium}</div>
              <div className="text-sm text-gray-500">ปานกลาง</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-gray-600">{stats.low}</div>
              <div className="text-sm text-gray-500">ต่ำ</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <div className="text-2xl font-bold text-purple-600">{stats.avgGap}%</div>
              <div className="text-sm text-gray-500">Gap เฉลี่ย</div>
            </CardContent>
          </Card>
        </div>

        {/* Gap Analysis Table */}
        <Card>
          <CardHeader>
            <CardTitle>รายการ Gap Analysis</CardTitle>
            <CardDescription>
              เรียงตามขนาด Gap จากมากไปน้อย
            </CardDescription>
          </CardHeader>
          <CardContent>
            {gaps && gaps.length > 0 ? (
              <div className="space-y-4">
                {gaps.map((gap) => {
                  const itemInfo = getItemInfo(gap.edpexItemId);
                  const currentScore = parseFloat(gap.currentScore || '0');
                  const targetScoreVal = parseFloat(gap.targetScore || '70');
                  const gapScore = parseFloat(gap.gapScore || '0');

                  return (
                    <Card key={gap.id} className="overflow-hidden">
                      <CardHeader className="bg-gray-50 border-b py-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            {itemInfo && (
                              <>
                                <Badge variant="outline" className="font-mono">
                                  {itemInfo.item.itemCode}
                                </Badge>
                                <div>
                                  <CardTitle className="text-base">{itemInfo.item.nameTh}</CardTitle>
                                  <CardDescription className="text-xs">
                                    หมวด {itemInfo.category?.categoryNumber}: {itemInfo.category?.nameTh}
                                  </CardDescription>
                                </div>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            {getPriorityBadge(gap.priority || 'medium')}
                            <div className="text-right">
                              <div className="text-lg font-bold text-red-600">
                                -{gapScore.toFixed(1)}%
                              </div>
                              <div className="text-xs text-gray-500">Gap</div>
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div className="space-y-3">
                            <div className="flex items-center gap-4">
                              <div className="flex-1">
                                <div className="flex justify-between text-sm mb-1">
                                  <span className="text-gray-500">คะแนนปัจจุบัน</span>
                                  <span className="font-medium">{currentScore.toFixed(1)}%</span>
                                </div>
                                <Progress value={currentScore} className="h-2" />
                              </div>
                              <ArrowRight className="h-4 w-4 text-gray-400" />
                              <div className="flex-1">
                                <div className="flex justify-between text-sm mb-1">
                                  <span className="text-gray-500">เป้าหมาย</span>
                                  <span className="font-medium">{targetScoreVal.toFixed(1)}%</span>
                                </div>
                                <Progress value={targetScoreVal} className="h-2 bg-green-100" />
                              </div>
                            </div>
                            
                            {gap.analysisDescription && (
                              <div>
                                <label className="text-sm font-medium text-gray-500">การวิเคราะห์</label>
                                <p className="text-sm">{gap.analysisDescription}</p>
                              </div>
                            )}
                          </div>
                          
                          <div className="space-y-3">
                            {gap.rootCause && (
                              <div>
                                <label className="text-sm font-medium text-gray-500">สาเหตุ</label>
                                <p className="text-sm">{gap.rootCause}</p>
                              </div>
                            )}
                            {gap.recommendedActions && (
                              <div>
                                <label className="text-sm font-medium text-gray-500">ข้อเสนอแนะ</label>
                                <p className="text-sm">{gap.recommendedActions}</p>
                              </div>
                            )}
                            
                            <div className="flex items-center gap-2">
                              <Textarea
                                placeholder="เพิ่มการวิเคราะห์หรือข้อเสนอแนะ..."
                                rows={2}
                                className="text-sm"
                                defaultValue={gap.analysisDescription || ''}
                                onBlur={(e) => {
                                  if (e.target.value !== gap.analysisDescription) {
                                    updateGap.mutate({
                                      id: gap.id,
                                      data: { analysisDescription: e.target.value }
                                    });
                                  }
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12">
                <TrendingDown className="h-16 w-16 text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีข้อมูล Gap Analysis</h3>
                <p className="text-gray-500 mb-4">กดปุ่ม "วิเคราะห์ Gap" เพื่อสร้างรายการอัตโนมัติจากผลการประเมินตนเอง</p>
                <Button 
                  onClick={() => generateGaps.mutate({ fiscalYear: selectedYear, targetScore })}
                  disabled={generateGaps.isPending}
                >
                  <Zap className="h-4 w-4 mr-2" />
                  วิเคราะห์ Gap อัตโนมัติ
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Priority Guide */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">เกณฑ์การจัดลำดับความสำคัญ</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-4">
              <div className="p-3 bg-red-50 rounded-lg border border-red-200">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-red-600" />
                  <span className="font-medium text-red-700">วิกฤต</span>
                </div>
                <p className="text-sm text-red-600">Gap ≥ 50% ต้องดำเนินการเร่งด่วน</p>
              </div>
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <span className="font-medium text-amber-700">สูง</span>
                </div>
                <p className="text-sm text-amber-600">Gap 30-49% ต้องมีแผนปรับปรุง</p>
              </div>
              <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-blue-600" />
                  <span className="font-medium text-blue-700">ปานกลาง</span>
                </div>
                <p className="text-sm text-blue-600">Gap 15-29% ควรปรับปรุงต่อเนื่อง</p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center gap-2 mb-2">
                  <Target className="h-4 w-4 text-gray-600" />
                  <span className="font-medium text-gray-700">ต่ำ</span>
                </div>
                <p className="text-sm text-gray-600">Gap &lt; 15% รักษาระดับและพัฒนา</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
