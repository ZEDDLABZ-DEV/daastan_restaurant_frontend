import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { authApi } from "../../lib/api/user";
import { toast } from "sonner";
import { RolePermissionManager } from "../../components/admin/RolePermissionManager";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Badge } from "../../components/ui/badge";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { 
  Loader2, 
  UserCog, 
  Search, 
  Filter, 
  Users, 
  Shield, 
  ChefHat, 
  ShoppingCart,
  RefreshCw,
  AlertCircle,
  Grid3X3,
  List,
  Table as TableIcon,
  Edit,
  Trash2,
  UserPlus,
  Fingerprint,
  Clock,
  ShieldAlert,
  Smartphone,
  FileText,
  Check
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import { Checkbox } from "../../components/ui/checkbox";
import { Label } from "../../components/ui/label";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { format, parseISO } from "date-fns";

interface User {
  id: number;
  name: string;
  phone: string;
  email?: string;
  role: number | null;
  roleName: string;
  permissions: string[];
  maxDiscount: number;
  fingerprintId?: string;
  fingerprintData?: string;
  acceptedRules: boolean;
  createdAt?: string;
  updatedAt?: string;
}

interface AttendanceLog {
  id: number;
  userId: number;
  startTime: string;
  endTime: string | null;
  isActive: boolean;
  user: {
    name: string;
    phone: string;
    permissions: string[];
  };
}

const roleConfig = {
  admin: { 
    label: "Admin", 
    color: "bg-red-100 text-red-800 border-red-200", 
    icon: Shield,
    description: "Full system access and control"
  },
  chef: { 
    label: "Chef", 
    color: "bg-orange-100 text-orange-800 border-orange-200", 
    icon: ChefHat,
    description: "Kitchen management and order processing"
  },
  waiter: { 
    label: "Waiter", 
    color: "bg-blue-100 text-blue-800 border-blue-200", 
    icon: Users,
    description: "Table service and order management"
  },
  "pos-admin": { 
    label: "POS Admin", 
    color: "bg-purple-100 text-purple-800 border-purple-200", 
    icon: ShoppingCart,
    description: "Legacy POS admin role"
  },
  "pos-cashier": { 
    label: "POS Cashier", 
    color: "bg-green-100 text-green-800 border-green-200", 
    icon: ShoppingCart,
    description: "Basic POS cashier role"
  },
  "pos-supervisor": { 
    label: "POS Supervisor", 
    color: "bg-yellow-100 text-yellow-800 border-yellow-200", 
    icon: ShoppingCart,
    description: "POS supervisor role"
  },
  "pos-manager": { 
    label: "POS Manager", 
    color: "bg-indigo-100 text-indigo-800 border-indigo-200", 
    icon: ShoppingCart,
    description: "POS manager role"
  }
};

const SYSTEM_PERMISSIONS = [
  { key: "ORDER_CREATE", label: "Create Orders" },
  { key: "KITCHEN_ACCESS", label: "Access Kitchen KOT" },
  { key: "WAITER_ACCESS", label: "Access Waiter Terminal" },
  { key: "POS_ACCESS", label: "Access Cashier POS" },
  { key: "POS_DISCOUNT_APPLY", label: "Apply Custom Discounts" },
  { key: "BANQUET_HALL_MANAGE", label: "Banquet Hall Setup" },
  { key: "BANQUET_BOOKING_MANAGE", label: "Confirm Banquet Bookings" },
  { key: "ROOM_BOOKING_MANAGE", label: "Hotel Room Booking" },
  { key: "REPORTS_ACCESS", label: "Access Sales & Audit Logs" },
  { key: "SETTINGS_ACCESS", label: "Access System Settings" }
];

export default function UserManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [attendanceLogs, setAttendanceLogs] = useState<AttendanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  
  // Tabs & Views state
  const [activeTab, setActiveTab] = useState<"staff" | "attendance">("staff");
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [showRolePermissions, setShowRolePermissions] = useState(false);
  
  // Custom dialog parameters state
  const [formName, setFormName] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formPassword, setFormPassword] = useState("");
  const [formRole, setFormRole] = useState("");
  const [formPermissions, setFormPermissions] = useState<string[]>([]);
  const [formMaxDiscount, setFormMaxDiscount] = useState("0");
  const [formFingerprintId, setFormFingerprintId] = useState("");
  
  // Control toggles
  const [isFingerprintOnly, setIsFingerprintOnly] = useState(false);
  const [hasSystemAccess, setHasSystemAccess] = useState(true);
  const [acceptDeclaration, setAcceptDeclaration] = useState(false);

  // Biometric Attendance Scanner simulation state
  const [biometricScanning, setBiometricScanning] = useState(false);
  const [scanningEmployeeId, setScanningEmployeeId] = useState("");
  const [scanningStatusText, setScanningStatusText] = useState("Scan ID pending...");

  const [updating, setUpdating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const searchQuery = searchParams.get("search") || "";
  const roleFilter = searchParams.get("role") || "all";
  const viewMode = (searchParams.get("view") as "grid" | "list" | "table") || "grid";

  useEffect(() => {
    fetchUsers();
    fetchAttendanceLogs();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await authApi.getAllUsers();
      // Ensure properties are defaulted correctly
      const parsedUsers = response.map((u: any) => ({
        ...u,
        permissions: u.permissions || [],
        maxDiscount: parseFloat(u.maxDiscount || "0"),
        acceptedRules: u.acceptedRules || false
      }));
      setUsers(parsedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load staff list");
    } finally {
      setLoading(false);
    }
  };

  const fetchAttendanceLogs = async () => {
    try {
      const logs = await authApi.getAttendanceLogs();
      setAttendanceLogs(logs);
    } catch (error) {
      console.error("Error fetching attendance logs:", error);
    }
  };

  const resetFormState = () => {
    setFormName("");
    setFormPhone("");
    setFormPassword("");
    setFormRole("");
    setFormPermissions([]);
    setFormMaxDiscount("0");
    setFormFingerprintId("");
    setIsFingerprintOnly(false);
    setHasSystemAccess(true);
    setAcceptDeclaration(false);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formPhone) {
      toast.error("Name and Phone number are required fields!");
      return;
    }
    if (!isFingerprintOnly && !formPassword) {
      toast.error("Password is required for standard web access accounts!");
      return;
    }

    try {
      setAdding(true);
      const payload = {
        name: formName,
        phone: formPhone,
        password: isFingerprintOnly ? null : formPassword,
        role: hasSystemAccess ? formRole : null,
        permissions: hasSystemAccess ? formPermissions : [],
        maxDiscount: hasSystemAccess ? parseFloat(formMaxDiscount) : 0,
        fingerprintId: formFingerprintId || null,
        acceptedRules: acceptDeclaration
      };

      await authApi.createStaff(payload);
      toast.success("New staff member successfully created!");
      
      // Dispatch compliance acceptance SMS if selected
      if (acceptDeclaration) {
        try {
          await authApi.sendSMS(formPhone, "Official Property Rules & Compliance Agreement signed dynamically under regulatory audits.");
          toast.success(`Compliance notification SMS successfully dispatched to ${formPhone}`);
        } catch (smsErr) {
          console.error("SMS failed to dispatch", smsErr);
        }
      }

      setAddDialogOpen(false);
      resetFormState();
      fetchUsers();
    } catch (error: any) {
      console.error("Error creating staff:", error);
      toast.error(error.response?.data?.message || "Failed to create staff member");
    } finally {
      setAdding(false);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    setFormName(user.name);
    setFormPhone(user.phone);
    setFormPassword("");
    setFormRole(user.roleName || "");
    setFormPermissions(user.permissions || []);
    setFormMaxDiscount(user.maxDiscount.toString());
    setFormFingerprintId(user.fingerprintId || "");
    setIsFingerprintOnly(!user.password);
    setHasSystemAccess(!!user.roleName || user.permissions.length > 0);
    setAcceptDeclaration(user.acceptedRules);
    setUpdateDialogOpen(true);
  };

  const handleUpdateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (!formName || !formPhone) {
      toast.error("Name and Phone number are required!");
      return;
    }

    try {
      setUpdating(true);
      const payload = {
        id: selectedUser.id,
        name: formName,
        phone: formPhone,
        password: formPassword || undefined,
        role: hasSystemAccess ? formRole : null,
        permissions: hasSystemAccess ? formPermissions : [],
        maxDiscount: hasSystemAccess ? parseFloat(formMaxDiscount) : 0,
        fingerprintId: formFingerprintId || null,
        acceptedRules: acceptDeclaration
      };

      await authApi.updateStaff(payload);
      toast.success("Staff profile successfully updated!");
      
      // SMS verification dispatch for new compliance declarations
      if (acceptDeclaration && !selectedUser.acceptedRules) {
        try {
          await authApi.sendSMS(formPhone, "Verification of Property Compliance self-declaration signed successfully.");
          toast.success("Compliance SMS successfully dispatched!");
        } catch (smsErr) {
          console.error(smsErr);
        }
      }

      setUpdateDialogOpen(false);
      resetFormState();
      fetchUsers();
    } catch (error: any) {
      console.error("Error updating staff:", error);
      toast.error(error.response?.data?.message || "Failed to update staff profile");
    } finally {
      setUpdating(false);
    }
  };

  const handleDeleteUser = (user: User) => {
    setSelectedUser(user);
    setDeleteDialogOpen(true);
  };

  const confirmDeleteUser = async () => {
    if (!selectedUser) return;
    try {
      setDeleting(true);
      toast.success("User deleted successfully (Simulated)");
      setDeleteDialogOpen(false);
      fetchUsers();
    } catch (error) {
      console.error(error);
      toast.error("Failed to delete user");
    } finally {
      setDeleting(false);
    }
  };

  // Simulated biometric scan process
  const triggerBiometricScan = async () => {
    if (!scanningEmployeeId) {
      toast.error("Please select an employee profile to scan biometrics!");
      return;
    }

    const matchedUser = users.find(u => u.id === parseInt(scanningEmployeeId));
    if (!matchedUser || !matchedUser.fingerprintId) {
      toast.error("This employee does not have a registered fingerprint ID! Register one under edit profile first.");
      return;
    }

    try {
      setBiometricScanning(true);
      setScanningStatusText("Place finger on scanner terminal...");
      
      setTimeout(async () => {
        setScanningStatusText("Scanning biometric fingerprint hashes...");
        
        setTimeout(async () => {
          setScanningStatusText("Verifying vector signature patterns...");
          
          setTimeout(async () => {
            try {
              const res = await authApi.fingerprintClock(matchedUser.fingerprintId!);
              toast.success(res.message);
              setScanningStatusText("Scan succeeded! Verified.");
              setBiometricScanning(false);
              fetchAttendanceLogs();
            } catch (err: any) {
              toast.error(err.response?.data?.message || "Biometric validation failed");
              setScanningStatusText("Verification failed! Try again.");
              setBiometricScanning(false);
            }
          }, 600);
        }, 600);
      }, 800);
    } catch (error) {
      console.error(error);
      setBiometricScanning(false);
    }
  };

  const updateURLParams = (updates: Record<string, string>) => {
    const newSearchParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value && value !== "all") {
        newSearchParams.set(key, value);
      } else {
        newSearchParams.delete(key);
      }
    });
    setSearchParams(newSearchParams);
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.phone.includes(searchQuery);
    
    const matchesRole = roleFilter === "all" || user.roleName === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (roleName: string) => {
    const config = roleConfig[roleName as keyof typeof roleConfig];
    if (!config) return (
      <Badge variant="outline" className="text-gray-500 bg-gray-50">
        <AlertCircle className="h-3 w-3 mr-1" /> No System Role
      </Badge>
    );
    
    const IconComponent = config.icon;
    return (
      <Badge className={`${config.color} flex items-center gap-1 border`}>
        <IconComponent className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  const togglePermission = (permKey: string) => {
    setFormPermissions(prev =>
      prev.includes(permKey)
        ? prev.filter(k => k !== permKey)
        : [...prev, permKey]
    );
  };

  const handleRoleSelection = (roleName: string) => {
    setFormRole(roleName);
    // Auto populate template permissions
    if (roleName === "admin") {
      setFormPermissions(SYSTEM_PERMISSIONS.map(p => p.key));
      setFormMaxDiscount("100");
    } else if (roleName === "chef") {
      setFormPermissions(["KITCHEN_ACCESS", "ORDER_CREATE"]);
      setFormMaxDiscount("0");
    } else if (roleName === "waiter") {
      setFormPermissions(["WAITER_ACCESS", "ORDER_CREATE"]);
      setFormMaxDiscount("5");
    } else if (roleName.includes("pos")) {
      setFormPermissions(["POS_ACCESS", "POS_DISCOUNT_APPLY", "ORDER_CREATE"]);
      setFormMaxDiscount("15");
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(word => word[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const stats = {
    total: users.length,
    admins: users.filter(u => u.roleName === 'admin').length,
    chefs: users.filter(u => u.roleName === 'chef').length,
    waiters: users.filter(u => u.roleName === 'waiter').length,
    noPerms: users.filter(u => u.permissions.length === 0).length,
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        
        {/* Glowing Curated Header Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-6">
          <Card className="bg-gradient-to-br from-indigo-900/10 to-indigo-950/20 border-indigo-500/20 shadow-md">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-indigo-600 mb-1">Total Staff</p>
                <p className="text-3xl font-extrabold text-foreground">{stats.total}</p>
              </div>
              <div className="p-3 bg-indigo-500/10 rounded-xl text-indigo-600">
                <Users className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-red-900/10 to-red-950/20 border-red-500/20 shadow-md">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-red-600 mb-1">Admins</p>
                <p className="text-3xl font-extrabold text-foreground">{stats.admins}</p>
              </div>
              <div className="p-3 bg-red-500/10 rounded-xl text-red-600">
                <Shield className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-amber-900/10 to-amber-950/20 border-amber-500/20 shadow-md">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-amber-600 mb-1">Kitchen Chefs</p>
                <p className="text-3xl font-extrabold text-foreground">{stats.chefs}</p>
              </div>
              <div className="p-3 bg-amber-500/10 rounded-xl text-amber-600">
                <ChefHat className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-emerald-900/10 to-emerald-950/20 border-emerald-500/20 shadow-md">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-emerald-600 mb-1">Floor Waiters</p>
                <p className="text-3xl font-extrabold text-foreground">{stats.waiters}</p>
              </div>
              <div className="p-3 bg-emerald-500/10 rounded-xl text-emerald-600">
                <Smartphone className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-rose-900/10 to-rose-950/20 border-rose-500/20 shadow-md">
            <CardContent className="p-5 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-rose-600 mb-1">No Permissions</p>
                <p className="text-3xl font-extrabold text-foreground">{stats.noPerms}</p>
              </div>
              <div className="p-3 bg-rose-500/10 rounded-xl text-rose-600">
                <ShieldAlert className="h-6 w-6" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Custom Tab Toggles: Staff List & Biometric Shift Clock */}
        <div className="flex gap-2 bg-muted p-1 rounded-xl w-fit">
          <Button 
            variant={activeTab === "staff" ? "default" : "ghost"}
            className="rounded-lg font-bold"
            onClick={() => setActiveTab("staff")}
          >
            <Users className="h-4 w-4 mr-2" />
            Staff Profiles & Access Control
          </Button>
          <Button 
            variant={activeTab === "attendance" ? "default" : "ghost"}
            className="rounded-lg font-bold"
            onClick={() => setActiveTab("attendance")}
          >
            <Fingerprint className="h-4 w-4 mr-2" />
            Biometric Attendance Scanner & Shift logs
          </Button>
        </div>

        {activeTab === "staff" ? (
          <>
            {/* Main Users Card */}
            <Card className="border border-border/40 shadow-xl rounded-2xl bg-card">
              <CardHeader className="pb-4 border-b">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
                      <UserCog className="h-5 w-5 text-indigo-500" />
                      Staff Directory & Compliance Management
                    </CardTitle>
                    <CardDescription className="mt-1 text-sm text-muted-foreground">
                      Configure custom checkbox permissions, set limits, audit biometric signatures, and manage properties.
                    </CardDescription>
                  </div>
                  <div className="flex gap-2 w-full md:w-auto">
                    <Button 
                      onClick={() => setShowRolePermissions(true)} 
                      variant="outline" 
                      className="flex items-center gap-2 rounded-xl"
                    >
                      <Shield className="h-4 w-4" />
                      Role Presets Manager
                    </Button>
                    <Button 
                      onClick={() => {
                        resetFormState();
                        setAddDialogOpen(true);
                      }} 
                      className="flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 font-bold"
                    >
                      <UserPlus className="h-4 w-4" />
                      Add Employee Profile
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6">
                
                {/* Filters Row */}
                <div className="flex flex-col sm:flex-row gap-4 mb-6">
                  <div className="flex-1 relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                    <Input
                      placeholder="Search employees by name or contact number..."
                      value={searchQuery}
                      onChange={(e) => updateURLParams({ search: e.target.value })}
                      className="pl-10 rounded-xl"
                    />
                  </div>
                  
                  <Select 
                    value={roleFilter} 
                    onValueChange={(val) => updateURLParams({ role: val })}
                  >
                    <SelectTrigger className="w-52 rounded-xl">
                      <Filter className="h-4 w-4 mr-2 text-muted-foreground" />
                      <SelectValue placeholder="Role Filter" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="chef">Chef</SelectItem>
                      <SelectItem value="waiter">Waiter</SelectItem>
                      <SelectItem value="pos-cashier">POS Cashier</SelectItem>
                      <SelectItem value="pos-supervisor">POS Supervisor</SelectItem>
                      <SelectItem value="pos-manager">POS Manager</SelectItem>
                    </SelectContent>
                  </Select>
                  
                  {/* Grid / List / Table View Toggle */}
                  <div className="flex border rounded-xl overflow-hidden shadow-sm bg-muted p-0.5">
                    <Button
                      variant={viewMode === "grid" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => updateURLParams({ view: "grid" })}
                      className="rounded-lg h-8 px-3"
                    >
                      <Grid3X3 className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === "list" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => updateURLParams({ view: "list" })}
                      className="rounded-lg h-8 px-3"
                    >
                      <List className="h-4 w-4" />
                    </Button>
                    <Button
                      variant={viewMode === "table" ? "default" : "ghost"}
                      size="sm"
                      onClick={() => updateURLParams({ view: "table" })}
                      className="rounded-lg h-8 px-3"
                    >
                      <TableIcon className="h-4 w-4" />
                    </Button>
                  </div>
                  
                  <Button 
                    onClick={fetchUsers} 
                    variant="outline" 
                    className="flex items-center gap-2 rounded-xl"
                  >
                    <RefreshCw className="h-4 w-4" />
                    Sync
                  </Button>
                </div>

                {loading ? (
                  <div className="flex justify-center items-center py-20">
                    <div className="text-center">
                      <Loader2 className="h-10 w-10 animate-spin text-indigo-600 mx-auto mb-4" />
                      <p className="text-muted-foreground font-semibold text-sm">Syncing staff directory...</p>
                    </div>
                  </div>
                ) : filteredUsers.length === 0 ? (
                  <div className="text-center py-20 text-muted-foreground bg-muted/10 rounded-2xl border border-dashed">
                    <Users className="h-12 w-12 mx-auto mb-4 text-muted-foreground/30" />
                    <h3 className="text-lg font-bold mb-2">No Employee Profiles Registered</h3>
                    <p className="text-sm max-w-md mx-auto mb-4">No staff matches the filters. Try adjusting your query or click below to add one.</p>
                    <Button onClick={() => setAddDialogOpen(true)} variant="outline">Create a New Profile</Button>
                  </div>
                ) : (
                  <>
                    {/* Grid view layout */}
                    {viewMode === "grid" && (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {filteredUsers.map((user) => (
                          <Card key={user.id} className="hover:shadow-xl transition-all duration-300 border bg-card/65 rounded-2xl relative overflow-hidden flex flex-col justify-between">
                            <CardContent className="p-6 space-y-4">
                              <div className="flex items-center gap-4">
                                <Avatar className="h-12 w-12 ring-2 ring-indigo-500/20">
                                  <AvatarFallback className="bg-indigo-600 text-white font-extrabold text-sm">
                                    {getInitials(user.name)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <h3 className="font-extrabold text-foreground text-base truncate" title={user.name}>{user.name}</h3>
                                  <p className="text-xs text-muted-foreground font-mono flex items-center gap-1 mt-0.5">
                                    <Smartphone className="h-3 w-3" />
                                    {user.phone}
                                  </p>
                                </div>
                              </div>
                              
                              <div className="border-t pt-3 space-y-3">
                                <div>
                                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block mb-1">Preset Template</span>
                                  {getRoleBadge(user.roleName)}
                                </div>

                                <div>
                                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block mb-1">Auth Configuration</span>
                                  <div className="flex gap-2">
                                    {user.fingerprintId ? (
                                      <Badge variant="outline" className="text-emerald-600 bg-emerald-500/5 border-emerald-500/20 text-[10px] font-bold">
                                        <Fingerprint className="h-3 w-3 mr-1" />
                                        Biometric ID: {user.fingerprintId}
                                      </Badge>
                                    ) : (
                                      <Badge variant="outline" className="text-amber-600 bg-amber-500/5 border-amber-500/20 text-[10px]">No Biometric</Badge>
                                    )}
                                    
                                    {!user.password && (
                                      <Badge variant="outline" className="text-rose-600 bg-rose-500/5 border-rose-500/20 text-[10px] font-bold">
                                        Fingerprint-Only Access
                                      </Badge>
                                    )}
                                  </div>
                                </div>

                                <div>
                                  <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider block mb-1">Fine-Grained Permissions</span>
                                  <div className="flex flex-wrap gap-1">
                                    {user.permissions.length === 0 ? (
                                      <span className="text-xs text-muted-foreground italic">No system access permissions</span>
                                    ) : (
                                      user.permissions.map((perm) => (
                                        <Badge key={perm} variant="secondary" className="text-[9px] font-bold px-1.5 py-0.5 bg-muted tracking-tight text-foreground/80">
                                          {perm}
                                        </Badge>
                                      ))
                                    )}
                                  </div>
                                </div>

                                <div className="flex justify-between text-xs border-t pt-3 font-semibold text-muted-foreground">
                                  <span>Max Discount Override:</span>
                                  <span className="text-indigo-600">{user.maxDiscount}% Limit</span>
                                </div>
                              </div>
                            </CardContent>
                            
                            <div className="p-4 bg-muted/40 border-t flex gap-2">
                              <Button 
                                onClick={() => handleEditUser(user)}
                                variant="outline"
                                size="sm"
                                className="flex-1 rounded-xl"
                              >
                                <Edit className="h-4 w-4 mr-2" />
                                Edit Configuration
                              </Button>
                              <Button
                                onClick={() => handleDeleteUser(user)}
                                variant="outline"
                                size="sm"
                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 border-rose-200 rounded-xl"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* List view layout */}
                    {viewMode === "list" && (
                      <div className="space-y-4">
                        {filteredUsers.map((user) => (
                          <Card key={user.id} className="hover:shadow-md transition-all border rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                            <div className="flex items-center gap-4">
                              <Avatar className="h-12 w-12 ring-2 ring-indigo-500/10">
                                <AvatarFallback className="bg-indigo-600 text-white font-extrabold">
                                  {getInitials(user.name)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <h3 className="font-extrabold text-foreground text-base">{user.name}</h3>
                                <p className="text-xs text-muted-foreground font-mono mt-0.5">{user.phone}</p>
                                <div className="flex gap-2 mt-2">
                                  {getRoleBadge(user.roleName)}
                                  {user.fingerprintId && (
                                    <Badge variant="outline" className="text-emerald-600 bg-emerald-500/5 text-[9px] font-bold">
                                      Fingerprint ID: {user.fingerprintId}
                                    </Badge>
                                  )}
                                </div>
                              </div>
                            </div>
                            
                            <div className="flex flex-wrap gap-1 max-w-sm sm:max-w-md">
                              {user.permissions.length === 0 ? (
                                <span className="text-xs text-muted-foreground italic">No system permissions assigned</span>
                              ) : (
                                user.permissions.slice(0, 4).map((p) => (
                                  <Badge key={p} variant="secondary" className="text-[9px] bg-muted">{p}</Badge>
                                ))
                              )}
                              {user.permissions.length > 4 && (
                                <Badge variant="secondary" className="text-[9px] bg-muted">+{user.permissions.length - 4} more</Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-4 w-full sm:w-auto justify-between border-t sm:border-none pt-3 sm:pt-0">
                              <div className="text-right text-xs">
                                <p className="font-bold text-indigo-600">{user.maxDiscount}% Discount Override</p>
                                <p className="text-[10px] text-muted-foreground">Self-Declaration: {user.acceptedRules ? "Signed" : "Pending"}</p>
                              </div>
                              <div className="flex gap-2">
                                <Button onClick={() => handleEditUser(user)} variant="outline" size="sm" className="rounded-xl">
                                  Edit
                                </Button>
                                <Button onClick={() => handleDeleteUser(user)} variant="outline" size="sm" className="text-rose-600 hover:bg-rose-50 rounded-xl">
                                  Delete
                                </Button>
                              </div>
                            </div>
                          </Card>
                        ))}
                      </div>
                    )}

                    {/* Table view layout */}
                    {viewMode === "table" && (
                      <div className="border border-border/50 rounded-2xl overflow-hidden shadow-sm bg-card">
                        <table className="w-full text-sm">
                          <thead className="bg-muted border-b">
                            <tr>
                              <th className="text-left p-4 font-bold text-foreground">Employee</th>
                              <th className="text-left p-4 font-bold text-foreground">Contact</th>
                              <th className="text-left p-4 font-bold text-foreground">Preset Preset</th>
                              <th className="text-left p-4 font-bold text-foreground">Discount Limit</th>
                              <th className="text-left p-4 font-bold text-foreground">Biometrics ID</th>
                              <th className="text-left p-4 font-bold text-foreground">Compliance</th>
                              <th className="text-left p-4 font-bold text-foreground">Actions</th>
                            </tr>
                          </thead>
                          <tbody>
                            {filteredUsers.map((user) => (
                              <tr key={user.id} className="border-b hover:bg-muted/30 transition-colors">
                                <td className="p-4 font-bold text-foreground">{user.name}</td>
                                <td className="p-4 font-mono text-xs">{user.phone}</td>
                                <td className="p-4">{getRoleBadge(user.roleName)}</td>
                                <td className="p-4 text-indigo-600 font-extrabold">{user.maxDiscount}%</td>
                                <td className="p-4 font-mono text-xs">{user.fingerprintId || "Not Registered"}</td>
                                <td className="p-4">
                                  <Badge className={user.acceptedRules ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-amber-100 text-amber-800 border-amber-200"}>
                                    {user.acceptedRules ? "Signed & Verified" : "Pending Signature"}
                                  </Badge>
                                </td>
                                <td className="p-4">
                                  <div className="flex gap-2">
                                    <Button onClick={() => handleEditUser(user)} variant="outline" size="sm" className="rounded-xl">Edit</Button>
                                    <Button onClick={() => handleDeleteUser(user)} variant="outline" size="sm" className="text-rose-600 hover:bg-rose-50 rounded-xl">Delete</Button>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          /* Biometrics Attendance clock panel */
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Interactive fingerprint simulation module */}
            <Card className="border border-border/40 shadow-xl rounded-2xl bg-card lg:col-span-1">
              <CardHeader className="border-b">
                <CardTitle className="text-base font-extrabold flex items-center gap-2">
                  <Fingerprint className="h-5 w-5 text-emerald-500" />
                  Clock Shift scanner terminal
                </CardTitle>
                <CardDescription>
                  Select an employee and scan biometric signature to register clock-in/out shifts.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                
                <div className="space-y-2">
                  <Label className="text-xs font-bold text-muted-foreground">Select Active Employee</Label>
                  <Select 
                    value={scanningEmployeeId} 
                    onValueChange={setScanningEmployeeId}
                    disabled={biometricScanning}
                  >
                    <SelectTrigger className="rounded-xl">
                      <SelectValue placeholder="Select staff..." />
                    </SelectTrigger>
                    <SelectContent>
                      {users.filter(u => !!u.fingerprintId).map((u) => (
                        <SelectItem key={u.id} value={u.id.toString()}>
                          {u.name} (ID: {u.fingerprintId})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Simulated fingerprint scanner visual widget */}
                <div className="flex flex-col items-center justify-center p-8 bg-muted/40 border rounded-2xl relative overflow-hidden">
                  
                  {/* Glowing sensor pad */}
                  <button 
                    onClick={triggerBiometricScan}
                    disabled={biometricScanning || !scanningEmployeeId}
                    className={`relative h-32 w-32 rounded-full border-4 flex items-center justify-center transition-all duration-500 outline-none
                      ${biometricScanning ? "border-emerald-500 bg-emerald-500/20 scale-95 shadow-lg shadow-emerald-500/20" : 
                        scanningEmployeeId ? "border-indigo-500 bg-indigo-500/5 hover:bg-indigo-500/10 cursor-pointer" : "border-muted-foreground/30 bg-muted/20 cursor-not-allowed"}
                    `}
                  >
                    <Fingerprint className={`h-16 w-16 transition-all duration-300
                      ${biometricScanning ? "text-emerald-500 scale-105" : 
                        scanningEmployeeId ? "text-indigo-500" : "text-muted-foreground/30"}
                    `} />
                    
                    {/* Simulated laser scan bar */}
                    {biometricScanning && (
                      <div className="absolute top-0 bottom-0 left-0 right-0 bg-gradient-to-b from-transparent via-emerald-400 to-transparent h-1 w-full animate-pulse shadow-md" style={{animationDuration: '1.2s'}} />
                    )}
                  </button>

                  <p className="mt-4 text-xs font-mono font-bold tracking-tight text-center">
                    {scanningStatusText}
                  </p>
                </div>

                <Button 
                  onClick={triggerBiometricScan}
                  disabled={biometricScanning || !scanningEmployeeId}
                  className="w-full rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold"
                >
                  {biometricScanning ? "Verifying fingerprint..." : "Simulate Fingerprint Scan"}
                </Button>
              </CardContent>
            </Card>

            {/* Attendance logs timeline history */}
            <Card className="border border-border/40 shadow-xl rounded-2xl bg-card lg:col-span-2">
              <CardHeader className="border-b flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-base font-extrabold flex items-center gap-2">
                    <Clock className="h-5 w-5 text-indigo-500" />
                    Employee Shift Log history
                  </CardTitle>
                  <CardDescription>
                    Real-time timeline auditing shift durations and attendance logs.
                  </CardDescription>
                </div>
                <Button onClick={fetchAttendanceLogs} variant="outline" size="sm" className="rounded-lg">
                  <RefreshCw className="h-3 w-3 mr-1" /> Reload
                </Button>
              </CardHeader>
              <CardContent className="pt-6">
                
                {attendanceLogs.length === 0 ? (
                  <div className="text-center py-20 text-muted-foreground">
                    <Clock className="h-12 w-12 mx-auto mb-4 text-muted-foreground/20" />
                    <p className="text-sm font-semibold">No attendance shifts registered today.</p>
                  </div>
                ) : (
                  <div className="border rounded-2xl overflow-hidden">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-muted border-b font-bold text-foreground">
                        <tr>
                          <th className="p-4">Employee</th>
                          <th className="p-4">Clock-In</th>
                          <th className="p-4">Clock-Out</th>
                          <th className="p-4">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceLogs.map((log) => (
                          <tr key={log.id} className="border-b hover:bg-muted/10 transition-colors">
                            <td className="p-4">
                              <div>
                                <p className="font-extrabold text-foreground">{log.user?.name}</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{log.user?.phone}</p>
                              </div>
                            </td>
                            <td className="p-4 font-mono text-xs text-muted-foreground">
                              {format(parseISO(log.startTime), "dd MMM yyyy, HH:mm:ss")}
                            </td>
                            <td className="p-4 font-mono text-xs text-muted-foreground">
                              {log.endTime ? format(parseISO(log.endTime), "dd MMM yyyy, HH:mm:ss") : "--:--:--"}
                            </td>
                            <td className="p-4">
                              <Badge className={log.isActive ? "bg-emerald-100 text-emerald-800 border-emerald-200" : "bg-gray-100 text-gray-800 border-gray-200"}>
                                {log.isActive ? "On-Duty" : "Completed"}
                              </Badge>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

        {/* Create / Add user Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-extrabold flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-indigo-600" />
                Register New Staff Profile
              </DialogTitle>
              <DialogDescription>
                Fill in basic credentials, biometrics ID, fine-grained access control permissions, and declaration sign-off.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleAddUser} className="space-y-5 pt-3">
              
              {/* Profile Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">Employee Name</Label>
                  <Input 
                    placeholder="Enter full name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">Phone Contact</Label>
                  <Input 
                    placeholder="Phone login number"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              {/* Login authentication modes */}
              <div className="border p-4 rounded-2xl bg-muted/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-extrabold text-foreground">Fingerprint-Only Biometric Login</Label>
                    <p className="text-[10px] text-muted-foreground">Employee does not need web passwords; logs in strictly via biometrics terminal scanner.</p>
                  </div>
                  <Checkbox 
                    checked={isFingerprintOnly}
                    onCheckedChange={(checked) => {
                      setIsFingerprintOnly(!!checked);
                      if (checked) setFormPassword("");
                    }}
                  />
                </div>

                {!isFingerprintOnly && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">System Login Password</Label>
                    <Input 
                      placeholder="Minimum 6 characters"
                      type="password"
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                )}
              </div>

              {/* Attendance & Biometric Scan hardware tags */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">Hardware Fingerprint ID (Optional)</Label>
                  <Input 
                    placeholder="e.g. FP-101, FP-102"
                    value={formFingerprintId}
                    onChange={(e) => setFormFingerprintId(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5 flex flex-col justify-end">
                  <div className="flex items-center gap-2 p-3 bg-muted/30 border rounded-xl">
                    <Fingerprint className="h-4 w-4 text-indigo-600" />
                    <span className="text-xs text-muted-foreground font-semibold">Registered fingerprint sensor tag</span>
                  </div>
                </div>
              </div>

              {/* System permissions & discount values */}
              <div className="border p-4 rounded-2xl bg-muted/10 space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-extrabold text-foreground">System Access & Custom Permissions</Label>
                    <p className="text-[10px] text-muted-foreground">Assign customized capabilities rather than rigid organization role templates.</p>
                  </div>
                  <Checkbox 
                    checked={hasSystemAccess}
                    onCheckedChange={(checked) => {
                      setHasSystemAccess(!!checked);
                      if (!checked) {
                        setFormPermissions([]);
                        setFormRole("");
                        setFormMaxDiscount("0");
                      }
                    }}
                  />
                </div>

                {hasSystemAccess && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-muted-foreground">Select Preset Role Template</Label>
                      <Select 
                        value={formRole} 
                        onValueChange={handleRoleSelection}
                      >
                        <SelectTrigger className="rounded-xl">
                          <SelectValue placeholder="Preset template options" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin Preset (All permissions)</SelectItem>
                          <SelectItem value="chef">Chef Preset (Kitchen operations)</SelectItem>
                          <SelectItem value="waiter">Waiter Preset (Floor operations)</SelectItem>
                          <SelectItem value="pos-cashier">POS Cashier Preset</SelectItem>
                          <SelectItem value="pos-supervisor">POS Supervisor Preset</SelectItem>
                          <SelectItem value="pos-manager">POS Manager Preset</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground block">Checkbox Permission Configuration</Label>
                      <div className="grid grid-cols-2 gap-2 max-h-[140px] overflow-y-auto p-2 bg-card border rounded-xl">
                        {SYSTEM_PERMISSIONS.map((perm) => (
                          <div key={perm.key} className="flex items-center gap-2">
                            <Checkbox 
                              checked={formPermissions.includes(perm.key)}
                              onCheckedChange={() => togglePermission(perm.key)}
                            />
                            <span className="text-xs text-foreground font-semibold">{perm.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-muted-foreground">Configurable Discount Percentage Permission</Label>
                      <div className="flex items-center gap-4">
                        <Input 
                          type="number"
                          min="0"
                          max="100"
                          value={formMaxDiscount}
                          onChange={(e) => setFormMaxDiscount(e.target.value)}
                          className="w-24 rounded-xl"
                        />
                        <span className="text-xs text-muted-foreground font-semibold">Maximum discount percentage this employee can authorize on orders.</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Property Rules Compliance Self-Declaration */}
              <Card className="bg-gradient-to-br from-amber-50 to-amber-100/50 border-amber-200">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-extrabold flex items-center gap-1.5 text-amber-800">
                    <FileText className="h-4 w-4" />
                    Property Rules & self-Declaration
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-3">
                  <p className="text-[10px] text-amber-900/80 leading-relaxed font-semibold">
                    1. Staff will clock timings strictly via Biometric scanners at shift transitions.<br/>
                    2. No unauthorized discount codes are allowed under strict audit monitoring.<br/>
                    3. Biometric overrides for cash drawers must follow management logging protocols.
                  </p>
                  <div className="flex items-center gap-2 border-t border-amber-200/55 pt-2 mt-2">
                    <Checkbox 
                      checked={acceptDeclaration} 
                      onCheckedChange={(c) => setAcceptDeclaration(!!c)}
                    />
                    <Label className="text-[10px] font-bold text-amber-900 cursor-pointer">
                      Staff signed property declaration (Triggers Dispatch confirmation SMS)
                    </Label>
                  </div>
                </CardContent>
              </Card>

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setAddDialogOpen(false)}
                  disabled={adding}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={adding}
                  className="bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl text-white"
                >
                  {adding && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                  Register Staff Member
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit / Update user Dialog */}
        <Dialog open={updateDialogOpen} onOpenChange={setUpdateDialogOpen}>
          <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-extrabold flex items-center gap-2">
                <Edit className="h-5 w-5 text-indigo-600" />
                Modify Staff Profile
              </DialogTitle>
              <DialogDescription>
                Edit existing credentials, permissions presets, biometrics locks, and compliance signatures.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleUpdateUser} className="space-y-5 pt-3">
              
              {/* Profile Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">Employee Name</Label>
                  <Input 
                    placeholder="Enter full name"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">Phone Contact</Label>
                  <Input 
                    placeholder="Phone login number"
                    value={formPhone}
                    onChange={(e) => setFormPhone(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
              </div>

              {/* Login password config */}
              <div className="border p-4 rounded-2xl bg-muted/10 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-extrabold text-foreground">Fingerprint-Only Biometric Login</Label>
                    <p className="text-[10px] text-muted-foreground">No web login passwords required; employees clock strictly via scanner terminals.</p>
                  </div>
                  <Checkbox 
                    checked={isFingerprintOnly}
                    onCheckedChange={(checked) => {
                      setIsFingerprintOnly(!!checked);
                      if (checked) setFormPassword("");
                    }}
                  />
                </div>

                {!isFingerprintOnly && (
                  <div className="space-y-1.5">
                    <Label className="text-xs font-bold text-muted-foreground">Update Password (Leave blank to keep current)</Label>
                    <Input 
                      placeholder="Minimum 6 characters"
                      type="password"
                      value={formPassword}
                      onChange={(e) => setFormPassword(e.target.value)}
                      className="rounded-xl"
                    />
                  </div>
                )}
              </div>

              {/* Biometrics IDs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label className="text-xs font-bold text-muted-foreground">Hardware Fingerprint ID (Optional)</Label>
                  <Input 
                    placeholder="e.g. FP-101, FP-102"
                    value={formFingerprintId}
                    onChange={(e) => setFormFingerprintId(e.target.value)}
                    className="rounded-xl"
                  />
                </div>
                <div className="space-y-1.5 flex flex-col justify-end">
                  <div className="flex items-center gap-2 p-3 bg-muted/30 border rounded-xl">
                    <Fingerprint className="h-4 w-4 text-indigo-600" />
                    <span className="text-xs text-muted-foreground font-semibold">Biometrics attendance scan key</span>
                  </div>
                </div>
              </div>

              {/* System permissions & custom values */}
              <div className="border p-4 rounded-2xl bg-muted/10 space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <div className="space-y-0.5">
                    <Label className="text-xs font-extrabold text-foreground">System Access & Custom Permissions</Label>
                    <p className="text-[10px] text-muted-foreground">Assign customized capabilities rather than rigid templates.</p>
                  </div>
                  <Checkbox 
                    checked={hasSystemAccess}
                    onCheckedChange={(checked) => {
                      setHasSystemAccess(!!checked);
                      if (!checked) {
                        setFormPermissions([]);
                        setFormRole("");
                        setFormMaxDiscount("0");
                      }
                    }}
                  />
                </div>

                {hasSystemAccess && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-muted-foreground">preset Preset Preset Template</Label>
                      <Select 
                        value={formRole} 
                        onValueChange={handleRoleSelection}
                      >
                        <SelectTrigger className="rounded-xl">
                          <SelectValue placeholder="Preset template options" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">Admin Preset (All permissions)</SelectItem>
                          <SelectItem value="chef">Chef Preset (Kitchen operations)</SelectItem>
                          <SelectItem value="waiter">Waiter Preset (Floor operations)</SelectItem>
                          <SelectItem value="pos-cashier">POS Cashier Preset</SelectItem>
                          <SelectItem value="pos-supervisor">POS Supervisor Preset</SelectItem>
                          <SelectItem value="pos-manager">POS Manager Preset</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label className="text-xs font-bold text-muted-foreground block">Checkbox Permission Configuration</Label>
                      <div className="grid grid-cols-2 gap-2 max-h-[140px] overflow-y-auto p-2 bg-card border rounded-xl">
                        {SYSTEM_PERMISSIONS.map((perm) => (
                          <div key={perm.key} className="flex items-center gap-2">
                            <Checkbox 
                              checked={formPermissions.includes(perm.key)}
                              onCheckedChange={() => togglePermission(perm.key)}
                            />
                            <span className="text-xs text-foreground font-semibold">{perm.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs font-bold text-muted-foreground">Configurable Discount Percentage Permission</Label>
                      <div className="flex items-center gap-4">
                        <Input 
                          type="number"
                          min="0"
                          max="100"
                          value={formMaxDiscount}
                          onChange={(e) => setFormMaxDiscount(e.target.value)}
                          className="w-24 rounded-xl"
                        />
                        <span className="text-xs text-muted-foreground font-semibold">Maximum discount percentage this employee can authorize on orders.</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* compliance Self-Declaration */}
              <Card className="bg-gradient-to-br from-amber-50 to-amber-100/50 border-amber-200">
                <CardHeader className="p-4 pb-2">
                  <CardTitle className="text-xs font-extrabold flex items-center gap-1.5 text-amber-800">
                    <FileText className="h-4 w-4" />
                    Property Rules & self-Declaration
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-4 pt-0 space-y-3">
                  <p className="text-[10px] text-amber-900/80 leading-relaxed font-semibold">
                    1. Staff will clock timings strictly via Biometric scanners at shift transitions.<br/>
                    2. No unauthorized discount codes are allowed under strict audit monitoring.<br/>
                    3. Biometric overrides for cash drawers must follow management logging protocols.
                  </p>
                  <div className="flex items-center gap-2 border-t border-amber-200/55 pt-2 mt-2">
                    <Checkbox 
                      checked={acceptDeclaration} 
                      onCheckedChange={(c) => setAcceptDeclaration(!!c)}
                    />
                    <Label className="text-[10px] font-bold text-amber-900 cursor-pointer">
                      Staff signed property declaration (Triggers Dispatch confirmation SMS)
                    </Label>
                  </div>
                </CardContent>
              </Card>

              <DialogFooter>
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setUpdateDialogOpen(false)}
                  disabled={updating}
                  className="rounded-xl"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={updating}
                  className="bg-indigo-600 hover:bg-indigo-500 font-bold rounded-xl text-white"
                >
                  {updating && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                  Save Profile Changes
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Delete confirmation dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md rounded-2xl">
            <DialogHeader>
              <DialogTitle className="text-lg font-extrabold flex items-center gap-2 text-rose-600">
                <ShieldAlert className="h-5 w-5" />
                Remove Staff Profile
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to delete {selectedUser?.name}? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting} className="rounded-xl">
                Cancel
              </Button>
              <Button onClick={confirmDeleteUser} disabled={deleting} className="bg-rose-600 hover:bg-rose-500 font-bold rounded-xl text-white">
                {deleting && <Loader2 className="h-4 w-4 animate-spin mr-1" />}
                Confirm Deletion
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Role Presets configuration sheet/overlay */}
        {showRolePermissions && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <div className="bg-card rounded-2xl w-full max-w-7xl max-h-[90vh] overflow-hidden shadow-2xl border">
              <div className="flex justify-between items-center p-6 border-b bg-muted/30">
                <div>
                  <h2 className="text-2xl font-bold text-foreground">Role Presets Configuration</h2>
                  <p className="text-sm text-muted-foreground mt-1">Audit default capability profiles for role presets</p>
                </div>
                <Button 
                  variant="outline" 
                  onClick={() => setShowRolePermissions(false)}
                  className="hover:bg-muted rounded-xl font-bold"
                >
                  Close Presets
                </Button>
              </div>
              <div className="overflow-y-auto max-h-[calc(90vh-140px)] bg-card p-6">
                <RolePermissionManager />
              </div>
            </div>
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}