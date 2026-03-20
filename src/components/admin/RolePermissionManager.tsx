import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../ui/card";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "../ui/accordion";
import {
  Shield,
  Users,
  Settings,
  Save,
  RefreshCw,
  Copy,
  Trash2,
  Plus,
  Edit,
  Eye,
  Lock,
  Unlock,
  CheckCircle,
  AlertCircle,
  Info,
  Loader2,
} from "lucide-react";
import {
  Permission,
  PERMISSION_GROUPS,
  PERMISSION_DESCRIPTIONS,
  DEFAULT_ROLE_PERMISSIONS,
  RolePermissions,
} from "../../types/permissions";
import { settingsApi } from "../../lib/api/settings";

interface RolePermissionManagerProps {
  onPermissionsUpdate?: (rolePermissions: RolePermissions[]) => void;
}

export function RolePermissionManager({ onPermissionsUpdate }: RolePermissionManagerProps) {
  const [rolePermissions, setRolePermissions] = useState<RolePermissions[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedRole, setSelectedRole] = useState<RolePermissions | null>(null);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [createRoleDialogOpen, setCreateRoleDialogOpen] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [newRoleDescription, setNewRoleDescription] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("overview");
  const [discountLimits, setDiscountLimits] = useState<Record<number, number>>({});
  const [discountDialogOpen, setDiscountDialogOpen] = useState(false);
  const [editingDiscountRole, setEditingDiscountRole] = useState<number | null>(null);
  const [discountLimitValue, setDiscountLimitValue] = useState(0);

  // Role number mapping
  const roleNameToNumber: Record<string, number> = {
    admin: 0,
    chef: 1,
    waiter: 2,
    "pos-admin": 3,
    customer: 4,
    "pos-cashier": 5,
    "pos-supervisor": 6,
    "pos-manager": 7,
  };

  // Initialize with default role permissions and fetch discount limits
  useEffect(() => {
    initializeRolePermissions();
    fetchDiscountLimits();
  }, []);

  const fetchDiscountLimits = async () => {
    try {
      const limits = await settingsApi.getRoleDiscountLimits();
      setDiscountLimits(limits);
    } catch (error) {
      console.error('Error fetching discount limits:', error);
    }
  };

  const getDiscountLimit = (roleName: string): number => {
    const roleNumber = roleNameToNumber[roleName];
    return discountLimits[roleNumber] ?? 0;
  };

  const getRoleDescription = (roleName: string, baseDescription: string): string => {
    const discountLimit = getDiscountLimit(roleName);
    if (discountLimit > 0) {
      // Update description to include dynamic discount limit
      if (roleName === "pos-cashier") {
        return `Basic POS operations with limited discount authority (${discountLimit}%)`;
      } else if (roleName === "pos-supervisor") {
        return `Supervisory POS operations with moderate discount authority (${discountLimit}%)`;
      } else if (roleName === "pos-manager") {
        return `Managerial POS operations with high discount authority (${discountLimit}%)`;
      }
    }
    return baseDescription;
  };

  const handleEditDiscount = (roleName: string) => {
    const roleNumber = roleNameToNumber[roleName];
    setEditingDiscountRole(roleNumber);
    setDiscountLimitValue(getDiscountLimit(roleName));
    setDiscountDialogOpen(true);
  };

  const handleSaveDiscount = async () => {
    if (editingDiscountRole === null) return;

    try {
      const updatedLimits = {
        ...discountLimits,
        [editingDiscountRole]: discountLimitValue
      };
      await settingsApi.updateRoleDiscountLimits(updatedLimits);
      setDiscountLimits(updatedLimits);
      toast.success("Discount limit updated successfully");
      setDiscountDialogOpen(false);
      
      // Update role descriptions
      const updatedRoles = rolePermissions.map(role => ({
        ...role,
        description: getRoleDescription(role.roleName, role.description || "")
      }));
      setRolePermissions(updatedRoles);
    } catch (error) {
      console.error('Error updating discount limit:', error);
      toast.error("Failed to update discount limit");
    }
  };

  const initializeRolePermissions = () => {
    const baseDescriptions: Record<string, string> = {
      admin: "Full system access and control",
      chef: "Kitchen management and order processing",
      waiter: "Table service and order management",
      "pos-admin": "Legacy POS admin role",
      customer: "Basic customer access",
      "pos-cashier": "Basic POS operations with limited discount authority",
      "pos-supervisor": "Supervisory POS operations with moderate discount authority",
      "pos-manager": "Managerial POS operations with high discount authority",
    };

    const defaultRoles: RolePermissions[] = Object.entries(DEFAULT_ROLE_PERMISSIONS).map(
      ([roleName, permissions], index) => ({
        roleId: index,
        roleName,
        permissions,
        isCustom: false,
        description: getRoleDescription(roleName, baseDescriptions[roleName] || "Custom role"),
      })
    );

    // Add admin role with all permissions
    const adminRole: RolePermissions = {
      roleId: -1, // Special ID for admin
      roleName: "admin",
      permissions: Object.values(Permission),
      isCustom: false,
      description: "Full system access and control",
    };

    setRolePermissions([adminRole, ...defaultRoles]);
    setLoading(false);
  };

  const handlePermissionToggle = (roleId: number, permission: Permission, checked: boolean) => {
    setRolePermissions(prev => 
      prev.map(role => {
        if (role.roleId === roleId) {
          const newPermissions = checked
            ? [...role.permissions, permission]
            : role.permissions.filter(p => p !== permission);
          
          return { ...role, permissions: newPermissions };
        }
        return role;
      })
    );
  };

  const handleGroupPermissionToggle = (roleId: number, groupPermissions: Permission[], checked: boolean) => {
    setRolePermissions(prev => 
      prev.map(role => {
        if (role.roleId === roleId) {
          let newPermissions = [...role.permissions];
          
          if (checked) {
            // Add all group permissions that aren't already present
            groupPermissions.forEach(permission => {
              if (!newPermissions.includes(permission)) {
                newPermissions.push(permission);
              }
            });
          } else {
            // Remove all group permissions
            newPermissions = newPermissions.filter(p => !groupPermissions.includes(p));
          }
          
          return { ...role, permissions: newPermissions };
        }
        return role;
      })
    );
  };

  const handleSavePermissions = async () => {
    setSaving(true);
    try {
      // Here you would typically save to backend
      // For now, we'll just simulate saving
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast.success("Role permissions updated successfully!");
      
      if (onPermissionsUpdate) {
        onPermissionsUpdate(rolePermissions);
      }
    } catch (error) {
      console.error("Error saving permissions:", error);
      toast.error("Failed to save permissions");
    } finally {
      setSaving(false);
    }
  };

  const handleCreateRole = async () => {
    if (!newRoleName.trim()) {
      toast.error("Role name is required");
      return;
    }

    const newRole: RolePermissions = {
      roleId: Date.now(), // Simple ID generation
      roleName: newRoleName.trim().toLowerCase().replace(/\s+/g, '-'),
      permissions: [],
      isCustom: true,
      description: newRoleDescription.trim() || "Custom role",
    };

    setRolePermissions(prev => [...prev, newRole]);
    setCreateRoleDialogOpen(false);
    setNewRoleName("");
    setNewRoleDescription("");
    toast.success(`Role "${newRole.roleName}" created successfully!`);
  };

  const handleDeleteRole = async (roleId: number) => {
    const role = rolePermissions.find(r => r.roleId === roleId);
    if (!role) return;

    if (role.roleName === "admin") {
      toast.error("Cannot delete admin role");
      return;
    }

    setRolePermissions(prev => prev.filter(r => r.roleId !== roleId));
    toast.success(`Role "${role.roleName}" deleted successfully!`);
  };

  const handleCopyRole = (roleId: number) => {
    const role = rolePermissions.find(r => r.roleId === roleId);
    if (!role) return;

    const copiedRole: RolePermissions = {
      roleId: Date.now(),
      roleName: `${role.roleName}-copy`,
      permissions: [...role.permissions],
      isCustom: true,
      description: `Copy of ${role.description}`,
    };

    setRolePermissions(prev => [...prev, copiedRole]);
    toast.success(`Role "${role.roleName}" copied successfully!`);
  };

  const handleResetToDefault = (roleId: number) => {
    const role = rolePermissions.find(r => r.roleId === roleId);
    if (!role) return;

    const defaultPermissions = DEFAULT_ROLE_PERMISSIONS[role.roleName] || [];
    
    setRolePermissions(prev => 
      prev.map(r => 
        r.roleId === roleId 
          ? { ...r, permissions: defaultPermissions }
          : r
      )
    );

    toast.success(`Role "${role.roleName}" reset to default permissions!`);
  };

  const filteredRoles = rolePermissions.filter(role =>
    role.roleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    role.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const getPermissionCount = (role: RolePermissions) => {
    return role.permissions.length;
  };

  const getTotalPermissions = () => Object.values(Permission).length;

  const getRoleIcon = (roleName: string) => {
    const icons: Record<string, React.ReactNode> = {
      admin: <Shield className="h-4 w-4" />,
      chef: <Users className="h-4 w-4" />,
      waiter: <Users className="h-4 w-4" />,
      "pos-admin": <Settings className="h-4 w-4" />,
      customer: <Users className="h-4 w-4" />,
      "pos-cashier": <Settings className="h-4 w-4" />,
      "pos-supervisor": <Settings className="h-4 w-4" />,
      "pos-manager": <Settings className="h-4 w-4" />,
    };
    return icons[roleName] || <Users className="h-4 w-4" />;
  };

  const getRoleColor = (roleName: string) => {
    const colors: Record<string, string> = {
      admin: "bg-red-100 text-red-800 border-red-200",
      chef: "bg-orange-100 text-orange-800 border-orange-200",
      waiter: "bg-blue-100 text-blue-800 border-blue-200",
      "pos-admin": "bg-purple-100 text-purple-800 border-purple-200",
      customer: "bg-gray-100 text-gray-800 border-gray-200",
      "pos-cashier": "bg-green-100 text-green-800 border-green-200",
      "pos-supervisor": "bg-yellow-100 text-yellow-800 border-yellow-200",
      "pos-manager": "bg-indigo-100 text-indigo-800 border-indigo-200",
    };
    return colors[roleName] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Action Buttons */}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          onClick={() => setCreateRoleDialogOpen(true)}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          Create Role
        </Button>
        <Button
          onClick={handleSavePermissions}
          disabled={saving}
          className="flex items-center gap-2"
        >
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* Search */}
      <div className="relative">
        <Input
          placeholder="Search roles..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="pl-10"
        />
        <Users className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="detailed">Detailed View</TabsTrigger>
          <TabsTrigger value="bulk">Bulk Operations</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredRoles.map((role) => (
              <Card key={role.roleId} className="hover:shadow-lg transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getRoleIcon(role.roleName)}
                      <CardTitle className="text-lg capitalize">{role.roleName}</CardTitle>
                    </div>
                    <Badge 
                      variant={role.isCustom ? "secondary" : "default"}
                      className={getRoleColor(role.roleName)}
                    >
                      {role.isCustom ? "Custom" : "System"}
                    </Badge>
                  </div>
                  <CardDescription className="text-sm">
                    {getRoleDescription(role.roleName, role.description || "")}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Permissions:</span>
                    <span className="font-medium">
                      {getPermissionCount(role)} / {getTotalPermissions()}
                    </span>
                  </div>
                  {(role.roleName === "pos-cashier" || role.roleName === "pos-supervisor" || role.roleName === "pos-manager" || role.roleName === "admin") && (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Discount Limit:</span>
                      <div className="flex items-center gap-2">
                        <span className="font-medium">{getDiscountLimit(role.roleName)}%</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditDiscount(role.roleName)}
                          className="h-6 w-6 p-0"
                          title="Edit discount limit"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedRole(role);
                        setEditDialogOpen(true);
                      }}
                      className="flex-1"
                    >
                      <Edit className="h-4 w-4 mr-1" />
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleCopyRole(role.roleId)}
                      disabled={role.roleName === "admin"}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleResetToDefault(role.roleId)}
                      disabled={role.roleName === "admin"}
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                    {role.isCustom && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeleteRole(role.roleId)}
                        className="text-destructive hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Detailed Tab */}
        <TabsContent value="detailed" className="space-y-4">
          <div className="space-y-4">
            {filteredRoles.map((role) => (
              <Card key={role.roleId}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {getRoleIcon(role.roleName)}
                      <h3 className="text-lg font-semibold capitalize">{role.roleName}</h3>
                      <Badge className={getRoleColor(role.roleName)}>
                        {role.isCustom ? "Custom" : "System"}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {getPermissionCount(role)} / {getTotalPermissions()} permissions
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">{role.description}</p>
                </CardHeader>
                <CardContent>
                  <Accordion type="single" collapsible className="w-full">
                    {Object.entries(PERMISSION_GROUPS).map(([groupKey, group]) => (
                      <AccordionItem key={groupKey} value={groupKey}>
                        <AccordionTrigger className="text-sm font-medium">
                          <div className="flex items-center gap-2">
                            <span>{group.name}</span>
                            <Badge variant="secondary" className="text-xs">
                              {group.permissions.filter(p => role.permissions.includes(p)).length} / {group.permissions.length}
                            </Badge>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-2 pt-2">
                            <div className="flex items-center gap-2 mb-2">
                              <Checkbox
                                checked={group.permissions.every(p => role.permissions.includes(p))}
                                onCheckedChange={(checked) => 
                                  handleGroupPermissionToggle(role.roleId, group.permissions, !!checked)
                                }
                              />
                              <span className="text-xs text-muted-foreground">
                                Select all {group.name.toLowerCase()} permissions
                              </span>
                            </div>
                            <div className="grid grid-cols-1 gap-2">
                              {group.permissions.map((permission) => (
                                <div key={permission} className="flex items-center gap-2">
                                  <Checkbox
                                    checked={role.permissions.includes(permission)}
                                    onCheckedChange={(checked) => 
                                      handlePermissionToggle(role.roleId, permission, !!checked)
                                    }
                                  />
                                  <span className="text-sm">{permission}</span>
                                  <span className="text-xs text-muted-foreground">
                                    {PERMISSION_DESCRIPTIONS[permission]}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        {/* Bulk Operations Tab */}
        <TabsContent value="bulk" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Bulk Permission Operations</CardTitle>
              <CardDescription>
                Apply permissions to multiple roles at once
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium mb-2">Select Roles</h4>
                  <div className="space-y-2">
                    {filteredRoles.map((role) => (
                      <div key={role.roleId} className="flex items-center gap-2">
                        <Checkbox id={`role-${role.roleId}`} />
                        <label htmlFor={`role-${role.roleId}`} className="text-sm capitalize">
                          {role.roleName}
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <h4 className="font-medium mb-2">Select Permission Group</h4>
                  <Select>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose permission group" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(PERMISSION_GROUPS).map(([key, group]) => (
                        <SelectItem key={key} value={key}>
                          {group.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button className="w-full mt-2" variant="outline">
                    Apply to Selected Roles
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Edit Role Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Role: {selectedRole?.roleName}</DialogTitle>
            <DialogDescription>
              Modify permissions for the {selectedRole?.roleName} role
            </DialogDescription>
          </DialogHeader>
          
          {selectedRole && (
            <div className="space-y-4">
              <Accordion type="multiple" className="w-full">
                {Object.entries(PERMISSION_GROUPS).map(([groupKey, group]) => (
                  <AccordionItem key={groupKey} value={groupKey}>
                    <AccordionTrigger className="text-sm font-medium">
                      <div className="flex items-center gap-2">
                        <span>{group.name}</span>
                        <Badge variant="secondary" className="text-xs">
                          {group.permissions.filter(p => selectedRole.permissions.includes(p)).length} / {group.permissions.length}
                        </Badge>
                      </div>
                    </AccordionTrigger>
                    <AccordionContent>
                      <div className="space-y-2 pt-2">
                        <div className="flex items-center gap-2 mb-2">
                          <Checkbox
                            checked={group.permissions.every(p => selectedRole.permissions.includes(p))}
                            onCheckedChange={(checked) => {
                              const updatedRole = { ...selectedRole };
                              if (checked) {
                                updatedRole.permissions = [...new Set([...updatedRole.permissions, ...group.permissions])];
                              } else {
                                updatedRole.permissions = updatedRole.permissions.filter(p => !group.permissions.includes(p));
                              }
                              setSelectedRole(updatedRole);
                            }}
                          />
                          <span className="text-xs text-muted-foreground">
                            Select all {group.name.toLowerCase()} permissions
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {group.permissions.map((permission) => (
                            <div key={permission} className="flex items-center gap-2">
                              <Checkbox
                                checked={selectedRole.permissions.includes(permission)}
                                onCheckedChange={(checked) => {
                                  const updatedRole = { ...selectedRole };
                                  if (checked) {
                                    updatedRole.permissions = [...updatedRole.permissions, permission];
                                  } else {
                                    updatedRole.permissions = updatedRole.permissions.filter(p => p !== permission);
                                  }
                                  setSelectedRole(updatedRole);
                                }}
                              />
                              <span className="text-sm">{permission}</span>
                              <span className="text-xs text-muted-foreground">
                                {PERMISSION_DESCRIPTIONS[permission]}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          )}
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                if (selectedRole) {
                  setRolePermissions(prev => 
                    prev.map(role => 
                      role.roleId === selectedRole.roleId ? selectedRole : role
                    )
                  );
                  setEditDialogOpen(false);
                  toast.success(`Role "${selectedRole.roleName}" updated successfully!`);
                }
              }}
            >
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Role Dialog */}
      <Dialog open={createRoleDialogOpen} onOpenChange={setCreateRoleDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Role</DialogTitle>
            <DialogDescription>
              Create a custom role with specific permissions
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium">Role Name</label>
              <Input
                placeholder="e.g., senior-waiter"
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Description</label>
              <Input
                placeholder="e.g., Senior waiter with additional privileges"
                value={newRoleDescription}
                onChange={(e) => setNewRoleDescription(e.target.value)}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateRoleDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateRole}>
              Create Role
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount Limit Dialog */}
      <Dialog open={discountDialogOpen} onOpenChange={setDiscountDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Discount Limit</DialogTitle>
            <DialogDescription>
              Set the maximum discount percentage allowed for this role
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Discount Limit (%)</label>
              <Input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={discountLimitValue}
                onChange={(e) => setDiscountLimitValue(Number(e.target.value))}
                placeholder="Enter discount limit"
              />
              <p className="text-xs text-muted-foreground">
                Maximum discount percentage this role can apply (0-100%)
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDiscountDialogOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleSaveDiscount}
              disabled={discountLimitValue < 0 || discountLimitValue > 100}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
