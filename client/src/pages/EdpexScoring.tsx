import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Calculator, RefreshCw, Award, TrendingUp, Target, Star, Trophy } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";

export default function EdpexScoring() {
  const { user, loading: authLoading } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: edpexCategories } = trpc.edpexCategories.list.useQuery();
  const { data: scoring, isLoading, refetch } = trpc.edpexScoring.listByYear.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );

  const calculateScoring = trpc.edpexScoring.calculate.useMutation({
    onSuccess: () => {
      toast.success("คำนวณคะแนน EdPEx สำเร็จ");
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

  if (authLoading) {
    return <DashboardLayoutSkeleton />;
  }

  // Category max scores according to EdPEx
  const categoryMaxScores: Record<number, number> = {
    1: 120, // Leadership
    2: 85,  // Strategy
    3: 85,  // Customers
    4: 90,  // Measurement
    5: 85,  // Workforce
    6: 85,  // Operations
    7: 450, // Results
  };

  const categoryColors = [
    "#3B82F6", // blue
    "#10B981", // green
    "#F59E0B", // amber
    "#8B5CF6", // purple
    "#EC4899", // pink
    "#06B6D4", // cyan
    "#EF4444", // red
  ];

  // Calculate total score
  const totalScore = scoring?.reduce((sum: number, s: any) => sum + parseFloat(s.rawScore || '0'), 0) || 0;
  const maxScore = 1000;
  const scorePercentage = (totalScore / maxScore) * 100;

  // Prepare chart data
  const radarData = edpexCategories?.map((cat, idx) => {
    const catScore = scoring?.find((s: any) => s.edpexCategoryId === cat.id);
    const maxCatScore = categoryMaxScores[cat.categoryNumber] || 100;
    const actualScore = parseFloat(catScore?.rawScore || '0');
    const percentage = (actualScore / maxCatScore) * 100;
    
    return {
      category: `หมวด ${cat.categoryNumber}`,
      fullName: cat.nameTh,
      score: actualScore,
      maxScore: maxCatScore,
      percentage: percentage,
    };
  }) || [];

  const barData = edpexCategories?.map((cat, idx) => {
    const catScore = scoring?.find((s: any) => s.edpexCategoryId === cat.id);
    const maxCatScore = categoryMaxScores[cat.categoryNumber] || 100;
    const actualScore = parseFloat(catScore?.rawScore || '0');
    
    return {
      name: `หมวด ${cat.categoryNumber}`,
      fullName: cat.nameTh,
      score: actualScore,
      maxScore: maxCatScore,
      fill: categoryColors[idx % categoryColors.length],
    };
  }) || [];

  const getScoreLevel = (percentage: number) => {
    if (percentage >= 80) return { label: "ดีเยี่ยม", color: "text-green-600", bg: "bg-green-100" };
    if (percentage >= 65) return { label: "ดีมาก", color: "text-blue-600", bg: "bg-blue-100" };
    if (percentage >= 50) return { label: "ดี", color: "text-amber-600", bg: "bg-amber-100" };
    if (percentage >= 35) return { label: "พอใช้", color: "text-orange-600", bg: "bg-orange-100" };
    return { label: "ต้องปรับปรุง", color: "text-red-600", bg: "bg-red-100" };
  };

  const scoreLevel = getScoreLevel(scorePercentage);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Calculator className="h-7 w-7 text-emerald-600" />
              คะแนน EdPEx (Scoring)
            </h1>
            <p className="text-gray-600">คำนวณและแสดงผลคะแนนตามเกณฑ์ EdPEx</p>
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
            <Button 
              onClick={() => calculateScoring.mutate({ fiscalYear: selectedYear })}
              disabled={calculateScoring.isPending}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${calculateScoring.isPending ? 'animate-spin' : ''}`} />
              คำนวณคะแนน
            </Button>
          </div>
        </div>

        {/* Total Score Card */}
        <Card className="bg-gradient-to-br from-emerald-500 to-teal-600 text-white">
          <CardContent className="pt-6">
            <div className="grid gap-6 md:grid-cols-3">
              <div className="text-center">
                <Trophy className="h-12 w-12 mx-auto mb-2 opacity-80" />
                <div className="text-5xl font-bold">{totalScore.toFixed(0)}</div>
                <div className="text-emerald-100">คะแนนรวม จาก {maxScore}</div>
              </div>
              <div className="text-center">
                <Target className="h-12 w-12 mx-auto mb-2 opacity-80" />
                <div className="text-5xl font-bold">{scorePercentage.toFixed(1)}%</div>
                <div className="text-emerald-100">ร้อยละของคะแนนเต็ม</div>
              </div>
              <div className="text-center">
                <Award className="h-12 w-12 mx-auto mb-2 opacity-80" />
                <div className={`text-3xl font-bold px-4 py-2 rounded-lg inline-block ${scoreLevel.bg} ${scoreLevel.color}`}>
                  {scoreLevel.label}
                </div>
                <div className="text-emerald-100 mt-2">ระดับคะแนน</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Charts Row */}
        <div className="grid gap-6 md:grid-cols-2">
          {/* Radar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>กราฟเรดาร์คะแนนรายหมวด</CardTitle>
              <CardDescription>แสดงสัดส่วนคะแนนเทียบกับคะแนนเต็มแต่ละหมวด</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="category" tick={{ fontSize: 12 }} />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10 }} />
                    <Radar
                      name="คะแนน (%)"
                      dataKey="percentage"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.5}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string, props: any) => [
                        `${value.toFixed(1)}% (${props.payload.score}/${props.payload.maxScore})`,
                        props.payload.fullName
                      ]}
                    />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>กราฟแท่งคะแนนรายหมวด</CardTitle>
              <CardDescription>เปรียบเทียบคะแนนที่ได้กับคะแนนเต็ม</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" domain={[0, 'dataMax']} />
                    <YAxis type="category" dataKey="name" width={60} tick={{ fontSize: 12 }} />
                    <Tooltip 
                      formatter={(value: number, name: string, props: any) => [
                        `${value}/${props.payload.maxScore}`,
                        props.payload.fullName
                      ]}
                    />
                    <Bar dataKey="score" name="คะแนน" radius={[0, 4, 4, 0]}>
                      {barData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Category Scores */}
        <Card>
          <CardHeader>
            <CardTitle>คะแนนรายหมวด</CardTitle>
            <CardDescription>รายละเอียดคะแนนแต่ละหมวดตามเกณฑ์ EdPEx</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {edpexCategories?.map((cat, idx) => {
                const catScore = scoring?.find((s: any) => s.edpexCategoryId === cat.id);
                const maxCatScore = categoryMaxScores[cat.categoryNumber] || 100;
                const actualScore = parseFloat(catScore?.rawScore || '0');
                const percentage = (actualScore / maxCatScore) * 100;
                const level = getScoreLevel(percentage);

                return (
                  <div key={cat.id} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div 
                          className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold"
                          style={{ backgroundColor: categoryColors[idx % categoryColors.length] }}
                        >
                          {cat.categoryNumber}
                        </div>
                        <div>
                          <h4 className="font-medium">{cat.nameTh}</h4>
                          <p className="text-sm text-gray-500">{cat.nameEn}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-2xl font-bold">
                          {actualScore.toFixed(0)} <span className="text-sm font-normal text-gray-500">/ {maxCatScore}</span>
                        </div>
                        <Badge className={`${level.bg} ${level.color}`}>{level.label}</Badge>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-gray-500">ความคืบหน้า</span>
                        <span className="font-medium">{percentage.toFixed(1)}%</span>
                      </div>
                      <Progress value={percentage} className="h-2" />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Scoring Guide */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">เกณฑ์การให้คะแนน EdPEx</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-medium text-blue-600 mb-3">หมวดกระบวนการ (หมวด 1-6) - ADLI</h4>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-start gap-2">
                    <Badge className="bg-blue-100 text-blue-700 shrink-0">A</Badge>
                    <span><strong>Approach:</strong> แนวทางที่ใช้มีความเป็นระบบและมีประสิทธิผล</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="bg-green-100 text-green-700 shrink-0">D</Badge>
                    <span><strong>Deployment:</strong> การนำไปปฏิบัติอย่างทั่วถึงและสม่ำเสมอ</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="bg-amber-100 text-amber-700 shrink-0">L</Badge>
                    <span><strong>Learning:</strong> การเรียนรู้และปรับปรุงอย่างต่อเนื่อง</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="bg-purple-100 text-purple-700 shrink-0">I</Badge>
                    <span><strong>Integration:</strong> การบูรณาการกับระบบอื่นขององค์กร</span>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-emerald-600 mb-3">หมวดผลลัพธ์ (หมวด 7) - LeTCI</h4>
                <ul className="text-sm text-gray-600 space-y-2">
                  <li className="flex items-start gap-2">
                    <Badge className="bg-emerald-100 text-emerald-700 shrink-0">Le</Badge>
                    <span><strong>Level:</strong> ระดับผลการดำเนินการปัจจุบัน</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="bg-teal-100 text-teal-700 shrink-0">T</Badge>
                    <span><strong>Trend:</strong> แนวโน้มของผลการดำเนินการ</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="bg-cyan-100 text-cyan-700 shrink-0">C</Badge>
                    <span><strong>Comparison:</strong> การเปรียบเทียบกับคู่แข่ง/เกณฑ์มาตรฐาน</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Badge className="bg-sky-100 text-sky-700 shrink-0">I</Badge>
                    <span><strong>Integration:</strong> ความเชื่อมโยงกับความต้องการขององค์กร</span>
                  </li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
