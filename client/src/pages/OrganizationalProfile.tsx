import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { DashboardLayoutSkeleton } from "@/components/DashboardLayoutSkeleton";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { Building2, Save, RefreshCw, FileText, Users, Target, Settings } from "lucide-react";

interface ProfileSection {
  subsection: string;
  title: string;
  content: string;
}

export default function OrganizationalProfile() {
  const { user, loading: authLoading } = useAuth();
  const [selectedYear, setSelectedYear] = useState<number>(2568);
  const [editedSections, setEditedSections] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState("P1");

  const { data: fiscalYears } = trpc.fiscalYears.list.useQuery();
  const { data: profileData, isLoading, refetch } = trpc.organizationalProfile.get.useQuery(
    { fiscalYear: selectedYear },
    { enabled: !!selectedYear }
  );

  const initProfile = trpc.organizationalProfile.init.useMutation({
    onSuccess: () => {
      toast.success("เริ่มต้นข้อมูลโครงร่างองค์กรสำเร็จ");
      refetch();
    },
  });

  const upsertProfile = trpc.organizationalProfile.upsert.useMutation({
    onSuccess: () => {
      toast.success("บันทึกข้อมูลสำเร็จ");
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
    if (profileData) {
      const sections: Record<string, string> = {};
      profileData.forEach((p) => {
        sections[p.subsection] = p.content || "";
      });
      setEditedSections(sections);
    }
  }, [profileData]);

  if (authLoading) {
    return <DashboardLayoutSkeleton />;
  }

  const handleSave = async (subsection: string, title: string) => {
    const section = subsection.startsWith("P1") ? "P1" : "P2";
    await upsertProfile.mutateAsync({
      fiscalYear: selectedYear,
      section: section as "P1" | "P2",
      subsection,
      title,
      content: editedSections[subsection] || "",
    });
  };

  const handleSaveAll = async () => {
    if (!profileData) return;
    
    for (const profile of profileData) {
      const section = profile.subsection.startsWith("P1") ? "P1" : "P2";
      await upsertProfile.mutateAsync({
        fiscalYear: selectedYear,
        section: section as "P1" | "P2",
        subsection: profile.subsection,
        title: profile.title,
        content: editedSections[profile.subsection] || "",
      });
    }
    toast.success("บันทึกข้อมูลทั้งหมดสำเร็จ");
  };

  const p1Sections = profileData?.filter(p => p.section === "P1") || [];
  const p2Sections = profileData?.filter(p => p.section === "P2") || [];

  const getSubsectionIcon = (subsection: string) => {
    if (subsection.includes("ก(1)") || subsection.includes("ก(2)")) return <FileText className="h-4 w-4" />;
    if (subsection.includes("ก(3)") || subsection.includes("ข(2)")) return <Users className="h-4 w-4" />;
    if (subsection.includes("ก(4)") || subsection.includes("ก(5)")) return <Settings className="h-4 w-4" />;
    return <Target className="h-4 w-4" />;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Building2 className="h-7 w-7 text-blue-600" />
              โครงร่างองค์กร (Organizational Profile)
            </h1>
            <p className="text-gray-600">บันทึกข้อมูลคุณลักษณะและความท้าทายขององค์กร</p>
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
            {(!profileData || profileData.length === 0) && (
              <Button onClick={() => initProfile.mutate({ fiscalYear: selectedYear })} disabled={initProfile.isPending}>
                <RefreshCw className={`h-4 w-4 mr-2 ${initProfile.isPending ? 'animate-spin' : ''}`} />
                เริ่มต้นข้อมูล
              </Button>
            )}
            {profileData && profileData.length > 0 && (
              <Button onClick={handleSaveAll} disabled={upsertProfile.isPending}>
                <Save className="h-4 w-4 mr-2" />
                บันทึกทั้งหมด
              </Button>
            )}
          </div>
        </div>

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
          </div>
        ) : profileData && profileData.length > 0 ? (
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="P1" className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                P1: คุณลักษณะสำคัญขององค์กร
              </TabsTrigger>
              <TabsTrigger value="P2" className="flex items-center gap-2">
                <Target className="h-4 w-4" />
                P2: ความท้าทายขององค์กร
              </TabsTrigger>
            </TabsList>

            <TabsContent value="P1" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>P1: คุณลักษณะสำคัญขององค์กร</CardTitle>
                  <CardDescription>
                    อธิบายสภาพแวดล้อมการดำเนินงาน ความสัมพันธ์กับผู้มีส่วนได้ส่วนเสีย และความท้าทายเชิงกลยุทธ์
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {p1Sections.map((section) => (
                    <div key={section.subsection} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getSubsectionIcon(section.subsection)}
                          <label className="font-medium text-gray-700">
                            {section.subsection}: {section.title}
                          </label>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleSave(section.subsection, section.title)}
                          disabled={upsertProfile.isPending}
                        >
                          <Save className="h-3 w-3 mr-1" />
                          บันทึก
                        </Button>
                      </div>
                      <Textarea
                        value={editedSections[section.subsection] || ""}
                        onChange={(e) => setEditedSections(prev => ({
                          ...prev,
                          [section.subsection]: e.target.value
                        }))}
                        placeholder={`กรอกข้อมูล ${section.title}...`}
                        rows={4}
                        className="resize-y"
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="P2" className="space-y-4 mt-4">
              <Card>
                <CardHeader>
                  <CardTitle>P2: ความท้าทายขององค์กร</CardTitle>
                  <CardDescription>
                    อธิบายสภาพแวดล้อมด้านการแข่งขัน ความท้าทายเชิงกลยุทธ์ และระบบการปรับปรุงผลการดำเนินการ
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {p2Sections.map((section) => (
                    <div key={section.subsection} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          {getSubsectionIcon(section.subsection)}
                          <label className="font-medium text-gray-700">
                            {section.subsection}: {section.title}
                          </label>
                        </div>
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleSave(section.subsection, section.title)}
                          disabled={upsertProfile.isPending}
                        >
                          <Save className="h-3 w-3 mr-1" />
                          บันทึก
                        </Button>
                      </div>
                      <Textarea
                        value={editedSections[section.subsection] || ""}
                        onChange={(e) => setEditedSections(prev => ({
                          ...prev,
                          [section.subsection]: e.target.value
                        }))}
                        placeholder={`กรอกข้อมูล ${section.title}...`}
                        rows={4}
                        className="resize-y"
                      />
                    </div>
                  ))}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building2 className="h-16 w-16 text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">ยังไม่มีข้อมูลโครงร่างองค์กร</h3>
              <p className="text-gray-500 mb-4">กดปุ่ม "เริ่มต้นข้อมูล" เพื่อสร้างโครงสร้างข้อมูลเริ่มต้น</p>
              <Button onClick={() => initProfile.mutate({ fiscalYear: selectedYear })} disabled={initProfile.isPending}>
                <RefreshCw className={`h-4 w-4 mr-2 ${initProfile.isPending ? 'animate-spin' : ''}`} />
                เริ่มต้นข้อมูล
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Guide */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">คำแนะนำการกรอกข้อมูล</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <h4 className="font-medium text-blue-600 mb-2">P1: คุณลักษณะสำคัญขององค์กร</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>P1ก: สภาพแวดล้อมขององค์กร (ผลิตภัณฑ์, วิสัยทัศน์, บุคลากร, สินทรัพย์, กฎระเบียบ)</li>
                  <li>P1ข: ความสัมพันธ์ระดับองค์กร (โครงสร้าง, ลูกค้า, ผู้ส่งมอบ)</li>
                </ul>
              </div>
              <div>
                <h4 className="font-medium text-green-600 mb-2">P2: ความท้าทายขององค์กร</h4>
                <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                  <li>P2ก: สภาพแวดล้อมด้านการแข่งขัน บริบทเชิงกลยุทธ์ ระบบการปรับปรุง</li>
                  <li>P2ข: ความท้าทายและความได้เปรียบเชิงกลยุทธ์</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
