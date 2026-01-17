import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { BarChart3, TrendingUp, CheckCircle2, XCircle, Clock, GraduationCap, FlaskConical, Building2 } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend, PieChart, Pie, Cell } from "recharts";

const COLORS = ['#22c55e', '#ef4444', '#f59e0b'];

export default function Dashboard() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedYear, setSelectedYear] = useState<string>("all");

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: stats, isLoading: statsLoading } = trpc.dashboard.stats.useQuery(
    selectedYear !== "all" ? { fiscalYear: parseInt(selectedYear) } : undefined
  );
  const { data: trendData } = trpc.dashboard.trend.useQuery();

  // Initialize data on first load
  const initCategories = trpc.categories.init.useMutation();
  const initYears = trpc.fiscalYears.init.useMutation();

  useEffect(() => {
    if (isAuthenticated && !authLoading) {
      initCategories.mutate();
      initYears.mutate();
    }
  }, [isAuthenticated, authLoading]);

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

  const categoryIcons: Record<string, React.ElementType> = {
    graduate: GraduationCap,
    research: FlaskConical,
    admin: Building2,
  };

  const categoryColors: Record<string, string> = {
    graduate: "from-blue-500 to-blue-600",
    research: "from-emerald-500 to-emerald-600",
    admin: "from-amber-500 to-amber-600",
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold">Dashboard ภาพรวม</h1>
            <p className="text-muted-foreground">สรุปผลการดำเนินงานตามตัวชี้วัด กพร.</p>
          </div>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="เลือกปีงบประมาณ" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">ทุกปีงบประมาณ</SelectItem>
              {fiscalYears?.map((fy) => (
                <SelectItem key={fy.id} value={fy.year.toString()}>
                  ปีงบประมาณ {fy.year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="stat-card">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <BarChart3 className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="stat-value">{stats?.totalIndicators || 0}</p>
                <p className="stat-label">ตัวชี้วัดทั้งหมด</p>
              </div>
            </div>
          </Card>
          <Card className="stat-card">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-green-100 flex items-center justify-center">
                <CheckCircle2 className="h-6 w-6 text-green-600" />
              </div>
              <div>
                <p className="stat-value text-green-600">{stats?.totalAchieved || 0}</p>
                <p className="stat-label">บรรลุเป้าหมาย</p>
              </div>
            </div>
          </Card>
          <Card className="stat-card">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-red-100 flex items-center justify-center">
                <XCircle className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="stat-value text-red-600">{stats?.totalNotAchieved || 0}</p>
                <p className="stat-label">ไม่บรรลุเป้าหมาย</p>
              </div>
            </div>
          </Card>
          <Card className="stat-card">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="stat-value text-blue-600">{stats?.overallRate || 0}%</p>
                <p className="stat-label">อัตราความสำเร็จ</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {stats?.categories?.map((cat) => {
            const Icon = categoryIcons[cat.category.code] || BarChart3;
            const colorClass = categoryColors[cat.category.code] || "from-gray-500 to-gray-600";
            
            return (
              <Card key={cat.category.id} className={`bg-gradient-to-br ${colorClass} text-white border-0 card-hover`}>
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <Icon className="h-8 w-8 opacity-80" />
                    <span className="text-3xl font-bold">{cat.achievementRate}%</span>
                  </div>
                  <CardTitle className="text-xl">{cat.category.nameTh}</CardTitle>
                  <CardDescription className="text-white/70">
                    {cat.category.nameEn}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>ตัวชี้วัดทั้งหมด</span>
                      <span className="font-semibold">{cat.totalIndicators}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>บรรลุเป้าหมาย</span>
                      <span className="font-semibold text-green-200">{cat.achieved}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>ไม่บรรลุเป้าหมาย</span>
                      <span className="font-semibold text-red-200">{cat.notAchieved}</span>
                    </div>
                    <div className="progress-bar bg-white/20 mt-3">
                      <div 
                        className="progress-fill bg-white/80" 
                        style={{ width: `${cat.achievementRate}%` }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Trend Chart */}
          <Card>
            <CardHeader>
              <CardTitle>แนวโน้มผลการดำเนินงานตามปีงบประมาณ</CardTitle>
              <CardDescription>อัตราความสำเร็จรายปี</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis domain={[0, 100]} />
                    <Tooltip 
                      formatter={(value: number) => [`${value}%`, 'อัตราความสำเร็จ']}
                      labelFormatter={(label) => `ปีงบประมาณ ${label}`}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="achievementRate" 
                      stroke="#3b82f6" 
                      strokeWidth={2}
                      dot={{ fill: '#3b82f6' }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Status Distribution */}
          <Card>
            <CardHeader>
              <CardTitle>สถานะการบรรลุเป้าหมาย</CardTitle>
              <CardDescription>จำนวนตัวชี้วัดตามสถานะ</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-[300px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={trendData || []}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="year" />
                    <YAxis />
                    <Tooltip labelFormatter={(label) => `ปีงบประมาณ ${label}`} />
                    <Legend />
                    <Bar dataKey="achieved" name="บรรลุ" fill="#22c55e" />
                    <Bar dataKey="notAchieved" name="ไม่บรรลุ" fill="#ef4444" />
                    <Bar dataKey="pending" name="รอดำเนินการ" fill="#f59e0b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Links */}
        <Card>
          <CardHeader>
            <CardTitle>เมนูลัด</CardTitle>
            <CardDescription>เข้าถึงฟังก์ชันหลักได้อย่างรวดเร็ว</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button 
                onClick={() => setLocation("/graduate")}
                className="p-4 rounded-lg border hover:bg-muted/50 transition-colors text-left"
              >
                <GraduationCap className="h-6 w-6 text-blue-600 mb-2" />
                <p className="font-medium">ผลิตบัณฑิต</p>
                <p className="text-sm text-muted-foreground">จัดการตัวชี้วัด</p>
              </button>
              <button 
                onClick={() => setLocation("/research")}
                className="p-4 rounded-lg border hover:bg-muted/50 transition-colors text-left"
              >
                <FlaskConical className="h-6 w-6 text-emerald-600 mb-2" />
                <p className="font-medium">วิจัยและบริการวิชาการ</p>
                <p className="text-sm text-muted-foreground">จัดการตัวชี้วัด</p>
              </button>
              <button 
                onClick={() => setLocation("/admin-indicators")}
                className="p-4 rounded-lg border hover:bg-muted/50 transition-colors text-left"
              >
                <Building2 className="h-6 w-6 text-amber-600 mb-2" />
                <p className="font-medium">บริหารจัดการ</p>
                <p className="text-sm text-muted-foreground">จัดการตัวชี้วัด</p>
              </button>
              <button 
                onClick={() => setLocation("/reports")}
                className="p-4 rounded-lg border hover:bg-muted/50 transition-colors text-left"
              >
                <BarChart3 className="h-6 w-6 text-purple-600 mb-2" />
                <p className="font-medium">รายงาน</p>
                <p className="text-sm text-muted-foreground">ดูรายงานสรุป</p>
              </button>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
