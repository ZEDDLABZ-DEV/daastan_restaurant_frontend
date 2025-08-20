import { useContext, useMemo } from "react";
import { useAuth } from "../lib/AuthContext";
import { Permission, RolePermissions } from "../types/permissions";

// Context for role permissions
interface PermissionContextType {
  rolePermissions: RolePermissions[];
  hasPermission: (permission: Permission) => boolean;
  hasAnyPermission: (permissions: Permission[]) => boolean;
  hasAllPermissions: (permissions: Permission[]) => boolean;
  getUserPermissions: () => Permission[];
  canAccessRoute: (requiredPermissions: Permission[]) => boolean;
}

// Create a context for permissions
import { createContext } from "react";
export const PermissionContext = createContext<PermissionContextType | null>(null);

// Hook to use permissions
export function usePermissions() {
  const context = useContext(PermissionContext);
  if (!context) {
    throw new Error("usePermissions must be used within a PermissionProvider");
  }
  return context;
}

// Hook to check specific permissions
export function usePermissionCheck() {
  const { userRole } = useAuth();
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions();

  return useMemo(() => ({
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    userRole,
  }), [hasPermission, hasAnyPermission, hasAllPermissions, userRole]);
}

// Hook for route protection
export function useRouteProtection(requiredPermissions: Permission[]) {
  const { canAccessRoute } = usePermissions();
  
  return useMemo(() => ({
    canAccess: canAccessRoute(requiredPermissions),
  }), [canAccessRoute, requiredPermissions]);
}

// Hook for component-level permission checking
export function useComponentPermission(permission: Permission) {
  const { hasPermission } = usePermissions();
  
  return useMemo(() => ({
    canRender: hasPermission(permission),
  }), [hasPermission, permission]);
}

// Hook for multiple permission checking
export function useMultiplePermissions(permissions: Permission[]) {
  const { hasAllPermissions, hasAnyPermission } = usePermissions();
  
  return useMemo(() => ({
    hasAll: hasAllPermissions(permissions),
    hasAny: hasAnyPermission(permissions),
  }), [hasAllPermissions, hasAnyPermission, permissions]);
}

// Utility function to check if user can perform an action
export function canPerformAction(
  userPermissions: Permission[],
  requiredPermission: Permission
): boolean {
  return userPermissions.includes(requiredPermission);
}

// Utility function to check if user can perform multiple actions
export function canPerformMultipleActions(
  userPermissions: Permission[],
  requiredPermissions: Permission[],
  requireAll: boolean = true
): boolean {
  if (requireAll) {
    return requiredPermissions.every(permission => 
      userPermissions.includes(permission)
    );
  } else {
    return requiredPermissions.some(permission => 
      userPermissions.includes(permission)
    );
  }
}

// Utility function to get missing permissions
export function getMissingPermissions(
  userPermissions: Permission[],
  requiredPermissions: Permission[]
): Permission[] {
  return requiredPermissions.filter(permission => 
    !userPermissions.includes(permission)
  );
}

// Utility function to check role-based access
export function checkRoleAccess(
  userRole: string,
  allowedRoles: string[]
): boolean {
  return allowedRoles.includes(userRole);
}

// Utility function to get permission summary
export function getPermissionSummary(
  userPermissions: Permission[],
  allPermissions: Permission[]
) {
  const granted = userPermissions.length;
  const total = allPermissions.length;
  const percentage = Math.round((granted / total) * 100);
  
  return {
    granted,
    total,
    percentage,
    missing: total - granted,
  };
}
