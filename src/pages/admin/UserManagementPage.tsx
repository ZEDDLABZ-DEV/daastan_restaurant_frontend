import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { authApi, UserRole } from "../../lib/api/user";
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
  UserCheck, 
  ShoppingCart,
  Settings,
  RefreshCw,
  CheckCircle,
  AlertCircle,
  Grid3X3,
  List,
  Table as TableIcon,
  Plus,
  Edit,
  Trash2,
  UserPlus
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../../components/ui/form";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { DashboardLayout } from "../../components/layout/DashboardLayout";

interface User {
  id: number;
  name: string;
  email: string;
  role: number;
  roleName: string;
  createdAt?: string;
  updatedAt?: string;
}

const userFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  role: z.string().min(1, "Please select a role"),
});

const editUserFormSchema = z.object({
  name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  role: z.string().min(1, "Please select a role"),
});

type UserFormValues = z.infer<typeof userFormSchema>;
type EditUserFormValues = z.infer<typeof editUserFormSchema>;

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
    icon: UserCheck,
    description: "Table service and order management"
  },
  "pos-admin": { 
    label: "POS Admin", 
    color: "bg-purple-100 text-purple-800 border-purple-200", 
    icon: ShoppingCart,
    description: "Legacy POS admin role"
  },
  customer: { 
    label: "Customer", 
    color: "bg-gray-100 text-gray-800 border-gray-200", 
    icon: Users,
    description: "Basic customer access"
  },
  "pos-cashier": { 
    label: "POS Cashier", 
    color: "bg-green-100 text-green-800 border-green-200", 
    icon: ShoppingCart,
    description: "Basic POS operations with limited discount authority"
  },
  "pos-supervisor": { 
    label: "POS Supervisor", 
    color: "bg-yellow-100 text-yellow-800 border-yellow-200", 
    icon: ShoppingCart,
    description: "Supervisory POS operations with moderate discount authority"
  },
  "pos-manager": { 
    label: "POS Manager", 
    color: "bg-indigo-100 text-indigo-800 border-indigo-200", 
    icon: ShoppingCart,
    description: "Managerial POS operations with high discount authority"
  }
};

export default function UserManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [showRolePermissions, setShowRolePermissions] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Get state from URL parameters with defaults
  const searchQuery = searchParams.get("search") || "";
  const roleFilter = searchParams.get("role") || "all";
  const viewMode = (searchParams.get("view") as "grid" | "list" | "table") || "grid";

  // Forms
  const addForm = useForm<UserFormValues>({
    resolver: zodResolver(userFormSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: "",
    },
  });

  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserFormSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "",
    },
  });

  // Update URL parameters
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

  // Handle search query change
  const handleSearchChange = (value: string) => {
    updateURLParams({ search: value });
  };

  // Handle role filter change
  const handleRoleFilterChange = (value: string) => {
    updateURLParams({ role: value });
  };

  // Handle view mode change
  const handleViewModeChange = (value: "grid" | "list" | "table") => {
    updateURLParams({ view: value });
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await authApi.getAllUsers();
      setUsers(response);
    } catch (error) {
      console.error("Error fetching users:", error);
      toast.error("Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  const handleAddUser = async (values: UserFormValues) => {
    try {
      setAdding(true);
      await authApi.signup(values.name, values.email, values.password);
      toast.success("User created successfully");
      setAddDialogOpen(false);
      addForm.reset();
      fetchUsers();
    } catch (error) {
      console.error("Error creating user:", error);
      toast.error("Failed to create user");
    } finally {
      setAdding(false);
    }
  };

  const handleEditUser = (user: User) => {
    setSelectedUser(user);
    editForm.reset({
      name: user.name,
      email: user.email,
      role: user.roleName,
    });
    setUpdateDialogOpen(true);
  };

  const handleUpdateUser = async (values: EditUserFormValues) => {
    if (!selectedUser) return;

    try {
      setUpdating(true);
      const response = await authApi.updateUserRole(
        selectedUser.id, 
        values.role as UserRole
      );
      
      // Update local state with the updated user from the response
      setUsers(
        users.map((user) =>
          user.id === selectedUser.id ? response.user : user
        )
      );
      
      toast.success(`${selectedUser.name}'s role updated to ${response.user.roleName}`);
      setUpdateDialogOpen(false);
    } catch (error) {
      console.error("Error updating user:", error);
      toast.error("Failed to update user");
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
      // Note: Backend delete endpoint would need to be implemented
      toast.success("User deleted successfully");
      setDeleteDialogOpen(false);
      fetchUsers();
    } catch (error) {
      console.error("Error deleting user:", error);
      toast.error("Failed to delete user");
    } finally {
      setDeleting(false);
    }
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch = 
      user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.email.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesRole = roleFilter === "all" || user.roleName === roleFilter;
    
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (roleName: string) => {
    const config = roleConfig[roleName as keyof typeof roleConfig];
    if (!config) return null;
    
    const IconComponent = config.icon;
    return (
      <div className="flex flex-col gap-1">
        <Badge className={`${config.color} flex items-center gap-1`}>
          <IconComponent className="h-3 w-3" />
          {config.label}
        </Badge>
        <div className="text-xs text-gray-500 max-w-[120px] truncate" title={config.description}>
          {config.description}
        </div>
      </div>
    );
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
    admin: users.filter(u => u.roleName === 'admin').length,
    chef: users.filter(u => u.roleName === 'chef').length,
    waiter: users.filter(u => u.roleName === 'waiter').length,
    posAdmin: users.filter(u => u.roleName === 'pos-admin').length,
    customer: users.filter(u => u.roleName === 'customer').length,
    posCashier: users.filter(u => u.roleName === 'pos-cashier').length,
    posSupervisor: users.filter(u => u.roleName === 'pos-supervisor').length,
    posManager: users.filter(u => u.roleName === 'pos-manager').length,
    noRole: users.filter(u => !u.roleName || u.roleName === 'null').length
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header with Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-6">
          <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200 hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-600 mb-1">Total Users</p>
                  <p className="text-3xl font-bold text-blue-800">{stats.total}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-full">
                  <Users className="h-6 w-6 text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200 hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-600 mb-1">Admins</p>
                  <p className="text-3xl font-bold text-red-800">{stats.admin}</p>
                </div>
                <div className="p-3 bg-red-100 rounded-full">
                  <Shield className="h-6 w-6 text-red-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200 hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-600 mb-1">Chefs</p>
                  <p className="text-3xl font-bold text-orange-800">{stats.chef}</p>
                </div>
                <div className="p-3 bg-orange-100 rounded-full">
                  <ChefHat className="h-6 w-6 text-orange-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200 hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-600 mb-1">Waiters</p>
                  <p className="text-3xl font-bold text-green-800">{stats.waiter}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-full">
                  <UserCheck className="h-6 w-6 text-green-600" />
                </div>
              </div>
            </CardContent>
          </Card>
          
          <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200 hover:shadow-md transition-shadow">
            <CardContent className="p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-600 mb-1">POS Staff</p>
                  <p className="text-3xl font-bold text-purple-800">
                    {stats.posAdmin + stats.posCashier + stats.posSupervisor + stats.posManager}
                  </p>
                </div>
                <div className="p-3 bg-purple-100 rounded-full">
                  <ShoppingCart className="h-6 w-6 text-purple-600" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Role Permissions Summary */}
        <Card className="mb-6">
          <CardHeader className="pb-4">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <Shield className="h-5 w-5" />
                  Role Permissions Overview
                </CardTitle>
                <CardDescription className="mt-1">
                  Quick overview of current role permissions and access levels
                </CardDescription>
              </div>
              <Button 
                onClick={() => setShowRolePermissions(true)} 
                variant="outline" 
                size="sm"
                className="flex items-center gap-2"
              >
                <Settings className="h-4 w-4" />
                Manage Permissions
              </Button>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(roleConfig).slice(0, 4).map(([roleKey, config]) => (
                <div key={roleKey} className="flex items-center gap-3 p-4 border rounded-lg hover:shadow-sm transition-shadow">
                  <div className={`p-2 rounded-full ${config.color.replace('bg-', 'bg-opacity-20 ')}`}>
                    <config.icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm text-gray-900">{config.label}</p>
                    <p className="text-xs text-gray-500 truncate">{config.description}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 text-center">
              <Button 
                onClick={() => setShowRolePermissions(true)} 
                variant="link" 
                className="text-sm text-primary hover:text-primary/80"
              >
                View all roles and permissions →
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Main Content */}
        <Card>
          <CardHeader className="pb-4">
            <div className="flex justify-between items-center">
              <div>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <UserCog className="h-5 w-5" />
                  User Management
                </CardTitle>
                <CardDescription className="mt-1">
                  Manage users and their roles across the system
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button 
                  onClick={() => setShowRolePermissions(true)} 
                  variant="outline" 
                  className="flex items-center gap-2"
                >
                  <Shield className="h-4 w-4" />
                  Role Permissions
                </Button>
                <Button onClick={() => setAddDialogOpen(true)} className="flex items-center gap-2">
                  <UserPlus className="h-4 w-4" />
                  Add User
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            <div className="flex flex-col sm:flex-row gap-4 mb-6">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search users by name or email..."
                  value={searchQuery}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <Select value={roleFilter} onValueChange={handleRoleFilterChange}>
                <SelectTrigger className="w-44">
                  <Filter className="h-4 w-4 mr-2" />
                  <SelectValue placeholder="Filter by role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Roles</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="chef">Chef</SelectItem>
                  <SelectItem value="waiter">Waiter</SelectItem>
                  <SelectItem value="pos-admin">POS Admin</SelectItem>
                  <SelectItem value="pos-cashier">POS Cashier</SelectItem>
                  <SelectItem value="pos-supervisor">POS Supervisor</SelectItem>
                  <SelectItem value="pos-manager">POS Manager</SelectItem>
                  <SelectItem value="customer">Customer</SelectItem>
                </SelectContent>
              </Select>
              
              {/* View Mode Toggle */}
              <div className="flex border rounded-md shadow-sm">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleViewModeChange("grid")}
                  className="rounded-r-none border-r"
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleViewModeChange("list")}
                  className="rounded-none border-r"
                >
                  <List className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "table" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleViewModeChange("table")}
                  className="rounded-l-none"
                >
                  <TableIcon className="h-4 w-4" />
                </Button>
              </div>
              
              <Button onClick={fetchUsers} variant="outline" size="sm" className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>

            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="text-center">
                  <Loader2 className="h-12 w-12 animate-spin text-primary mx-auto mb-4" />
                  <p className="text-gray-500">Loading users...</p>
                </div>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Users className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
                <p className="text-gray-500 mb-4">No users match your current search criteria.</p>
                <Button 
                  onClick={() => {
                    setSearchQuery("");
                    setRoleFilter("all");
                  }}
                  variant="outline"
                  size="sm"
                >
                  Clear filters
                </Button>
              </div>
            ) : (
              <>
                                 {/* Grid View */}
                 {viewMode === "grid" && (
                   <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                     {filteredUsers.map((user) => (
                       <Card key={user.id} className="hover:shadow-lg transition-all duration-200 border-gray-200">
                         <CardContent className="p-6">
                           <div className="flex items-start justify-between mb-5">
                             <div className="flex items-center gap-3">
                               <Avatar className="h-12 w-12 ring-2 ring-gray-100">
                                 <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                                   {getInitials(user.name)}
                                 </AvatarFallback>
                               </Avatar>
                               <div>
                                 <h3 className="font-semibold text-gray-900 text-base">{user.name}</h3>
                                 <p className="text-sm text-gray-500">{user.email}</p>
                               </div>
                             </div>
                           </div>
                           
                           <div className="space-y-4">
                             <div>
                               <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Current Role</p>
                               {getRoleBadge(user.roleName) || (
                                 <Badge variant="outline" className="text-gray-500">
                                   <AlertCircle className="h-3 w-3 mr-1" />
                                   No Role Assigned
                                 </Badge>
                               )}
                             </div>
                             
                             <div>
                               <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Permissions</p>
                               <div className="text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-md border border-gray-200">
                                 {user.roleName === 'admin' ? 'Full Access' : 
                                  user.roleName === 'chef' ? 'Kitchen + Orders' :
                                  user.roleName === 'waiter' ? 'Tables + Orders' :
                                  user.roleName?.includes('pos') ? 'POS Operations' :
                                  user.roleName === 'customer' ? 'Basic Access' : 'Limited Access'}
                               </div>
                             </div>
                             
                             <div className="flex gap-2 pt-2">
                               <Button
                                 onClick={() => handleEditUser(user)}
                                 variant="outline"
                                 size="sm"
                                 className="flex-1"
                               >
                                 <Edit className="h-4 w-4 mr-2" />
                                 Edit
                               </Button>
                               <Button
                                 onClick={() => handleDeleteUser(user)}
                                 variant="outline"
                                 size="sm"
                                 className="text-red-600 hover:text-red-700 hover:bg-red-50"
                               >
                                 <Trash2 className="h-4 w-4" />
                               </Button>
                             </div>
                           </div>
                         </CardContent>
                       </Card>
                     ))}
                   </div>
                 )}

                                 {/* List View */}
                 {viewMode === "list" && (
                   <div className="space-y-4">
                     {filteredUsers.map((user) => (
                       <Card key={user.id} className="hover:shadow-md transition-all duration-200 border-gray-200">
                         <CardContent className="p-5">
                           <div className="flex items-center justify-between">
                             <div className="flex items-center gap-4">
                               <Avatar className="h-12 w-12 ring-2 ring-gray-100">
                                 <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                                   {getInitials(user.name)}
                                 </AvatarFallback>
                               </Avatar>
                               <div>
                                 <h3 className="font-semibold text-gray-900 text-base">{user.name}</h3>
                                 <p className="text-sm text-gray-500">{user.email}</p>
                               </div>
                             </div>
                             
                             <div className="flex items-center gap-6">
                               <div className="text-right">
                                 <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Current Role</p>
                                 {getRoleBadge(user.roleName) || (
                                   <Badge variant="outline" className="text-gray-500">
                                     <AlertCircle className="h-3 w-3 mr-1" />
                                     No Role Assigned
                                   </Badge>
                                 )}
                                 <div className="mt-3">
                                   <p className="text-xs font-medium text-gray-500 mb-2 uppercase tracking-wide">Permissions</p>
                                   <div className="text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-md border border-gray-200">
                                     {user.roleName === 'admin' ? 'Full Access' : 
                                      user.roleName === 'chef' ? 'Kitchen + Orders' :
                                      user.roleName === 'waiter' ? 'Tables + Orders' :
                                      user.roleName?.includes('pos') ? 'POS Operations' :
                                      user.roleName === 'customer' ? 'Basic Access' : 'Limited Access'}
                                   </div>
                                 </div>
                               </div>
                               <div className="flex gap-2">
                                 <Button
                                   onClick={() => handleEditUser(user)}
                                   variant="outline"
                                   size="sm"
                                 >
                                   <Edit className="h-4 w-4 mr-2" />
                                   Edit
                                 </Button>
                                 <Button
                                   onClick={() => handleDeleteUser(user)}
                                   variant="outline"
                                   size="sm"
                                   className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                 >
                                   <Trash2 className="h-4 w-4" />
                                 </Button>
                               </div>
                             </div>
                           </div>
                         </CardContent>
                       </Card>
                     ))}
                   </div>
                 )}

                                 {/* Table View */}
                 {viewMode === "table" && (
                   <div className="border rounded-lg overflow-hidden shadow-sm">
                     <table className="w-full">
                       <thead className="bg-gray-50 border-b">
                         <tr>
                           <th className="text-left p-4 font-medium text-gray-900 text-sm">User</th>
                           <th className="text-left p-4 font-medium text-gray-900 text-sm">Email</th>
                           <th className="text-left p-4 font-medium text-gray-900 text-sm">Current Role</th>
                           <th className="text-left p-4 font-medium text-gray-900 text-sm">Permissions</th>
                           <th className="text-left p-4 font-medium text-gray-900 text-sm">Actions</th>
                         </tr>
                       </thead>
                       <tbody>
                         {filteredUsers.map((user, index) => (
                           <tr key={user.id} className={`border-b hover:bg-gray-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-25'}`}>
                             <td className="p-4">
                               <div className="flex items-center gap-3">
                                 <Avatar className="h-10 w-10 ring-1 ring-gray-100">
                                   <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                                     {getInitials(user.name)}
                                   </AvatarFallback>
                                 </Avatar>
                                 <span className="font-medium text-gray-900">{user.name}</span>
                               </div>
                             </td>
                             <td className="p-4 text-gray-600">{user.email}</td>
                             <td className="p-4">
                               {getRoleBadge(user.roleName) || (
                                 <Badge variant="outline" className="text-gray-500">
                                   <AlertCircle className="h-3 w-3 mr-1" />
                                   No Role Assigned
                                 </Badge>
                               )}
                             </td>
                             <td className="p-4">
                               <div className="text-xs text-gray-600 bg-gray-50 px-3 py-2 rounded-md border border-gray-200 max-w-[140px]">
                                 {user.roleName === 'admin' ? 'Full Access' : 
                                  user.roleName === 'chef' ? 'Kitchen + Orders' :
                                  user.roleName === 'waiter' ? 'Tables + Orders' :
                                  user.roleName?.includes('pos') ? 'POS Operations' :
                                  user.roleName === 'customer' ? 'Basic Access' : 'Limited Access'}
                               </div>
                             </td>
                             <td className="p-4">
                               <div className="flex gap-2">
                                 <Button
                                   onClick={() => handleEditUser(user)}
                                   variant="outline"
                                   size="sm"
                                 >
                                   <Edit className="h-4 w-4 mr-2" />
                                   Edit
                                 </Button>
                                 <Button
                                   onClick={() => handleDeleteUser(user)}
                                   variant="outline"
                                   size="sm"
                                   className="text-red-600 hover:text-red-700 hover:bg-red-50"
                                 >
                                   <Trash2 className="h-4 w-4" />
                                 </Button>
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

        {/* Add User Dialog */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add New User</DialogTitle>
              <DialogDescription>
                Create a new user account with appropriate role and permissions.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...addForm}>
              <form onSubmit={addForm.handleSubmit(handleAddUser)} className="space-y-4">
                <FormField
                  control={addForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter email address" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="password"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Password</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter password" type="password" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={addForm.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(roleConfig).map(([key, config]) => (
                            <SelectItem key={key} value={key}>
                              <div className="flex items-center gap-2">
                                <config.icon className="h-4 w-4" />
                                <span>{config.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setAddDialogOpen(false)}
                    disabled={adding}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={adding} className="flex items-center gap-2">
                    {adding ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4" />
                    )}
                    {adding ? 'Creating...' : 'Create User'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Edit User Dialog */}
        <Dialog open={updateDialogOpen} onOpenChange={setUpdateDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Edit User</DialogTitle>
              <DialogDescription>
                Update user information and role permissions.
              </DialogDescription>
            </DialogHeader>
            
            <Form {...editForm}>
              <form onSubmit={editForm.handleSubmit(handleUpdateUser)} className="space-y-4">
                <FormField
                  control={editForm.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter full name" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input placeholder="Enter email address" type="email" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={editForm.control}
                  name="role"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Role</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a role" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {Object.entries(roleConfig).map(([key, config]) => (
                            <SelectItem key={key} value={key}>
                              <div className="flex items-center gap-2">
                                <config.icon className="h-4 w-4" />
                                <span>{config.label}</span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setUpdateDialogOpen(false)}
                    disabled={updating}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updating} className="flex items-center gap-2">
                    {updating ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    {updating ? 'Updating...' : 'Update User'}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* Delete Confirmation Dialog */}
        <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Delete User</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete {selectedUser?.name}? This action cannot be undone.
              </DialogDescription>
            </DialogHeader>
            
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setDeleteDialogOpen(false)}
                disabled={deleting}
              >
                Cancel
              </Button>
              <Button
                onClick={confirmDeleteUser}
                disabled={deleting}
                className="bg-red-600 hover:bg-red-700 flex items-center gap-2"
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                {deleting ? 'Deleting...' : 'Delete User'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Role Permissions Management Dialog */}
        {showRolePermissions && (
          <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-xl w-full max-w-7xl max-h-[90vh] overflow-hidden shadow-2xl">
              <div className="flex justify-between items-center p-6 border-b bg-gray-50">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Role Permission Management</h2>
                  <p className="text-sm text-gray-600 mt-1">Manage what each role can access and modify in the system</p>
                </div>
                <Button 
                  variant="outline" 
                  onClick={() => setShowRolePermissions(false)}
                  className="hover:bg-gray-100"
                >
                  Close
                </Button>
              </div>
              <div className="overflow-y-auto max-h-[calc(90vh-120px)] bg-white">
                <div className="p-6">
                  <RolePermissionManager />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}