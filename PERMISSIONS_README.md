# Role-Based Permission Management System

This document explains how to use the comprehensive role-based permission management system implemented in the Daastan Restaurant Frontend.

## Overview

The permission system provides:
- **Visual Role Management**: Admin interface to manage role permissions
- **Runtime Permission Checking**: Hooks and components for permission-based rendering
- **Flexible Access Control**: Granular permissions for different system operations
- **Dynamic Role Creation**: Ability to create custom roles with specific permissions

## Architecture

### 1. Permission Types (`src/types/permissions.ts`)

The system defines permissions as enum values organized by functionality:

```typescript
export enum Permission {
  // User Management
  USER_CREATE = 'user:create',
  USER_READ = 'user:read',
  USER_UPDATE = 'user:update',
  USER_DELETE = 'user:delete',
  USER_ROLE_MANAGE = 'user:role_manage',
  
  // Menu Management
  MENU_CREATE = 'menu:create',
  MENU_READ = 'menu:read',
  // ... more permissions
}
```

### 2. Permission Groups

Permissions are organized into logical groups for better management:

```typescript
export const PERMISSION_GROUPS = {
  USER_MANAGEMENT: {
    name: 'User Management',
    permissions: [
      Permission.USER_CREATE,
      Permission.USER_READ,
      Permission.USER_UPDATE,
      Permission.USER_DELETE,
      Permission.USER_ROLE_MANAGE,
    ]
  },
  // ... more groups
}
```

### 3. Default Role Permissions

Pre-configured permissions for system roles:

```typescript
export const DEFAULT_ROLE_PERMISSIONS = {
  admin: Object.values(Permission), // All permissions
  chef: [
    Permission.KITCHEN_ACCESS,
    Permission.KITCHEN_ORDER_VIEW,
    // ... chef-specific permissions
  ],
  // ... other roles
}
```

## Usage

### 1. Setting Up the Permission Provider

Wrap your app with the `PermissionProvider`:

```tsx
import { PermissionProvider } from './components/providers/PermissionProvider';

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <PermissionProvider>
          <BrowserRouter>
            {/* Your app content */}
          </BrowserRouter>
        </PermissionProvider>
      </SocketProvider>
    </AuthProvider>
  );
}
```

### 2. Using Permission Hooks

#### Basic Permission Check

```tsx
import { usePermissionCheck } from '../hooks/usePermissions';
import { Permission } from '../types/permissions';

function MyComponent() {
  const { hasPermission } = usePermissionCheck();
  
  if (hasPermission(Permission.USER_CREATE)) {
    return <CreateUserButton />;
  }
  
  return <AccessDeniedMessage />;
}
```

#### Multiple Permission Check

```tsx
import { useMultiplePermissions } from '../hooks/usePermissions';

function MyComponent() {
  const { hasAll, hasAny } = useMultiplePermissions([
    Permission.USER_READ,
    Permission.USER_UPDATE
  ]);
  
  if (hasAll) {
    return <FullUserManagement />;
  } else if (hasAny) {
    return <LimitedUserView />;
  }
  
  return <AccessDenied />;
}
```

### 3. Using Permission Guards

#### Route Protection

```tsx
import { PermissionGuard } from '../components/guards/PermissionGuard';
import { Permission } from '../types/permissions';

function ProtectedRoute() {
  return (
    <PermissionGuard
      permissions={[Permission.USER_READ, Permission.USER_UPDATE]}
      requireAll={false} // User needs ANY of these permissions
      redirectTo="/access-denied"
    >
      <UserManagementPage />
    </PermissionGuard>
  );
}
```

#### Component-Level Protection

```tsx
import { ConditionalRender } from '../components/guards/PermissionGuard';

function UserList() {
  return (
    <div>
      <h1>Users</h1>
      
      <ConditionalRender
        permissions={[Permission.USER_CREATE]}
        fallback={<p>You cannot create users</p>}
      >
        <CreateUserButton />
      </ConditionalRender>
      
      <UserTable />
    </div>
  );
}
```

#### Specialized Guards

```tsx
import { 
  CreatePermissionGuard, 
  ReadPermissionGuard, 
  AdminPermissionGuard 
} from '../components/guards/PermissionGuard';

function AdminPanel() {
  return (
    <div>
      <AdminPermissionGuard>
        <SystemSettings />
      </AdminPermissionGuard>
      
      <ReadPermissionGuard>
        <UserList />
      </ReadPermissionGuard>
      
      <CreatePermissionGuard>
        <CreateUserForm />
      </CreatePermissionGuard>
    </div>
  );
}
```

### 4. Using the Permission Context Directly

```tsx
import { usePermissionContext } from '../components/providers/PermissionProvider';

function MyComponent() {
  const { 
    hasPermission, 
    getUserPermissions, 
    canAccessRoute 
  } = usePermissionContext();
  
  const userPermissions = getUserPermissions();
  const canAccess = canAccessRoute([Permission.ADMIN_ACCESS]);
  
  return (
    <div>
      <p>Your permissions: {userPermissions.join(', ')}</p>
      {canAccess && <AdminPanel />}
    </div>
  );
}
```

### 5. Higher-Order Component Pattern

```tsx
import { withPermission } from '../components/guards/PermissionGuard';

const ProtectedComponent = withPermission(
  MyComponent,
  [Permission.USER_READ],
  false, // requireAll
  AccessDeniedComponent // fallback
);

// Usage
<ProtectedComponent />
```

## Admin Interface

### Accessing Role Permission Management

1. Navigate to the Admin Dashboard
2. Click on "Role Permissions" in the Quick Actions section
3. The Role Permission Manager will open in a modal

### Features

- **Overview Tab**: Quick view of all roles with permission counts
- **Detailed Tab**: Expandable sections for each permission group
- **Bulk Operations**: Apply permissions to multiple roles at once
- **Role Management**: Create, copy, edit, and delete custom roles
- **Permission Toggles**: Individual and group-level permission management

### Creating Custom Roles

1. Click "Create Role" button
2. Enter role name and description
3. Select permissions from organized groups
4. Save the role

### Modifying Existing Roles

1. Click "Edit" on any role
2. Use checkboxes to toggle permissions
3. Use group toggles for bulk permission changes
4. Save changes

## Best Practices

### 1. Permission Granularity

- Use specific permissions rather than broad ones
- Group related permissions logically
- Avoid overlapping permissions

### 2. Performance

- Use `useMemo` for expensive permission calculations
- Cache permission results when possible
- Avoid checking permissions in render loops

### 3. Security

- Always check permissions on both frontend and backend
- Use the most restrictive permission check needed
- Validate permissions before allowing actions

### 4. User Experience

- Provide clear feedback when access is denied
- Use fallback content when appropriate
- Redirect users gracefully when they lack permissions

## Examples

### Example 1: Conditional Button Rendering

```tsx
import { useComponentPermission } from '../hooks/usePermissions';
import { Permission } from '../types/permissions';

function UserActions({ user }) {
  const { canRender: canEdit } = useComponentPermission(Permission.USER_UPDATE);
  const { canRender: canDelete } = useComponentPermission(Permission.USER_DELETE);
  
  return (
    <div className="flex gap-2">
      {canEdit && (
        <Button onClick={() => editUser(user)}>Edit</Button>
      )}
      {canDelete && (
        <Button 
          variant="destructive" 
          onClick={() => deleteUser(user)}
        >
          Delete
        </Button>
      )}
    </div>
  );
}
```

### Example 2: Route-Based Access Control

```tsx
import { useRouteProtection } from '../hooks/usePermissions';
import { Permission } from '../types/permissions';

function AdminRoute() {
  const { canAccess } = useRouteProtection([
    Permission.USER_ROLE_MANAGE,
    Permission.SETTINGS_SYSTEM
  ]);
  
  if (!canAccess) {
    return <Navigate to="/access-denied" replace />;
  }
  
  return <AdminPanel />;
}
```

### Example 3: Dynamic Menu Rendering

```tsx
import { usePermissionContext } from '../components/providers/PermissionProvider';

function NavigationMenu() {
  const { hasPermission } = usePermissionContext();
  
  const menuItems = [
    {
      label: 'Users',
      path: '/admin/users',
      permission: Permission.USER_READ
    },
    {
      label: 'Settings',
      path: '/admin/settings',
      permission: Permission.SETTINGS_ACCESS
    },
    // ... more items
  ];
  
  return (
    <nav>
      {menuItems
        .filter(item => hasPermission(item.permission))
        .map(item => (
          <Link key={item.path} to={item.path}>
            {item.label}
          </Link>
        ))}
    </nav>
  );
}
```

## Troubleshooting

### Common Issues

1. **Permission Provider Not Found**: Ensure `PermissionProvider` wraps your component tree
2. **Permissions Not Updating**: Check if `updateRolePermissions` is called after changes
3. **Access Denied Everywhere**: Verify user role mapping and default permissions

### Debugging

```tsx
import { usePermissionContext } from '../components/providers/PermissionProvider';

function DebugPermissions() {
  const { getUserPermissions, rolePermissions } = usePermissionContext();
  
  console.log('User Permissions:', getUserPermissions());
  console.log('Role Permissions:', rolePermissions);
  
  return <div>Check console for permission debug info</div>;
}
```

## Migration Guide

### From Role-Based to Permission-Based

1. **Identify Current Role Checks**: Find all `userRole === Role.ADMIN` checks
2. **Replace with Permissions**: Use appropriate permission checks instead
3. **Update Components**: Wrap protected content with permission guards
4. **Test Thoroughly**: Ensure all access patterns work correctly

### Example Migration

```tsx
// Before (Role-based)
if (userRole === Role.ADMIN) {
  return <AdminPanel />;
}

// After (Permission-based)
<PermissionGuard permissions={[Permission.USER_ROLE_MANAGE]}>
  <AdminPanel />
</PermissionGuard>
```

## Conclusion

This permission system provides a robust, flexible, and maintainable way to manage access control in your application. By using the provided hooks, guards, and components, you can easily implement fine-grained permissions while maintaining good user experience and security.

For additional help or questions, refer to the component source code or create an issue in the project repository.
