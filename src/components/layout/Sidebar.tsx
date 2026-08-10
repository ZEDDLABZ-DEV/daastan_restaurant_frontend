import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "../../lib/utils";
import {
  ChevronLeft,
  ChevronRight,
  LogOut,
  ChevronDown,
} from "lucide-react";
import { Button } from "../ui/button";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import { useAuth } from "../../lib/AuthContext";
import { authApi, getRoleName } from "../../lib/api";
import { getAllMenuItems } from "../../types/sidebarItems";
import { DEFAULT_ROLE_PERMISSIONS } from "../../types/permissions";

interface SidebarItemProps {
  icon: React.ReactNode;
  title: string;
  path: string | null;
  isExpanded: boolean;
  isActive: boolean;
  disabled?: boolean;
  isDropdown?: boolean;
  children?: any[];
  isDropdownOpen?: boolean;
  onToggleDropdown?: () => void;
}

const SidebarItem = ({
  icon,
  title,
  path,
  isExpanded,
  isActive,
  disabled = false,
  isDropdown = false,
  children = [],
  isDropdownOpen = false,
  onToggleDropdown,
}: SidebarItemProps) => {
  const location = useLocation();
  const hasAccess = children.length > 0 ? children.some((child: any) => !child.disabled) : !disabled;

  if (isDropdown) {
    return (
      <div>
        <div
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onToggleDropdown?.();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggleDropdown?.();
            }
          }}
          className={cn(
            "w-full flex items-center gap-2 px-3 py-2 my-1 rounded-lg transition-all cursor-pointer select-none text-left font-normal",
            isActive
              ? "bg-primary text-primary-foreground"
              : !hasAccess
              ? "opacity-50 cursor-not-allowed pointer-events-none"
              : "hover:bg-accent/50 text-foreground/80 hover:text-foreground"
          )}
        >
          <span className="text-lg">{icon}</span>
          <AnimatePresence>
            {isExpanded && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="whitespace-nowrap flex-1 flex items-center justify-between min-w-0"
              >
                <span className="truncate">{title}</span>
                <motion.div
                  animate={{ rotate: isDropdownOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                  className="flex-shrink-0 ml-1"
                >
                  <ChevronDown size={16} />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        
        <AnimatePresence>
          {isDropdownOpen && isExpanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="ml-4 space-y-1 overflow-hidden"
            >
              {children.map((child: any) => (
                <Link key={child.path} to={child.path}>
                  <motion.div
                    className={cn(
                      "flex items-center gap-2 px-3 py-2 rounded-lg transition-all",
                      location.pathname === child.path
                        ? "bg-primary/20 text-primary font-medium"
                        : "hover:bg-accent/30 text-foreground/70 hover:text-foreground"
                    )}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <span className="text-sm">{child.icon}</span>
                    <span className="text-sm">{child.title}</span>
                  </motion.div>
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <Link to={disabled ? "#" : path || "#"} onClick={(e) => disabled && e.preventDefault()}>
      <motion.div
        className={cn(
          "flex items-center gap-2 px-3 py-2 my-1 rounded-lg transition-all",
          isActive
            ? "bg-primary text-primary-foreground"
            : disabled
            ? "opacity-50 cursor-not-allowed"
            : "hover:bg-accent/50 text-foreground/80 hover:text-foreground"
        )}
        whileHover={{ scale: disabled ? 1 : 1.02 }}
        whileTap={{ scale: disabled ? 1 : 0.98 }}
        layout
      >
        <span className="text-lg">{icon}</span>
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: "auto" }}
              exit={{ opacity: 0, width: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden whitespace-nowrap"
            >
              {title}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </Link>
  );
};

interface SidebarProps {
  isExpanded: boolean;
  setIsExpanded: Dispatch<SetStateAction<boolean>>;
}

export function Sidebar({ isExpanded, setIsExpanded }: SidebarProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, isAuthenticated, userRole } = useAuth();
  const [userProfile, setUserProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [menuItems, setMenuItems] = useState<any>([]);
  const [openDropdowns, setOpenDropdowns] = useState<Record<string, boolean>>({});

  const permissionMap: Record<string, string> = {
    "Dashboard": "reports:access",
    "User Management": "user:role_manage",
    "Approvals": "approvals:manage",
    "Reports & Analytics": "reports:access",
    "Restaurant Management": "pos:access",
    "Categories": "category:read",
    "Menus": "menu:read",
    "Items": "item:read",
    "Inventory": "reports:inventory",
    "Tables": "table:read",
    "Banquet Hall Management": "banquet:access",
    "Settings": "settings:access",
    "POS System": "pos:access",
    "Room Management": "room:read",
    "Room Bookings": "room:booking_manage",
    "Shift Management": "shift:manage",
    "Day Closing": "reports:sales"
  };

  useEffect(() => {
    // Fetch user profile when the component mounts
    if (isAuthenticated) {
      const fetchUserProfile = async () => {
        try {
          const userData = await authApi.getMe();
          setUserProfile(userData);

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

          const hasAccess = (itemOrChild: any) => {
            if (userRole === 0) return true; // Admin has full access

            // Get user's permissions (either custom from DB or default for their role)
            const userPerms = (userData.permissions && userData.permissions.length > 0)
              ? userData.permissions
              : (userRole !== null ? (DEFAULT_ROLE_PERMISSIONS[getRoleNameFromNumber(userRole)] || []) : []);

            const requiredPermission = permissionMap[itemOrChild.title] || permissionMap[itemOrChild.path];
            if (requiredPermission) {
              return userPerms.includes(requiredPermission);
            }

            // Fallback to role-based check if no specific permission is mapped
            if (itemOrChild.roles?.includes(userRole)) return true;
            return false;
          };

          // Filter menu items to only include those the user has access to
          const items = getAllMenuItems();
          const filteredItems = items
            .map((item: any) => {
              const isDropdown = item.isDropdown && item.children && item.children.length > 0;
              if (isDropdown) {
                const accessibleChildren = item.children.filter((child: any) =>
                  hasAccess(child)
                );
                if (accessibleChildren.length > 0) {
                  return {
                    ...item,
                    children: accessibleChildren,
                  };
                }
                return null;
              } else {
                return hasAccess(item) ? item : null;
              }
            })
            .filter(Boolean);
          setMenuItems(filteredItems);
        } catch (error) {
          console.error("Error fetching user profile:", error);
        } finally {
          setLoading(false);
        }
      };

      fetchUserProfile();
    } else {
      // Not authenticated: filter menu items where roles includes null
      const items = getAllMenuItems();
      const guestItems = items
        .map((item: any) => {
          const isDropdown = item.isDropdown && item.children && item.children.length > 0;
          if (isDropdown) {
            const accessibleChildren = item.children.filter((child: any) =>
              child.roles.includes(null)
            );
            if (accessibleChildren.length > 0) {
              return {
                ...item,
                children: accessibleChildren,
              };
            }
            return null;
          } else {
            const hasAccess = item.roles.includes(null);
            return hasAccess ? item : null;
          }
        })
        .filter(Boolean);
      setMenuItems(guestItems);
      setUserProfile(null);
      setLoading(false);
    }
  }, [isAuthenticated, userRole]);

  useEffect(() => {
    if (menuItems.length > 0) {
      menuItems.forEach((item: any) => {
        if (item.isDropdown && item.children) {
          const isChildActive = item.children.some((child: any) => location.pathname === child.path);
          if (isChildActive) {
            setOpenDropdowns(prev => ({ ...prev, [item.title]: true }));
          }
        }
      });
    }
  }, [location.pathname, menuItems]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const toggleSidebar = () => {
    setIsExpanded(!isExpanded);
  };

  const toggleDropdown = (title: string) => {
    setOpenDropdowns(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  // Check if any child item is active for dropdown highlighting
  const isDropdownActive = (item: any) => {
    if (!item.children) return false;
    return item.children.some((child: any) => location.pathname === child.path);
  };

  if (loading) {
    return (
      <motion.aside
        layout
        className={cn(
          "h-screen bg-gradient-to-b from-background via-background to-accent/10 border-r fixed left-0 top-0 z-40",
          isExpanded ? "w-64" : "w-16"
        )}
      >
        <div className="h-full flex items-center justify-center">
          <div className="animate-spin h-6 w-6 border-t-2 border-b-2 border-primary rounded-full"></div>
        </div>
      </motion.aside>
    );
  }

  // Format role name for display
  const displayRoleName = userRole !== null ? getRoleName(userRole) : "Guest";

  return (
    <motion.aside
      layout
      className={cn(
        "h-screen bg-gradient-to-b from-background via-background to-accent/10 border-r fixed left-0 top-0 z-40",
        isExpanded ? "w-64" : "w-16"
      )}
      transition={{
        type: "spring",
        stiffness: 400,
        damping: 30,
      }}
    >
      <div className="h-full flex flex-col">
        <motion.div
          layout
          className="p-4 flex items-center justify-between border-b"
        >
          <motion.div
            className="flex items-center gap-2 overflow-hidden"
            layout
          >
            <div className="flex-shrink-0 h-10 w-10 rounded-full flex items-center justify-center text-primary-foreground font-bold">
              <img src="/logo.png" alt="logo" className="h-full w-full" />
            </div>
            <AnimatePresence>
              {isExpanded && (
                <motion.div
                  initial={{ opacity: 0, width: 0 }}
                  animate={{ opacity: 1, width: "auto" }}
                  exit={{ opacity: 0, width: 0 }}
                  className="font-bold overflow-hidden whitespace-nowrap"
                >
                  Hotel Dastan
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-full h-8 w-8"
            onClick={toggleSidebar}
          >
            {isExpanded ? (
              <ChevronLeft size={16} />
            ) : (
              <ChevronRight size={16} />
            )}
          </Button>
        </motion.div>

        <nav className="flex-1 overflow-y-auto p-2">
          <div className="space-y-1">
            {menuItems.map((item: any) => {
              const isDropdown = item.isDropdown && item.children && item.children.length > 0;
              const isActive = isDropdown ? isDropdownActive(item) : location.pathname === item.path;
              const isDropdownOpen = !!openDropdowns[item.title];
              
              // Check if user has access to any child items
              const hasAccessToChildren = isDropdown ? 
                item.children.some((child: any) => userRole !== null && child.roles.includes(userRole)) : 
                true;

              return (
                <SidebarItem
                  key={item.title}
                  icon={item.icon}
                  title={item.title}
                  path={item.path}
                  isExpanded={isExpanded}
                  isActive={isActive}
                  disabled={false}
                  isDropdown={isDropdown}
                  children={item.children?.map((child: any) => ({
                    ...child,
                    disabled: false
                  }))}
                  isDropdownOpen={isDropdownOpen}
                  onToggleDropdown={() => toggleDropdown(item.title)}
                />
              );
            })}
          </div>
        </nav>

        <motion.div layout className="p-4 border-t mt-auto">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-accent flex items-center justify-center">
                <span className="text-accent-foreground font-medium text-sm">
                  {userProfile?.name?.charAt(0) || "G"}
                </span>
              </div>
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, width: 0 }}
                    animate={{ opacity: 1, width: "auto" }}
                    exit={{ opacity: 0, width: 0 }}
                    className="overflow-hidden whitespace-nowrap"
                  >
                    <div className="text-sm font-medium">
                      {userProfile?.name || "Guest"}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {userProfile?.email || ""}
                      <span className="ml-1 px-1.5 py-0.5 bg-primary/10 text-primary rounded-sm text-[10px] capitalize">
                        {displayRoleName}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {isAuthenticated ? (
              <Button
                onClick={handleLogout}
                variant="ghost"
                size="sm"
                className={cn(
                  "flex items-center gap-2 text-muted-foreground justify-start px-2",
                  !isExpanded && "justify-center"
                )}
              >
                <LogOut size={16} />
                {isExpanded && <span>Logout</span>}
              </Button>
            ) : (
              <Button
                onClick={() => navigate("/login")}
                variant="ghost"
                size="sm"
                className={cn(
                  "flex items-center gap-2 text-muted-foreground justify-start px-2",
                  !isExpanded && "justify-center"
                )}
              >
                <LogOut size={16} className="rotate-180" />
                {isExpanded && <span>Login</span>}
              </Button>
            )}
          </div>
        </motion.div>
      </div>
    </motion.aside>
  );
}
