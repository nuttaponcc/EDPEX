import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { Link } from "wouter";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, Legend,
  PieChart, Pie, Cell
} from "recharts";
import { 
  Award, Target, FileText, AlertTriangle, CheckCircle2, 
  TrendingUp, Users, BookOpen, Settings, ClipboardList,
  Building2, Lightbulb, BarChart3, RefreshCw
} from "lucide-react";
import { toast } from "sonner";

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4'];

const categoryIcons: Record<number, React.ReactNode> = {
  1: <Users className="h-5 w-5" />,
  2: <Target className="h-5 w-5" />,
  3: <BookOpen className="h-5 w-5" />,
  4: <BarChart3 className="h-5 w-5" />,
  5: <Users className="h-5 w-5" />,
  6: <Settings className="h-5 w-5" />,
  7: <Award className="h-5 w-5" />,
};

export default function EdpexDashboard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: edpexStats, isLoading: statsLoading, refetch: refetchStats } = trpc.edpexDashboard.stats.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );
  const { data: edpexCategories } = trpc.edpexCategories.list.useQuery();
  
  const initCategories = trpc.edpexCategories.init.useMutation({
    onSuccess: () => {
      toast.success("เริ่มต้นข้อมูล EdPEx สำเร็จ");
      refetchStats();
    },
  });

  const calculateScores = trpc.edpexScoring.calculate.useMutation({
    onSuccess: (data) => {
      toast.success(`คำนวณคะแนนสำเร็จ: ${data?.totalScore?.toFixed(2) || 0} คะแนน (Band ${data?.bandLevel || '-'})`);
      refetchStats();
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

  const radarData = edpexStats?.categories?.map(cat => ({
    category: `หมวด ${cat.category.categoryNumber}`,
    score: parseFloat(cat.averageScore) || 0,
    fullMark: 100,
  })) || [];

  const pieData = edpexStats?.categories?.map(cat => ({
    name: cat.category.nameTh,
    value: cat.assessedCount,
  })) || [];

  const barData = edpexStats?.categories?.map(cat => ({
    name: `หมวด ${cat.category.categoryNumber}`,
    คะแนน: parseFloat(cat.averageScore) || 0,
    เป้าหมาย: 70,
  })) || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">EdPEx Dashboard</h1>
            <p className="text-gray-600">ภาพรวมผลการดำเนินงานตามเกณฑ์ EdPEx</p>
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
            {(!edpexCategories || edpexCategories.length === 0) && (
              <Button onClick={() => initCategories.mutate()} disabled={initCategories.isPending}>
                <RefreshCw className={`h-4 w-4 mr-2 ${initCategories.isPending ? 'animate-spin' : ''}`} />
                เริ่มต้นข้อมูล EdPEx
              </Button>
            )}
            {edpexCategories && edpexCategories.length > 0 && (
              <Button 
                variant="outline" 
                onClick={() => calculateScores.mutate({ fiscalYear: selectedYear })}
                disabled={calculateScores.isPending}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${calculateScores.isPending ? 'animate-spin' : ''}`} />
                คำนวณคะแนน
              </Button>
            )}
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium opacity-90">คะแนนรวม EdPEx</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {edpexStats?.totalScore?.totalScore || '0'} / 1,000
              </div>
              <p className="text-sm opacity-80 mt-1">
                Band Level: {edpexStats?.totalScore?.bandLevel || '-'}
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-green-500 to-green-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium opacity-90">ความคืบหน้าการประเมิน</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {edpexStats?.completionRate || 0}%
              </div>
              <p className="text-sm opacity-80 mt-1">
                {edpexStats?.assessedItems || 0} / {edpexStats?.totalItems || 0} หัวข้อ
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium opacity-90">Gap Analysis</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {edpexStats?.gapCount || 0}
              </div>
              <p className="text-sm opacity-80 mt-1">
                {edpexStats?.criticalGaps || 0} รายการวิกฤต
              </p>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-purple-500 to-purple-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium opacity-90">แผนปฏิบัติการ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">
                {edpexStats?.completedPlans || 0} / {edpexStats?.actionPlanCount || 0}
              </div>
              <p className="text-sm opacity-80 mt-1">
                แผนที่ดำเนินการเสร็จสิ้น
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Process Score vs Result Score */}
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5 text-blue-500" />
                คะแนนหมวดกระบวนการ (หมวด 1-6)
              </CardTitle>
              <CardDescription>550 คะแนนเต็ม</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-blue-600">
                    {edpexStats?.totalScore?.processScore || '0'}
                  </span>
                  <span className="text-gray-500">/ 550 คะแนน</span>
                </div>
                <Progress 
                  value={edpexStats?.totalScore?.processScore ? (parseFloat(edpexStats.totalScore.processScore) / 550) * 100 : 0} 
                  className="h-3"
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5 text-green-500" />
                คะแนนหมวดผลลัพธ์ (หมวด 7)
              </CardTitle>
              <CardDescription>450 คะแนนเต็ม</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-bold text-green-600">
                    {edpexStats?.totalScore?.resultScore || '0'}
                  </span>
                  <span className="text-gray-500">/ 450 คะแนน</span>
                </div>
                <Progress 
                  value={edpexStats?.totalScore?.resultScore ? (parseFloat(edpexStats.totalScore.resultScore) / 450) * 100 : 0} 
                  className="h-3"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts */}
        <div className="grid gap-4 md:grid-cols-2">
          {/* Radar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>คะแนนเฉลี่ยรายหมวด</CardTitle>
              <CardDescription>เปรียบเทียบคะแนนเฉลี่ยทั้ง 7 หมวด</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <RadarChart data={radarData}>
                    <PolarGrid />
                    <PolarAngleAxis dataKey="category" />
                    <PolarRadiusAxis angle={30} domain={[0, 100]} />
                    <Radar name="คะแนน" dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
                    <Legend />
                  </RadarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Bar Chart */}
          <Card>
            <CardHeader>
              <CardTitle>เปรียบเทียบคะแนนกับเป้าหมาย</CardTitle>
              <CardDescription>คะแนนเฉลี่ยเทียบกับเป้าหมาย 70%</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="คะแนน" fill="#3b82f6" />
                    <Bar dataKey="เป้าหมาย" fill="#e5e7eb" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Category Details */}
        <Card>
          <CardHeader>
            <CardTitle>รายละเอียดแต่ละหมวด</CardTitle>
            <CardDescription>สถานะการประเมินและคะแนนรายหมวด</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {edpexStats?.categories?.map((cat, index) => (
                <Link key={cat.category.id} href={`/edpex/category/${cat.category.id}`}>
                  <Card className="cursor-pointer hover:shadow-md transition-shadow border-l-4" style={{ borderLeftColor: COLORS[index % COLORS.length] }}>
                    <CardHeader className="pb-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {categoryIcons[cat.category.categoryNumber]}
                          <span className="font-medium">หมวด {cat.category.categoryNumber}</span>
                        </div>
                        <Badge variant={cat.category.categoryType === 'process' ? 'default' : 'secondary'}>
                          {cat.category.categoryType === 'process' ? 'กระบวนการ' : 'ผลลัพธ์'}
                        </Badge>
                      </div>
                      <CardTitle className="text-sm mt-1">{cat.category.nameTh}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-500">คะแนนเฉลี่ย</span>
                          <span className="font-medium">{cat.averageScore}%</span>
                        </div>
                        <Progress value={parseFloat(cat.averageScore)} className="h-2" />
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>ประเมินแล้ว {cat.assessedCount}/{cat.itemCount}</span>
                          <span>{cat.completionRate}%</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Link href="/edpex/profile">
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Building2 className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-medium">โครงร่างองค์กร</h3>
                  <p className="text-sm text-gray-500">P1, P2</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/edpex/self-assessment">
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="p-3 bg-green-100 rounded-lg">
                  <ClipboardList className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <h3 className="font-medium">ประเมินตนเอง</h3>
                  <p className="text-sm text-gray-500">ADLI / LeTCI</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/edpex/evidence">
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="p-3 bg-amber-100 rounded-lg">
                  <FileText className="h-6 w-6 text-amber-600" />
                </div>
                <div>
                  <h3 className="font-medium">หลักฐาน</h3>
                  <p className="text-sm text-gray-500">{edpexStats?.evidenceCount || 0} รายการ</p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href="/edpex/action-plans">
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="flex items-center gap-4 p-6">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <Lightbulb className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <h3 className="font-medium">แผนปฏิบัติการ</h3>
                  <p className="text-sm text-gray-500">OFI & Action Plans</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
