import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { FileSpreadsheet, FileText, Download, BarChart3, CheckCircle2, XCircle, TrendingUp, Printer } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, PieChart, Pie, Cell } from "recharts";

const COLORS = ['#22c55e', '#ef4444', '#f59e0b', '#6b7280'];

export default function Reports() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const [selectedYear, setSelectedYear] = useState<string>("2567");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: categories } = trpc.categories.list.useQuery();
  const { data: stats } = trpc.dashboard.stats.useQuery(
    selectedYear !== "all" ? { fiscalYear: parseInt(selectedYear) } : undefined
  );
  const { data: trendData } = trpc.dashboard.trend.useQuery(
    selectedCategory !== "all" ? { categoryId: parseInt(selectedCategory) } : undefined
  );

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

  const handleExportExcel = () => {
    toast.info("กำลังเตรียมไฟล์ Excel...", { description: "ฟีเจอร์นี้กำลังพัฒนา" });
  };

  const handleExportPDF = () => {
    toast.info("กำลังเตรียมไฟล์ PDF...", { description: "ฟีเจอร์นี้กำลังพัฒนา" });
  };

  const handlePrint = () => {
    window.print();
  };

  // Prepare pie chart data
  const pieData = [
    { name: 'บรรลุเป้าหมาย', value: stats?.totalAchieved || 0, color: '#22c55e' },
    { name: 'ไม่บรรลุเป้าหมาย', value: stats?.totalNotAchieved || 0, color: '#ef4444' },
    { name: 'รอดำเนินการ', value: (stats?.totalIndicators || 0) - (stats?.totalAchieved || 0) - (stats?.totalNotAchieved || 0), color: '#f59e0b' },
  ].filter(d => d.value > 0);

  // Category comparison data
  const categoryComparisonData = stats?.categories?.map(cat => ({
    name: cat.category.nameTh,
    บรรลุ: cat.achieved,
    ไม่บรรลุ: cat.notAchieved,
    รอดำเนินการ: cat.pending,
    อัตราสำเร็จ: cat.achievementRate,
  })) || [];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-lg bg-purple-100 flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-purple-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">รายงานและเปรียบเทียบ</h1>
              <p className="text-muted-foreground">Reports & Comparison</p>
            </div>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Select value={selectedYear} onValueChange={setSelectedYear}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="ปีงบประมาณ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">ทุกปี</SelectItem>
                {fiscalYears?.map((fy) => (
                  <SelectItem key={fy.id} value={fy.year.toString()}>
                    ปี {fy.year}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={handleExportExcel}>
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Excel
            </Button>
            <Button variant="outline" onClick={handleExportPDF}>
              <FileText className="h-4 w-4 mr-2" />
              PDF
            </Button>
            <Button variant="outline" onClick={handlePrint}>
              <Printer className="h-4 w-4 mr-2" />
              พิมพ์
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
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

        <Tabs defaultValue="comparison" className="space-y-4">
          <TabsList>
            <TabsTrigger value="comparison">เปรียบเทียบตามด้าน</TabsTrigger>
            <TabsTrigger value="trend">แนวโน้มรายปี</TabsTrigger>
            <TabsTrigger value="detail">รายละเอียด</TabsTrigger>
          </TabsList>

          {/* Comparison Tab */}
          <TabsContent value="comparison" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Bar Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>เปรียบเทียบผลการดำเนินงานตามด้าน</CardTitle>
                  <CardDescription>จำนวนตัวชี้วัดตามสถานะในแต่ละด้าน</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={categoryComparisonData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis type="number" />
                        <YAxis dataKey="name" type="category" width={120} />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="บรรลุ" fill="#22c55e" />
                        <Bar dataKey="ไม่บรรลุ" fill="#ef4444" />
                        <Bar dataKey="รอดำเนินการ" fill="#f59e0b" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              {/* Pie Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>สัดส่วนการบรรลุเป้าหมาย</CardTitle>
                  <CardDescription>ภาพรวมทุกด้าน ปีงบประมาณ {selectedYear === "all" ? "ทั้งหมด" : selectedYear}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={120}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {pieData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Category Summary Table */}
            <Card>
              <CardHeader>
                <CardTitle>สรุปผลตามด้าน</CardTitle>
              </CardHeader>
              <CardContent>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ด้าน</th>
                      <th className="text-center">ตัวชี้วัดทั้งหมด</th>
                      <th className="text-center">บรรลุ</th>
                      <th className="text-center">ไม่บรรลุ</th>
                      <th className="text-center">รอดำเนินการ</th>
                      <th className="text-center">อัตราสำเร็จ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats?.categories?.map((cat) => (
                      <tr key={cat.category.id}>
                        <td className="font-medium">{cat.category.nameTh}</td>
                        <td className="text-center">{cat.totalIndicators}</td>
                        <td className="text-center text-green-600 font-medium">{cat.achieved}</td>
                        <td className="text-center text-red-600 font-medium">{cat.notAchieved}</td>
                        <td className="text-center text-amber-600">{cat.pending}</td>
                        <td className="text-center">
                          <div className="flex items-center justify-center gap-2">
                            <div className="w-16 h-2 bg-muted rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-primary rounded-full" 
                                style={{ width: `${cat.achievementRate}%` }}
                              />
                            </div>
                            <span className="font-medium">{cat.achievementRate}%</span>
                          </div>
                        </td>
                      </tr>
                    ))}
                    <tr className="bg-muted/50 font-semibold">
                      <td>รวมทั้งหมด</td>
                      <td className="text-center">{stats?.totalIndicators || 0}</td>
                      <td className="text-center text-green-600">{stats?.totalAchieved || 0}</td>
                      <td className="text-center text-red-600">{stats?.totalNotAchieved || 0}</td>
                      <td className="text-center text-amber-600">
                        {(stats?.totalIndicators || 0) - (stats?.totalAchieved || 0) - (stats?.totalNotAchieved || 0)}
                      </td>
                      <td className="text-center">{stats?.overallRate || 0}%</td>
                    </tr>
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trend Tab */}
          <TabsContent value="trend" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle>แนวโน้มผลการดำเนินงานรายปี</CardTitle>
                    <CardDescription>อัตราความสำเร็จตามปีงบประมาณ</CardDescription>
                  </div>
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="เลือกด้าน" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">ทุกด้าน</SelectItem>
                      {categories?.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id.toString()}>
                          {cat.nameTh}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <div className="h-[400px]">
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

            {/* Trend Table */}
            <Card>
              <CardHeader>
                <CardTitle>ข้อมูลรายปี</CardTitle>
              </CardHeader>
              <CardContent>
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>ปีงบประมาณ</th>
                      <th className="text-center">บรรลุ</th>
                      <th className="text-center">ไม่บรรลุ</th>
                      <th className="text-center">รอดำเนินการ</th>
                      <th className="text-center">อัตราสำเร็จ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {trendData?.map((row) => (
                      <tr key={row.year}>
                        <td className="font-medium">{row.year}</td>
                        <td className="text-center text-green-600">{row.achieved}</td>
                        <td className="text-center text-red-600">{row.notAchieved}</td>
                        <td className="text-center text-amber-600">{row.pending}</td>
                        <td className="text-center font-medium">{row.achievementRate}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Detail Tab */}
          <TabsContent value="detail" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>รายละเอียดตัวชี้วัดที่ไม่บรรลุเป้าหมาย</CardTitle>
                <CardDescription>รายการตัวชี้วัดที่ต้องปรับปรุง</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8 text-muted-foreground">
                  เลือกปีงบประมาณเพื่อดูรายละเอียด
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
