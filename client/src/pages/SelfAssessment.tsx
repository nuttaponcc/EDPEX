import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { ClipboardList, Save, RefreshCw, CheckCircle2, AlertCircle, Info, ChevronRight } from "lucide-react";

interface AssessmentData {
  edpexItemId: number;
  approachScore?: number;
  deploymentScore?: number;
  learningScore?: number;
  integrationScore?: number;
  levelScore?: number;
  trendScore?: number;
  comparisonScore?: number;
  integrationResultScore?: number;
  strengthDescription?: string;
  ofiDescription?: string;
}

export default function SelfAssessment() {
  const { user, loading: authLoading } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [assessmentData, setAssessmentData] = useState<Record<number, AssessmentData>>({});
  const [editingItem, setEditingItem] = useState<number | null>(null);

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: edpexCategories } = trpc.edpexCategories.list.useQuery();
  const { data: edpexItems } = trpc.edpexItems.list.useQuery();
  const { data: assessments, refetch } = trpc.selfAssessment.listByYear.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );

  const upsertAssessment = trpc.selfAssessment.upsert.useMutation({
    onSuccess: () => {
      toast.success("บันทึกการประเมินสำเร็จ");
      refetch();
    },
    onError: (error) => {
      toast.error("เกิดข้อผิดพลาด: " + error.message);
    },
  });

  useEffect(() => {
    if (fiscalYears && fiscalYears.length > 0 && !selectedYear) {
      setSelectedYear(fiscalYears[0].year);
    }
  }, [fiscalYears]);

  useEffect(() => {
    if (edpexCategories && edpexCategories.length > 0 && !selectedCategory) {
      setSelectedCategory(edpexCategories[0].id);
    }
  }, [edpexCategories]);

  useEffect(() => {
    if (assessments) {
      const data: Record<number, AssessmentData> = {};
      assessments.forEach((a) => {
        data[a.edpexItemId] = {
          edpexItemId: a.edpexItemId,
          approachScore: a.approachScore ?? undefined,
          deploymentScore: a.deploymentScore ?? undefined,
          learningScore: a.learningScore ?? undefined,
          integrationScore: a.integrationScore ?? undefined,
          levelScore: a.levelScore ?? undefined,
          trendScore: a.trendScore ?? undefined,
          comparisonScore: a.comparisonScore ?? undefined,
          integrationResultScore: a.integrationResultScore ?? undefined,
          strengthDescription: a.strengthDescription ?? undefined,
          ofiDescription: a.ofiDescription ?? undefined,
        };
      });
      setAssessmentData(data);
    }
  }, [assessments]);

  if (authLoading) {
    return <DashboardLayoutSkeleton />;
  }

  const currentCategory = edpexCategories?.find(c => c.id === selectedCategory);
  const categoryItems = edpexItems?.filter(i => i.edpexCategoryId === selectedCategory) || [];
  const isProcessCategory = currentCategory?.categoryType === "process";

  const handleScoreChange = (itemId: number, field: keyof AssessmentData, value: number) => {
    setAssessmentData(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        edpexItemId: itemId,
        [field]: value,
      }
    }));
  };

  const handleTextChange = (itemId: number, field: 'strengthDescription' | 'ofiDescription', value: string) => {
    setAssessmentData(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        edpexItemId: itemId,
        [field]: value,
      }
    }));
  };

  const handleSave = async (itemId: number) => {
    const data = assessmentData[itemId];
    if (!data) return;

    await upsertAssessment.mutateAsync({
      fiscalYear: selectedYear,
      ...data,
    });
  };

  const calculateOverallScore = (itemId: number): number => {
    const data = assessmentData[itemId];
    if (!data) return 0;

    if (isProcessCategory) {
      const scores = [data.approachScore, data.deploymentScore, data.learningScore, data.integrationScore].filter(s => s !== undefined);
      return scores.length > 0 ? scores.reduce((a, b) => a + (b || 0), 0) / scores.length : 0;
    } else {
      const scores = [data.levelScore, data.trendScore, data.comparisonScore, data.integrationResultScore].filter(s => s !== undefined);
      return scores.length > 0 ? scores.reduce((a, b) => a + (b || 0), 0) / scores.length : 0;
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 70) return "text-green-600";
    if (score >= 50) return "text-amber-600";
    return "text-red-600";
  };

  const getScoreBadge = (score: number) => {
    if (score >= 70) return <Badge className="bg-green-100 text-green-700">ดี</Badge>;
    if (score >= 50) return <Badge className="bg-amber-100 text-amber-700">ปานกลาง</Badge>;
    if (score > 0) return <Badge className="bg-red-100 text-red-700">ต้องปรับปรุง</Badge>;
    return <Badge variant="outline">ยังไม่ประเมิน</Badge>;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <ClipboardList className="h-7 w-7 text-green-600" />
              การประเมินตนเอง (Self-Assessment)
            </h1>
            <p className="text-gray-600">ประเมินตามเกณฑ์ ADLI (กระบวนการ) และ LeTCI (ผลลัพธ์)</p>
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
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="outline">
                  <Info className="h-4 w-4 mr-2" />
                  คำอธิบายเกณฑ์
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>เกณฑ์การประเมิน EdPEx</DialogTitle>
                  <DialogDescription>คำอธิบายเกณฑ์ ADLI และ LeTCI</DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <h4 className="font-semibold text-blue-600 mb-2">ADLI (สำหรับหมวดกระบวนการ 1-6)</h4>
                    <ul className="text-sm space-y-1">
                      <li><strong>A - Approach (แนวทาง):</strong> ความเป็นระบบ ความมีประสิทธิผล</li>
                      <li><strong>D - Deployment (การนำไปปฏิบัติ):</strong> ความทั่วถึง ความสม่ำเสมอ</li>
                      <li><strong>L - Learning (การเรียนรู้):</strong> การปรับปรุง นวัตกรรม การแบ่งปัน</li>
                      <li><strong>I - Integration (การบูรณาการ):</strong> ความสอดคล้อง ความกลมกลืน</li>
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-green-600 mb-2">LeTCI (สำหรับหมวดผลลัพธ์ 7)</h4>
                    <ul className="text-sm space-y-1">
                      <li><strong>Le - Level (ระดับ):</strong> ระดับผลการดำเนินการปัจจุบัน</li>
                      <li><strong>T - Trend (แนวโน้ม):</strong> อัตราการปรับปรุง ความยั่งยืน</li>
                      <li><strong>C - Comparison (การเปรียบเทียบ):</strong> เทียบกับคู่แข่ง/เทียบเคียง</li>
                      <li><strong>I - Integration (การบูรณาการ):</strong> ความครอบคลุม ความสำคัญ</li>
                    </ul>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {edpexCategories?.map((cat) => (
            <Button
              key={cat.id}
              variant={selectedCategory === cat.id ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedCategory(cat.id)}
              className="flex items-center gap-2"
            >
              <span>หมวด {cat.categoryNumber}</span>
              <Badge variant={cat.categoryType === 'process' ? 'secondary' : 'default'} className="text-xs">
                {cat.categoryType === 'process' ? 'ADLI' : 'LeTCI'}
              </Badge>
            </Button>
          ))}
        </div>

        {/* Current Category Info */}
        {currentCategory && (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>หมวด {currentCategory.categoryNumber}: {currentCategory.nameTh}</CardTitle>
                  <CardDescription>{currentCategory.nameEn} - คะแนนเต็ม {currentCategory.maxScore} คะแนน</CardDescription>
                </div>
                <Badge variant={isProcessCategory ? 'default' : 'secondary'} className="text-lg px-4 py-1">
                  {isProcessCategory ? 'ADLI' : 'LeTCI'}
                </Badge>
              </div>
            </CardHeader>
          </Card>
        )}

        {/* Assessment Items */}
        <div className="space-y-4">
          {categoryItems.map((item) => {
            const overallScore = calculateOverallScore(item.id);
            const data = assessmentData[item.id] || {};

            return (
              <Card key={item.id} className="overflow-hidden">
                <CardHeader className="bg-gray-50 border-b">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge variant="outline" className="text-lg font-mono">{item.itemCode}</Badge>
                      <div>
                        <CardTitle className="text-lg">{item.nameTh}</CardTitle>
                        <CardDescription>{item.nameEn}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className={`text-2xl font-bold ${getScoreColor(overallScore)}`}>
                          {overallScore.toFixed(1)}%
                        </div>
                        {getScoreBadge(overallScore)}
                      </div>
                      <Button onClick={() => handleSave(item.id)} disabled={upsertAssessment.isPending}>
                        <Save className="h-4 w-4 mr-2" />
                        บันทึก
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-6">
                  <div className="grid gap-6 md:grid-cols-2">
                    {/* Scoring Section */}
                    <div className="space-y-4">
                      <h4 className="font-medium text-gray-700">
                        {isProcessCategory ? 'คะแนน ADLI' : 'คะแนน LeTCI'}
                      </h4>
                      
                      {isProcessCategory ? (
                        <>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>A - Approach (แนวทาง)</span>
                              <span className="font-medium">{data.approachScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.approachScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'approachScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>D - Deployment (การนำไปปฏิบัติ)</span>
                              <span className="font-medium">{data.deploymentScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.deploymentScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'deploymentScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>L - Learning (การเรียนรู้)</span>
                              <span className="font-medium">{data.learningScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.learningScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'learningScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>I - Integration (การบูรณาการ)</span>
                              <span className="font-medium">{data.integrationScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.integrationScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'integrationScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>Le - Level (ระดับ)</span>
                              <span className="font-medium">{data.levelScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.levelScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'levelScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>T - Trend (แนวโน้ม)</span>
                              <span className="font-medium">{data.trendScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.trendScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'trendScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>C - Comparison (การเปรียบเทียบ)</span>
                              <span className="font-medium">{data.comparisonScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.comparisonScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'comparisonScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>I - Integration (การบูรณาการ)</span>
                              <span className="font-medium">{data.integrationResultScore || 0}%</span>
                            </div>
                            <Slider
                              value={[data.integrationResultScore || 0]}
                              onValueChange={([v]) => handleScoreChange(item.id, 'integrationResultScore', v)}
                              max={100}
                              step={5}
                              className="w-full"
                            />
                          </div>
                        </>
                      )}
                    </div>

                    {/* Strength & OFI Section */}
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-green-700 flex items-center gap-2">
                          <CheckCircle2 className="h-4 w-4" />
                          จุดแข็ง (Strength)
                        </label>
                        <Textarea
                          value={data.strengthDescription || ""}
                          onChange={(e) => handleTextChange(item.id, 'strengthDescription', e.target.value)}
                          placeholder="ระบุจุดแข็งที่พบ..."
                          rows={3}
                          className="resize-y"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-amber-700 flex items-center gap-2">
                          <AlertCircle className="h-4 w-4" />
                          โอกาสในการปรับปรุง (OFI)
                        </label>
                        <Textarea
                          value={data.ofiDescription || ""}
                          onChange={(e) => handleTextChange(item.id, 'ofiDescription', e.target.value)}
                          placeholder="ระบุโอกาสในการปรับปรุง..."
                          rows={3}
                          className="resize-y"
                        />
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {categoryItems.length === 0 && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <ClipboardList className="h-16 w-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีหัวข้อประเมินในหมวดนี้</h3>
              <p className="text-gray-500">กรุณาเริ่มต้นข้อมูล EdPEx จากหน้า Dashboard ก่อน</p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
