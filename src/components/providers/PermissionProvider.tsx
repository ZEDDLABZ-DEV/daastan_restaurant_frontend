import { ReactNode, createContext, useContext, useEffect, useState, useMemo } from "react";
import { useAuth } from "../../lib/AuthContext";
import { Permission, RolePermissions, DEFAULT_ROLE_PERMISSIONS } from "../../types/permissions";

interface PermissionContextType {
  rolePermissions: RolePermissions[];
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  getUserPermissions: () => Permission[];
  canAccessRoute: (requiredPermissions: Permission[]) => boolean;
  updateRolePermissions: (permissions: RolePermissions[]) => void;
  refreshPermissions: () => void;
}

const PermissionContext = createContext<PermissionContextType | null>(null);

interface PermissionProviderProps {
  children: ReactNode;
}

export function PermissionProvider({ children }: PermissionProviderProps) {
  const { userRole, isAuthenticated } = useAuth();
  const [rolePermissions, setRolePermissions] = useState<RolePermissions[]>([]);
  const [userPermissions, setUserPermissions] = useState<Permission[]>([]);

  // Initialize role permissions
  useEffect(() => {
    initializeRolePermissions();
  }, []);

  // Update user permissions when role changes
  useEffect(() => {
    if (isAuthenticated && userRole !== null) {
      updateUserPermissions();
    }
  }, [isAuthenticated, userRole, rolePermissions]);

  const initializeRolePermissions = () => {
    // Create admin role with all permissions
    const adminRole: RolePermissions = {
      roleId: -1,
      roleName: "admin",
      permissions: Object.values(Permission),
      isCustom: false,
      description: "Full system access and control",
    };

    // Create other roles with default permissions
    const defaultRoles: RolePermissions[] = Object.entries(DEFAULT_ROLE_PERMISSIONS).map(
      ([roleName, permissions], index) => ({
        roleId: index,
        roleName,
        permissions,
        isCustom: false,
        description: getRoleDescription(roleName),
      })
    );

    setRolePermissions([adminRole, ...defaultRoles]);
  };

  const getRoleDescription = (roleName: string): string => {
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
    // Return base description - discount limits will be shown dynamically where needed
    return baseDescriptions[roleName] || "Custom role";
  };

  const updateUserPermissions = () => {
    if (!userRole) {
      setUserPermissions([]);
      return;
    }

    // Find the role permissions for the current user
    const roleName = getRoleNameFromNumber(userRole);
    const role = rolePermissions.find(r => r.roleName === roleName);
    
    if (role) {
      setUserPermissions(role.permissions);
    } else {
      // Fallback to default permissions for the role
      const defaultPermissions = DEFAULT_ROLE_PERMISSIONS[roleName] || [];
      setUserPermissions(defaultPermissions);
    }
  };

  const getRoleNameFromNumber = (roleNumber: number): string => {
    const roleMap: Record<number, string> = {
      0: "admin",
      1: "chef",
      2: "waiter",
      3: "pos-admin",
      4: "customer",
      5: "pos-cashier",
      6: "pos-supervisor",
      7: "pos-manager",
    };
    return roleMap[roleNumber] || "customer";
  };

  const hasPermission = (permission: Permission): boolean => {
    return userPermissions.includes(permission);
  };

  const hasAnyPermission = (permissions: Permission[]): boolean => {
    return permissions.some(permission => userPermissions.includes(permission));
  };

  const hasAllPermissions = (permissions: Permission[]): boolean => {
    return permissions.every(permission => userPermissions.includes(permission));
  };

  const getUserPermissions = (): Permission[] => {
    return [...userPermissions];
  };

  const canAccessRoute = (requiredPermissions: Permission[]): boolean => {
    if (!isAuthenticated) return false;
    if (requiredPermissions.length === 0) return true;
    return hasAnyPermission(requiredPermissions);
  };

  const updateRolePermissions = (permissions: RolePermissions[]) => {
    setRolePermissions(permissions);
    // Update user permissions if the current user's role was modified
    updateUserPermissions();
  };

  const refreshPermissions = () => {
    updateUserPermissions();
  };

  const contextValue = useMemo(() => ({
    rolePermissions,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    getUserPermissions,
    canAccessRoute,
    updateRolePermissions,
    refreshPermissions,
  }), [rolePermissions, userPermissions, isAuthenticated]);

  return (
    <PermissionContext.Provider value={contextValue}>
      {children}
    </PermissionContext.Provider>
  );
}

// Hook to use the permission context
export function usePermissionContext() {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error("usePermissionContext must be used within a PermissionProvider");
  }
  return context;
}
