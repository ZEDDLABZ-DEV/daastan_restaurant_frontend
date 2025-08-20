import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { authApi, UserRole } from "../../lib/api/user";
import { toast } from "sonner";
import { usePermissionContext } from "../providers/PermissionProvider";
import { Permission } from "../../types/permissions";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Avatar, AvatarFallback } from "../ui/avatar";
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
  Table as TableIcon
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";

interface User {
  id: number;
  name: string;
  email: string;
  role: number;
  roleName: string;
  createdAt?: string;
  updatedAt?: string;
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
    description: "Basic POS operations with limited discount authority (5%)"
  },
  "pos-supervisor": { 
    label: "POS Supervisor", 
    color: "bg-yellow-100 text-yellow-800 border-yellow-200", 
    icon: ShoppingCart,
    description: "Supervisory POS operations with moderate discount authority (15%)"
  },
  "pos-manager": { 
    label: "POS Manager", 
    color: "bg-indigo-100 text-indigo-800 border-indigo-200", 
    icon: ShoppingCart,
    description: "Managerial POS operations with high discount authority (25%)"
  }
};

export function UserRoleManager() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [selectedRole, setSelectedRole] = useState<string>("");
  const [updateDialogOpen, setUpdateDialogOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  
  // Permission checking
  const { hasPermission } = usePermissionContext();
  const canManageRoles = hasPermission(Permission.USER_ROLE_MANAGE);
  const canUpdateUsers = hasPermission(Permission.USER_UPDATE);

  // Get state from URL parameters with defaults
  const searchQuery = searchParams.get("search") || "";
  const roleFilter = searchParams.get("role") || "all";
  const viewMode = (searchParams.get("view") as "grid" | "list" | "table") || "grid";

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

  const handleRoleUpdate = (user: User) => {
    setSelectedUser(user);
    setSelectedRole(user.roleName);
    setUpdateDialogOpen(true);
  };

  const updateRole = async () => {
    if (!selectedUser || !selectedRole) {
      toast.error("Please select both a user and a role");
      return;
    }

    if (selectedUser.roleName === selectedRole) {
      toast.info("No changes to update");
      setUpdateDialogOpen(false);
      return;
    }

    try {
      setUpdating(true);
      const response = await authApi.updateUserRole(
        selectedUser.id, 
        selectedRole as UserRole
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
      console.error("Error updating role:", error);
      toast.error("Failed to update user role");
    } finally {
      setUpdating(false);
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
      <Badge className={`${config.color} flex items-center gap-1`}>
        <IconComponent className="h-3 w-3" />
        {config.label}
      </Badge>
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
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Total Users</p>
                <p className="text-2xl font-bold text-blue-800">{stats.total}</p>
              </div>
              <Users className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-red-50 to-red-100 border-red-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-red-600">Admins</p>
                <p className="text-2xl font-bold text-red-800">{stats.admin}</p>
              </div>
              <Shield className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-orange-600">Chefs</p>
                <p className="text-2xl font-bold text-orange-800">{stats.chef}</p>
              </div>
              <ChefHat className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-600">Waiters</p>
                <p className="text-2xl font-bold text-blue-800">{stats.waiter}</p>
              </div>
              <UserCheck className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-600">POS Admins</p>
                <p className="text-2xl font-bold text-purple-800">{stats.posAdmin}</p>
              </div>
              <ShoppingCart className="h-8 w-8 text-purple-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-gray-50 to-gray-100 border-gray-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Customers</p>
                <p className="text-2xl font-bold text-gray-800">{stats.customer}</p>
              </div>
              <Users className="h-8 w-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>
        
        <Card className="bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-yellow-600">No Role</p>
                <p className="text-2xl font-bold text-yellow-800">{stats.noRole}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserCog className="h-5 w-5" />
            User Role Management
          </CardTitle>
          <CardDescription>
            Manage user roles and permissions across the system
          </CardDescription>
        </CardHeader>
        <CardContent>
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
            <div className="flex gap-2">
              <Select value={roleFilter} onValueChange={handleRoleFilterChange}>
                <SelectTrigger className="w-40">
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
              <div className="flex border rounded-md">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleViewModeChange("grid")}
                  className="rounded-r-none"
                >
                  <Grid3X3 className="h-4 w-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="sm"
                  onClick={() => handleViewModeChange("list")}
                  className="rounded-none"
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
              
              <Button
                variant="outline"
                onClick={fetchUsers}
                disabled={loading}
                className="flex items-center gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>

          {/* Users Grid */}
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <Users className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No users found</h3>
              <p className="text-gray-500">
                {searchQuery || roleFilter !== "all" 
                  ? "Try adjusting your search or filter criteria"
                  : "No users have been added to the system yet"
                }
              </p>
            </div>
          ) : (
            <>
              {/* Grid View */}
              {viewMode === "grid" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredUsers.map((user) => (
                    <Card key={user.id} className="hover:shadow-lg transition-shadow duration-200">
                      <CardContent className="p-6">
                        <div className="flex items-start justify-between mb-4">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-12 w-12">
                              <AvatarFallback className="bg-primary text-primary-foreground">
                                {getInitials(user.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-semibold text-gray-900">{user.name}</h3>
                              <p className="text-sm text-gray-500">{user.email}</p>
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-1">Current Role</p>
                            {getRoleBadge(user.roleName) || (
                              <Badge variant="outline" className="text-gray-500">
                                <AlertCircle className="h-3 w-3 mr-1" />
                                No Role Assigned
                              </Badge>
                            )}
                          </div>
                          
                          {canUpdateUsers && (
                            <Button
                              onClick={() => handleRoleUpdate(user)}
                              variant="outline"
                              size="sm"
                              className="w-full"
                            >
                              <Settings className="h-4 w-4 mr-2" />
                              Update Role
                            </Button>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* List View */}
              {viewMode === "list" && (
                <div className="space-y-3">
                  {filteredUsers.map((user) => (
                    <Card key={user.id} className="hover:shadow-md transition-shadow duration-200">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-4">
                            <Avatar className="h-10 w-10">
                              <AvatarFallback className="bg-primary text-primary-foreground">
                                {getInitials(user.name)}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <h3 className="font-semibold text-gray-900">{user.name}</h3>
                              <p className="text-sm text-gray-500">{user.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <p className="text-xs font-medium text-gray-500 mb-1">Current Role</p>
                              {getRoleBadge(user.roleName) || (
                                <Badge variant="outline" className="text-gray-500">
                                  <AlertCircle className="h-3 w-3 mr-1" />
                                  No Role Assigned
                                </Badge>
                              )}
                            </div>
                            <Button
                              onClick={() => handleRoleUpdate(user)}
                              variant="outline"
                              size="sm"
                            >
                              <Settings className="h-4 w-4 mr-2" />
                              Update Role
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}

              {/* Table View */}
              {viewMode === "table" && (
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b">
                      <tr>
                        <th className="text-left p-4 font-medium text-gray-900">User</th>
                        <th className="text-left p-4 font-medium text-gray-900">Email</th>
                        <th className="text-left p-4 font-medium text-gray-900">Current Role</th>
                        <th className="text-left p-4 font-medium text-gray-900">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredUsers.map((user, index) => (
                        <tr key={user.id} className={`border-b hover:bg-gray-50 transition-colors ${index % 2 === 0 ? 'bg-white' : 'bg-gray-25'}`}>
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <Avatar className="h-8 w-8">
                                <AvatarFallback className="bg-primary text-primary-foreground text-xs">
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
                            {canUpdateUsers && (
                              <Button
                                onClick={() => handleRoleUpdate(user)}
                                variant="outline"
                                size="sm"
                              >
                                <Settings className="h-4 w-4 mr-2" />
                                Update Role
                              </Button>
                            )}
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

      {/* Update Role Dialog */}
      <Dialog open={updateDialogOpen} onOpenChange={setUpdateDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update User Role</DialogTitle>
            <DialogDescription>
              Change the role for {selectedUser?.name} to control their system access and permissions.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary text-primary-foreground">
                  {selectedUser ? getInitials(selectedUser.name) : ''}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="font-medium">{selectedUser?.name}</p>
                <p className="text-sm text-gray-500">{selectedUser?.email}</p>
              </div>
            </div>
            
            <div>
              <p className="text-sm font-medium mb-2">Current Role</p>
              {selectedUser && getRoleBadge(selectedUser.roleName)}
            </div>
            
            <div>
              <p className="text-sm font-medium mb-2">New Role</p>
              <Select value={selectedRole} onValueChange={setSelectedRole}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a new role" />
                </SelectTrigger>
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
              
              {selectedRole && roleConfig[selectedRole as keyof typeof roleConfig] && (
                <p className="text-xs text-gray-500 mt-1">
                  {roleConfig[selectedRole as keyof typeof roleConfig].description}
                </p>
              )}
            </div>
          </div>
          
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setUpdateDialogOpen(false)}
              disabled={updating}
            >
              Cancel
            </Button>
            {canUpdateUsers && (
              <Button
                onClick={updateRole}
                disabled={updating || !selectedRole || selectedUser?.roleName === selectedRole}
                className="flex items-center gap-2"
              >
                {updating ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle className="h-4 w-4" />
                )}
                {updating ? 'Updating...' : 'Update Role'}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
} 