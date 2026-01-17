import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getLoginUrl } from "@/const";
import { BarChart3, FileSpreadsheet, Users, TrendingUp, Shield, Upload } from "lucide-react";
import { useLocation } from "wouter";
import { useEffect } from "react";

export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (isAuthenticated && !loading) {
      setLocation("/dashboard");
    }
  }, [isAuthenticated, loading, setLocation]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="animate-pulse text-primary">กำลังโหลด...</div>
      </div>
    );
  }

  const features = [
    {
      icon: BarChart3,
      title: "Dashboard ภาพรวม",
      description: "แสดงผลตัวชี้วัดทั้ง 3 ด้านพร้อมกราฟแนวโน้มตามปีงบประมาณ",
    },
    {
      icon: FileSpreadsheet,
      title: "จัดการตัวชี้วัด",
      description: "บันทึกและติดตามผลการดำเนินงานตามตัวชี้วัด กพร.",
    },
    {
      icon: TrendingUp,
      title: "รายงานและเปรียบเทียบ",
      description: "เปรียบเทียบผลงานกับเป้าหมาย คำนวณร้อยละความสำเร็จอัตโนมัติ",
    },
    {
      icon: Users,
      title: "จัดการผู้ใช้งาน",
      description: "ระบบสิทธิ์หลายระดับ Admin และ User ตามบทบาท",
    },
    {
      icon: Upload,
      title: "Import/Export ข้อมูล",
      description: "นำเข้าข้อมูลจาก Excel และส่งออกรายงานเป็น Excel/PDF",
    },
    {
      icon: Shield,
      title: "ความปลอดภัย",
      description: "ระบบยืนยันตัวตนและควบคุมการเข้าถึงข้อมูล",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-lg bg-primary flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="font-bold text-lg">ระบบตัวชี้วัด กพร.</h1>
              <p className="text-xs text-muted-foreground">คณะเภสัชศาสตร์</p>
            </div>
          </div>
          <Button asChild>
            <a href={getLoginUrl()}>เข้าสู่ระบบ</a>
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20 md:py-32">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-6">
              ระบบจัดการตัวชี้วัด
              <span className="text-primary block mt-2">การประเมินผลการปฏิบัติราชการ</span>
            </h1>
            <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
              ระบบครบวงจรสำหรับบันทึก ติดตาม และรายงานผลตัวชี้วัด กพร. 
              ครอบคลุมทั้ง 3 ด้าน: ผลิตบัณฑิต วิจัยและบริการวิชาการ และบริหารจัดการ
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button size="lg" asChild>
                <a href={getLoginUrl()}>
                  เริ่มต้นใช้งาน
                </a>
              </Button>
              <Button size="lg" variant="outline">
                ดูคู่มือการใช้งาน
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white/50">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">ความสามารถของระบบ</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              ออกแบบมาเพื่อรองรับการทำงานด้านการประเมินผลการปฏิบัติราชการอย่างครบถ้วน
            </p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <Card key={index} className="card-hover border-0 shadow-sm">
                <CardHeader>
                  <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                    <feature.icon className="h-6 w-6 text-primary" />
                  </div>
                  <CardTitle className="text-xl">{feature.title}</CardTitle>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Section */}
      <section className="py-20">
        <div className="container">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">ตัวชี้วัด 3 ด้านหลัก</h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              ครอบคลุมตัวชี้วัดตามกรอบการประเมินผลการปฏิบัติราชการ
            </p>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <Card className="bg-gradient-to-br from-blue-500 to-blue-600 text-white border-0">
              <CardHeader>
                <CardTitle className="text-2xl">ผลิตบัณฑิต</CardTitle>
                <CardDescription className="text-blue-100">
                  Graduate Production
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-blue-50">
                  <li>• หลักสูตร</li>
                  <li>• บัณฑิต</li>
                  <li>• นิสิต</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
              <CardHeader>
                <CardTitle className="text-2xl">วิจัยและบริการวิชาการ</CardTitle>
                <CardDescription className="text-emerald-100">
                  Research & Academic Services
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-emerald-50">
                  <li>• ผลงานวิจัย</li>
                  <li>• ทุนวิจัย</li>
                  <li>• บริการวิชาการ</li>
                  <li>• ความร่วมมือนานาชาติ</li>
                </ul>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-0">
              <CardHeader>
                <CardTitle className="text-2xl">บริหารจัดการ</CardTitle>
                <CardDescription className="text-amber-100">
                  Administration
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-amber-50">
                  <li>• บุคลากร</li>
                  <li>• ตำแหน่งทางวิชาการ</li>
                  <li>• ความพึงพอใจ</li>
                  <li>• นวัตกรรมการทำงาน</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 bg-white/50">
        <div className="container">
          <div className="flex flex-col md:flex-row justify-between items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded bg-primary flex items-center justify-center">
                <BarChart3 className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-semibold">ระบบตัวชี้วัด กพร.</span>
            </div>
            <p className="text-sm text-muted-foreground">
              © 2568 คณะเภสัชศาสตร์ มหาวิทยาลัยมหาสารคาม
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
