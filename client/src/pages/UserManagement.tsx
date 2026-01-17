import { useAuth } from "@/_core/hooks/useAuth";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { trpc } from "@/lib/trpc";
import { Users, Shield, UserCog, Clock } from "lucide-react";
import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { toast } from "sonner";

export default function UserManagement() {
  const { user, loading: authLoading, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const { data: users, refetch: refetchUsers } = trpc.users.list.useQuery(undefined, {
    enabled: user?.role === "admin",
  });

  const updateRole = trpc.users.updateRole.useMutation({
    onSuccess: () => {
      toast.success("อัปเดตสิทธิ์สำเร็จ");
      refetchUsers();
    },
    onError: (error) => toast.error(error.message),
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      setLocation("/");
    }
  }, [authLoading, isAuthenticated, setLocation]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && user?.role !== "admin") {
      toast.error("คุณไม่มีสิทธิ์เข้าถึงหน้านี้");
      setLocation("/dashboard");
    }
  }, [authLoading, isAuthenticated, user, setLocation]);

  if (authLoading || !isAuthenticated || user?.role !== "admin") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary">กำลังโหลด...</div>
      </div>
    );
  }

  const handleRoleChange = (userId: number, newRole: "user" | "admin") => {
    if (userId === user?.id) {
      toast.error("ไม่สามารถเปลี่ยนสิทธิ์ของตัวเองได้");
      return;
    }
    updateRole.mutate({ userId, role: newRole });
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getInitials = (name?: string | null) => {
    if (!name) return "?";
    return name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-lg bg-indigo-100 flex items-center justify-center">
              <Users className="h-6 w-6 text-indigo-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">จัดการผู้ใช้งาน</h1>
              <p className="text-muted-foreground">User Management</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="stat-card">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">
                <Users className="h-6 w-6 text-primary" />
              </div>
              <div>
                <p className="stat-value">{users?.length || 0}</p>
                <p className="stat-label">ผู้ใช้ทั้งหมด</p>
              </div>
            </div>
          </Card>
          <Card className="stat-card">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-red-100 flex items-center justify-center">
                <Shield className="h-6 w-6 text-red-600" />
              </div>
              <div>
                <p className="stat-value text-red-600">
                  {users?.filter(u => u.role === "admin").length || 0}
                </p>
                <p className="stat-label">ผู้ดูแลระบบ</p>
              </div>
            </div>
          </Card>
          <Card className="stat-card">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center">
                <UserCog className="h-6 w-6 text-blue-600" />
              </div>
              <div>
                <p className="stat-value text-blue-600">
                  {users?.filter(u => u.role === "user").length || 0}
                </p>
                <p className="stat-label">ผู้ใช้ทั่วไป</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Users Table */}
        <Card>
          <CardHeader>
            <CardTitle>รายชื่อผู้ใช้งาน</CardTitle>
            <CardDescription>จัดการสิทธิ์การเข้าถึงของผู้ใช้ในระบบ</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ผู้ใช้</th>
                    <th>อีเมล</th>
                    <th>วิธีการเข้าสู่ระบบ</th>
                    <th>สิทธิ์</th>
                    <th>เข้าสู่ระบบล่าสุด</th>
                    <th>สมัครเมื่อ</th>
                    <th className="w-32">จัดการ</th>
                  </tr>
                </thead>
                <tbody>
                  {users?.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-muted-foreground">
                        ยังไม่มีผู้ใช้ในระบบ
                      </td>
                    </tr>
                  ) : (
                    users?.map((u) => (
                      <tr key={u.id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <Avatar className="h-8 w-8">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs">
                                {getInitials(u.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium">{u.name || "ไม่ระบุชื่อ"}</p>
                              <p className="text-xs text-muted-foreground">ID: {u.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="text-sm">{u.email || "-"}</td>
                        <td className="text-sm">{u.loginMethod || "-"}</td>
                        <td>
                          {u.role === "admin" ? (
                            <Badge variant="destructive" className="gap-1">
                              <Shield className="h-3 w-3" />
                              Admin
                            </Badge>
                          ) : (
                            <Badge variant="secondary" className="gap-1">
                              <UserCog className="h-3 w-3" />
                              User
                            </Badge>
                          )}
                        </td>
                        <td className="text-sm">
                          <div className="flex items-center gap-1 text-muted-foreground">
                            <Clock className="h-3 w-3" />
                            {formatDate(u.lastSignedIn)}
                          </div>
                        </td>
                        <td className="text-sm text-muted-foreground">
                          {formatDate(u.createdAt)}
                        </td>
                        <td>
                          <Select
                            value={u.role}
                            onValueChange={(value) => handleRoleChange(u.id, value as "user" | "admin")}
                            disabled={u.id === user?.id}
                          >
                            <SelectTrigger className="h-8 w-28">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Role Description */}
        <Card>
          <CardHeader>
            <CardTitle>คำอธิบายสิทธิ์</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="p-4 rounded-lg border bg-red-50 border-red-200">
                <div className="flex items-center gap-2 mb-2">
                  <Shield className="h-5 w-5 text-red-600" />
                  <h3 className="font-semibold text-red-800">Admin (ผู้ดูแลระบบ)</h3>
                </div>
                <ul className="text-sm text-red-700 space-y-1">
                  <li>• จัดการผู้ใช้งานและสิทธิ์การเข้าถึง</li>
                  <li>• เพิ่ม แก้ไข ลบตัวชี้วัดทั้งหมด</li>
                  <li>• Import/Export ข้อมูล</li>
                  <li>• ดูรายงานและสถิติทั้งหมด</li>
                </ul>
              </div>
              <div className="p-4 rounded-lg border bg-blue-50 border-blue-200">
                <div className="flex items-center gap-2 mb-2">
                  <UserCog className="h-5 w-5 text-blue-600" />
                  <h3 className="font-semibold text-blue-800">User (ผู้ใช้ทั่วไป)</h3>
                </div>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• ดูข้อมูลตัวชี้วัดทั้งหมด</li>
                  <li>• บันทึกค่าผลการดำเนินงาน</li>
                  <li>• ดูรายงานและสถิติ</li>
                  <li>• ไม่สามารถจัดการผู้ใช้หรือลบข้อมูลได้</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
