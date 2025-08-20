import { ReactNode } from "react";
import { usePermissionContext } from "../providers/PermissionProvider";
import { Permission } from "../../types/permissions";
import { AlertCircle, Lock } from "lucide-react";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import { useNavigate } from "react-router-dom";

interface PermissionGuardProps {
  children: ReactNode;
  permissions: Permission[];
  requireAll?: boolean; // If true, user must have ALL permissions. If false, user must have ANY permission
  fallback?: ReactNode;
  showAccessDenied?: boolean;
  redirectTo?: string;
  onAccessDenied?: () => void;
}

export function PermissionGuard({
  children,
  permissions,
  requireAll = false,
  fallback,
  showAccessDenied = true,
  redirectTo,
  onAccessDenied,
}: PermissionGuardProps) {
  const { hasPermission, hasAllPermissions, hasAnyPermission } = usePermissionContext();
  const navigate = useNavigate();

  const hasAccess = requireAll 
    ? hasAllPermissions(permissions)
    : hasAnyPermission(permissions);

  if (hasAccess) {
    return <>{children}</>;
  }

  // Handle access denied
  if (onAccessDenied) {
    onAccessDenied();
  }

  if (redirectTo) {
    navigate(redirectTo);
    return null;
  }

  if (fallback) {
    return <>{fallback}</>;
  }

  if (!showAccessDenied) {
    return null;
  }

  return (
    <Alert className="border-red-200 bg-red-50">
      <Lock className="h-4 w-4 text-red-600" />
      <AlertDescription className="text-red-800">
        <div className="flex items-center justify-between">
          <span>
            Access denied. You don't have the required permissions to view this content.
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            className="text-red-600 border-red-300 hover:bg-red-100"
          >
            Go Back
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  );
}

// Specialized permission guards for common use cases
export function CreatePermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.USER_CREATE,
        Permission.MENU_CREATE,
        Permission.CATEGORY_CREATE,
        Permission.ITEM_CREATE,
        Permission.TABLE_CREATE,
        Permission.ROOM_CREATE,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

export function ReadPermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.USER_READ,
        Permission.MENU_READ,
        Permission.CATEGORY_READ,
        Permission.ITEM_READ,
        Permission.TABLE_READ,
        Permission.ORDER_READ,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

export function UpdatePermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.USER_UPDATE,
        Permission.MENU_UPDATE,
        Permission.CATEGORY_UPDATE,
        Permission.ITEM_UPDATE,
        Permission.TABLE_UPDATE,
        Permission.ORDER_UPDATE,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

export function DeletePermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.USER_DELETE,
        Permission.MENU_DELETE,
        Permission.CATEGORY_DELETE,
        Permission.ITEM_DELETE,
        Permission.TABLE_DELETE,
        Permission.ORDER_DELETE,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

export function AdminPermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.USER_ROLE_MANAGE,
        Permission.SETTINGS_SYSTEM,
        Permission.REPORTS_ACCESS,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

export function POSPermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.POS_ACCESS,
        Permission.POS_ORDER_CREATE,
        Permission.POS_PAYMENT_PROCESS,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

export function KitchenPermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.KITCHEN_ACCESS,
        Permission.KITCHEN_ORDER_VIEW,
        Permission.KITCHEN_ORDER_STATUS_UPDATE,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

export function WaiterPermissionGuard({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  return (
    <PermissionGuard
      permissions={[
        Permission.WAITER_ACCESS,
        Permission.WAITER_ORDER_VIEW,
        Permission.WAITER_ORDER_STATUS_UPDATE,
      ]}
      requireAll={false}
      fallback={fallback}
    >
      {children}
    </PermissionGuard>
  );
}

// Conditional render component based on permissions
export function ConditionalRender({
  children,
  permissions,
  requireAll = false,
  fallback = null,
}: {
  children: ReactNode;
  permissions: Permission[];
  requireAll?: boolean;
  fallback?: ReactNode;
}) {
  const { hasPermission, hasAllPermissions, hasAnyPermission } = usePermissionContext();

  const hasAccess = requireAll 
    ? hasAllPermissions(permissions)
    : hasAnyPermission(permissions);

  return hasAccess ? <>{children}</> : <>{fallback}</>;
}

// Higher-order component for permission-based rendering
export function withPermission<T extends object>(
  Component: React.ComponentType<T>,
  permissions: Permission[],
  requireAll: boolean = false,
  fallback?: React.ComponentType<T>
) {
  return function PermissionWrappedComponent(props: T) {
    const { hasPermission, hasAllPermissions, hasAnyPermission } = usePermissionContext();

    const hasAccess = requireAll 
      ? hasAllPermissions(permissions)
      : hasAnyPermission(permissions);

    if (hasAccess) {
      return <Component {...props} />;
    }

    if (fallback) {
      return <fallback {...props} />;
    }

    return null;
  };
}
