import {
  Bell,
  Calendar,
  Database,
  Palette,
  Plus,
  Receipt,
  Settings,
  Shield,
  Trash2,
  Utensils,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { AdminLayout } from "../../components/layout/AdminLayout";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Checkbox } from "../../components/ui/checkbox";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { Switch } from "../../components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import { GstSettings, settingsApi } from "../../lib/api/settings";

const BILL_RANGE_HIERARCHY = ["TODAY", "3_DAYS", "7_DAYS", "30_DAYS", "ALL"];

const isRangeImpliedByHigher = (rangeId: string, currentAllowed: string[]) => {
  const targetIndex = BILL_RANGE_HIERARCHY.indexOf(rangeId);
  if (targetIndex === -1) return false;
  for (let i = targetIndex + 1; i < BILL_RANGE_HIERARCHY.length; i++) {
    if (currentAllowed.includes(BILL_RANGE_HIERARCHY[i])) {
      return true;
    }
  }
  return false;
};

const getEffectiveAllowedRanges = (selected: string[]) => {
  const resultSet = new Set<string>(selected);
  let highestIdx = -1;
  BILL_RANGE_HIERARCHY.forEach((id, index) => {
    if (selected.includes(id)) {
      if (index > highestIdx) {
        highestIdx = index;
      }
    }
  });

  if (highestIdx >= 0) {
    for (let i = 0; i < highestIdx; i++) {
      resultSet.add(BILL_RANGE_HIERARCHY[i]);
    }
  }
  return Array.from(resultSet);
};

export default function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  // Get current tab from URL params, default to "general"
  const currentTab = searchParams.get("tab") || "general";

  // GST Settings state
  const [gstSettings, setGstSettings] = useState<GstSettings>({
    isGstApplicable: false,
    gstPercentage: 0,
  });
  const [gstPercentageInput, setGstPercentageInput] = useState<string>("");
  const [loadingGst, setLoadingGst] = useState(false);
  const [savingGst, setSavingGst] = useState(false);

  // Booking Prefix state
  const [bookingPrefix, setBookingPrefix] = useState<string>("DN-");
  const [corporateBookingPrefix, setCorporateBookingPrefix] =
    useState<string>("CORP-");
  const [savingPrefix, setSavingPrefix] = useState(false);

  // Default Bill History Filter state
  const [defaultBillFilterMode, setDefaultBillFilterMode] =
    useState<string>("TODAY");
  const [allowedBillFilterModes, setAllowedBillFilterModes] =
    useState<string[]>(["TODAY", "3_DAYS"]);
  const [savingBillFilter, setSavingBillFilter] = useState(false);

  // Dining Packages state
  interface DiningPackage {
    name: string;
    pricePerPerson: number;
  }

  const [diningPackages, setDiningPackages] = useState<DiningPackage[]>([
    { name: "Standard Plate Menu", pricePerPerson: 15 },
    { name: "Premium Silver Buffet", pricePerPerson: 35 },
    { name: "Imperial Royal Gold Buffet", pricePerPerson: 55 },
  ]);
  const [newPackageName, setNewPackageName] = useState("");
  const [newPackagePrice, setNewPackagePrice] = useState("");
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [savingPackages, setSavingPackages] = useState(false);

  // Handle tab change and update URL
  const handleTabChange = (value: string) => {
    const newSearchParams = new URLSearchParams(searchParams);
    newSearchParams.set("tab", value);
    setSearchParams(newSearchParams);
  };

  // Load GST, Prefix, and Banquet Dining settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        setLoadingGst(true);
        const settings = await settingsApi.getGstSettings();
        setGstSettings(settings);
        setGstPercentageInput(settings.gstPercentage.toString());

        try {
          const prefixSetting =
            await settingsApi.getSetting("roomBookingPrefix");
          if (prefixSetting && prefixSetting.value) {
            setBookingPrefix(prefixSetting.value.prefix || "DN-");
          }
        } catch {
          console.log("No custom room booking prefix found, using default");
        }

        try {
          const corpPrefixSetting = await settingsApi.getSetting(
            "corporateBookingPrefix",
          );
          if (corpPrefixSetting && corpPrefixSetting.value) {
            setCorporateBookingPrefix(
              corpPrefixSetting.value.prefix || "CORP-",
            );
          }
        } catch {
          console.log(
            "No custom corporate room booking prefix found, using default",
          );
        }

        try {
          const filterSetting =
            await settingsApi.getSetting("defaultBillFilter");
          if (filterSetting && filterSetting.value) {
            if (filterSetting.value.mode) {
              setDefaultBillFilterMode(filterSetting.value.mode);
            }
            if (Array.isArray(filterSetting.value.allowedModes) && filterSetting.value.allowedModes.length > 0) {
              setAllowedBillFilterModes(getEffectiveAllowedRanges(filterSetting.value.allowedModes));
            }
          }
        } catch {
          console.log("No custom default bill filter setting found");
        }
      } catch (error) {
        console.error("Error loading GST settings:", error);
        toast.error("Failed to load GST settings");
      } finally {
        setLoadingGst(false);
      }
    };

    const loadDiningPackages = async () => {
      try {
        setLoadingPackages(true);
        const response = await settingsApi.getSetting("diningPackages");
        if (response && response.value && Array.isArray(response.value)) {
          setDiningPackages(response.value);
        }
      } catch (error) {
        console.log("No custom dining packages configured, using defaults");
      } finally {
        setLoadingPackages(false);
      }
    };

    if (currentTab === "pos") {
      loadSettings();
    } else if (currentTab === "banquet") {
      loadDiningPackages();
    }
  }, [currentTab]);

  const handleSaveBillFilterSetting = async () => {
    try {
      setSavingBillFilter(true);
      const effectiveAllowed = getEffectiveAllowedRanges(allowedBillFilterModes);
      await settingsApi.updateSetting(
        "defaultBillFilter",
        {
          mode: defaultBillFilterMode,
          allowedModes: effectiveAllowed,
        },
        "Default bill history filter mode and allowed date range permissions for Room Booking Bills tab",
      );
      toast.success("Default bill history filter permissions saved successfully");
    } catch {
      toast.error("Failed to save bill filter setting");
    } finally {
      setSavingBillFilter(false);
    }
  };

  // Save dining packages settings
  const handleSaveDiningPackages = async () => {
    try {
      setSavingPackages(true);
      await settingsApi.updateSetting(
        "diningPackages",
        diningPackages,
        "Banquet dining packages and default prices",
      );
      toast.success("Dining packages saved successfully");
    } catch (error) {
      console.error("Error saving dining packages:", error);
      toast.error("Failed to save dining packages");
    } finally {
      setSavingPackages(false);
    }
  };

  const handleAddDiningPackage = () => {
    if (!newPackageName.trim()) {
      toast.error("Package name is required");
      return;
    }
    const price = parseFloat(newPackagePrice);
    if (isNaN(price) || price < 0) {
      toast.error("Please enter a valid price");
      return;
    }

    // Check if package name already exists
    if (
      diningPackages.some(
        (pkg) => pkg.name.toLowerCase() === newPackageName.trim().toLowerCase(),
      )
    ) {
      toast.error("A package with this name already exists");
      return;
    }

    setDiningPackages((prev) => [
      ...prev,
      { name: newPackageName.trim(), pricePerPerson: price },
    ]);
    setNewPackageName("");
    setNewPackagePrice("");
  };

  const handleRemoveDiningPackage = (index: number) => {
    setDiningPackages((prev) => prev.filter((_, i) => i !== index));
  };

  // Handle GST settings update
  const handleGstUpdate = async () => {
    try {
      setSavingGst(true);
      await settingsApi.updateGstSettings(gstSettings);
      toast.success("GST settings updated successfully");
    } catch (error) {
      console.error("Error updating GST settings:", error);
      toast.error("Failed to update GST settings");
    } finally {
      setSavingGst(false);
    }
  };

  // Handle prefix update
  const handlePrefixUpdate = async () => {
    try {
      setSavingPrefix(true);
      await settingsApi.updateSetting(
        "roomBookingPrefix",
        { prefix: bookingPrefix },
        "Prefix format for individual room booking serial numbers",
      );
      await settingsApi.updateSetting(
        "corporateBookingPrefix",
        { prefix: corporateBookingPrefix },
        "Prefix format for corporate room booking serial numbers",
      );
      toast.success("Room Booking Prefixes updated successfully");
    } catch (error) {
      console.error("Error updating booking prefix:", error);
      toast.error("Failed to update booking prefix settings");
    } finally {
      setSavingPrefix(false);
    }
  };

  // Handle GST toggle
  const handleGstToggle = (checked: boolean) => {
    const defaultPercentage = checked
      ? parseFloat(gstPercentageInput) || 18
      : 0;
    setGstSettings({
      isGstApplicable: checked,
      gstPercentage: defaultPercentage,
    });
    if (checked) {
      setGstPercentageInput(defaultPercentage.toString());
    }
  };

  // Handle GST percentage change
  const handleGstPercentageChange = (value: string) => {
    setGstPercentageInput(value);
    if (value === "") {
      setGstSettings((prev) => ({
        ...prev,
        gstPercentage: 0,
      }));
      return;
    }
    const numValue = parseFloat(value);
    if (!isNaN(numValue) && numValue >= 0 && numValue <= 100) {
      setGstSettings((prev) => ({
        ...prev,
        gstPercentage: numValue,
      }));
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
          <p className="text-muted-foreground">
            Manage your application settings and preferences.
          </p>
        </div>

        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="w-full"
        >
          <TabsList className="mb-4">
            <TabsTrigger value="general">General Settings</TabsTrigger>
            <TabsTrigger value="pos">GST & POS Settings</TabsTrigger>
            <TabsTrigger value="banquet">Banquet Packages</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
            <TabsTrigger value="system">System</TabsTrigger>
          </TabsList>

          <TabsContent value="general" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Settings className="h-5 w-5" />
                  General Settings
                </CardTitle>
                <CardDescription>
                  Configure basic application settings and preferences.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="restaurant-name">Restaurant Name</Label>
                    <Input
                      id="restaurant-name"
                      placeholder="Enter restaurant name"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone">Timezone</Label>
                    <Input id="timezone" placeholder="Select timezone" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Input id="currency" placeholder="Select currency" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="language">Language</Label>
                    <Input id="language" placeholder="Select language" />
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch id="maintenance-mode" />
                  <Label htmlFor="maintenance-mode">Maintenance Mode</Label>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch id="auto-backup" />
                  <Label htmlFor="auto-backup">Automatic Backups</Label>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="pos" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5" />
                  GST & POS Settings
                </CardTitle>
                <CardDescription>
                  Configure global GST configuration and Point of Sale settings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingGst ? (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">
                      Loading GST settings...
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-0.5">
                          <Label htmlFor="gst-applicable">GST Applicable</Label>
                          <p className="text-sm text-muted-foreground">
                            Enable or disable GST globally (applies to Room
                            Bookings and Restaurant POS)
                          </p>
                        </div>
                        <Switch
                          id="gst-applicable"
                          checked={gstSettings.isGstApplicable}
                          onCheckedChange={handleGstToggle}
                        />
                      </div>

                      {gstSettings.isGstApplicable && (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="gst-percentage">
                              Total GST Percentage (%)
                            </Label>
                            <Input
                              id="gst-percentage"
                              type="number"
                              min="0"
                              max="100"
                              step="0.01"
                              value={gstPercentageInput}
                              onChange={(e) =>
                                handleGstPercentageChange(e.target.value)
                              }
                              placeholder="Enter GST percentage"
                            />
                            <p className="text-xs text-muted-foreground">
                              Enter the total GST percentage (0-100) that will
                              be configured globally
                            </p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="gst-number">GST Number (GSTIN)</Label>
                              <Input
                                id="gst-number"
                                value={gstSettings.gstNumber || ""}
                                onChange={(e) =>
                                  setGstSettings((prev) => ({
                                    ...prev,
                                    gstNumber: e.target.value,
                                  }))
                                }
                                placeholder="e.g. 03ANPPC7864G1ZV"
                              />
                              <p className="text-xs text-muted-foreground">
                                GSTIN printed on customer bills, receipts & invoices.
                              </p>
                            </div>

                            <div className="space-y-2">
                              <Label htmlFor="food-license">Food License Number (FSSAI)</Label>
                              <Input
                                id="food-license"
                                value={gstSettings.foodLicenseNumber || ""}
                                onChange={(e) =>
                                  setGstSettings((prev) => ({
                                    ...prev,
                                    foodLicenseNumber: e.target.value,
                                  }))
                                }
                                placeholder="e.g. 10020063001742"
                              />
                              <p className="text-xs text-muted-foreground">
                                FSSAI License number printed on customer bills & receipts.
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                            <div>
                              <span className="text-xs text-indigo-750 uppercase tracking-wider block font-bold">
                                CGST ({(gstSettings.gstPercentage / 2).toFixed(2)}% split)
                              </span>
                              <span className="text-lg font-bold text-indigo-950">
                                {(gstSettings.gstPercentage / 2).toFixed(2)}%
                              </span>
                            </div>
                            <div>
                              <span className="text-xs text-indigo-750 uppercase tracking-wider block font-bold">
                                SGST ({(gstSettings.gstPercentage / 2).toFixed(2)}% split)
                              </span>
                              <span className="text-lg font-bold text-indigo-950">
                                {(gstSettings.gstPercentage / 2).toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t">
                      <Button onClick={handleGstUpdate} disabled={savingGst}>
                        {savingGst ? "Saving..." : "Save GST & License Settings"}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Receipt className="h-5 w-5" />
                  Room Booking Prefix Format
                </CardTitle>
                <CardDescription>
                  Configure the serial number format and prefix for room
                  bookings.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {loadingGst ? (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">Loading settings...</p>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="booking-prefix">
                            Individual Booking Prefix
                          </Label>
                          <Input
                            id="booking-prefix"
                            value={bookingPrefix}
                            onChange={(e) => setBookingPrefix(e.target.value)}
                            placeholder="e.g. DN-"
                          />
                          <p className="text-xs text-muted-foreground">
                            Prepended to individual room bookings (e.g. "
                            {bookingPrefix}00042")
                          </p>
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="corporate-booking-prefix">
                            Corporate Booking Prefix
                          </Label>
                          <Input
                            id="corporate-booking-prefix"
                            value={corporateBookingPrefix}
                            onChange={(e) =>
                              setCorporateBookingPrefix(e.target.value)
                            }
                            placeholder="e.g. CORP-"
                          />
                          <p className="text-xs text-muted-foreground">
                            Prepended to corporate room bookings (e.g. "
                            {corporateBookingPrefix}00042")
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-gray-50 border border-gray-100 rounded-xl">
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider block font-bold">
                            Individual Example
                          </span>
                          <span className="text-lg font-bold text-indigo-950">
                            {bookingPrefix || "DN-"}00042
                          </span>
                        </div>
                        <div className="space-y-1">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider block font-bold">
                            Corporate Example
                          </span>
                          <span className="text-lg font-bold text-indigo-950">
                            {corporateBookingPrefix || "CORP-"}00042
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-4 border-t">
                      <Button
                        onClick={handlePrefixUpdate}
                        disabled={savingPrefix}
                      >
                        {savingPrefix ? "Saving..." : "Save Prefix Settings"}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Room Bills History & Date Range Permissions
                </CardTitle>
                <CardDescription>
                  Configure default bill load settings and allowed date filter permissions for staff on the Room Booking Bills tab.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label>Default Filter Mode on Load</Label>
                  <Select
                    value={defaultBillFilterMode}
                    onValueChange={(val) => {
                      setDefaultBillFilterMode(val);
                      const updated = getEffectiveAllowedRanges([...allowedBillFilterModes, val]);
                      setAllowedBillFilterModes(updated);
                    }}
                  >
                    <SelectTrigger className="w-full md:w-80">
                      <SelectValue placeholder="Select default bill filter" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="TODAY">
                        Last 24 Hours (Recommended)
                      </SelectItem>
                      <SelectItem value="3_DAYS">Last 3 Days</SelectItem>
                      <SelectItem value="7_DAYS">Last 7 Days</SelectItem>
                      <SelectItem value="30_DAYS">Last 30 Days</SelectItem>
                      <SelectItem value="ALL">
                        All Bills (Historical)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Defaulting to "Last 24 Hours" or "Last 3 Days" keeps the Bills tab lightweight and fast.
                  </p>
                </div>

                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <Label className="text-sm font-semibold">
                    Allowed Date Filter Ranges for Bills Tab
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Select which date filters staff are permitted to access on the Bills page. Selecting a broader date range automatically includes and locks all smaller ranges.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                    {[
                      { id: "TODAY", label: "Last 24 Hours", desc: "Allows viewing last 24 hours of bills" },
                      { id: "3_DAYS", label: "Last 3 Days", desc: "Allows viewing last 3 days of bills" },
                      { id: "7_DAYS", label: "Last 7 Days", desc: "Allows viewing last 7 days of bills" },
                      { id: "30_DAYS", label: "Last 30 Days", desc: "Allows viewing last 30 days of bills" },
                      { id: "ALL", label: "All Bills (Historical)", desc: "Allows viewing all historical bills" },
                      { id: "CUSTOM", label: "Custom Date Range", desc: "Allows picking custom start & end date pickers" },
                    ].map((range) => {
                      const isChecked = allowedBillFilterModes.includes(range.id);
                      const isImplied = isRangeImpliedByHigher(range.id, allowedBillFilterModes);
                      return (
                        <div
                          key={range.id}
                          className={`flex items-start space-x-3 p-3 rounded-lg border transition-all ${
                            isChecked
                              ? isImplied
                                ? "bg-indigo-50/70 border-indigo-200"
                                : "bg-indigo-50/40 border-indigo-200"
                              : "bg-gray-50/50 border-gray-200"
                          }`}
                        >
                          <Checkbox
                            id={`range-${range.id}`}
                            checked={isChecked}
                            disabled={isImplied}
                            onCheckedChange={(checked) => {
                              let updated: string[];
                              if (checked) {
                                updated = getEffectiveAllowedRanges([
                                  ...allowedBillFilterModes,
                                  range.id,
                                ]);
                              } else {
                                if (allowedBillFilterModes.length <= 1) {
                                  toast.error(
                                    "At least one date range must be allowed",
                                  );
                                  return;
                                }
                                const filtered = allowedBillFilterModes.filter(
                                  (m) => m !== range.id,
                                );
                                updated = getEffectiveAllowedRanges(filtered);
                              }
                              setAllowedBillFilterModes(updated);
                              if (!updated.includes(defaultBillFilterMode)) {
                                setDefaultBillFilterMode(updated[0] || "TODAY");
                              }
                            }}
                            className="mt-0.5"
                          />
                          <div className="space-y-0.5">
                            <label
                              htmlFor={`range-${range.id}`}
                              className={`text-xs font-bold ${
                                isImplied ? "text-gray-500 cursor-not-allowed" : "text-gray-900 cursor-pointer"
                              }`}
                            >
                              {range.label}
                              {isImplied && (
                                <span className="ml-2 text-[10px] font-semibold text-indigo-700 bg-indigo-100/80 px-1.5 py-0.5 rounded border border-indigo-200">
                                  Auto-selected & Locked
                                </span>
                              )}
                            </label>
                            <p className="text-[11px] text-muted-foreground">
                              {range.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2 border-t">
                  <Button
                    onClick={handleSaveBillFilterSetting}
                    disabled={savingBillFilter}
                  >
                    {savingBillFilter
                      ? "Saving..."
                      : "Save Bills Permissions & Filter"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notifications" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notification Settings
                </CardTitle>
                <CardDescription>
                  Configure how you receive notifications and alerts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>New Order Notifications</Label>
                      <p className="text-sm text-muted-foreground">
                        Get notified when new orders are placed
                      </p>
                    </div>
                    <Switch />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Low Stock Alerts</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive alerts when items are running low
                      </p>
                    </div>
                    <Switch />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>System Updates</Label>
                      <p className="text-sm text-muted-foreground">
                        Get notified about system updates and maintenance
                      </p>
                    </div>
                    <Switch />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Email Notifications</Label>
                      <p className="text-sm text-muted-foreground">
                        Receive notifications via email
                      </p>
                    </div>
                    <Switch />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="security" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Settings
                </CardTitle>
                <CardDescription>
                  Manage security preferences and access controls.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Two-Factor Authentication</Label>
                      <p className="text-sm text-muted-foreground">
                        Add an extra layer of security to your account
                      </p>
                    </div>
                    <Switch />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Session Timeout</Label>
                      <p className="text-sm text-muted-foreground">
                        Automatically log out after inactivity
                      </p>
                    </div>
                    <Switch />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="session-timeout">
                      Session Timeout (minutes)
                    </Label>
                    <Input
                      id="session-timeout"
                      type="number"
                      placeholder="30"
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Audit Logging</Label>
                      <p className="text-sm text-muted-foreground">
                        Log all system activities for security monitoring
                      </p>
                    </div>
                    <Switch />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="appearance" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Appearance Settings
                </CardTitle>
                <CardDescription>
                  Customize the look and feel of the application.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Theme</Label>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        Light
                      </Button>
                      <Button variant="outline" size="sm">
                        Dark
                      </Button>
                      <Button variant="outline" size="sm">
                        System
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Color Scheme</Label>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        Default
                      </Button>
                      <Button variant="outline" size="sm">
                        Blue
                      </Button>
                      <Button variant="outline" size="sm">
                        Green
                      </Button>
                      <Button variant="outline" size="sm">
                        Purple
                      </Button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Compact Mode</Label>
                      <p className="text-sm text-muted-foreground">
                        Use a more compact layout
                      </p>
                    </div>
                    <Switch />
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="system" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  System Settings
                </CardTitle>
                <CardDescription>
                  Manage system configuration and maintenance.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Database Backup</Label>
                    <p className="text-sm text-muted-foreground">
                      Create a backup of your database
                    </p>
                    <Button variant="outline" size="sm">
                      Create Backup
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label>Cache Management</Label>
                    <p className="text-sm text-muted-foreground">
                      Clear application cache
                    </p>
                    <Button variant="outline" size="sm">
                      Clear Cache
                    </Button>
                  </div>

                  <div className="space-y-2">
                    <Label>System Information</Label>
                    <div className="text-sm space-y-1">
                      <p>
                        <span className="font-medium">Version:</span> 1.0.0
                      </p>
                      <p>
                        <span className="font-medium">Last Updated:</span>{" "}
                        2024-01-15
                      </p>
                      <p>
                        <span className="font-medium">Database:</span>{" "}
                        PostgreSQL 14.0
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="banquet" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Utensils className="h-5 w-5" />
                  Dining / Catering Packages
                </CardTitle>
                <CardDescription>
                  Configure dining/catering packages and their default prices
                  per person for the banquet booking manager.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {loadingPackages ? (
                  <div className="text-center py-4">
                    <p className="text-muted-foreground">Loading packages...</p>
                  </div>
                ) : (
                  <>
                    {/* Add New Package Form */}
                    <div className="border border-accent/15 rounded-xl p-4 bg-accent/5 space-y-4">
                      <h4 className="text-sm font-bold text-primary">
                        Add New Dining Package
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="pkg-name">Package Name</Label>
                          <Input
                            id="pkg-name"
                            value={newPackageName}
                            onChange={(e) => setNewPackageName(e.target.value)}
                            placeholder="e.g. Standard Plate Menu"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="pkg-price">
                            Default Price per Person ($)
                          </Label>
                          <div className="flex gap-2">
                            <Input
                              id="pkg-price"
                              type="number"
                              min="0"
                              step="0.01"
                              value={newPackagePrice}
                              onChange={(e) =>
                                setNewPackagePrice(e.target.value)
                              }
                              placeholder="e.g. 15.00"
                            />
                            <Button
                              type="button"
                              onClick={handleAddDiningPackage}
                              className="flex-shrink-0"
                            >
                              <Plus className="h-4 w-4 mr-1" /> Add
                            </Button>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Existing Packages List */}
                    <div className="space-y-3">
                      <h4 className="text-sm font-bold text-foreground">
                        Configured Packages
                      </h4>
                      {diningPackages.length === 0 ? (
                        <div className="text-center py-8 border border-dashed rounded-xl text-muted-foreground">
                          No packages configured. Click Add above to create one.
                        </div>
                      ) : (
                        <div className="border border-accent/10 rounded-xl overflow-hidden divide-y">
                          {diningPackages.map((pkg, idx) => (
                            <div
                              key={idx}
                              className="p-3 flex justify-between items-center bg-background/50 hover:bg-background transition-all"
                            >
                              <div className="space-y-1">
                                <span className="font-semibold text-sm">
                                  {pkg.name}
                                </span>
                                <div className="text-xs text-muted-foreground">
                                  Default Rate:{" "}
                                  <span className="font-bold text-primary">
                                    ${pkg.pricePerPerson.toFixed(2)}
                                  </span>{" "}
                                  per plate
                                </div>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="flex items-center gap-1.5">
                                  <Label className="text-xs text-muted-foreground">
                                    Price ($):
                                  </Label>
                                  <Input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={pkg.pricePerPerson}
                                    onChange={(e) => {
                                      const val =
                                        parseFloat(e.target.value) || 0;
                                      setDiningPackages((prev) =>
                                        prev.map((p, i) =>
                                          i === idx
                                            ? { ...p, pricePerPerson: val }
                                            : p,
                                        ),
                                      );
                                    }}
                                    className="h-8 w-20 text-xs font-semibold text-right"
                                  />
                                </div>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleRemoveDiningPackage(idx)}
                                  className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50/50"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="pt-4 border-t">
                      <Button
                        onClick={handleSaveDiningPackages}
                        disabled={savingPackages}
                      >
                        {savingPackages
                          ? "Saving..."
                          : "Save Packages Configuration"}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </AdminLayout>
  );
}
