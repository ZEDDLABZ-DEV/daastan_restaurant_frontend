import { format, isSameDay, parseISO } from "date-fns";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  Building2,
  Calendar as CalendarIcon,
  Check,
  CheckCircle,
  Clock,
  CreditCard,
  DollarSign,
  Download,
  Eye,
  FileText,
  Fingerprint,
  History,
  Loader2,
  Mail,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  Search,
  Settings,
  Trash2,
  Upload,
  Users,
  Utensils,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Calendar } from "../../components/ui/calendar";
import { DateTimePickerDDMMYYYY } from "../../components/ui/date-picker-ddmmyyyy";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../../components/ui/dialog";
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
import { Textarea } from "../../components/ui/textarea";
import { authApi } from "../../lib/api";
import { banquetApi, BanquetBooking, BanquetHall } from "../../lib/api/banquet";
import { settingsApi } from "../../lib/api/settings";
import { Role, useAuth } from "../../lib/AuthContext";
import { cn } from "../../lib/utils";

export default function BanquetHallPage() {
  const { userRole } = useAuth();
  const isAdmin = userRole === Role.ADMIN;

  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    new Date(),
  );
  const [activeMainTab, setActiveMainTab] = useState<string>("calendar");
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());
  const [halls, setHalls] = useState<BanquetHall[]>([]);
  const [bookings, setBookings] = useState<BanquetBooking[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  // analytics state pruned
  const [pendingPayments, setPendingPayments] = useState<BanquetBooking[]>([]);
  const [loading, setLoading] = useState(false);
  const [showBookingDialog, setShowBookingDialog] = useState(false);
  const [showHallDialog, setShowHallDialog] = useState(false);
  const [showFingerprintDialog, setShowFingerprintDialog] = useState(false);
  const [showExpenseDialog, setShowExpenseDialog] = useState(false);
  const [selectedBookingDetails, setSelectedBookingDetails] =
    useState<BanquetBooking | null>(null);

  // Fingerprint validation states
  const [selectedBookingForFingerprint, setSelectedBookingForFingerprint] =
    useState<BanquetBooking | null>(null);
  const [fingerprintAction, setFingerprintAction] = useState<
    "CONFIRM" | "DELETE"
  >("CONFIRM");
  const [scanningFingerprint, setScanningFingerprint] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);

  // Confirmation Customizations modal states
  const [showConfirmCustomizationDialog, setShowConfirmCustomizationDialog] =
    useState(false);
  const [bookingToConfirm, setBookingToConfirm] =
    useState<BanquetBooking | null>(null);
  const [customizationForm, setCustomizationForm] = useState({
    decoration: "0",
    tent: "0",
    pricePerPerson: "15",
    foodOption: "Standard Plate Menu",
    finalPrice: "0",
    notes: "",
    menuPdfUrl: null as string | null,
    additionalServices: [] as Array<{ name: string; price: string }>,
  });

  // Event Closing Modal states
  const [showCloseEventDialog, setShowCloseEventDialog] = useState(false);
  const [closingStep, setClosingStep] = useState<1 | 2>(1);
  const [bookingToClose, setBookingToClose] = useState<BanquetBooking | null>(
    null,
  );
  const [closingPaymentForm, setClosingPaymentForm] = useState({
    closingPaymentAmount: "0",
    paymentMethod: "CASH",
    notes: "",
  });
  const [closingExtraExpenses, setClosingExtraExpenses] = useState<
    Array<{ description: string; price: number }>
  >([]);
  const [closingExpenseForm, setClosingExpenseForm] = useState({
    description: "",
    price: "",
  });

  // Daily expense logger states
  const [selectedBookingForExpense, setSelectedBookingForExpense] =
    useState<BanquetBooking | null>(null);
  const [expenseForm, setExpenseForm] = useState({
    description: "",
    price: "",
  });
  const [tempExpenseItems, setTempExpenseItems] = useState<
    Array<{ description: string; price: number }>
  >([]);

  // Printed Invoice data
  const [activeInvoice, setActiveInvoice] = useState<any>(null);

  // Dining Packages config from settings
  const [diningPackages, setDiningPackages] = useState<
    Array<{ name: string; pricePerPerson: number }>
  >([
    { name: "Standard Plate Menu", pricePerPerson: 15 },
    { name: "Premium Silver Buffet", pricePerPerson: 35 },
    { name: "Imperial Royal Gold Buffet", pricePerPerson: 55 },
  ]);

  // Dedicated Window Print Handler for Banquet Invoices & Receipts
  const printBanquetInvoice = (invoiceData: any) => {
    if (!invoiceData) return;
    const printWindow = window.open("", "_blank", "width=850,height=900");
    if (!printWindow) {
      toast.error("Please allow popups to enable invoice printing");
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice #${invoiceData.invoiceNumber || "Statement"}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 15mm;
            }
            body {
              font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
              color: #0f172a;
              margin: 0;
              padding: 24px;
              font-size: 13px;
              background-color: #ffffff;
            }
            .header {
              text-align: center;
              border-bottom: 2px solid #0f172a;
              padding-bottom: 14px;
              margin-bottom: 20px;
            }
            .header h1 {
              font-size: 26px;
              font-weight: 900;
              margin: 0 0 4px 0;
              letter-spacing: 1.5px;
              color: #0f172a;
            }
            .header p {
              margin: 2px 0;
              color: #64748b;
              font-size: 12px;
            }
            .meta-grid {
              display: flex;
              justify-content: space-between;
              margin-bottom: 24px;
              padding: 14px 16px;
              background: #f8fafc;
              border-radius: 8px;
              border: 1px solid #e2e8f0;
            }
            .meta-column p {
              margin: 4px 0;
              font-size: 13px;
            }
            .text-right {
              text-align: right;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 24px;
            }
            th, td {
              padding: 10px 12px;
              text-align: left;
              border-bottom: 1px solid #e2e8f0;
            }
            th {
              background-color: #f1f5f9;
              font-weight: 700;
              color: #334155;
              text-transform: uppercase;
              font-size: 11px;
              letter-spacing: 0.5px;
            }
            .totals-container {
              display: flex;
              justify-content: flex-end;
              margin-top: 10px;
            }
            .totals-box {
              width: 320px;
              background: #f8fafc;
              border-radius: 8px;
              padding: 14px 16px;
              border: 1px solid #e2e8f0;
            }
            .totals-row {
              display: flex;
              justify-content: space-between;
              padding: 5px 0;
              font-size: 13px;
            }
            .totals-row.final {
              font-size: 16px;
              font-weight: 900;
              border-top: 2px solid #0f172a;
              margin-top: 6px;
              padding-top: 10px;
              color: #0f172a;
            }
            .footer {
              margin-top: 40px;
              text-align: center;
              border-top: 1px dashed #cbd5e1;
              padding-top: 16px;
              color: #94a3b8;
              font-size: 11px;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>HOTEL DASTAN</h1>
            <p>Banquet & Special Events Consolidated Statement</p>
            <p>Main Express Hwy, Dastan Complex</p>
          </div>

          <div class="meta-grid">
            <div class="meta-column">
              <p><strong>Invoice No:</strong> ${invoiceData.invoiceNumber || "N/A"}</p>
              <p><strong>Date:</strong> ${invoiceData.date ? new Date(invoiceData.date).toLocaleString() : new Date().toLocaleString()}</p>
              <p><strong>Hall:</strong> ${invoiceData.hallName || "Banquet Hall"}</p>
            </div>
            <div class="meta-column text-right">
              <p><strong>Guest Name:</strong> ${invoiceData.customerName || "N/A"}</p>
              <p><strong>Phone:</strong> ${invoiceData.customerPhone || "N/A"}</p>
              <p><strong>Event:</strong> ${invoiceData.eventType || "Event"}</p>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Item Description</th>
                <th class="text-right">Details</th>
                <th class="text-right">Amount (₹)</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Hall Rental Base Price</td>
                <td class="text-right">Fixed Event Fee</td>
                <td class="text-right">₹${Number(invoiceData.basePrice || 0).toFixed(2)}</td>
              </tr>
              <tr>
                <td>Plate Catering Cost</td>
                <td class="text-right">₹${Number(invoiceData.pricePerPlate || 0).toFixed(2)} x ${invoiceData.formattedGuestCount || invoiceData.guestCount || 0} guests</td>
                <td class="text-right">₹${((invoiceData.effectiveGuestCount || invoiceData.guestCount || 0) * Number(invoiceData.pricePerPlate || 0)).toFixed(2)}</td>
              </tr>
              ${
                invoiceData.extras?.decoration > 0
                  ? `<tr><td>Decoration Charges</td><td class="text-right">Premium Setup</td><td class="text-right">₹${Number(invoiceData.extras.decoration).toFixed(2)}</td></tr>`
                  : ""
              }
              ${
                invoiceData.extras?.tent > 0
                  ? `<tr><td>Tent Setup Charges</td><td class="text-right">Premium Seating Setup</td><td class="text-right">₹${Number(invoiceData.extras.tent).toFixed(2)}</td></tr>`
                  : ""
              }
              ${
                invoiceData.dailyExpensesTotal > 0
                  ? `<tr><td>Daily Gastronomy Expenses Logged</td><td class="text-right">Multi-day logs</td><td class="text-right">₹${Number(invoiceData.dailyExpensesTotal).toFixed(2)}</td></tr>`
                  : ""
              }
              ${
                invoiceData.discount > 0
                  ? `<tr style="color: #dc2626;"><td>Special Manager Discount</td><td class="text-right">Deducted</td><td class="text-right">-₹${Number(invoiceData.discount).toFixed(2)}</td></tr>`
                  : ""
              }
            </tbody>
          </table>

          <div class="totals-container">
            <div class="totals-box">
              <div class="totals-row">
                <span>Gross Total Invoice:</span>
                <strong>₹${Number(invoiceData.totalAmount || 0).toFixed(2)}</strong>
              </div>
              ${
                invoiceData.advancePaid > 0
                  ? `<div class="totals-row" style="color: #16a34a;"><span>Advance Credit Paid:</span><strong>-₹${Number(invoiceData.advancePaid).toFixed(2)}</strong></div>`
                  : ""
              }
              ${
                invoiceData.closingPaid > 0
                  ? `<div class="totals-row" style="color: #16a34a;"><span>Closing Paid (${invoiceData.closingPaymentMethod || "CASH"}):</span><strong>-₹${Number(invoiceData.closingPaid).toFixed(2)}</strong></div>`
                  : ""
              }
              <div class="totals-row final">
                <span>${invoiceData.netPayable > 0 ? "Pending Balance Due:" : "Net Account Status:"}</span>
                <span style="color: ${invoiceData.netPayable > 0 ? '#dc2626' : '#16a34a'};">
                  ${invoiceData.netPayable > 0 ? `₹${Number(invoiceData.netPayable).toFixed(2)}` : 'PAID IN FULL'}
                </span>
              </div>
            </div>
          </div>

          <div class="footer">
            <p>Thank you for booking with Hotel Dastan. An automated statement copy has been saved.</p>
          </div>

          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
              }, 400);
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };

  const formatGuestCount = (booking: any) => {
    if (!booking) return "0";
    let baseCount = 0;
    if (typeof booking === "object" && "guestCount" in booking) {
      baseCount = booking.guestCount || 0;
    } else if (typeof booking === "number") {
      baseCount = booking;
    }

    let extraCount = 0;
    if (booking && typeof booking === "object") {
      if (booking.extraGuests !== undefined) {
        extraCount = parseInt(booking.extraGuests) || 0;
      } else if (booking.extras) {
        const extrasObj =
          typeof booking.extras === "string"
            ? JSON.parse(booking.extras)
            : booking.extras;
        extraCount = parseInt(extrasObj?.extraGuests || 0) || 0;
      }
    }

    if (extraCount > 0) {
      return `${baseCount} + ${extraCount}`;
    }
    return `${baseCount}`;
  };

  const handlePrintInvoice = (booking: any) => {
    if (!booking) return;
    let extras = booking.extras;
    if (typeof extras === "string") {
      try {
        extras = JSON.parse(extras);
      } catch (e) {
        extras = {};
      }
    }

    const baseCount = booking.guestCount || 0;
    const extraCount =
      parseInt(extras?.extraGuests || booking.extraGuests || 0) || 0;
    const effectiveCount = baseCount + extraCount;
    const formattedGuestCount =
      extraCount > 0 ? `${baseCount} + ${extraCount}` : `${baseCount}`;

    const invoiceData = {
      invoiceNumber: `INQ-${booking.id || Date.now().toString().slice(-4)}`,
      date: booking.createdAt || new Date().toISOString(),
      customerName: booking.customerName || "",
      customerPhone: booking.customerPhone || "",
      hallName: booking.hall?.name || "Banquet Hall",
      eventType: booking.eventType || "Banquet Event",
      guestCount: baseCount,
      extraGuests: extraCount,
      effectiveGuestCount: effectiveCount,
      formattedGuestCount: formattedGuestCount,
      basePrice: parseFloat(booking.hall?.basePrice?.toString() || "0"),
      pricePerPlate: parseFloat(booking.pricePerPerson?.toString() || "0"),
      extras: extras || {},
      discount: 0,
      advancePaid: parseFloat(booking.advancePayment?.toString() || "0"),
      totalAmount: booking.totalAmount || 0,
      netPayable:
        (booking.totalAmount || 0) -
        parseFloat(booking.advancePayment?.toString() || "0"),
    };

    printBanquetInvoice(invoiceData);
  };

  // Helper datetime functions
  const getCurrentLocalDateTime = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const calculateDefaultEndTime = (startVal: string, hoursGap = 8) => {
    if (!startVal) return "";
    const d = new Date(startVal);
    if (isNaN(d.getTime())) return "";
    d.setHours(d.getHours() + hoursGap);
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  // Form states
  const getInitialBookingForm = () => {
    const nowStr = getCurrentLocalDateTime();
    const endStr = calculateDefaultEndTime(nowStr, 8);
    return {
      hallId: "",
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      eventType: "",
      startDate: nowStr,
      endDate: endStr,
      isDateRange: false,
      rangeStartDate: nowStr,
      rangeEndDate: endStr,
      guestCount: "",
      extraGuests: "0",
      notes: "",
      advancePayment: "0",
      eventManagerId: "",
      decoration: "0",
      tent: "0",
      additionalServices: [] as Array<{ name: string; price: any }>,
      staffCount: "0",
      foodOption: "Standard Plate Menu",
      pricePerPerson: "15",
      finalPrice: "0",
    };
  };

  const [bookingForm, setBookingForm] = useState(getInitialBookingForm());
  const [submittingInquiry, setSubmittingInquiry] = useState(false);
  const [selectedSideBooking, setSelectedSideBooking] = useState<any | null>(
    null,
  );

  // Overlapping Schedule Warning States
  const [overlapWarningOpen, setOverlapWarningOpen] = useState(false);
  const [overlappingBookingsList, setOverlappingBookingsList] = useState<
    any[]
  >([]);
  const [pendingBookingPayload, setPendingBookingPayload] = useState<
    any | null
  >(null);

  const [hallForm, setHallForm] = useState({
    name: "",
    capacity: "",
    basePrice: "",
    pricePerPlate: "",
    description: "",
    amenities: [] as string[],
  });

  // Simulated PDF Upload State
  const [pdfUploading, setPdfUploading] = useState(false);
  const [uploadedPdfUrl, setUploadedPdfUrl] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [
        hallsData,
        bookingsData,
        usersData,
        currentUserData,
        pendingPaymentsData,
        packagesSetting,
      ] = await Promise.all([
        banquetApi.getAllHalls(),
        banquetApi.getAllBookings(),
        isAdmin ? authApi.getAllUsers() : Promise.resolve([]),
        authApi.getMe(),
        banquetApi.getPendingPayments(),
        settingsApi.getSetting("diningPackages").catch(() => null),
      ]);

      setHalls(hallsData);
      setBookings(bookingsData);
      setUsers(usersData);
      setCurrentUser(currentUserData);
      setPendingPayments(pendingPaymentsData);

      if (
        packagesSetting &&
        packagesSetting.value &&
        Array.isArray(packagesSetting.value)
      ) {
        setDiningPackages(packagesSetting.value);
        // Also update initial form fields to match the first loaded package
        if (packagesSetting.value.length > 0) {
          setBookingForm((prev) => ({
            ...prev,
            foodOption: packagesSetting.value[0].name,
            pricePerPerson: packagesSetting.value[0].pricePerPerson.toString(),
          }));
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
      toast.error("Failed to load banquet hall data");
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const config = {
      INQUIRY: {
        color: "bg-amber-500/10 text-amber-500 border border-amber-500/20",
        icon: AlertCircle,
      },
      CONFIRMED: {
        color:
          "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20",
        icon: CheckCircle,
      },
      CANCELLED: {
        color: "bg-rose-500/10 text-rose-500 border border-rose-500/20",
        icon: XCircle,
      },
      COMPLETED: {
        color: "bg-blue-500/10 text-blue-500 border border-blue-500/20",
        icon: CheckCircle,
      },
    };

    const statusConfig = config[status as keyof typeof config];
    if (!statusConfig) return null;

    const IconComponent = statusConfig.icon;
    return (
      <Badge
        className={`${statusConfig.color} flex items-center gap-1.5 py-1 px-2.5 font-medium rounded-full shadow-sm`}
      >
        <IconComponent className="h-3.5 w-3.5" />
        {status.toUpperCase()}
      </Badge>
    );
  };

  const formatBookingRange = (booking: any) => {
    try {
      const startStr =
        booking.isDateRange && booking.rangeStartDate
          ? booking.rangeStartDate
          : booking.startDate;
      const endStr =
        booking.isDateRange && booking.rangeEndDate
          ? booking.rangeEndDate
          : booking.endDate;

      if (!startStr || !endStr) return "";

      const start = parseISO(startStr);
      const end = parseISO(endStr);

      if (format(start, "yyyy-MM-dd") === format(end, "yyyy-MM-dd")) {
        return `${format(start, "dd MMM yyyy, HH:mm")} - ${format(end, "HH:mm")}`;
      }

      return `${format(start, "dd MMM yyyy, HH:mm")} - ${format(end, "dd MMM yyyy, HH:mm")}`;
    } catch (e) {
      return "";
    }
  };

  const getBookingsForDate = (date: Date | undefined) => {
    if (!date) return [];
    const checkTime = new Date(
      date.getFullYear(),
      date.getMonth(),
      date.getDate(),
    ).getTime();

    return bookings.filter((booking) => {
      if (
        booking.isDateRange &&
        booking.rangeStartDate &&
        booking.rangeEndDate
      ) {
        try {
          const start = parseISO(booking.rangeStartDate);
          const end = parseISO(booking.rangeEndDate);
          const startTime = new Date(
            start.getFullYear(),
            start.getMonth(),
            start.getDate(),
          ).getTime();
          const endTime = new Date(
            end.getFullYear(),
            end.getMonth(),
            end.getDate(),
          ).getTime();
          return checkTime >= startTime && checkTime <= endTime;
        } catch (e) {
          // fallback
        }
      }
      try {
        const bookingDate = parseISO(booking.startDate);
        return isSameDay(bookingDate, date);
      } catch (e) {
        return false;
      }
    });
  };

  const formatLocalToIso = (dateTimeStr: string | null) => {
    if (!dateTimeStr) return null;
    const d = new Date(dateTimeStr);
    return isNaN(d.getTime()) ? dateTimeStr : d.toISOString();
  };

  const isBookingDetailsFilled = (b: BanquetBooking) => {
    const hasManager = Boolean(b.eventManagerId || b.eventManager?.id);
    const hasGuestCount = Boolean(b.guestCount && b.guestCount > 0);
    const hasCustomerName = Boolean(
      b.customerName && b.customerName.trim().length > 0,
    );
    const hasPhone = Boolean(
      b.customerPhone && b.customerPhone.trim().length > 0,
    );
    return hasManager && hasGuestCount && hasCustomerName && hasPhone;
  };

  const executeCreateBooking = async (payload: any) => {
    try {
      setSubmittingInquiry(true);
      const selectedHall = halls.find((h) => h.id === payload.hallId);

      const newBooking = await banquetApi.createBooking(payload);

      setBookings([newBooking, ...bookings]);
      setShowBookingDialog(false);
      toast.success("Inquiry created successfully!");
      loadData();
      resetBookingForm();
    } catch (error: any) {
      console.error("Error creating booking:", error);
      toast.error(error.response?.data?.error || "Failed to create inquiry");
    } finally {
      setSubmittingInquiry(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingInquiry) return;
    try {
      const selectedHall = halls.find(
        (h) => h.id === parseInt(bookingForm.hallId),
      );
      if (!selectedHall) {
        toast.error("Please select a valid banquet hall");
        return;
      }

      const extras = {
        decoration: parseFloat(bookingForm.decoration) || 0,
        tent: parseFloat(bookingForm.tent) || 0,
        extraGuests: parseInt(bookingForm.extraGuests) || 0,
        additionalServices: bookingForm.additionalServices,
      };

      const staffConfig = { staffCount: parseInt(bookingForm.staffCount) || 0 };
      const foodConfig = { foodOption: bookingForm.foodOption };

      const startDateVal = bookingForm.isDateRange
        ? bookingForm.rangeStartDate
        : bookingForm.startDate;
      const endDateVal = bookingForm.isDateRange
        ? bookingForm.rangeEndDate
        : bookingForm.endDate;

      const hallIdNum = parseInt(bookingForm.hallId);
      const startD = new Date(startDateVal);
      const endD = new Date(endDateVal);

      // Check for overlapping inquiries or bookings for the same hall
      const overlaps = bookings.filter((b) => {
        if (b.hallId !== hallIdNum) return false;
        if (b.status === "CANCELLED") return false;
        const bStart = new Date(b.startDate);
        const bEnd = new Date(b.endDate);
        return bStart < endD && bEnd > startD;
      });

      const payload = {
        hallId: hallIdNum,
        customerName: bookingForm.customerName,
        customerEmail: bookingForm.customerEmail,
        customerPhone: bookingForm.customerPhone,
        eventType: bookingForm.eventType,
        startDate: formatLocalToIso(startDateVal)!,
        endDate: formatLocalToIso(endDateVal)!,
        isDateRange: bookingForm.isDateRange,
        rangeStartDate: bookingForm.isDateRange
          ? formatLocalToIso(bookingForm.rangeStartDate)
          : null,
        rangeEndDate: bookingForm.isDateRange
          ? formatLocalToIso(bookingForm.rangeEndDate)
          : null,
        guestCount: parseInt(bookingForm.guestCount),
        notes: bookingForm.notes,
        advancePayment: parseFloat(bookingForm.advancePayment) || 0,
        extras,
        staffConfig,
        foodConfig,
        eventManagerId: bookingForm.eventManagerId
          ? parseInt(bookingForm.eventManagerId)
          : null,
        menuPdfUrl: uploadedPdfUrl,
        pricePerPerson: parseFloat(bookingForm.pricePerPerson) || 0,
        finalPrice: parseFloat(bookingForm.finalPrice) || 0,
      };

      // If overlapping inquiries/bookings exist, show warning modal first
      if (overlaps.length > 0) {
        setOverlappingBookingsList(overlaps);
        setPendingBookingPayload(payload);
        setOverlapWarningOpen(true);
        return;
      }

      await executeCreateBooking(payload);
    } catch (error: any) {
      console.error("Error preparing booking submit:", error);
      toast.error("Failed to prepare inquiry data");
    }
  };

  const resetBookingForm = () => {
    setBookingForm(getInitialBookingForm());
    setUploadedPdfUrl(null);
  };

  const [showEditInquiryDialog, setShowEditInquiryDialog] = useState(false);
  const [editingBooking, setEditingBooking] = useState<BanquetBooking | null>(
    null,
  );
  const [editStep, setEditStep] = useState<1 | 2 | 3>(1);
  const [selectedVersionSnapshot, setSelectedVersionSnapshot] = useState<
    any | null
  >(null);

  // Sorting & Filtering states for Bookings / Inquiries
  const [sortOrder, setSortOrder] = useState<
    "event_desc" | "event_asc" | "created_desc" | "total_desc"
  >("event_desc");
  const [filterHallId, setFilterHallId] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const getFilteredAndSortedBookings = (list: BanquetBooking[]) => {
    return list
      .filter((b) => {
        if (filterHallId !== "ALL" && b.hallId.toString() !== filterHallId) {
          return false;
        }
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const nameMatch = b.customerName?.toLowerCase().includes(q);
          const phoneMatch = b.customerPhone?.toLowerCase().includes(q);
          const eventMatch = b.eventType?.toLowerCase().includes(q);
          const hallMatch = b.hall?.name?.toLowerCase().includes(q);
          if (!nameMatch && !phoneMatch && !eventMatch && !hallMatch) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortOrder === "event_desc") {
          const timeA = new Date(a.startDate || a.createdAt || 0).getTime();
          const timeB = new Date(b.startDate || b.createdAt || 0).getTime();
          return timeB - timeA;
        }
        if (sortOrder === "event_asc") {
          const timeA = new Date(a.startDate || a.createdAt || 0).getTime();
          const timeB = new Date(b.startDate || b.createdAt || 0).getTime();
          return timeA - timeB;
        }
        if (sortOrder === "created_desc") {
          const timeA = new Date(a.createdAt || 0).getTime();
          const timeB = new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        }
        if (sortOrder === "total_desc") {
          return (b.totalAmount || 0) - (a.totalAmount || 0);
        }
        return 0;
      });
  };

  const getBookingHistory = (booking: BanquetBooking | null) => {
    if (!booking) return [];
    const extras = (booking.extras as any) || {};
    if (Array.isArray(extras.history) && extras.history.length > 0) {
      return extras.history;
    }
    return [
      {
        version: 1,
        timestamp: booking.createdAt || new Date().toISOString(),
        updatedBy: booking.eventManager?.name || "Initial Inquiry Setup",
        customerName: booking.customerName,
        customerPhone: booking.customerPhone,
        customerEmail: booking.customerEmail,
        eventType: booking.eventType,
        hallName: booking.hall?.name || "Banquet Hall",
        guestCount: booking.guestCount || 0,
        startDate: booking.startDate,
        endDate: booking.endDate,
        foodOption:
          (booking.foodConfig as any)?.foodOption || "Standard Plate Menu",
        pricePerPerson: parseFloat(
          (booking.foodConfig as any)?.pricePerPerson ||
            booking.hall?.pricePerPlate?.toString() ||
            "0",
        ),
        finalPrice: parseFloat(
          (booking.customConfig as any)?.finalPrice || "0",
        ),
        calculatedTotal: booking.totalAmount || 0,
        notes: booking.notes,
        menuPdfUrl: booking.menuPdfUrl,
        additionalServices: extras.additionalServices || [],
      },
    ];
  };

  const handleAddBookingFormServiceRow = () => {
    setBookingForm((prev) => ({
      ...prev,
      additionalServices: [
        ...prev.additionalServices,
        { name: "", price: "0" },
      ],
    }));
  };

  const handleRemoveBookingFormServiceRow = (index: number) => {
    setBookingForm((prev) => ({
      ...prev,
      additionalServices: prev.additionalServices.filter((_, i) => i !== index),
    }));
  };

  const handleBookingFormServiceChange = (
    index: number,
    field: "name" | "price",
    value: string,
  ) => {
    setBookingForm((prev) => {
      const updated = [...prev.additionalServices];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, additionalServices: updated };
    });
  };

  const getEditBookingTotal = () => {
    const finalPriceVal = parseFloat(bookingForm.finalPrice) || 0;
    if (finalPriceVal > 0) return finalPriceVal;

    const selectedHall = halls.find(
      (h) => h.id === parseInt(bookingForm.hallId),
    );
    const basePrice = parseFloat(selectedHall?.basePrice?.toString() || "0");
    const guests = parseInt(bookingForm.guestCount) || 0;
    const ppp =
      parseFloat(bookingForm.pricePerPerson) ||
      parseFloat(selectedHall?.pricePerPlate?.toString() || "0");
    const additionalTotal = (bookingForm.additionalServices || []).reduce(
      (acc, curr) => {
        return acc + (parseFloat(curr.price) || 0);
      },
      0,
    );

    return basePrice + guests * ppp + additionalTotal;
  };

  const hasConflictingConfirmedBooking = (targetBooking: BanquetBooking) => {
    const targetStart = new Date(targetBooking.startDate);
    const targetEnd = new Date(targetBooking.endDate);
    return bookings.some((b) => {
      if (b.id === targetBooking.id) return false;
      if (b.hallId !== targetBooking.hallId) return false;
      if (b.status !== "CONFIRMED" && b.status !== "COMPLETED") return false;
      const bStart = new Date(b.startDate);
      const bEnd = new Date(b.endDate);
      return bStart < targetEnd && bEnd > targetStart;
    });
  };

  const handleDirectConfirmInquiry = (booking: BanquetBooking) => {
    if (hasConflictingConfirmedBooking(booking)) {
      toast.error(
        "Cannot confirm booking: This banquet hall already has a CONFIRMED event scheduled for this date & time period.",
      );
      return;
    }
    const extras = (booking.extras as any) || {};
    const foodConfig = (booking.foodConfig as any) || {};
    const customConfig = (booking.customConfig as any) || {};

    const payload = {
      extras: {
        decoration: parseFloat(extras.decoration) || 0,
        tent: parseFloat(extras.tent) || 0,
        additionalServices: Array.isArray(extras.additionalServices)
          ? extras.additionalServices
          : [],
      },
      foodConfig: {
        foodOption: foodConfig.foodOption || "Standard Plate Menu",
        pricePerPerson: parseFloat(foodConfig.pricePerPerson) || 0,
      },
      customConfig: {
        finalPrice: parseFloat(customConfig.finalPrice) || 0,
      },
      pricePerPerson: parseFloat(foodConfig.pricePerPerson) || 0,
      finalPrice: parseFloat(customConfig.finalPrice) || 0,
      notes: booking.notes || "",
      menuPdfUrl: booking.menuPdfUrl || null,
    };

    triggerFingerprintScan(booking, "CONFIRM", payload);
  };

  const openEditInquiryModal = (booking: BanquetBooking) => {
    setEditingBooking(booking);
    setEditStep(1);

    const formatForInput = (isoStr: string | null | undefined) => {
      if (!isoStr) return "";
      try {
        const d = new Date(isoStr);
        if (isNaN(d.getTime())) return "";
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        const hours = String(d.getHours()).padStart(2, "0");
        const minutes = String(d.getMinutes()).padStart(2, "0");
        return `${year}-${month}-${day}T${hours}:${minutes}`;
      } catch (e) {
        return "";
      }
    };

    const extras = (booking.extras as any) || {};
    const foodConfig = (booking.foodConfig as any) || {};
    const staffConfig = (booking.staffConfig as any) || {};
    const customConfig = (booking.customConfig as any) || {};

    const startFormatted = formatForInput(booking.startDate);
    const endFormatted = formatForInput(booking.endDate);
    const rangeStartFormatted =
      formatForInput(booking.rangeStartDate) || startFormatted;
    const rangeEndFormatted =
      formatForInput(booking.rangeEndDate) || endFormatted;

    setBookingForm({
      hallId: booking.hallId.toString(),
      customerName: booking.customerName || "",
      customerEmail: booking.customerEmail || "",
      customerPhone: booking.customerPhone || "",
      eventType: booking.eventType || "",
      startDate: startFormatted,
      endDate: endFormatted,
      isDateRange: booking.isDateRange || false,
      rangeStartDate: rangeStartFormatted,
      rangeEndDate: rangeEndFormatted,
      guestCount: (booking.guestCount || 0).toString(),
      extraGuests: (extras.extraGuests || 0).toString(),
      notes: booking.notes || "",
      advancePayment: (booking.advancePayment || 0).toString(),
      eventManagerId: booking.eventManagerId
        ? booking.eventManagerId.toString()
        : "",
      decoration: (extras.decoration || 0).toString(),
      tent: (extras.tent || 0).toString(),
      additionalServices: Array.isArray(extras.additionalServices)
        ? extras.additionalServices
        : [],
      staffCount: (staffConfig.staffCount || 0).toString(),
      foodOption: foodConfig.foodOption || "Standard Plate Menu",
      pricePerPerson: (
        foodConfig.pricePerPerson ||
        (booking as any).pricePerPerson ||
        15
      ).toString(),
      finalPrice: (
        customConfig.finalPrice ||
        (booking as any).finalPrice ||
        0
      ).toString(),
    });

    setUploadedPdfUrl(booking.menuPdfUrl || null);
    setShowEditInquiryDialog(true);
  };

  const handleEditInquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBooking) return;

    try {
      const selectedHall = halls.find(
        (h) => h.id === parseInt(bookingForm.hallId),
      );
      if (!selectedHall) {
        toast.error("Please select a valid banquet hall");
        return;
      }

      const startDateVal = bookingForm.isDateRange
        ? bookingForm.rangeStartDate
        : bookingForm.startDate;
      const endDateVal = bookingForm.isDateRange
        ? bookingForm.rangeEndDate
        : bookingForm.endDate;

      const existingExtras = (editingBooking.extras as any) || {};
      const existingHistory = getBookingHistory(editingBooking);

      const newVersionEntry = {
        version: existingHistory.length + 1,
        timestamp: new Date().toISOString(),
        updatedBy: currentUser?.name || "System Manager",
        customerName: bookingForm.customerName,
        customerPhone: bookingForm.customerPhone,
        customerEmail: bookingForm.customerEmail,
        eventType: bookingForm.eventType,
        hallId: bookingForm.hallId,
        hallName: selectedHall.name,
        guestCount: parseInt(bookingForm.guestCount) || 0,
        startDate: startDateVal,
        endDate: endDateVal,
        foodOption: bookingForm.foodOption,
        pricePerPerson: parseFloat(bookingForm.pricePerPerson) || 0,
        finalPrice: parseFloat(bookingForm.finalPrice) || 0,
        calculatedTotal: getEditBookingTotal(),
        notes: bookingForm.notes,
        menuPdfUrl: uploadedPdfUrl,
        additionalServices: bookingForm.additionalServices,
      };

      const updatedHistory = [newVersionEntry, ...existingHistory];

      const extras = {
        decoration: parseFloat(bookingForm.decoration) || 0,
        tent: parseFloat(bookingForm.tent) || 0,
        additionalServices: bookingForm.additionalServices,
        history: updatedHistory,
      };

      const staffConfig = { staffCount: parseInt(bookingForm.staffCount) || 0 };
      const foodConfig = {
        foodOption: bookingForm.foodOption,
        pricePerPerson: parseFloat(bookingForm.pricePerPerson) || 0,
      };

      const response = await banquetApi.updateBooking(editingBooking.id, {
        hallId: parseInt(bookingForm.hallId),
        customerName: bookingForm.customerName,
        customerEmail: bookingForm.customerEmail,
        customerPhone: bookingForm.customerPhone,
        eventType: bookingForm.eventType,
        startDate: formatLocalToIso(startDateVal)!,
        endDate: formatLocalToIso(endDateVal)!,
        isDateRange: bookingForm.isDateRange,
        rangeStartDate: bookingForm.isDateRange
          ? formatLocalToIso(bookingForm.rangeStartDate)
          : null,
        rangeEndDate: bookingForm.isDateRange
          ? formatLocalToIso(bookingForm.rangeEndDate)
          : null,
        guestCount: parseInt(bookingForm.guestCount),
        notes: bookingForm.notes,
        advancePayment: parseFloat(bookingForm.advancePayment) || 0,
        extras,
        staffConfig,
        foodConfig,
        eventManagerId: bookingForm.eventManagerId
          ? parseInt(bookingForm.eventManagerId)
          : null,
        menuPdfUrl: uploadedPdfUrl,
        pricePerPerson: parseFloat(bookingForm.pricePerPerson) || 0,
        finalPrice: parseFloat(bookingForm.finalPrice) || 0,
      });

      toast.success("Inquiry updated successfully!");
      setShowEditInquiryDialog(false);
      const updatedB = response?.booking || editingBooking;
      setEditingBooking(null);
      loadData();

      const invoiceData = {
        invoiceNumber: `INQ-${updatedB.id}`,
        date: new Date().toISOString(),
        customerName: updatedB.customerName || bookingForm.customerName,
        customerPhone: updatedB.customerPhone || bookingForm.customerPhone,
        hallName: updatedB.hall?.name || selectedHall.name,
        eventType: updatedB.eventType || bookingForm.eventType,
        guestCount:
          updatedB.guestCount || parseInt(bookingForm.guestCount) || 0,
        basePrice: parseFloat(selectedHall.basePrice?.toString() || "0"),
        pricePerPlate:
          parseFloat(bookingForm.pricePerPerson) ||
          parseFloat(selectedHall.pricePerPlate?.toString() || "0"),
        extras: extras,
        discount: parseFloat(updatedB.discountAmount?.toString() || "0"),
        advancePaid: parseFloat(bookingForm.advancePayment) || 0,
        totalAmount: updatedB.totalAmount || 0,
        netPayable:
          (updatedB.totalAmount || 0) -
          (parseFloat(bookingForm.advancePayment) || 0),
      };

      resetBookingForm();
    } catch (error: any) {
      console.error("Error updating inquiry:", error);
      toast.error(error.response?.data?.error || "Failed to update inquiry");
    }
  };

  const handleHallSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const newHall = await banquetApi.createHall({
        name: hallForm.name,
        capacity: parseInt(hallForm.capacity),
        basePrice: 0,
        pricePerPlate: 0,
        description: hallForm.description,
        amenities: hallForm.amenities,
      });

      setHalls([newHall, ...halls]);
      setShowHallDialog(false);
      setHallForm({
        name: "",
        capacity: "",
        basePrice: "",
        pricePerPlate: "",
        description: "",
        amenities: [],
      });
      toast.success("Banquet hall added successfully!");
    } catch (error) {
      console.error("Error creating hall:", error);
      toast.error("Failed to create banquet hall");
    }
  };

  const handleDeleteBooking = (bookingOrId: BanquetBooking | number) => {
    const targetBooking =
      typeof bookingOrId === "number"
        ? bookings.find((b) => b.id === bookingOrId)
        : bookingOrId;
    if (!targetBooking) return;
    triggerFingerprintScan(targetBooking, "DELETE");
  };

  const handleDeleteHall = async (hallId: number) => {
    if (!window.confirm("Are you sure you want to delete this hall?")) return;
    try {
      await banquetApi.deleteHall(hallId);
      setHalls(halls.filter((h) => h.id !== hallId));
      toast.success("Banquet hall deleted successfully!");
    } catch (error: any) {
      console.error("Error deleting hall:", error);
      toast.error(
        error.response?.data?.error || "Failed to delete banquet hall",
      );
    }
  };

  // Confirmation customization helpers
  const openConfirmCustomizationModal = (booking: BanquetBooking) => {
    if (hasConflictingConfirmedBooking(booking)) {
      toast.error(
        "Cannot confirm booking: This banquet hall already has a CONFIRMED event scheduled for this date & time period.",
      );
      return;
    }
    setBookingToConfirm(booking);

    const extras = (booking.extras as any) || {};
    const foodConfig = (booking.foodConfig as any) || {};
    const customConfig = (booking.customConfig as any) || {};

    setCustomizationForm({
      decoration: (extras.decoration || 0).toString(),
      tent: (extras.tent || 0).toString(),
      pricePerPerson: (
        foodConfig.pricePerPerson ||
        (booking as any).pricePerPerson ||
        15
      ).toString(),
      foodOption:
        foodConfig.foodOption ||
        (booking as any).foodOption ||
        diningPackages[0]?.name ||
        "Standard Plate Menu",
      finalPrice: (
        customConfig.finalPrice ||
        (booking as any).finalPrice ||
        0
      ).toString(),
      notes: booking.notes || "",
      menuPdfUrl: booking.menuPdfUrl || null,
      additionalServices: Array.isArray(extras.additionalServices)
        ? extras.additionalServices.map((s: any) => ({
            name: s.name || "",
            price: (s.price || 0).toString(),
          }))
        : [],
    });

    setShowConfirmCustomizationDialog(true);
  };

  const handleAddServiceRow = () => {
    setCustomizationForm((prev) => ({
      ...prev,
      additionalServices: [
        ...prev.additionalServices,
        { name: "", price: "0" },
      ],
    }));
  };

  const handleAddPresetServiceRow = (name: string, price: string) => {
    setCustomizationForm((prev) => ({
      ...prev,
      additionalServices: [
        ...prev.additionalServices.filter((s) => s.name.trim() !== ""),
        { name, price },
      ],
    }));
  };

  const handleRemoveServiceRow = (index: number) => {
    setCustomizationForm((prev) => ({
      ...prev,
      additionalServices: prev.additionalServices.filter((_, i) => i !== index),
    }));
  };

  const handleServiceChange = (
    index: number,
    field: "name" | "price",
    value: string,
  ) => {
    setCustomizationForm((prev) => {
      const updated = [...prev.additionalServices];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, additionalServices: updated };
    });
  };

  const getCustomizationTotal = (booking: BanquetBooking | null) => {
    if (!booking) return 0;
    const finalPriceVal = parseFloat(customizationForm.finalPrice) || 0;
    if (finalPriceVal > 0) return finalPriceVal;

    const basePrice = parseFloat(booking.hall?.basePrice?.toString() || "0");
    const guests = booking.guestCount || 0;
    const ppp =
      parseFloat(customizationForm.pricePerPerson) ||
      parseFloat(booking.hall?.pricePerPlate?.toString() || "0");
    const additionalTotal = customizationForm.additionalServices.reduce(
      (acc, curr) => {
        return acc + (parseFloat(curr.price) || 0);
      },
      0,
    );

    return basePrice + guests * ppp + additionalTotal;
  };

  const handleProceedToBiometricConfirm = () => {
    if (!bookingToConfirm) return;

    const payload = {
      extras: {
        decoration: 0,
        tent: 0,
        additionalServices: customizationForm.additionalServices.map((s) => ({
          name: s.name,
          price: parseFloat(s.price) || 0,
        })),
      },
      foodConfig: {
        foodOption: customizationForm.foodOption,
        pricePerPerson: parseFloat(customizationForm.pricePerPerson) || 0,
      },
      customConfig: {
        finalPrice: parseFloat(customizationForm.finalPrice) || 0,
      },
      pricePerPerson: parseFloat(customizationForm.pricePerPerson) || 0,
      finalPrice: parseFloat(customizationForm.finalPrice) || 0,
      notes: customizationForm.notes,
      menuPdfUrl: customizationForm.menuPdfUrl,
    };

    setShowConfirmCustomizationDialog(false);
    triggerFingerprintScan(bookingToConfirm, "CONFIRM", payload);
  };

  // Mock Biometrics Scanner
  const triggerFingerprintScan = (
    booking: BanquetBooking,
    action: "CONFIRM" | "DELETE" = "CONFIRM",
    confirmPayload?: any,
  ) => {
    setSelectedBookingForFingerprint(booking);
    setFingerprintAction(action);
    setScanningFingerprint(true);
    setScanSuccess(false);
    setShowFingerprintDialog(true);

    setTimeout(() => {
      setScanningFingerprint(false);
      setScanSuccess(true);
      toast.success(
        action === "DELETE"
          ? "Biometric Scan Verified! Deletion Authorized."
          : "Biometric Scan Verified! Confirmation Complete.",
      );
      setTimeout(async () => {
        try {
          if (action === "DELETE") {
            await banquetApi.deleteBooking(booking.id);
            setBookings((prev) => prev.filter((b) => b.id !== booking.id));
            setShowFingerprintDialog(false);
            toast.success("Booking deleted successfully!");
            loadData();
          } else {
            const response = await banquetApi.updateBooking(booking.id, {
              ...(confirmPayload || {}),
              status: "CONFIRMED",
              fingerprintAuthVerified: true,
            });

            setShowFingerprintDialog(false);
            toast.success("Booking status successfully moved to CONFIRMED");
            setBookings((prev) =>
              prev.map((b) => (b.id === booking.id ? response.booking : b)),
            );
            loadData();

            const updatedB = response.booking || booking;
            const invoiceData = response.invoiceData || {
              invoiceNumber: `INV-${updatedB.id}`,
              date: new Date().toISOString(),
              customerName: updatedB.customerName,
              customerPhone: updatedB.customerPhone,
              hallName: updatedB.hall?.name || "Banquet Hall",
              eventType: updatedB.eventType,
              guestCount: updatedB.guestCount || 0,
              basePrice: parseFloat(updatedB.hall?.basePrice?.toString() || "0"),
              pricePerPlate:
                (updatedB as any).pricePerPerson ||
                (updatedB.customConfig as any)?.pricePerPerson ||
                parseFloat(updatedB.hall?.pricePerPlate?.toString() || "0"),
              extras: updatedB.extras || {},
              discount: parseFloat(updatedB.discountAmount?.toString() || "0"),
              advancePaid: parseFloat(updatedB.advancePayment?.toString() || "0"),
              totalAmount: updatedB.totalAmount || 0,
              netPayable:
                (updatedB.totalAmount || 0) -
                parseFloat(updatedB.advancePayment?.toString() || "0"),
            };

            printBanquetInvoice(invoiceData);
          }
        } catch (e: any) {
          toast.error(
            e.response?.data?.error ||
              (action === "DELETE"
                ? "Error deleting booking"
                : "Error confirming booking"),
          );
          setShowFingerprintDialog(false);
        }
      }, 1000);
    }, 2500);
  };

  // Event Closing Flow
  const handleCancelBooking = async (booking: BanquetBooking) => {
    if (
      !window.confirm(
        `Are you sure you want to cancel the event for "${booking.customerName}"?`,
      )
    )
      return;
    try {
      await banquetApi.updateBooking(booking.id, { status: "CANCELLED" });
      toast.success("Event cancelled successfully!");
      setSelectedBookingDetails(null);
      loadData();
    } catch (error: any) {
      console.error("Error cancelling booking:", error);
      toast.error(error.response?.data?.error || "Failed to cancel event");
    }
  };

  const openEventClosingModal = (booking: BanquetBooking) => {
    const endStr =
      booking.isDateRange && booking.rangeEndDate
        ? booking.rangeEndDate
        : booking.endDate;
    if (endStr) {
      const endTime = new Date(endStr);
      if (new Date() < endTime) {
        toast.error(
          `Event cannot be closed before its scheduled end time (${formatBookingRange(booking)}). It can only be closed on or after time, or cancelled before time.`,
        );
        return;
      }
    }

    setBookingToClose(booking);
    setClosingStep(1);
    setClosingExtraExpenses([]);
    setClosingExpenseForm({ description: "", price: "" });

    let dailyExpenseTotal = 0;
    const dailyExpensesArray = (booking.dailyExpenses as any[]) || [];
    dailyExpensesArray.forEach((day) => {
      dailyExpenseTotal += parseFloat(day.total?.toString() || "0") || 0;
    });

    const grossTotal =
      parseFloat(booking.totalAmount?.toString() || "0") + dailyExpenseTotal;
    const advance = parseFloat(booking.advancePayment?.toString() || "0");
    const outstanding = Math.max(0, grossTotal - advance);

    setClosingPaymentForm({
      closingPaymentAmount: outstanding.toString(),
      paymentMethod: "CASH",
      notes: "",
    });

    setShowCloseEventDialog(true);
  };

  const handleProceedToPaymentStep = () => {
    if (bookingToClose) {
      const b = getEventClosingBreakdown(bookingToClose);
      const outstanding = Math.max(0, b.grossTotal - b.advancePaid);
      setClosingPaymentForm((prev) => ({
        ...prev,
        closingPaymentAmount: outstanding.toString(),
      }));
    }
    setClosingStep(2);
  };

  const getEventClosingBreakdown = (booking: BanquetBooking | null) => {
    if (!booking)
      return {
        grossTotal: 0,
        advancePaid: 0,
        dailyExpensesTotal: 0,
        closingExtraTotal: 0,
        closingPaid: 0,
        totalPaid: 0,
        netPending: 0,
      };

    let prevDailyExpensesTotal = 0;
    const dailyExpensesArray = (booking.dailyExpenses as any[]) || [];
    dailyExpensesArray.forEach((day) => {
      prevDailyExpensesTotal += parseFloat(day.total?.toString() || "0") || 0;
    });

    const closingExtraTotal = closingExtraExpenses.reduce(
      (acc, curr) => acc + (curr.price || 0),
      0,
    );
    const dailyExpensesTotal = prevDailyExpensesTotal + closingExtraTotal;

    const grossTotal =
      parseFloat(booking.totalAmount?.toString() || "0") + dailyExpensesTotal;
    const advancePaid = parseFloat(booking.advancePayment?.toString() || "0");
    const closingPaid =
      parseFloat(closingPaymentForm.closingPaymentAmount) || 0;
    const totalPaid = advancePaid + closingPaid;
    const netPending = Math.max(0, grossTotal - totalPaid);

    return {
      grossTotal,
      advancePaid,
      dailyExpensesTotal,
      closingExtraTotal,
      closingPaid,
      totalPaid,
      netPending,
    };
  };

  const handleConfirmEventClosing = async () => {
    if (!bookingToClose) return;

    try {
      const paymentAmountNum =
        parseFloat(closingPaymentForm.closingPaymentAmount) || 0;

      const response = await banquetApi.closeBooking(bookingToClose.id, {
        closingPaymentAmount: paymentAmountNum,
        closingPaymentMethod: closingPaymentForm.paymentMethod,
        notes: closingPaymentForm.notes,
        closingExpenses: closingExtraExpenses,
      });

      setShowCloseEventDialog(false);
      toast.success("Event closed & final bill generated successfully!");
      setBookings((prev) =>
        prev.map((b) => (b.id === bookingToClose.id ? response.booking : b)),
      );
      loadData();

      if (response.triggerPrint && response.invoiceData) {
        printBanquetInvoice(response.invoiceData);
      }
    } catch (error: any) {
      console.error("Error closing event:", error);
      toast.error(
        error.response?.data?.error || "Failed to perform event closing",
      );
    }
  };

  // Add Daily Expense Track
  const handleAddExpenseItem = () => {
    if (!expenseForm.description || !expenseForm.price) {
      toast.error("Please provide both item description and price");
      return;
    }
    setTempExpenseItems([
      ...tempExpenseItems,
      {
        description: expenseForm.description,
        price: parseFloat(expenseForm.price),
      },
    ]);
    setExpenseForm({ description: "", price: "" });
  };

  const submitDailyExpense = async () => {
    if (!selectedBookingForExpense) return;
    if (tempExpenseItems.length === 0) {
      toast.error("Add at least one item first");
      return;
    }
    try {
      const total = tempExpenseItems.reduce((acc, item) => acc + item.price, 0);
      const response = await banquetApi.addDailyExpense(
        selectedBookingForExpense.id,
        {
          items: tempExpenseItems,
          total,
        },
      );
      toast.success("Daily expense logged successfully!");
      setShowExpenseDialog(false);
      setTempExpenseItems([]);
      setBookings((prev) =>
        prev.map((b) => (b.id === selectedBookingForExpense.id ? response : b)),
      );
      loadData();
    } catch (e: any) {
      toast.error(e.response?.data?.error || "Failed to add expense");
    }
  };

  // Simulated PDF Share Module
  const handlePdfUploadMock = () => {
    setPdfUploading(true);
    setTimeout(() => {
      setPdfUploading(false);
      setUploadedPdfUrl(
        `https://hotel-dastan-shared-menus.pdf/menu-${Date.now().toString().slice(-4)}.pdf`,
      );
      toast.success("PDF Shared Menu uploaded successfully!");
    }, 1500);
  };

  // Dynamic calculations for Booking Total preview
  const getPreviewTotal = () => {
    const selectedHall = halls.find(
      (h) => h.id === parseInt(bookingForm.hallId),
    );
    if (!selectedHall) return 0;

    const finalPriceVal = parseFloat(bookingForm.finalPrice) || 0;
    if (finalPriceVal > 0) {
      return finalPriceVal;
    }

    const base = parseFloat(selectedHall.basePrice.toString()) || 0;
    const pricePerPersonVal = parseFloat(bookingForm.pricePerPerson) || 0;
    const plate =
      pricePerPersonVal > 0
        ? pricePerPersonVal
        : parseFloat(selectedHall.pricePerPlate.toString()) || 0;
    const guests = parseInt(bookingForm.guestCount) || 0;

    const decoration = parseFloat(bookingForm.decoration) || 0;
    const tent = parseFloat(bookingForm.tent) || 0;

    return base + guests * plate + decoration + tent;
  };

  // Generate react-day-picker modifiers for highlighting booked dates
  const bookedDates = bookings.map((b) => parseISO(b.startDate));
  const activeBookingsForSelectedDate = selectedDate
    ? getBookingsForDate(selectedDate)
    : [];

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex justify-center items-center h-full min-h-[400px]">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
            <p className="text-sm text-muted-foreground">
              Loading banquet hall data...
            </p>
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6 relative pb-10">
        {/* PRINT INVOICE PREVIEW WRAPPER */}
        {activeInvoice && (
          <div className="hidden print:block printable-invoice fixed inset-0 bg-white text-black p-8 z-[9999]">
            <div className="text-center mb-8 border-b-2 pb-4">
              <h1 className="text-3xl font-extrabold tracking-wide">
                HOTEL DASTAN
              </h1>
              <p className="text-sm text-gray-500">
                Banquet & Special Events Consolidated Statement
              </p>
              <p className="text-xs text-gray-400">
                Main Express Hwy, Dastan Complex
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
              <div>
                <p>
                  <strong>Invoice No:</strong> {activeInvoice.invoiceNumber}
                </p>
                <p>
                  <strong>Date:</strong>{" "}
                  {format(new Date(activeInvoice.date), "dd MMM yyyy, HH:mm")}
                </p>
                <p>
                  <strong>Hall:</strong> {activeInvoice.hallName}
                </p>
              </div>
              <div className="text-right">
                <p>
                  <strong>Guest Name:</strong> {activeInvoice.customerName}
                </p>
                <p>
                  <strong>Phone:</strong> {activeInvoice.customerPhone}
                </p>
                <p>
                  <strong>Event:</strong> {activeInvoice.eventType}
                </p>
              </div>
            </div>

            <table className="w-full text-left border-collapse border border-gray-300 text-sm mb-6">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border border-gray-300 p-2">
                    Item Description
                  </th>
                  <th className="border border-gray-300 p-2 text-right">
                    Details
                  </th>
                  <th className="border border-gray-300 p-2 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-gray-300 p-2">
                    Hall Rental Base Price
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    Fixed Event Fee
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    ₹{Number(activeInvoice.basePrice || 0).toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-gray-300 p-2">
                    Plate Catering Cost
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    ₹{Number(activeInvoice.pricePerPlate || 0).toFixed(2)} x{" "}
                    {activeInvoice.guestCount} guests
                  </td>
                  <td className="border border-gray-300 p-2 text-right">
                    ₹
                    {(
                      activeInvoice.guestCount *
                      Number(activeInvoice.pricePerPlate || 0)
                    ).toFixed(2)}
                  </td>
                </tr>
                {activeInvoice.extras?.decoration > 0 && (
                  <tr>
                    <td className="border border-gray-300 p-2">
                      Decoration Charges
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      Premium Setup
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      ₹{Number(activeInvoice.extras.decoration || 0).toFixed(2)}
                    </td>
                  </tr>
                )}
                {activeInvoice.extras?.tent > 0 && (
                  <tr>
                    <td className="border border-gray-300 p-2">
                      Tent Setup Charges
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      Premium Seating Setup
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      ₹{Number(activeInvoice.extras.tent || 0).toFixed(2)}
                    </td>
                  </tr>
                )}
                {activeInvoice.dailyExpensesTotal > 0 && (
                  <tr>
                    <td className="border border-gray-300 p-2">
                      Daily Gastronomy Expenses Tracked
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      Multi-day logging
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      ₹
                      {Number(activeInvoice.dailyExpensesTotal || 0).toFixed(2)}
                    </td>
                  </tr>
                )}
                {activeInvoice.discount > 0 && (
                  <tr className="text-rose-600 font-medium">
                    <td className="border border-gray-300 p-2">
                      Special Manager Discount
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      Deducted
                    </td>
                    <td className="border border-gray-300 p-2 text-right">
                      -₹{Number(activeInvoice.discount || 0).toFixed(2)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

            <div className="flex justify-end text-sm">
              <div className="w-1/2 space-y-2 border-t pt-4">
                <div className="flex justify-between">
                  <span>Gross Total Invoice:</span>
                  <span className="font-semibold">
                    ₹{Number(activeInvoice.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
                {activeInvoice.advancePaid > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>Initial Advance Credit:</span>
                    <span>
                      -₹{Number(activeInvoice.advancePaid || 0).toFixed(2)}
                    </span>
                  </div>
                )}
                {activeInvoice.closingPaid > 0 && (
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <span>
                      Closing Settlement Paid (
                      {activeInvoice.closingPaymentMethod || "CASH"}):
                    </span>
                    <span>
                      -₹{Number(activeInvoice.closingPaid || 0).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t-2 pt-2 text-base font-extrabold">
                  <span>
                    {activeInvoice.netPayable > 0
                      ? "Pending Balance To Pay:"
                      : "Net Account Status:"}
                  </span>
                  <span
                    className={
                      activeInvoice.netPayable > 0
                        ? "text-rose-600 font-black"
                        : "text-emerald-600"
                    }
                  >
                    {activeInvoice.netPayable > 0
                      ? `₹${Number(activeInvoice.netPayable || 0).toFixed(2)}`
                      : "PAID IN FULL (₹0.00)"}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-16 text-center border-t pt-6 text-xs text-gray-400">
              <p>
                Thank you for booking with Hotel Dastan. An automated copy has
                been sent to your registered contact.
              </p>
            </div>

            <button
              className="mt-6 px-4 py-2 bg-black text-white rounded print:hidden"
              onClick={() => setActiveInvoice(null)}
            >
              Close Print Preview
            </button>
          </div>
        )}

        {/* Header */}
        <div className="flex justify-between items-center print:hidden">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">
              Banquet Hall Management
            </h1>
            <p className="text-muted-foreground mt-1">
              Store inquiries, confirm bookings via employee biometrics,
              customize dining setups, log end-of-day expenses, and track
              corporate pending payments.
            </p>
          </div>
          <div className="flex gap-2.5">
            <Button
              variant="outline"
              onClick={() => setActiveMainTab("halls")}
              className="border-primary/20 hover:bg-primary/5 hover:text-primary transition-all"
            >
              <Building2 className="mr-2 h-4.5 w-4.5 text-primary" />
              Halls Configuration
            </Button>

            <Dialog open={showHallDialog} onOpenChange={setShowHallDialog}>
              <DialogContent className="sm:max-w-[500px] border-accent/25 shadow-2xl backdrop-blur-md">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold">
                    Add New Banquet Hall
                  </DialogTitle>
                  <DialogDescription>
                    Create a new banquet hall specifying the flat rate
                    structure.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleHallSubmit}>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name" className="text-sm font-semibold">
                          Hall Name
                        </Label>
                        <Input
                          id="name"
                          value={hallForm.name}
                          onChange={(e) =>
                            setHallForm({ ...hallForm, name: e.target.value })
                          }
                          placeholder="e.g. Royal Windsor Hall"
                          className="mt-1"
                          required
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="capacity"
                          className="text-sm font-semibold"
                        >
                          Max Capacity
                        </Label>
                        <Input
                          id="capacity"
                          type="number"
                          value={hallForm.capacity}
                          onChange={(e) =>
                            setHallForm({
                              ...hallForm,
                              capacity: e.target.value,
                            })
                          }
                          placeholder="e.g. 500"
                          className="mt-1"
                          required
                        />
                      </div>
                    </div>
                    <div>
                      <Label
                        htmlFor="description"
                        className="text-sm font-semibold"
                      >
                        Description
                      </Label>
                      <Textarea
                        id="description"
                        value={hallForm.description}
                        onChange={(e) =>
                          setHallForm({
                            ...hallForm,
                            description: e.target.value,
                          })
                        }
                        placeholder="Amenities, styling details, location..."
                        className="mt-1 resize-none h-20"
                        required
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full">
                      Create Hall
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            <Dialog
              open={showBookingDialog}
              onOpenChange={setShowBookingDialog}
            >
              <DialogTrigger asChild>
                <Button className="shadow-lg hover:shadow-primary/20 transition-all">
                  <Plus className="mr-2 h-4.5 w-4.5" />
                  New Guest Inquiry
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto border-accent/25 shadow-2xl backdrop-blur-md">
                <DialogHeader>
                  <DialogTitle className="text-2xl font-bold">
                    New Booking / Inquiry Setup
                  </DialogTitle>
                  <DialogDescription>
                    All guest setups are logged as an "Inquiry" status stage by
                    default.
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleBookingSubmit}>
                  <div className="grid gap-5 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-semibold">
                          Select Banquet Hall
                        </Label>
                        <Select
                          value={bookingForm.hallId}
                          onValueChange={(value) =>
                            setBookingForm({ ...bookingForm, hallId: value })
                          }
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Choose a hall" />
                          </SelectTrigger>
                          <SelectContent>
                            {halls.map((hall) => (
                              <SelectItem
                                key={hall.id}
                                value={hall.id.toString()}
                              >
                                {hall.name} (Cap: {hall.capacity})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label
                          htmlFor="eventType"
                          className="text-sm font-semibold"
                        >
                          Event Description (Manual Entry)
                        </Label>
                        <Input
                          id="eventType"
                          value={bookingForm.eventType}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              eventType: e.target.value,
                            })
                          }
                          placeholder="e.g. Corporate AGM / Wedding Sangeet"
                          className="mt-1"
                          required
                        />
                      </div>
                    </div>

                    {/* Date scheduling block */}
                    <div className="border border-accent/15 rounded-lg p-3 space-y-3 bg-accent/5">
                      <div className="flex items-center justify-between">
                        <Label
                          htmlFor="isDateRange"
                          className="text-sm font-semibold"
                        >
                          Provide Date Range for Future Booking
                        </Label>
                        <Switch
                          id="isDateRange"
                          checked={bookingForm.isDateRange}
                          onCheckedChange={(checked) =>
                            setBookingForm({
                              ...bookingForm,
                              isDateRange: checked,
                            })
                          }
                        />
                      </div>

                      {!bookingForm.isDateRange ? (
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label
                              htmlFor="startDate"
                              className="text-xs font-semibold"
                            >
                              Start Date & Time
                            </Label>
                            <DateTimePickerDDMMYYYY
                              value={bookingForm.startDate}
                              onChange={(startVal) => {
                                const endVal = calculateDefaultEndTime(startVal, 8);
                                setBookingForm({
                                  ...bookingForm,
                                  startDate: startVal,
                                  endDate: endVal || bookingForm.endDate,
                                });
                              }}
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label
                              htmlFor="endDate"
                              className="text-xs font-semibold"
                            >
                              End Date & Time
                            </Label>
                            <DateTimePickerDDMMYYYY
                              value={bookingForm.endDate}
                              onChange={(endVal) =>
                                setBookingForm({
                                  ...bookingForm,
                                  endDate: endVal,
                                })
                              }
                              className="mt-1"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label
                              htmlFor="rangeStartDate"
                              className="text-xs font-semibold"
                            >
                              Range Start Date
                            </Label>
                            <DateTimePickerDDMMYYYY
                              value={bookingForm.rangeStartDate}
                              onChange={(startVal) => {
                                const endVal = calculateDefaultEndTime(startVal, 8);
                                setBookingForm({
                                  ...bookingForm,
                                  rangeStartDate: startVal,
                                  rangeEndDate:
                                    endVal || bookingForm.rangeEndDate,
                                });
                              }}
                              className="mt-1"
                            />
                          </div>
                          <div>
                            <Label
                              htmlFor="rangeEndDate"
                              className="text-xs font-semibold"
                            >
                              Range End Date
                            </Label>
                            <DateTimePickerDDMMYYYY
                              value={bookingForm.rangeEndDate}
                              onChange={(endVal) =>
                                setBookingForm({
                                  ...bookingForm,
                                  rangeEndDate: endVal,
                                })
                              }
                              className="mt-1"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label
                          htmlFor="customerName"
                          className="text-sm font-semibold"
                        >
                          Guest Full Name
                        </Label>
                        <Input
                          id="customerName"
                          value={bookingForm.customerName}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              customerName: e.target.value,
                            })
                          }
                          placeholder="e.g. Richard Hendricks"
                          className="mt-1"
                          required
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="customerPhone"
                          className="text-sm font-semibold"
                        >
                          Phone Number
                        </Label>
                        <Input
                          id="customerPhone"
                          type="tel"
                          inputMode="numeric"
                          value={bookingForm.customerPhone}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              customerPhone: e.target.value.replace(/\D/g, ""),
                            })
                          }
                          placeholder="Phone number"
                          className="mt-1"
                          required
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label
                          htmlFor="guestCount"
                          className="text-sm font-semibold"
                        >
                          Guest Count
                        </Label>
                        <Input
                          id="guestCount"
                          type="number"
                          value={bookingForm.guestCount}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              guestCount: e.target.value,
                            })
                          }
                          placeholder="e.g. 200"
                          className="mt-1"
                          required
                        />
                      </div>
                      <div>
                        <Label
                          htmlFor="extraGuests"
                          className="text-sm font-semibold text-indigo-700"
                        >
                          Extra Guests (+)
                        </Label>
                        <Input
                          id="extraGuests"
                          type="number"
                          value={bookingForm.extraGuests}
                          onChange={(e) =>
                            setBookingForm({
                              ...bookingForm,
                              extraGuests: e.target.value,
                            })
                          }
                          placeholder="e.g. 10"
                          className="mt-1 border-indigo-200 focus:ring-indigo-500"
                        />
                      </div>
                      <div>
                        <Label className="text-sm font-semibold">
                          Assign Event Manager
                        </Label>
                        <Select
                          value={bookingForm.eventManagerId}
                          onValueChange={(value) =>
                            setBookingForm({
                              ...bookingForm,
                              eventManagerId: value,
                            })
                          }
                        >
                          <SelectTrigger className="mt-1">
                            <SelectValue placeholder="Select manager" />
                          </SelectTrigger>
                          <SelectContent>
                            {isAdmin
                              ? users
                                  .filter((u) => {
                                    const roleLower = (
                                      u.roleName || ""
                                    ).toLowerCase();
                                    const permissions = u.permissions || [];
                                    return (
                                      roleLower.includes("banquet") ||
                                      roleLower.includes("admin") ||
                                      permissions.includes(
                                        "BANQUET_BOOKING_MANAGE",
                                      ) ||
                                      permissions.includes(
                                        "BANQUET_HALL_MANAGE",
                                      )
                                    );
                                  })
                                  .map((u) => (
                                    <SelectItem
                                      key={u.id}
                                      value={u.id.toString()}
                                    >
                                      {u.name}
                                    </SelectItem>
                                  ))
                              : currentUser && (
                                  <SelectItem value={currentUser.id.toString()}>
                                    {currentUser.name}
                                  </SelectItem>
                                )}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="submit" className="w-full h-11">
                      Create Guest Inquiry
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>

            {/* Edit Inquiry Modal */}
            {(() => {
              const canEditModal =
                isAdmin ||
                !editingBooking?.eventManagerId ||
                (currentUser &&
                  editingBooking?.eventManagerId === currentUser.id);

              return (
                <Dialog
                  open={showEditInquiryDialog}
                  onOpenChange={setShowEditInquiryDialog}
                >
                  <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto border-accent/25 shadow-2xl backdrop-blur-md">
                    <DialogHeader>
                      <div className="flex items-center justify-between">
                        <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                          <Pencil className="h-5 w-5 text-indigo-600" />
                          Update Guest Inquiry Data
                        </DialogTitle>
                      </div>
                      <DialogDescription className="space-y-1">
                        <div>
                          Modify details for inquiry #{editingBooking?.id} (
                          <strong className="text-foreground">
                            {editingBooking?.customerName}
                          </strong>
                          )
                        </div>
                        <div className="flex items-center gap-4 text-xs font-semibold text-muted-foreground pt-1 border-t border-accent/10 mt-1 flex-wrap">
                          <span className="flex items-center gap-1 text-primary">
                            <CalendarIcon className="h-3.5 w-3.5" />
                            Created At:{" "}
                            <strong className="text-foreground">
                              {editingBooking?.createdAt
                                ? format(
                                    new Date(editingBooking.createdAt),
                                    "dd/MM/yyyy, hh:mm a",
                                  )
                                : "N/A"}
                            </strong>
                          </span>
                          <span className="flex items-center gap-1 text-indigo-600">
                            <Clock className="h-3.5 w-3.5 text-indigo-500" />
                            Last Updated At:{" "}
                            <strong className="text-foreground">
                              {editingBooking?.updatedAt
                                ? format(
                                    new Date(editingBooking.updatedAt),
                                    "dd/MM/yyyy, hh:mm a",
                                  )
                                : "N/A"}
                            </strong>
                          </span>
                        </div>
                      </DialogDescription>

                      {/* Step Tabs Navigation */}
                      <div className="flex items-center gap-2 mt-3 pt-2 border-t">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setEditStep(1);
                          }}
                          className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-2 ${
                            editStep === 1
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                              : "bg-accent/5 text-muted-foreground border-accent/15 hover:bg-accent/10"
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                            1
                          </span>
                          Step 1: Basic Details
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setEditStep(2);
                          }}
                          className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-2 ${
                            editStep === 2
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                              : "bg-accent/5 text-muted-foreground border-accent/15 hover:bg-accent/10"
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                            2
                          </span>
                          Step 2: Customizations
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setEditStep(3);
                          }}
                          className={`flex-1 py-2 px-3 text-xs font-bold rounded-lg border transition-all flex items-center justify-center gap-2 ${
                            editStep === 3
                              ? "bg-indigo-600 text-white border-indigo-600 shadow-md"
                              : "bg-accent/5 text-muted-foreground border-accent/15 hover:bg-accent/10"
                          }`}
                        >
                          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-[10px]">
                            3
                          </span>
                          <History className="h-3.5 w-3.5" />
                          Version History (
                          {getBookingHistory(editingBooking).length})
                        </button>
                      </div>
                    </DialogHeader>

                    <form onSubmit={handleEditInquirySubmit}>
                      {editStep === 1 ? (
                        <div className="grid gap-5 py-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label className="text-sm font-semibold">
                                Select Banquet Hall
                              </Label>
                              <Select
                                value={bookingForm.hallId}
                                onValueChange={(value) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    hallId: value,
                                  })
                                }
                              >
                                <SelectTrigger className="mt-1">
                                  <SelectValue placeholder="Choose a hall" />
                                </SelectTrigger>
                                <SelectContent>
                                  {halls.map((hall) => (
                                    <SelectItem
                                      key={hall.id}
                                      value={hall.id.toString()}
                                    >
                                      {hall.name} (Cap: {hall.capacity})
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label
                                htmlFor="edit-eventType"
                                className="text-sm font-semibold"
                              >
                                Event Description
                              </Label>
                              <Input
                                id="edit-eventType"
                                value={bookingForm.eventType}
                                onChange={(e) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    eventType: e.target.value,
                                  })
                                }
                                placeholder="e.g. Corporate AGM / Wedding Sangeet"
                                className="mt-1"
                                required
                              />
                            </div>
                          </div>

                          {/* Date scheduling block */}
                          <div className="border border-accent/15 rounded-lg p-3 space-y-3 bg-accent/5">
                            <div className="flex items-center justify-between">
                              <Label
                                htmlFor="edit-isDateRange"
                                className="text-sm font-semibold"
                              >
                                Provide Date Range for Future Booking
                              </Label>
                              <Switch
                                id="edit-isDateRange"
                                checked={bookingForm.isDateRange}
                                onCheckedChange={(checked) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    isDateRange: checked,
                                  })
                                }
                              />
                            </div>

                            {!bookingForm.isDateRange ? (
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label
                                    htmlFor="edit-startDate"
                                    className="text-xs font-semibold"
                                  >
                                    Start Date & Time
                                  </Label>
                                  <DateTimePickerDDMMYYYY
                                    value={bookingForm.startDate}
                                    onChange={(startVal) => {
                                      const endVal = calculateDefaultEndTime(startVal, 8);
                                      setBookingForm({
                                        ...bookingForm,
                                        startDate: startVal,
                                        endDate: endVal || bookingForm.endDate,
                                      });
                                    }}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label
                                    htmlFor="edit-endDate"
                                    className="text-xs font-semibold"
                                  >
                                    End Date & Time
                                  </Label>
                                  <DateTimePickerDDMMYYYY
                                    value={bookingForm.endDate}
                                    onChange={(endVal) =>
                                      setBookingForm({
                                        ...bookingForm,
                                        endDate: endVal,
                                      })
                                    }
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-4">
                                <div>
                                  <Label
                                    htmlFor="edit-rangeStartDate"
                                    className="text-xs font-semibold"
                                  >
                                    Range Start Date
                                  </Label>
                                  <DateTimePickerDDMMYYYY
                                    value={bookingForm.rangeStartDate}
                                    onChange={(startVal) => {
                                      const endVal = calculateDefaultEndTime(startVal, 8);
                                      setBookingForm({
                                        ...bookingForm,
                                        rangeStartDate: startVal,
                                        rangeEndDate:
                                          endVal || bookingForm.rangeEndDate,
                                      });
                                    }}
                                    className="mt-1"
                                  />
                                </div>
                                <div>
                                  <Label
                                    htmlFor="edit-rangeEndDate"
                                    className="text-xs font-semibold"
                                  >
                                    Range End Date
                                  </Label>
                                  <DateTimePickerDDMMYYYY
                                    value={bookingForm.rangeEndDate}
                                    onChange={(endVal) =>
                                      setBookingForm({
                                        ...bookingForm,
                                        rangeEndDate: endVal,
                                      })
                                    }
                                    className="mt-1"
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label
                                htmlFor="edit-customerName"
                                className="text-sm font-semibold"
                              >
                                Guest Full Name
                              </Label>
                              <Input
                                id="edit-customerName"
                                value={bookingForm.customerName}
                                onChange={(e) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    customerName: e.target.value,
                                  })
                                }
                                placeholder="e.g. Richard Hendricks"
                                className="mt-1"
                                required
                              />
                            </div>
                            <div>
                              <Label
                                htmlFor="edit-customerPhone"
                                className="text-sm font-semibold"
                              >
                                Phone Number
                              </Label>
                              <Input
                                id="edit-customerPhone"
                                type="tel"
                                inputMode="numeric"
                                value={bookingForm.customerPhone}
                                onChange={(e) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    customerPhone: e.target.value.replace(
                                      /\D/g,
                                      "",
                                    ),
                                  })
                                }
                                placeholder="Phone number"
                                className="mt-1"
                                required
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-4">
                            <div>
                              <Label
                                htmlFor="edit-guestCount"
                                className="text-sm font-semibold"
                              >
                                Guest Count
                              </Label>
                              <Input
                                id="edit-guestCount"
                                type="number"
                                value={bookingForm.guestCount}
                                onChange={(e) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    guestCount: e.target.value,
                                  })
                                }
                                placeholder="e.g. 200"
                                className="mt-1"
                                required
                              />
                            </div>
                            <div>
                              <Label
                                htmlFor="edit-extraGuests"
                                className="text-sm font-semibold text-indigo-700"
                              >
                                Extra Guests (+)
                              </Label>
                              <Input
                                id="edit-extraGuests"
                                type="number"
                                value={bookingForm.extraGuests}
                                onChange={(e) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    extraGuests: e.target.value,
                                  })
                                }
                                placeholder="e.g. 10"
                                className="mt-1 border-indigo-200"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-semibold">
                                Enquiry Created Date & Time
                              </Label>
                              <Input
                                readOnly
                                disabled
                                value={
                                  editingBooking?.createdAt
                                    ? format(
                                        new Date(editingBooking.createdAt),
                                        "dd/MM/yyyy, hh:mm a",
                                      )
                                    : "N/A"
                                }
                                className="mt-1 bg-accent/10 font-semibold cursor-not-allowed text-xs"
                              />
                            </div>
                            <div>
                              <Label className="text-sm font-semibold">
                                Assigned Manager
                              </Label>
                              <Select
                                value={bookingForm.eventManagerId}
                                onValueChange={(value) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    eventManagerId: value,
                                  })
                                }
                              >
                                <SelectTrigger className="mt-1">
                                  <SelectValue placeholder="Choose Manager" />
                                </SelectTrigger>
                                <SelectContent>
                                  {users.map((u) => (
                                    <SelectItem
                                      key={u.id}
                                      value={u.id.toString()}
                                    >
                                      {u.name} ({u.role})
                                    </SelectItem>
                                  ))}
                                  {currentUser &&
                                    !users.some(
                                      (u) => u.id === currentUser.id,
                                    ) && (
                                      <SelectItem
                                        key={currentUser.id}
                                        value={currentUser.id.toString()}
                                      >
                                        {currentUser.name}
                                      </SelectItem>
                                    )}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>

                          <div>
                            <Label
                              htmlFor="edit-notes"
                              className="text-sm font-semibold"
                            >
                              Internal Notes & Instructions
                            </Label>
                            <Textarea
                              id="edit-notes"
                              value={bookingForm.notes}
                              onChange={(e) =>
                                setBookingForm({
                                  ...bookingForm,
                                  notes: e.target.value,
                                })
                              }
                              placeholder="Add special instructions, food details, seating arrangements..."
                              className="mt-1 h-20"
                            />
                          </div>
                        </div>
                      ) : editStep === 2 ? (
                        <div className="space-y-4 py-4">
                          {/* Dining & Catering Package */}
                          <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                            <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider border-b pb-1.5">
                              <Utensils className="h-4 w-4" /> Dining & Catering
                              Package
                            </h4>
                            <div className="grid grid-cols-2 gap-3">
                              <div>
                                <Label className="text-xs font-semibold">
                                  Catering Package
                                </Label>
                                <Select
                                  value={bookingForm.foodOption}
                                  onValueChange={(value) => {
                                    const pkg = diningPackages.find(
                                      (p) => p.name === value,
                                    );
                                    setBookingForm({
                                      ...bookingForm,
                                      foodOption: value,
                                      pricePerPerson: pkg
                                        ? pkg.pricePerPerson.toString()
                                        : bookingForm.pricePerPerson,
                                    });
                                  }}
                                >
                                  <SelectTrigger className="mt-1 h-9 text-xs">
                                    <SelectValue placeholder="Select dining package" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {diningPackages.map((pkg) => (
                                      <SelectItem
                                        key={pkg.name}
                                        value={pkg.name}
                                      >
                                        {pkg.name} (₹
                                        {pkg.pricePerPerson.toFixed(2)}/plate)
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              </div>
                              <div>
                                <Label
                                  htmlFor="edit-pricePerPerson"
                                  className="text-xs font-semibold"
                                >
                                  Price per Person (₹)
                                </Label>
                                <Input
                                  id="edit-pricePerPerson"
                                  type="number"
                                  step="0.01"
                                  value={bookingForm.pricePerPerson}
                                  onChange={(e) =>
                                    setBookingForm({
                                      ...bookingForm,
                                      pricePerPerson: e.target.value,
                                    })
                                  }
                                  placeholder="Rate per plate"
                                  className="mt-1 h-9 text-xs"
                                />
                              </div>
                            </div>
                          </div>

                          {/* Dynamic Extras List with (+) button */}
                          <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                            <div className="flex items-center justify-between border-b pb-1.5">
                              <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider">
                                <Plus className="h-4 w-4" /> Dynamic Custom
                                Extras & Services
                              </h4>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleAddBookingFormServiceRow();
                                }}
                                className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10 flex items-center gap-1 font-bold"
                              >
                                <Plus className="h-3.5 w-3.5" /> Add Extra Item
                              </Button>
                            </div>

                            {bookingForm.additionalServices.length === 0 ? (
                              <p className="text-xs text-muted-foreground italic text-center py-2">
                                No custom extra services added yet. Click "+ Add
                                Extra Item" to add custom fees (e.g., DJ,
                                Lighting, Special Sound).
                              </p>
                            ) : (
                              <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                                {bookingForm.additionalServices.map(
                                  (service, index) => (
                                    <div
                                      key={index}
                                      className="flex gap-2 items-center"
                                    >
                                      <Input
                                        placeholder="e.g. DJ & Live Music"
                                        value={service.name}
                                        onChange={(e) =>
                                          handleBookingFormServiceChange(
                                            index,
                                            "name",
                                            e.target.value,
                                          )
                                        }
                                        className="h-8 text-xs flex-1"
                                      />
                                      <Input
                                        type="number"
                                        placeholder="Price (₹)"
                                        value={service.price}
                                        onChange={(e) =>
                                          handleBookingFormServiceChange(
                                            index,
                                            "price",
                                            e.target.value,
                                          )
                                        }
                                        className="h-8 text-xs w-28"
                                      />
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        onClick={(e) => {
                                          e.preventDefault();
                                          handleRemoveBookingFormServiceRow(
                                            index,
                                          );
                                        }}
                                        className="h-8 w-8 text-rose-500 hover:bg-rose-500/10 rounded-lg flex-shrink-0"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  ),
                                )}
                              </div>
                            )}
                          </div>

                          {/* Price Override & Shared Menu PDF */}
                          <div className="grid grid-cols-2 gap-3">
                            <div>
                              <Label
                                htmlFor="edit-finalPrice"
                                className="text-xs font-semibold"
                              >
                                Final Price Override (₹) (Optional)
                              </Label>
                              <Input
                                id="edit-finalPrice"
                                type="number"
                                value={bookingForm.finalPrice}
                                onChange={(e) =>
                                  setBookingForm({
                                    ...bookingForm,
                                    finalPrice: e.target.value,
                                  })
                                }
                                placeholder="Overrides calculations..."
                                className="mt-1 h-9 text-xs"
                              />
                            </div>

                            <div className="flex flex-col justify-end">
                              {!uploadedPdfUrl ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={pdfUploading}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    setPdfUploading(true);
                                    setTimeout(() => {
                                      setPdfUploading(false);
                                      setUploadedPdfUrl(
                                        `https://hotel-dastan-shared-menus.pdf/menu-${Date.now().toString().slice(-4)}.pdf`,
                                      );
                                      toast.success(
                                        "PDF Shared Menu attached!",
                                      );
                                    }, 1200);
                                  }}
                                  className="h-9 text-xs flex items-center gap-1.5"
                                >
                                  {pdfUploading ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Upload className="h-3.5 w-3.5" />
                                  )}
                                  Attach Shared Menu PDF
                                </Button>
                              ) : (
                                <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-500 px-3 py-2 rounded-lg border border-emerald-500/20 text-xs font-semibold justify-between h-9">
                                  <span className="flex items-center gap-1 truncate">
                                    <Check className="h-3.5 w-3.5 flex-shrink-0" />{" "}
                                    Menu PDF Attached
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      setUploadedPdfUrl(null);
                                    }}
                                    className="text-xs text-rose-500 font-bold ml-1 hover:underline"
                                  >
                                    Remove
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Calculated Grand Total Preview */}
                          <div className="bg-primary/10 rounded-xl p-3.5 border border-primary/20 flex justify-between items-center text-sm font-semibold">
                            <span className="text-foreground">
                              Calculated Grand Total:
                            </span>
                            <span className="text-xl font-extrabold text-primary">
                              ₹{getEditBookingTotal().toFixed(2)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        /* Step 3: Version History & Change Log */
                        <div className="space-y-4 py-3">
                          <div className="flex items-center justify-between bg-accent/5 p-3.5 rounded-xl border border-accent/15">
                            <div>
                              <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                                <History className="h-4.5 w-4.5 text-indigo-600" />
                                Inquiry Revision & Version History Log
                              </h4>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Audit trail of all updates, price adjustments,
                                guest count modifications, and catering setup
                                changes.
                              </p>
                            </div>
                            <Badge
                              variant="outline"
                              className="bg-indigo-500/10 text-indigo-600 border-indigo-500/20 text-xs font-extrabold px-3 py-1"
                            >
                              {getBookingHistory(editingBooking).length}{" "}
                              Version(s) Saved
                            </Badge>
                          </div>

                          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                            {getBookingHistory(editingBooking).map(
                              (v: any, index: number) => {
                                const isLatest = index === 0;
                                return (
                                  <div
                                    key={v.version || index}
                                    onClick={() =>
                                      setSelectedVersionSnapshot(v)
                                    }
                                    className={`p-4 rounded-xl border transition-all cursor-pointer hover:border-indigo-500/40 ${
                                      isLatest
                                        ? "bg-indigo-500/[0.04] border-indigo-500/30 shadow-sm"
                                        : "bg-accent/5 border-accent/15 hover:bg-accent/10"
                                    }`}
                                  >
                                    <div className="flex items-center justify-between border-b pb-2 mb-3">
                                      <div className="flex items-center gap-2">
                                        <Badge
                                          className={
                                            isLatest
                                              ? "bg-indigo-600 text-white font-bold"
                                              : "bg-muted text-muted-foreground font-semibold"
                                          }
                                        >
                                          v{v.version}{" "}
                                          {isLatest ? "(Current Active)" : ""}
                                        </Badge>
                                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                                          <Clock className="h-3 w-3 text-indigo-500" />
                                          {v.timestamp
                                            ? format(
                                                new Date(v.timestamp),
                                                "dd/MM/yyyy, hh:mm a",
                                              )
                                            : "N/A"}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-2">
                                        <span className="text-xs font-semibold text-foreground">
                                          By:{" "}
                                          <span className="text-primary">
                                            {v.updatedBy || "Manager"}
                                          </span>
                                        </span>
                                        <Button
                                          type="button"
                                          variant="outline"
                                          size="sm"
                                          onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            setSelectedVersionSnapshot(v);
                                          }}
                                          className="h-6 text-[11px] border-indigo-500/30 text-indigo-600 hover:bg-indigo-500/10 font-bold px-2 flex items-center gap-1"
                                        >
                                          <Eye className="h-3 w-3" /> View
                                          Details
                                        </Button>
                                      </div>
                                    </div>

                                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                                      <div>
                                        <span className="text-muted-foreground block text-[10px]">
                                          Event & Hall
                                        </span>
                                        <span className="font-bold text-foreground truncate block">
                                          {v.eventType} &bull;{" "}
                                          {v.hallName || "Hall"}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground block text-[10px]">
                                          Guests
                                        </span>
                                        <span className="font-bold text-foreground block">
                                          {v.guestCount} Guests
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground block text-[10px]">
                                          Catering
                                        </span>
                                        <span className="font-bold text-foreground block truncate">
                                          {v.foodOption} (₹{v.pricePerPerson}
                                          /plate)
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground block text-[10px]">
                                          Grand Total
                                        </span>
                                        <span className="font-extrabold text-indigo-600 block">
                                          ₹
                                          {Number(
                                            v.calculatedTotal || 0,
                                          ).toFixed(2)}
                                        </span>
                                      </div>
                                    </div>

                                    {Array.isArray(v.additionalServices) &&
                                      v.additionalServices.length > 0 && (
                                        <div className="mt-2 pt-2 border-t text-[11px] flex items-center gap-1.5 flex-wrap">
                                          <span className="text-muted-foreground font-semibold">
                                            Extras:
                                          </span>
                                          {v.additionalServices.map(
                                            (s: any, idx: number) => (
                                              <Badge
                                                key={idx}
                                                variant="secondary"
                                                className="text-[10px] py-0 px-1.5 font-normal"
                                              >
                                                {s.name} (+₹{s.price})
                                              </Badge>
                                            ),
                                          )}
                                        </div>
                                      )}

                                    {v.notes && (
                                      <p className="mt-2 text-[11px] text-muted-foreground italic bg-background/50 p-2 rounded-lg border border-accent/10">
                                        "{v.notes}"
                                      </p>
                                    )}
                                  </div>
                                );
                              },
                            )}
                          </div>
                        </div>
                      )}

                      <DialogFooter className="flex flex-col sm:flex-row justify-between items-center gap-3 pt-4 border-t mt-4">
                        {/* Left Action: Delete Inquiry */}
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!canEditModal}
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            if (editingBooking) {
                              setShowEditInquiryDialog(false);
                              handleDeleteBooking(editingBooking);
                            }
                          }}
                          className="border-rose-500/20 text-rose-500 hover:bg-rose-500/10 font-bold w-full sm:w-auto"
                        >
                          <Trash2 className="h-4 w-4 mr-1.5" /> Delete Inquiry
                        </Button>

                        {/* Middle & Right Actions */}
                        <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto">
                          {editStep === 1 ? (
                            <>
                              <Button
                                type="submit"
                                variant="secondary"
                                className="font-bold"
                              >
                                Save Details
                              </Button>
                              <Button
                                type="button"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setEditStep(2);
                                }}
                                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold flex items-center gap-1.5"
                              >
                                Next: Customizations &rarr;
                              </Button>
                            </>
                          ) : editStep === 2 ? (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setEditStep(1);
                                }}
                              >
                                &larr; Back to Step 1
                              </Button>
                              <Button
                                type="submit"
                                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
                              >
                                Save All Data
                              </Button>
                              <Button
                                type="button"
                                disabled={!canEditModal}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (editingBooking) {
                                    setShowEditInquiryDialog(false);
                                    handleDirectConfirmInquiry(editingBooking);
                                  }
                                }}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                              >
                                <Fingerprint className="h-4 w-4 animate-pulse" />{" "}
                                Confirm Booking
                              </Button>
                            </>
                          ) : (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setEditStep(2);
                                }}
                              >
                                &larr; Back to Step 2
                              </Button>
                              <Button
                                type="submit"
                                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
                              >
                                Save All Data
                              </Button>
                              <Button
                                type="button"
                                disabled={!canEditModal}
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  if (editingBooking) {
                                    setShowEditInquiryDialog(false);
                                    handleDirectConfirmInquiry(editingBooking);
                                  }
                                }}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 shadow-md shadow-emerald-600/20"
                              >
                                <Fingerprint className="h-4 w-4 animate-pulse" />{" "}
                                Confirm Booking
                              </Button>
                            </>
                          )}
                        </div>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              );
            })()}

            {/* Read-Only Version Snapshot View Modal */}
            <Dialog
              open={!!selectedVersionSnapshot}
              onOpenChange={(open) => !open && setSelectedVersionSnapshot(null)}
            >
              <DialogContent className="sm:max-w-[650px] max-h-[85vh] overflow-y-auto border-accent/25 shadow-2xl backdrop-blur-md">
                {selectedVersionSnapshot && (
                  <>
                    <DialogHeader>
                      <div className="flex items-center justify-between">
                        <DialogTitle className="text-xl font-bold flex items-center gap-2 text-foreground">
                          <History className="h-5 w-5 text-indigo-600" />
                          Version #{selectedVersionSnapshot.version} Snapshot
                          (Read-Only)
                        </DialogTitle>
                        <Badge className="bg-indigo-600 text-white font-bold text-xs">
                          v{selectedVersionSnapshot.version}
                        </Badge>
                      </div>
                      <DialogDescription className="text-xs space-y-1">
                        <div>
                          Historical record saved on{" "}
                          <strong className="text-foreground">
                            {selectedVersionSnapshot.timestamp
                              ? format(
                                  new Date(selectedVersionSnapshot.timestamp),
                                  "dd/MM/yyyy, hh:mm a",
                                )
                              : "N/A"}
                          </strong>{" "}
                          by{" "}
                          <strong className="text-indigo-600">
                            {selectedVersionSnapshot.updatedBy || "Manager"}
                          </strong>
                        </div>
                      </DialogDescription>
                    </DialogHeader>

                    <div className="space-y-4 py-3">
                      {/* Basic Guest & Event Details Block */}
                      <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                        <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider border-b pb-1.5">
                          <Building2 className="h-4 w-4" /> Guest & Event Info
                        </h4>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Guest Full Name
                            </span>
                            <span className="font-semibold text-foreground text-sm">
                              {selectedVersionSnapshot.customerName || "N/A"}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Phone Number
                            </span>
                            <span className="font-semibold text-foreground text-sm">
                              {selectedVersionSnapshot.customerPhone || "N/A"}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Email Address
                            </span>
                            <span className="font-semibold text-foreground">
                              {selectedVersionSnapshot.customerEmail || "N/A"}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Banquet Hall
                            </span>
                            <span className="font-semibold text-foreground">
                              {selectedVersionSnapshot.hallName || "N/A"}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Event Description
                            </span>
                            <span className="font-semibold text-foreground">
                              {selectedVersionSnapshot.eventType || "N/A"}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Expected Guests
                            </span>
                            <span className="font-bold text-primary">
                              {selectedVersionSnapshot.guestCount} Guests
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Catering & Charges Block */}
                      <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                        <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider border-b pb-1.5">
                          <Utensils className="h-4 w-4" /> Catering & Financial
                          Breakdown
                        </h4>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Dining Package
                            </span>
                            <span className="font-semibold text-foreground">
                              {selectedVersionSnapshot.foodOption ||
                                "Standard Plate Menu"}
                            </span>
                          </div>
                          <div>
                            <span className="text-muted-foreground block text-[11px]">
                              Price Per Person
                            </span>
                            <span className="font-semibold text-foreground">
                              ₹
                              {Number(
                                selectedVersionSnapshot.pricePerPerson || 0,
                              ).toFixed(2)}{" "}
                              / plate
                            </span>
                          </div>
                        </div>

                        {/* Extra Services list */}
                        {Array.isArray(
                          selectedVersionSnapshot.additionalServices,
                        ) &&
                          selectedVersionSnapshot.additionalServices.length >
                            0 && (
                            <div className="mt-2 pt-2 border-t text-xs">
                              <span className="text-muted-foreground font-semibold text-[11px] block mb-1.5">
                                Custom Extra Items Added:
                              </span>
                              <div className="space-y-1">
                                {selectedVersionSnapshot.additionalServices.map(
                                  (svc: any, idx: number) => (
                                    <div
                                      key={idx}
                                      className="flex justify-between items-center bg-background/60 px-2.5 py-1 rounded border border-accent/10 text-xs"
                                    >
                                      <span>{svc.name}</span>
                                      <span className="font-bold text-primary">
                                        ₹{svc.price}
                                      </span>
                                    </div>
                                  ),
                                )}
                              </div>
                            </div>
                          )}

                        {/* Final Price Override preview */}
                        {selectedVersionSnapshot.finalPrice > 0 && (
                          <div className="text-xs pt-1 text-amber-600 font-semibold">
                            * Final Price Override applied: ₹
                            {Number(selectedVersionSnapshot.finalPrice).toFixed(
                              2,
                            )}
                          </div>
                        )}

                        {/* Grand Total */}
                        <div className="bg-primary/10 rounded-lg p-3 border border-primary/20 flex justify-between items-center text-sm font-semibold mt-2">
                          <span className="text-foreground">
                            Snapshot Grand Total:
                          </span>
                          <span className="text-lg font-extrabold text-primary">
                            ₹
                            {Number(
                              selectedVersionSnapshot.calculatedTotal || 0,
                            ).toFixed(2)}
                          </span>
                        </div>
                      </div>

                      {/* Internal Notes */}
                      {selectedVersionSnapshot.notes && (
                        <div className="border border-accent/15 rounded-xl p-3 bg-accent/5">
                          <span className="text-xs font-semibold text-muted-foreground block mb-1">
                            Internal Notes & Instructions:
                          </span>
                          <p className="text-xs text-foreground italic bg-background p-2 rounded border border-accent/10">
                            "{selectedVersionSnapshot.notes}"
                          </p>
                        </div>
                      )}

                      {/* PDF Shared Menu attachment if present */}
                      {selectedVersionSnapshot.menuPdfUrl && (
                        <div className="flex items-center justify-between bg-emerald-500/10 p-3 rounded-xl border border-emerald-500/20 text-xs">
                          <span className="font-semibold text-emerald-600 flex items-center gap-1.5">
                            <Check className="h-4 w-4" /> PDF Shared Menu
                            attached in this version
                          </span>
                          <a
                            href={selectedVersionSnapshot.menuPdfUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-bold text-emerald-600 hover:underline flex items-center gap-1"
                          >
                            View PDF &rarr;
                          </a>
                        </div>
                      )}
                    </div>

                    <DialogFooter>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setSelectedVersionSnapshot(null)}
                      >
                        Close Snapshot View
                      </Button>
                    </DialogFooter>
                  </>
                )}
              </DialogContent>
            </Dialog>

            {/* Booking Details Modal */}
            <Dialog
              open={!!selectedBookingDetails}
              onOpenChange={(open) => !open && setSelectedBookingDetails(null)}
            >
              <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto border-accent/25 shadow-2xl backdrop-blur-md">
                {selectedBookingDetails && (
                  <>
                    <DialogHeader>
                      <div className="flex items-center justify-between pr-6">
                        <div>
                          <DialogTitle className="text-2xl font-bold text-foreground">
                            {selectedBookingDetails.customerName}
                          </DialogTitle>
                          <DialogDescription className="text-sm font-semibold text-primary">
                            {selectedBookingDetails.eventType} &bull;{" "}
                            {selectedBookingDetails.hall?.name}
                          </DialogDescription>
                        </div>
                        {getStatusBadge(selectedBookingDetails.status)}
                      </div>
                    </DialogHeader>

                    <div className="space-y-5 py-2">
                      {/* Guest & Event Info */}
                      <div className="grid grid-cols-2 gap-4 bg-accent/5 p-4 rounded-xl border border-accent/10">
                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                            Guest & Contact Info
                          </h4>
                          <p className="text-sm font-bold text-foreground">
                            {selectedBookingDetails.customerName}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                            <Phone className="h-3.5 w-3.5" />{" "}
                            {selectedBookingDetails.customerPhone || "N/A"}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                            <Mail className="h-3.5 w-3.5" />{" "}
                            {selectedBookingDetails.customerEmail || "N/A"}
                          </p>
                        </div>

                        <div>
                          <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">
                            Event Schedule & Venue
                          </h4>
                          <p className="text-sm font-bold text-foreground">
                            {selectedBookingDetails.hall?.name}
                          </p>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
                            <CalendarIcon className="h-3.5 w-3.5 text-primary" />
                            {formatBookingRange(selectedBookingDetails)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Guest Count:{" "}
                            <span className="font-bold text-foreground">
                              {formatGuestCount(selectedBookingDetails)} People
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Manager:{" "}
                            <span className="font-bold text-foreground">
                              {selectedBookingDetails.eventManager?.name ||
                                "Unassigned"}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Financial Summary */}
                      <div className="bg-primary/5 p-4 rounded-xl border border-primary/10 space-y-3">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-primary">
                          Financial Summary
                        </h4>
                        <div className="grid grid-cols-3 gap-3 text-center">
                          <div className="bg-background p-3 rounded-lg border border-accent/10">
                            <p className="text-[11px] text-muted-foreground font-semibold">
                              Total Event Amount
                            </p>
                            <p className="text-lg font-black text-foreground">
                              ₹
                              {Number(
                                selectedBookingDetails.totalAmount || 0,
                              ).toFixed(2)}
                            </p>
                          </div>
                          <div className="bg-background p-3 rounded-lg border border-accent/10">
                            <p className="text-[11px] text-muted-foreground font-semibold">
                              Advance Payment
                            </p>
                            <p className="text-lg font-black text-emerald-600">
                              ₹
                              {Number(
                                selectedBookingDetails.advancePayment || 0,
                              ).toFixed(2)}
                            </p>
                          </div>
                          <div className="bg-background p-3 rounded-lg border border-accent/10">
                            <p className="text-[11px] text-muted-foreground font-semibold">
                              Balance Due
                            </p>
                            <p className="text-lg font-black text-rose-600">
                              ₹
                              {Math.max(
                                0,
                                (selectedBookingDetails.totalAmount || 0) -
                                  (selectedBookingDetails.advancePayment || 0) -
                                  (selectedBookingDetails.discountAmount || 0),
                              ).toFixed(2)}
                            </p>
                          </div>
                        </div>

                        {/* Manager Discount Ratio Edit inside modal */}
                        <div className="flex items-center justify-between pt-2 border-t border-accent/10">
                          <span className="text-xs font-semibold text-muted-foreground">
                            Manager Discount Ratio (₹):
                          </span>
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              disabled={
                                selectedBookingDetails.status === "COMPLETED"
                              }
                              placeholder="0"
                              value={selectedBookingDetails.discountAmount || 0}
                              onChange={async (e) => {
                                const val = parseFloat(e.target.value) || 0;
                                try {
                                  await banquetApi.updateBooking(
                                    selectedBookingDetails.id,
                                    { discountAmount: val },
                                  );
                                  toast.success("Discount amount updated!");
                                  setSelectedBookingDetails({
                                    ...selectedBookingDetails,
                                    discountAmount: val,
                                  });
                                  loadData();
                                } catch (err: any) {
                                  toast.error(
                                    err.response?.data?.error ||
                                      "Failed to update discount",
                                  );
                                }
                              }}
                              className="h-8 text-xs w-28 text-right"
                            />
                            <span className="text-xs font-bold text-emerald-600">
                              ₹{selectedBookingDetails.discountAmount || 0} Off
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Shared Menu PDF */}
                      {selectedBookingDetails.menuPdfUrl && (
                        <div className="p-3 bg-accent/5 rounded-xl border border-accent/10 flex items-center justify-between">
                          <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                            <FileText className="h-4 w-4 text-primary" /> Shared
                            Menu PDF Attached
                          </span>
                          <a
                            href={selectedBookingDetails.menuPdfUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-xs font-bold text-primary hover:underline flex items-center gap-1"
                          >
                            <Download className="h-3.5 w-3.5" /> View / Download
                            PDF
                          </a>
                        </div>
                      )}

                      {/* Notes */}
                      {selectedBookingDetails.notes && (
                        <div className="p-3 bg-accent/5 rounded-xl border border-accent/10 space-y-1">
                          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                            Specifications & Notes
                          </p>
                          <p className="text-xs text-foreground italic">
                            {selectedBookingDetails.notes}
                          </p>
                        </div>
                      )}
                    </div>

                    {/* Footer Actions: Cancel Event & Close Event */}
                    <DialogFooter className="flex items-center justify-end gap-3 pt-2">
                      {selectedBookingDetails.status === "CONFIRMED" && (
                        <div className="flex gap-2 items-center flex-wrap sm:flex-nowrap">

                          <Button
                            variant="outline"
                            onClick={() =>
                              handleCancelBooking(selectedBookingDetails)
                            }
                            className="border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-all text-xs font-bold"
                          >
                            Cancel Event
                          </Button>

                          {(() => {
                            const endStr =
                              selectedBookingDetails.isDateRange &&
                              selectedBookingDetails.rangeEndDate
                                ? selectedBookingDetails.rangeEndDate
                                : selectedBookingDetails.endDate;
                            const isEnded = endStr
                              ? new Date() >= new Date(endStr)
                              : true;

                            return (
                              <Button
                                onClick={() => {
                                  const b = selectedBookingDetails;
                                  if (!isEnded) {
                                    toast.error(
                                      `Event cannot be closed before its scheduled end time (${formatBookingRange(b)}). It can only be closed on or after time, or cancelled before time.`,
                                    );
                                    return;
                                  }
                                  setSelectedBookingDetails(null);
                                  openEventClosingModal(b);
                                }}
                                className={cn(
                                  "text-xs font-bold transition-all",
                                  isEnded
                                    ? "bg-primary hover:bg-primary/95 text-white shadow-sm"
                                    : "bg-muted text-muted-foreground border cursor-not-allowed opacity-75",
                                )}
                                title={
                                  isEnded
                                    ? "Close event and generate final bill"
                                    : "Event cannot be closed before scheduled end time"
                                }
                              >
                                {isEnded
                                  ? "Close Event"
                                  : "Close Event (Locked)"}
                              </Button>
                            );
                          })()}
                        </div>
                      )}
                    </DialogFooter>
                  </>
                )}
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Tabs */}
        <Tabs
          value={activeMainTab}
          onValueChange={setActiveMainTab}
          className="w-full print:hidden"
        >
          <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 p-1 bg-accent/15 rounded-xl border border-accent/10">
            <TabsTrigger
              value="calendar"
              className="flex items-center gap-2 rounded-lg py-2.5 transition-all"
            >
              <CalendarIcon className="h-4.5 w-4.5" />
              Calendar Scheduler
            </TabsTrigger>
            <TabsTrigger
              value="inquiries"
              className="flex items-center gap-2 rounded-lg py-2.5 transition-all"
            >
              <AlertCircle className="h-4.5 w-4.5" />
              Guest Inquiries
              {bookings.filter((b) => b.status === "INQUIRY").length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-amber-500 text-white rounded-full text-[10px] font-bold">
                  {bookings.filter((b) => b.status === "INQUIRY").length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="bookings"
              className="flex items-center gap-2 rounded-lg py-2.5 transition-all"
            >
              <Users className="h-4.5 w-4.5" />
              Confirmed Bookings
            </TabsTrigger>
            <TabsTrigger
              value="pending-payments"
              className="flex items-center gap-2 rounded-lg py-2.5 transition-all"
            >
              <DollarSign className="h-4.5 w-4.5" />
              Pending Payments
              {pendingPayments.length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-rose-500 text-white rounded-full text-[10px] font-bold">
                  {pendingPayments.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="cancelled"
              className="flex items-center gap-2 rounded-lg py-2.5 transition-all"
            >
              <XCircle className="h-4.5 w-4.5 text-red-500" />
              Cancelled Bookings
              {bookings.filter((b) => b.status === "CANCELLED").length > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-red-500 text-white rounded-full text-[10px] font-bold">
                  {bookings.filter((b) => b.status === "CANCELLED").length}
                </span>
              )}
            </TabsTrigger>
          </TabsList>

          {/* Sorting & Filtering Controls Bar for Lists */}
          {activeMainTab !== "calendar" && (
            <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-accent/15 p-3 rounded-2xl shadow-sm my-4">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
                {/* Search Bar */}
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by guest name, phone, or event..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9 h-9 text-xs"
                  />
                </div>

                {/* Hall Filter Select */}
                <Select value={filterHallId} onValueChange={setFilterHallId}>
                  <SelectTrigger className="w-[170px] h-9 text-xs">
                    <SelectValue placeholder="All Halls" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">All Banquet Halls</SelectItem>
                    {halls.map((h) => (
                      <SelectItem key={h.id} value={h.id.toString()}>
                        {h.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Sorting Buttons */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <ArrowUpDown className="h-3.5 w-3.5 text-indigo-500" /> Sort
                  Date-Wise:
                </span>
                <div className="flex items-center gap-1 bg-accent/10 p-1 rounded-xl border border-accent/15">
                  <button
                    type="button"
                    onClick={() => setSortOrder("event_desc")}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      sortOrder === "event_desc"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-muted-foreground hover:bg-accent/10"
                    }`}
                  >
                    Latest First
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortOrder("event_asc")}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      sortOrder === "event_asc"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-muted-foreground hover:bg-accent/10"
                    }`}
                  >
                    Oldest First
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortOrder("created_desc")}
                    className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                      sortOrder === "created_desc"
                        ? "bg-indigo-600 text-white shadow-sm"
                        : "text-muted-foreground hover:bg-accent/10"
                    }`}
                  >
                    Created Date
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Calendar Scheduler */}
          <TabsContent
            value="calendar"
            className="mt-6 focus-visible:outline-none"
          >
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2">
                <Card className="border-accent/10 shadow-xl overflow-hidden backdrop-blur-sm bg-gradient-to-br from-card to-accent/5">
                  <CardHeader className="border-b pb-4 bg-accent/5">
                    <CardTitle className="flex items-center gap-2">
                      <CalendarIcon className="h-5 w-5 text-primary" /> Active
                      Scheduling Calendar
                    </CardTitle>
                    <CardDescription>
                      Select a date to inspect active bookings. Double borders
                      indicate scheduled banquet events.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                      {/* Left: Calendar Picker Widget */}
                      <div className="md:col-span-5 flex flex-col items-center">
                        <Calendar
                          mode="single"
                          selected={selectedDate || new Date()}
                          onSelect={(date) => {
                            setSelectedDate(date || new Date());
                            if (date) {
                              setCalendarMonth(date);
                              const dateStr = format(date, "yyyy-MM-dd");
                              setBookingForm((prev) => ({
                                ...prev,
                                startDate: `${dateStr}T10:00`,
                                endDate: `${dateStr}T13:00`,
                              }));
                            }
                          }}
                          month={calendarMonth}
                          onMonthChange={setCalendarMonth}
                          className="rounded-xl border border-accent/10 shadow-md p-3 bg-background w-full"
                          modifiers={{ booked: bookedDates }}
                          modifiersStyles={{
                            booked: {
                              fontWeight: "bold",
                              border: "2px solid var(--primary)",
                              borderRadius: "8px",
                            },
                          }}
                        />
                      </div>

                      {/* Right: Summarised Events List for Selected Date */}
                      <div className="md:col-span-7 space-y-3">
                        <div className="flex items-center justify-between border-b pb-2">
                          <h3 className="font-bold text-sm text-foreground flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-primary" />
                            Events on{" "}
                            {selectedDate
                              ? format(selectedDate, "dd MMMM yyyy")
                              : "Today"}
                          </h3>
                          <Badge
                            variant="outline"
                            className="text-xs bg-primary/10 text-primary border-primary/20"
                          >
                            {
                              getBookingsForDate(selectedDate || new Date())
                                .length
                            }{" "}
                            Events
                          </Badge>
                        </div>

                        {getBookingsForDate(selectedDate || new Date())
                          .length === 0 ? (
                          <div className="p-8 border border-dashed border-accent/20 rounded-xl text-center bg-accent/5 flex flex-col items-center justify-center space-y-2">
                            <CalendarIcon className="h-8 w-8 text-muted-foreground/40" />
                            <p className="text-sm font-semibold text-muted-foreground">
                              No events scheduled for this date
                            </p>
                            <p className="text-xs text-muted-foreground/70">
                              Use the form on the right to log a new inquiry or
                              booking
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                            {getBookingsForDate(selectedDate || new Date()).map(
                              (booking) => (
                                <div
                                  key={booking.id}
                                  onClick={() => setSelectedSideBooking(booking)}
                                  className={`p-3.5 border rounded-xl transition-all shadow-sm space-y-2 cursor-pointer ${
                                    selectedSideBooking?.id === booking.id
                                      ? "border-primary bg-primary/10 ring-2 ring-primary/20"
                                      : "border-accent/15 bg-background/80 hover:bg-background hover:border-primary/40"
                                  }`}
                                >
                                  <div className="flex items-start justify-between">
                                    <div>
                                      <h4 className="font-bold text-sm text-foreground">
                                        {booking.eventType || "Banquet Event"}
                                      </h4>
                                      <p className="text-xs font-semibold text-primary">
                                        {booking.hall?.name}
                                      </p>
                                    </div>
                                    {getStatusBadge(booking.status)}
                                  </div>

                                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground pt-1 border-t border-accent/10">
                                    <div>
                                      <p className="font-medium text-foreground">
                                        {booking.customerName}
                                      </p>
                                      <p className="flex items-center gap-1 text-[11px]">
                                        <Phone className="h-3 w-3" />{" "}
                                        {booking.customerPhone}
                                      </p>
                                    </div>
                                    <div className="text-right">
                                      <p className="font-semibold text-foreground">
                                        {formatGuestCount(booking)} Guests
                                      </p>
                                      <p className="text-[11px] text-muted-foreground">
                                        {formatBookingRange(booking)}
                                      </p>
                                    </div>
                                  </div>
                                </div>
                              ),
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div>
                {selectedSideBooking ? (
                  /* Selected Event Details Side Card */
                  <Card className="border-primary/30 shadow-xl flex flex-col h-full bg-gradient-to-br from-card to-primary/5">
                    <CardHeader className="bg-primary/10 border-b pb-3 flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-lg font-bold flex items-center gap-2 text-indigo-950">
                          {selectedSideBooking.eventType || "Banquet Event"}
                        </CardTitle>
                        <CardDescription className="text-xs font-medium text-primary">
                          {selectedSideBooking.hall?.name} • Booking #{selectedSideBooking.id}
                        </CardDescription>
                      </div>
                      {getStatusBadge(selectedSideBooking.status)}
                    </CardHeader>
                    <CardContent className="p-4 flex-1 space-y-4 overflow-y-auto">
                      <div className="bg-background/80 border border-accent/15 p-3 rounded-xl space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground font-semibold">Guest Name:</span>
                          <span className="font-bold text-foreground">{selectedSideBooking.customerName}</span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground font-semibold">Phone:</span>
                          <span className="font-bold text-foreground flex items-center gap-1">
                            <Phone className="h-3 w-3 text-primary" /> {selectedSideBooking.customerPhone}
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-muted-foreground font-semibold">Guest Count:</span>
                          <span className="font-bold text-foreground">{formatGuestCount(selectedSideBooking)} Guests</span>
                        </div>
                      </div>

                      <div className="bg-background/80 border border-accent/15 p-3 rounded-xl space-y-2">
                        <div className="text-[11px] font-bold text-muted-foreground uppercase">Schedule & Timing</div>
                        <div className="text-xs font-semibold text-foreground">
                          {formatBookingRange(selectedSideBooking)}
                        </div>
                      </div>

                      <div className="bg-indigo-50/70 border border-indigo-100 p-3 rounded-xl space-y-2 text-xs">
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium">Total Amount:</span>
                          <span className="font-bold text-indigo-950">₹{Number(selectedSideBooking.totalAmount || 0).toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-gray-600 font-medium">Advance Paid:</span>
                          <span className="font-bold text-emerald-700">₹{Number(selectedSideBooking.advancePayment || 0).toLocaleString("en-IN")}</span>
                        </div>
                        <div className="flex justify-between items-center border-t border-indigo-100 pt-1.5 font-bold">
                          <span className="text-gray-700">Pending Balance:</span>
                          <span className="text-rose-600">₹{(Number(selectedSideBooking.totalAmount || 0) - Number(selectedSideBooking.advancePayment || 0)).toLocaleString("en-IN")}</span>
                        </div>
                      </div>

                      {selectedSideBooking.notes && (
                        <div className="bg-accent/5 p-2.5 rounded-lg border text-xs space-y-1">
                          <div className="font-semibold text-muted-foreground text-[11px]">Notes / Instructions:</div>
                          <p className="text-foreground whitespace-pre-wrap">{selectedSideBooking.notes}</p>
                        </div>
                      )}

                      <div className="pt-2 space-y-2">
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            onClick={() => openEditInquiryModal(selectedSideBooking)}
                            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9"
                          >
                            <Pencil className="mr-1.5 h-3.5 w-3.5" /> Edit Event
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => handlePrintInvoice(selectedSideBooking)}
                            className="text-xs h-9 font-semibold"
                          >
                            <Printer className="mr-1.5 h-3.5 w-3.5 text-primary" /> Print Slip
                          </Button>
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => setSelectedSideBooking(null)}
                          className="w-full text-xs text-muted-foreground hover:text-foreground h-8 font-semibold"
                        >
                          <Plus className="mr-1.5 h-3.5 w-3.5 text-primary" /> + Create New Guest Inquiry
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  /* New Guest Inquiry Side Card */
                  <Card className="border-accent/10 shadow-xl flex flex-col h-full bg-gradient-to-br from-card to-accent/5">
                    <CardHeader className="bg-accent/5 border-b pb-3">
                      <CardTitle className="text-lg flex items-center gap-2">
                        <Plus className="h-5 w-5 text-primary" />
                        New Guest Inquiry
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {selectedDate
                          ? `Date: ${format(selectedDate, "dd/MM/yyyy")}`
                          : "Setup new guest inquiry"}
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="p-4 flex-1 overflow-y-auto">
                      <form onSubmit={handleBookingSubmit} className="space-y-3">
                        <div>
                          <Label className="text-xs font-semibold">
                            Select Banquet Hall
                          </Label>
                          <Select
                            value={bookingForm.hallId}
                            onValueChange={(value) =>
                              setBookingForm({ ...bookingForm, hallId: value })
                            }
                          >
                            <SelectTrigger className="mt-1 h-9 text-xs">
                              <SelectValue placeholder="Choose a hall" />
                            </SelectTrigger>
                            <SelectContent>
                              {halls.map((hall) => (
                                <SelectItem
                                  key={hall.id}
                                  value={hall.id.toString()}
                                >
                                  {hall.name} (Cap: {hall.capacity})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label
                            htmlFor="sideEventType"
                            className="text-xs font-semibold"
                          >
                            Event Description
                          </Label>
                          <Input
                            id="sideEventType"
                            value={bookingForm.eventType}
                            onChange={(e) =>
                              setBookingForm({
                                ...bookingForm,
                                eventType: e.target.value,
                              })
                            }
                            placeholder="e.g. Wedding Sangeet / Corporate AGM"
                            className="mt-1 h-9 text-xs"
                            required
                          />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <Label
                              htmlFor="sideCustomerName"
                              className="text-xs font-semibold"
                            >
                              Guest Name
                            </Label>
                            <Input
                              id="sideCustomerName"
                              value={bookingForm.customerName}
                              onChange={(e) =>
                                setBookingForm({
                                  ...bookingForm,
                                  customerName: e.target.value,
                                })
                              }
                              placeholder="Guest name"
                              className="mt-1 h-9 text-xs"
                              required
                            />
                          </div>
                          <div>
                            <Label
                              htmlFor="sideCustomerPhone"
                              className="text-xs font-semibold"
                            >
                              Phone Number
                            </Label>
                            <Input
                              id="sideCustomerPhone"
                              type="tel"
                              inputMode="numeric"
                              value={bookingForm.customerPhone}
                              onChange={(e) =>
                                setBookingForm({
                                  ...bookingForm,
                                  customerPhone: e.target.value.replace(
                                    /\D/g,
                                    "",
                                  ),
                                })
                              }
                              placeholder="Phone"
                              className="mt-1 h-9 text-xs"
                              required
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <Label
                              htmlFor="sideGuestCount"
                              className="text-xs font-semibold"
                            >
                              Guest Count
                            </Label>
                            <Input
                              id="sideGuestCount"
                              type="number"
                              value={bookingForm.guestCount}
                              onChange={(e) =>
                                setBookingForm({
                                  ...bookingForm,
                                  guestCount: e.target.value,
                                })
                              }
                              placeholder="e.g. 200"
                              className="mt-1 h-9 text-xs"
                              required
                            />
                          </div>
                          <div>
                            <Label
                              htmlFor="sideExtraGuests"
                              className="text-xs font-semibold text-indigo-700"
                            >
                              Extra Guests (+)
                            </Label>
                            <Input
                              id="sideExtraGuests"
                              type="number"
                              value={bookingForm.extraGuests}
                              onChange={(e) =>
                                setBookingForm({
                                  ...bookingForm,
                                  extraGuests: e.target.value,
                                })
                              }
                              placeholder="e.g. 10"
                              className="mt-1 h-9 text-xs border-indigo-200"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <div>
                            <Label
                              htmlFor="sideStartDate"
                              className="text-xs font-semibold"
                            >
                              Start Date & Time
                            </Label>
                            <DateTimePickerDDMMYYYY
                              value={bookingForm.startDate}
                              onChange={(startVal) => {
                                const endVal = calculateDefaultEndTime(startVal, 8);
                                setBookingForm({
                                  ...bookingForm,
                                  startDate: startVal,
                                  endDate: endVal || bookingForm.endDate,
                                });
                              }}
                              className="mt-1 h-9 text-xs"
                            />
                          </div>
                          <div>
                            <Label
                              htmlFor="sideEndDate"
                              className="text-xs font-semibold"
                            >
                              End Date & Time
                            </Label>
                            <DateTimePickerDDMMYYYY
                              value={bookingForm.endDate}
                              onChange={(endVal) =>
                                setBookingForm({
                                  ...bookingForm,
                                  endDate: endVal,
                                })
                              }
                              className="mt-1 h-9 text-xs"
                            />
                          </div>
                        </div>

                        <div className="pt-2 flex gap-2">
                          <Button
                            type="submit"
                            disabled={submittingInquiry}
                            className="flex-1 shadow-md font-bold text-xs h-9"
                          >
                            {submittingInquiry ? (
                              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                            ) : (
                              <Plus className="mr-1.5 h-4 w-4" />
                            )}
                            Save Inquiry
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => setShowBookingDialog(true)}
                            className="text-xs h-9 px-2.5"
                            title="Open detailed configuration options"
                          >
                            Full Form
                          </Button>
                        </div>
                      </form>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          </TabsContent>

          {/* Guest Inquiries */}
          <TabsContent
            value="inquiries"
            className="mt-6 focus-visible:outline-none"
          >
            <Card className="border-accent/10 shadow-xl overflow-hidden bg-gradient-to-br from-card to-accent/5">
              <CardHeader className="border-b pb-4 bg-accent/5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xl font-bold">
                    Active Guest Inquiries
                  </CardTitle>
                  <CardDescription>
                    Guest entries waiting for fingerprint biometrics
                    authentication confirmation.
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="bg-amber-500/10 text-amber-500 border-amber-500/20"
                >
                  {bookings.filter((b) => b.status === "INQUIRY").length}{" "}
                  Inquiries Waiting
                </Badge>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {getFilteredAndSortedBookings(
                  bookings.filter((b) => b.status === "INQUIRY"),
                ).length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground flex flex-col items-center justify-center">
                    <AlertCircle className="h-12 w-12 text-muted-foreground/30 mb-3" />
                    <p className="text-base font-semibold">
                      No inquiries logged
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Create a new inquiry from the top panel or adjust filter
                      criteria
                    </p>
                  </div>
                ) : (
                  getFilteredAndSortedBookings(
                    bookings.filter((b) => b.status === "INQUIRY"),
                  ).map((booking) => {
                    // Check if current user is the assigned manager
                    const isAssignedManager =
                      booking.eventManagerId === currentUser?.id;
                    const canEdit = isAssignedManager || isAdmin;

                    return (
                      <div
                        key={booking.id}
                        className="p-5 border border-accent/10 rounded-2xl bg-background/50 hover:bg-background/80 transition-all shadow-sm hover:shadow-md relative overflow-hidden group"
                      >
                        <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500" />
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
                          <div className="space-y-1">
                            <h4 className="font-bold text-base text-foreground group-hover:text-primary transition-colors">
                              {booking.customerName}
                            </h4>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Phone className="h-3 w-3" />{" "}
                              {booking.customerPhone}
                            </p>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Mail className="h-3 w-3" />{" "}
                              {booking.customerEmail}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <p className="text-xs font-semibold text-primary">
                              {booking.eventType}
                            </p>
                            <p className="text-xs font-medium text-foreground">
                              {booking.hall?.name}
                            </p>
                            <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                              <CalendarIcon className="h-3 w-3" />
                              {formatBookingRange(booking)}
                            </p>
                          </div>

                          <div className="space-y-1">
                            <p className="text-xs text-muted-foreground">
                              Manager:{" "}
                              <span className="font-medium text-foreground">
                                {booking.eventManager?.name || "Unassigned"}
                              </span>
                            </p>
                            {booking.menuPdfUrl ? (
                              <a
                                href={booking.menuPdfUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-xs text-primary font-semibold flex items-center gap-1.5 hover:underline mt-1"
                              >
                                <FileText className="h-3.5 w-3.5" /> View Shared
                                Menu PDF
                              </a>
                            ) : (
                              <p className="text-[10px] text-muted-foreground italic mt-1">
                                No shared menu PDF
                              </p>
                            )}
                          </div>

                          <div className="flex justify-end items-center">
                            <Button
                              onClick={() => openEditInquiryModal(booking)}
                              disabled={!canEdit}
                              className="bg-indigo-600 hover:bg-indigo-500 text-white flex items-center gap-1.5 font-bold shadow-md shadow-indigo-600/10 py-1.5"
                            >
                              <Pencil className="h-4.5 w-4.5" />
                              Update Details
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Confirmed Bookings */}
          <TabsContent
            value="bookings"
            className="mt-6 focus-visible:outline-none"
          >
            <Card className="border-accent/10 shadow-xl overflow-hidden bg-gradient-to-br from-card to-accent/5">
              <CardHeader className="border-b pb-4 bg-accent/5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xl font-bold">
                    Confirmed Events
                  </CardTitle>
                  <CardDescription>
                    Fully active corporate and personal events. Only assigned
                    Event Managers can manage discount ratios.
                  </CardDescription>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {getFilteredAndSortedBookings(
                  bookings.filter(
                    (b) => b.status === "CONFIRMED" || b.status === "COMPLETED",
                  ),
                ).length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground flex flex-col items-center justify-center">
                    <CheckCircle className="h-12 w-12 text-muted-foreground/30 mb-3" />
                    <p className="text-base font-semibold">
                      No confirmed events found
                    </p>
                  </div>
                ) : (
                  getFilteredAndSortedBookings(
                    bookings.filter(
                      (b) =>
                        b.status === "CONFIRMED" || b.status === "COMPLETED",
                    ),
                  ).map((booking) => {
                    const isAssignedManager =
                      booking.eventManagerId === currentUser?.id;
                    const canEdit = isAssignedManager || isAdmin;

                    const endStr =
                      booking.isDateRange && booking.rangeEndDate
                        ? booking.rangeEndDate
                        : booking.endDate;
                    const isReadyForClosing =
                      booking.status === "CONFIRMED" &&
                      endStr &&
                      new Date() >= new Date(endStr);

                    return (
                      <div
                        key={booking.id}
                        onClick={() => setSelectedBookingDetails(booking)}
                        className={cn(
                          "p-5 rounded-2xl transition-all shadow-sm hover:shadow-md relative overflow-hidden group cursor-pointer border",
                          isReadyForClosing
                            ? "border-orange-500 bg-orange-500/[0.08] dark:bg-orange-500/[0.15] shadow-orange-500/10 ring-2 ring-orange-500/30"
                            : "border-accent/15 bg-background/70 hover:bg-background",
                        )}
                      >
                        <div
                          className={cn(
                            "absolute top-0 left-0 w-1.5 h-full",
                            isReadyForClosing
                              ? "bg-orange-500"
                              : "bg-emerald-500",
                          )}
                        />
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                          {/* Guest & Event Info */}
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-extrabold text-lg text-foreground group-hover:text-primary transition-colors">
                                {booking.customerName}
                              </h4>
                              {isReadyForClosing && (
                                <Badge className="bg-orange-500 text-white font-bold text-[10px] uppercase tracking-wider px-2 py-0.5">
                                  End Time Reached
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                              <Phone className="h-3.5 w-3.5" />{" "}
                              {booking.customerPhone}
                            </p>
                            <p className="text-sm font-semibold text-primary">
                              {booking.eventType}
                            </p>
                          </div>

                          {/* Hall & Schedule Info */}
                          <div className="space-y-1">
                            <p className="text-base font-bold text-foreground">
                              {booking.hall?.name}
                            </p>
                            <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-primary" />
                              {formatBookingRange(booking)}
                            </p>
                            <p className="text-xs font-semibold text-muted-foreground mt-0.5">
                              Advance Paid:{" "}
                              <span className="text-sm font-bold text-emerald-600">
                                ₹
                                {Number(booking.advancePayment || 0).toFixed(2)}
                              </span>
                            </p>
                          </div>

                          {/* Total Amount & Status Badge */}
                          <div className="flex items-center justify-between lg:justify-end gap-4 text-right">
                            <span className="text-xs font-bold text-primary hover:underline lg:hidden">
                              View Details &rarr;
                            </span>
                            <div>
                              <p className="font-black text-2xl text-foreground">
                                ₹{Number(booking.totalAmount || 0).toFixed(2)}
                              </p>
                              <div className="mt-1 flex flex-col items-end gap-1">
                                {isReadyForClosing ? (
                                  <Badge className="bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs flex items-center gap-1 shadow-sm animate-pulse">
                                    <Clock className="h-3 w-3" /> Ready for Closing
                                  </Badge>
                                ) : (
                                  getStatusBadge(booking.status)
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Pending Payments */}
          <TabsContent
            value="pending-payments"
            className="mt-6 focus-visible:outline-none"
          >
            <Card className="border-accent/10 shadow-xl overflow-hidden bg-gradient-to-br from-card to-accent/5">
              <CardHeader className="border-b pb-4 bg-accent/5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xl font-bold text-rose-500">
                    Corporate & Party Pending Payments
                  </CardTitle>
                  <CardDescription>
                    Review completed events where the guest has an outstanding
                    net payable balance.
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="bg-rose-500/10 text-rose-500 border-rose-500/20 font-bold"
                >
                  {getFilteredAndSortedBookings(pendingPayments).length} Parties
                  Pending
                </Badge>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {getFilteredAndSortedBookings(pendingPayments).length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground flex flex-col items-center justify-center">
                    <CheckCircle className="h-12 w-12 text-emerald-500 mb-3 animate-bounce" />
                    <p className="text-base font-semibold text-emerald-600">
                      All party payments completed!
                    </p>
                  </div>
                ) : (
                  getFilteredAndSortedBookings(pendingPayments).map(
                    (booking) => {
                      const outstanding =
                        booking.totalAmount - booking.advancePayment;
                      return (
                        <div
                          key={booking.id}
                          className="p-5 border border-rose-500/15 rounded-2xl bg-rose-500/[0.02] hover:bg-rose-500/[0.04] transition-all shadow-sm flex justify-between items-center relative overflow-hidden"
                        >
                          <div className="absolute left-0 top-0 w-1.5 h-full bg-rose-500" />

                          <div className="space-y-1">
                            <h4 className="font-bold text-base text-foreground">
                              {booking.customerName}
                            </h4>
                            <p className="text-xs text-muted-foreground flex items-center gap-1">
                              <Phone className="h-3 w-3" />{" "}
                              {booking.customerPhone}
                            </p>
                            <p className="text-xs text-primary font-semibold">
                              {booking.eventType} - {booking.hall?.name}
                            </p>
                          </div>

                          <div className="text-right space-y-1">
                            <p className="text-xs text-muted-foreground">
                              Total Bill:{" "}
                              <span className="font-semibold text-foreground">
                                ₹{Number(booking.totalAmount || 0).toFixed(2)}
                              </span>
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Advance Paid:{" "}
                              <span className="font-semibold text-emerald-600">
                                ₹
                                {Number(booking.advancePayment || 0).toFixed(2)}
                              </span>
                            </p>
                            <p className="text-sm font-extrabold text-rose-600">
                              Pending Payable: ₹
                              {Number(outstanding || 0).toFixed(2)}
                            </p>
                          </div>

                          <div>
                            <Button
                              className="bg-rose-600 hover:bg-rose-500 text-white font-bold"
                              onClick={async () => {
                                try {
                                  await banquetApi.updateBooking(booking.id, {
                                    advancePayment: booking.totalAmount,
                                  });
                                  toast.success(
                                    "Outstanding payment successfully marked fully paid!",
                                  );
                                  loadData();
                                } catch (e: any) {
                                  toast.error("Error updating payments");
                                }
                              }}
                            >
                              Mark Fully Paid
                            </Button>
                          </div>
                        </div>
                      );
                    },
                  )
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Cancelled Bookings */}
          <TabsContent
            value="cancelled"
            className="mt-6 focus-visible:outline-none"
          >
            <Card className="border-red-500/20 shadow-xl overflow-hidden bg-gradient-to-br from-card via-card to-red-500/5">
              <CardHeader className="border-b pb-4 bg-red-500/5 flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="text-xl font-bold text-red-600 flex items-center gap-2">
                    <XCircle className="h-5 w-5" /> Cancelled Events & Inquiries
                  </CardTitle>
                  <CardDescription>
                    Review all banquet hall inquiries and bookings that were
                    cancelled.
                  </CardDescription>
                </div>
                <Badge
                  variant="outline"
                  className="bg-red-500/10 text-red-600 border-red-500/20 font-bold"
                >
                  {
                    getFilteredAndSortedBookings(
                      bookings.filter((b) => b.status === "CANCELLED"),
                    ).length
                  }{" "}
                  Cancelled Events
                </Badge>
              </CardHeader>
              <CardContent className="p-4 space-y-4">
                {getFilteredAndSortedBookings(
                  bookings.filter((b) => b.status === "CANCELLED"),
                ).length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground flex flex-col items-center justify-center">
                    <CheckCircle className="h-12 w-12 text-emerald-500 mb-3" />
                    <p className="text-base font-semibold text-foreground">
                      No cancelled events found
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      All created banquet hall inquiries and bookings remain
                      active.
                    </p>
                  </div>
                ) : (
                  getFilteredAndSortedBookings(
                    bookings.filter((b) => b.status === "CANCELLED"),
                  ).map((booking) => (
                    <div
                      key={booking.id}
                      className="p-5 border border-red-500/20 rounded-2xl bg-red-500/[0.02] hover:bg-red-500/[0.05] transition-all shadow-sm relative overflow-hidden flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                    >
                      <div className="absolute left-0 top-0 w-1.5 h-full bg-red-500" />

                      {/* Customer & Event Info */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-base text-foreground">
                            {booking.customerName}
                          </h4>
                          <Badge
                            variant="outline"
                            className="bg-red-500/10 text-red-600 border-red-500/20 text-[10px] font-bold"
                          >
                            CANCELLED
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground flex items-center gap-1">
                          <Phone className="h-3 w-3" /> {booking.customerPhone}
                        </p>
                        <p className="text-xs text-primary font-semibold">
                          {booking.eventType} - {booking.hall?.name}
                        </p>
                      </div>

                      {/* Schedule & Guest Count */}
                      <div className="space-y-1 text-left md:text-center">
                        <p className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3 text-primary" />
                          {formatBookingRange(booking)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Guest Count:{" "}
                          <span className="font-bold text-foreground">
                            {formatGuestCount(booking)} Guests
                          </span>
                        </p>
                      </div>

                      {/* Financials & Actions */}
                      <div className="flex items-center justify-between md:justify-end gap-4 w-full md:w-auto border-t md:border-t-0 pt-3 md:pt-0">
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">
                            Total Value
                          </p>
                          <p className="font-black text-lg text-foreground">
                            ₹{Number(booking.totalAmount || 0).toFixed(2)}
                          </p>
                        </div>

                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedBookingDetails(booking)}
                            className="text-xs font-bold rounded-xl"
                          >
                            Details
                          </Button>
                          <Button
                            size="sm"
                            onClick={async () => {
                              try {
                                await banquetApi.updateBooking(booking.id, {
                                  status: "INQUIRY",
                                });
                                toast.success(
                                  "Event status restored to Inquiry!",
                                );
                                loadData();
                              } catch (e: any) {
                                toast.error("Failed to restore event status");
                              }
                            }}
                            className="bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold rounded-xl"
                          >
                            Re-Open Inquiry
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Halls Configuration */}
          <TabsContent
            value="halls"
            className="mt-6 focus-visible:outline-none space-y-4"
          >
            <div className="flex justify-between items-center bg-accent/5 p-4 rounded-xl border border-accent/10">
              <div>
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" /> Banquet Halls
                  List & Setup
                </h3>
                <p className="text-xs text-muted-foreground">
                  Configure venue capacities, flat rates, and active banquet
                  halls.
                </p>
              </div>
              <Button
                onClick={() => setShowHallDialog(true)}
                className="bg-primary hover:bg-primary/90 text-white font-bold flex items-center gap-2 shadow-md shadow-primary/20"
              >
                <Plus className="h-4.5 w-4.5" /> Add Banquet Hall
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {halls.map((hall) => (
                <Card
                  key={hall.id}
                  className="hover:shadow-xl transition-all border-accent/15 overflow-hidden backdrop-blur-sm bg-gradient-to-br from-card to-accent/5"
                >
                  <div className="h-2 bg-gradient-to-r from-primary to-primary/40" />
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg font-bold text-foreground">
                          {hall.name}
                        </CardTitle>
                        <CardDescription className="line-clamp-2 mt-1">
                          {hall.description}
                        </CardDescription>
                      </div>
                      {getStatusBadge(
                        hall.isActive ? "CONFIRMED" : "CANCELLED",
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2 border-t pt-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Max Capacity:
                        </span>
                        <span className="font-bold text-foreground">
                          {hall.capacity} people
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Hall Base Price:
                        </span>
                        <span className="font-bold text-primary">
                          ₹{Number(hall.basePrice || 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Catering Plate Cost:
                        </span>
                        <span className="font-bold text-primary">
                          ₹{Number(hall.pricePerPlate || 0).toFixed(2)} / plate
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2.5 mt-4 pt-3 border-t">
                      <Button
                        variant="outline"
                        disabled={!isAdmin}
                        onClick={() => handleDeleteHall(hall.id)}
                        className="w-full border-rose-500/20 text-rose-500 hover:bg-rose-500/10 rounded-xl"
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete Hall
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* EVENT CUSTOMIZATION & CONFIRMATION MODAL */}
        <Dialog
          open={showConfirmCustomizationDialog}
          onOpenChange={setShowConfirmCustomizationDialog}
        >
          <DialogContent className="sm:max-w-[650px] max-h-[90vh] overflow-y-auto border-accent/25 shadow-2xl backdrop-blur-md">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                <Settings className="h-6 w-6 text-primary" />
                Event Customizations & Confirmation
              </DialogTitle>
              <DialogDescription>
                Configure event packages, fees, and custom extras before
                confirming booking for{" "}
                <strong className="text-foreground">
                  {bookingToConfirm?.customerName}
                </strong>
                .
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              {/* Catering & Packages */}
              <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider border-b pb-1.5">
                  <Utensils className="h-4 w-4" /> Dining & Catering Package
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs font-semibold">
                      Catering Package
                    </Label>
                    <Select
                      value={customizationForm.foodOption}
                      onValueChange={(val) => {
                        const pkg = diningPackages.find((p) => p.name === val);
                        setCustomizationForm({
                          ...customizationForm,
                          foodOption: val,
                          pricePerPerson: pkg
                            ? pkg.pricePerPerson.toString()
                            : customizationForm.pricePerPerson,
                        });
                      }}
                    >
                      <SelectTrigger className="mt-1 h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {diningPackages.map((pkg, idx) => (
                          <SelectItem key={idx} value={pkg.name}>
                            {pkg.name} (₹{pkg.pricePerPerson.toFixed(2)}/plate)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label
                      htmlFor="custPricePerPerson"
                      className="text-xs font-semibold"
                    >
                      Price per Person (₹)
                    </Label>
                    <Input
                      id="custPricePerPerson"
                      type="number"
                      value={customizationForm.pricePerPerson}
                      onChange={(e) =>
                        setCustomizationForm({
                          ...customizationForm,
                          pricePerPerson: e.target.value,
                        })
                      }
                      className="mt-1 h-9 text-xs"
                      placeholder="Rate per plate"
                    />
                  </div>
                </div>
              </div>

              {/* Dynamic Extras List with (+) button */}
              <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                <div className="flex items-center justify-between border-b pb-1.5">
                  <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider">
                    <Plus className="h-4 w-4" /> Dynamic Custom Extras &
                    Services
                  </h4>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddServiceRow}
                    className="h-7 text-xs border-primary/30 text-primary hover:bg-primary/10 flex items-center gap-1 font-bold"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Extra Item
                  </Button>
                </div>

                {customizationForm.additionalServices.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic text-center py-2">
                    No custom extra services added yet. Click "+ Add Extra Item"
                    to add custom fees (e.g., DJ, Lighting, Special Sound).
                  </p>
                ) : (
                  <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                    {customizationForm.additionalServices.map(
                      (service, index) => (
                        <div key={index} className="flex gap-2 items-center">
                          <Input
                            placeholder="e.g. DJ & Live Music"
                            value={service.name}
                            onChange={(e) =>
                              handleServiceChange(index, "name", e.target.value)
                            }
                            className="h-8 text-xs flex-1"
                          />
                          <Input
                            type="number"
                            placeholder="Price (₹)"
                            value={service.price}
                            onChange={(e) =>
                              handleServiceChange(
                                index,
                                "price",
                                e.target.value,
                              )
                            }
                            className="h-8 text-xs w-28"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRemoveServiceRow(index)}
                            className="h-8 w-8 text-rose-500 hover:bg-rose-500/10 rounded-lg flex-shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ),
                    )}
                  </div>
                )}
              </div>

              {/* Price Override & PDF */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label
                    htmlFor="custFinalPrice"
                    className="text-xs font-semibold"
                  >
                    Final Price Override (₹) (Optional)
                  </Label>
                  <Input
                    id="custFinalPrice"
                    type="number"
                    value={customizationForm.finalPrice}
                    onChange={(e) =>
                      setCustomizationForm({
                        ...customizationForm,
                        finalPrice: e.target.value,
                      })
                    }
                    placeholder="Overrides calculations..."
                    className="mt-1 h-9 text-xs"
                  />
                </div>

                <div className="flex flex-col justify-end">
                  {!customizationForm.menuPdfUrl ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={pdfUploading}
                      onClick={() => {
                        setPdfUploading(true);
                        setTimeout(() => {
                          setPdfUploading(false);
                          setCustomizationForm((prev) => ({
                            ...prev,
                            menuPdfUrl: `https://hotel-dastan-shared-menus.pdf/menu-${Date.now().toString().slice(-4)}.pdf`,
                          }));
                          toast.success("PDF Shared Menu attached!");
                        }, 1200);
                      }}
                      className="h-9 text-xs flex items-center gap-1.5"
                    >
                      {pdfUploading ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Upload className="h-3.5 w-3.5" />
                      )}
                      Attach Shared Menu PDF
                    </Button>
                  ) : (
                    <div className="flex items-center gap-2 bg-emerald-500/10 text-emerald-500 px-3 py-2 rounded-lg border border-emerald-500/20 text-xs font-semibold justify-between h-9">
                      <span className="flex items-center gap-1 truncate">
                        <Check className="h-3.5 w-3.5 flex-shrink-0" /> Menu PDF
                        Attached
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setCustomizationForm((prev) => ({
                            ...prev,
                            menuPdfUrl: null,
                          }))
                        }
                        className="text-xs text-rose-500 font-bold ml-1 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="custNotes" className="text-xs font-semibold">
                  Event Specifications & Notes
                </Label>
                <Textarea
                  id="custNotes"
                  value={customizationForm.notes}
                  onChange={(e) =>
                    setCustomizationForm({
                      ...customizationForm,
                      notes: e.target.value,
                    })
                  }
                  placeholder="Seating layout specifications, flower choices, acoustics..."
                  className="mt-1 h-14 text-xs resize-none"
                />
              </div>

              {/* Total Live Preview */}
              <div className="bg-primary/10 rounded-xl p-3.5 border border-primary/20 flex justify-between items-center text-sm font-semibold">
                <span className="text-foreground">Calculated Grand Total:</span>
                <span className="text-xl font-extrabold text-primary">
                  ₹{getCustomizationTotal(bookingToConfirm).toFixed(2)}
                </span>
              </div>
            </div>

            <DialogFooter className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowConfirmCustomizationDialog(false)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleProceedToBiometricConfirm}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/20"
              >
                <Fingerprint className="h-4.5 w-4.5 animate-pulse" /> Confirm &
                Biometric Scan
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* EVENT CLOSING & FINAL SETTLEMENT MODAL */}
        <Dialog
          open={showCloseEventDialog}
          onOpenChange={setShowCloseEventDialog}
        >
          <DialogContent className="sm:max-w-[550px] max-h-[90vh] overflow-y-auto border-accent/25 shadow-2xl backdrop-blur-md">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Receipt className="h-6 w-6 text-primary" />
                  {closingStep === 1
                    ? "Event Closing & Expenses"
                    : "Closing Payment Entry & Print"}
                </span>
                <Badge
                  variant="outline"
                  className="text-xs bg-primary/10 text-primary border-primary/20 font-bold"
                >
                  Step {closingStep} of 2
                </Badge>
              </DialogTitle>
              <DialogDescription>
                {closingStep === 1
                  ? `Review billing summary and log any additional closing expenses for ${bookingToClose?.customerName}.`
                  : `Record closing payment details and print the final bill statement for ${bookingToClose?.customerName}.`}
              </DialogDescription>
            </DialogHeader>

            {bookingToClose &&
              (() => {
                const b = getEventClosingBreakdown(bookingToClose);

                if (closingStep === 1) {
                  return (
                    <div className="space-y-4 py-2">
                      {/* Summary Charges Breakdown */}
                      <div className="border border-accent/15 rounded-xl p-4 space-y-2.5 bg-accent/5">
                        <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider border-b pb-1.5">
                          <DollarSign className="h-4 w-4" /> Billing Summary
                          Breakdown
                        </h4>
                        <div className="space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="text-muted-foreground">
                              Hall Base & Booking Extras:
                            </span>
                            <span className="font-semibold text-foreground">
                              ₹
                              {Number(bookingToClose.totalAmount || 0).toFixed(
                                2,
                              )}
                            </span>
                          </div>
                          {b.dailyExpensesTotal > 0 && (
                            <div className="flex justify-between">
                              <span className="text-muted-foreground">
                                Logged Daily & Closing Expenses:
                              </span>
                              <span className="font-semibold text-foreground">
                                +₹{b.dailyExpensesTotal.toFixed(2)}
                              </span>
                            </div>
                          )}
                          <div className="flex justify-between border-t pt-1.5 font-bold text-sm">
                            <span className="text-foreground">
                              Gross Event Total:
                            </span>
                            <span className="text-primary font-extrabold">
                              ₹{b.grossTotal.toFixed(2)}
                            </span>
                          </div>
                          <div className="flex justify-between text-emerald-600 font-medium">
                            <span>Advance Previously Paid:</span>
                            <span>-₹{b.advancePaid.toFixed(2)}</span>
                          </div>
                          <div className="flex justify-between border-t border-dashed pt-1.5 font-bold text-xs text-foreground">
                            <span>Current Outstanding Balance:</span>
                            <span className="text-amber-600 font-bold">
                              ₹
                              {Math.max(
                                0,
                                b.grossTotal - b.advancePaid,
                              ).toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Additional Closing Expenses Tracker */}
                      <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                        <h4 className="text-xs font-bold text-primary flex items-center justify-between uppercase tracking-wider border-b pb-1.5">
                          <span className="flex items-center gap-1.5">
                            <Plus className="h-4 w-4" /> Additional Closing
                            Expenses
                          </span>
                          {closingExtraExpenses.length > 0 && (
                            <Badge
                              variant="outline"
                              className="text-[10px] bg-primary/10 text-primary border-primary/20"
                            >
                              +₹
                              {closingExtraExpenses
                                .reduce((acc, curr) => acc + curr.price, 0)
                                .toFixed(2)}
                            </Badge>
                          )}
                        </h4>

                        {/* Quick requirement presets */}
                        <div className="space-y-1.5">
                          <Label className="text-[11px] font-semibold text-muted-foreground block">
                            Quick Presets:
                          </Label>
                          <div className="flex flex-wrap gap-1.5">
                            {[
                              { label: "Extra Waiter Staff", price: "500" },
                              {
                                label: "Vintage Champagne / Drinks",
                                price: "2500",
                              },
                              { label: "Damage & Cleaning Fee", price: "1000" },
                              { label: "Overtime Hourly Fee", price: "1500" },
                              { label: "DJ & Sound Extra", price: "2000" },
                            ].map((preset) => (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() =>
                                  setClosingExpenseForm({
                                    description: preset.label,
                                    price: preset.price,
                                  })
                                }
                                className="text-[10px] px-2 py-0.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-all font-semibold border border-primary/20 cursor-pointer"
                              >
                                + {preset.label} (₹{preset.price})
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="grid grid-cols-3 gap-2 items-end">
                          <div className="col-span-2">
                            <Label
                              htmlFor="closingExpenseDesc"
                              className="text-xs font-semibold"
                            >
                              Expense Description
                            </Label>
                            <Input
                              id="closingExpenseDesc"
                              value={closingExpenseForm.description}
                              onChange={(e) =>
                                setClosingExpenseForm({
                                  ...closingExpenseForm,
                                  description: e.target.value,
                                })
                              }
                              placeholder="e.g. Damage Fee / Extra Drinks"
                              className="h-8 text-xs"
                            />
                          </div>
                          <div>
                            <Label
                              htmlFor="closingExpensePrice"
                              className="text-xs font-semibold"
                            >
                              Price (₹)
                            </Label>
                            <Input
                              id="closingExpensePrice"
                              type="number"
                              value={closingExpenseForm.price}
                              onChange={(e) =>
                                setClosingExpenseForm({
                                  ...closingExpenseForm,
                                  price: e.target.value,
                                })
                              }
                              placeholder="500"
                              className="h-8 text-xs font-bold"
                            />
                          </div>
                        </div>

                        <Button
                          type="button"
                          onClick={() => {
                            if (
                              !closingExpenseForm.description ||
                              !closingExpenseForm.price
                            ) {
                              toast.error(
                                "Please provide both expense description and price",
                              );
                              return;
                            }
                            const priceVal =
                              parseFloat(closingExpenseForm.price) || 0;
                            if (priceVal <= 0) {
                              toast.error("Please enter a valid price amount");
                              return;
                            }
                            setClosingExtraExpenses([
                              ...closingExtraExpenses,
                              {
                                description: closingExpenseForm.description,
                                price: priceVal,
                              },
                            ]);
                            setClosingExpenseForm({
                              description: "",
                              price: "",
                            });
                            toast.success("Closing expense item added!");
                          }}
                          size="sm"
                          variant="outline"
                          className="w-full text-xs font-bold border-primary/20 hover:bg-primary/10 text-primary"
                        >
                          + Add Item To Closing Expense List
                        </Button>

                        {closingExtraExpenses.length > 0 && (
                          <div className="border border-accent/15 rounded-xl p-2.5 max-h-[130px] overflow-y-auto space-y-1.5 bg-background">
                            <div className="flex justify-between text-[11px] font-bold text-muted-foreground border-b pb-1">
                              <span>Added Closing Items</span>
                              <span>Amount (₹)</span>
                            </div>
                            {closingExtraExpenses.map((item, idx) => (
                              <div
                                key={idx}
                                className="flex justify-between items-center text-xs font-semibold py-0.5"
                              >
                                <span className="text-foreground">
                                  {item.description}
                                </span>
                                <div className="flex items-center gap-2">
                                  <span className="text-primary font-bold">
                                    ₹{item.price.toFixed(2)}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setClosingExtraExpenses(
                                        closingExtraExpenses.filter(
                                          (_, i) => i !== idx,
                                        ),
                                      )
                                    }
                                    className="text-red-500 hover:text-red-700 font-bold px-1"
                                  >
                                    ×
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // STEP 2: Closing Payment Entry & Settlement
                return (
                  <div className="space-y-4 py-2">
                    {/* Quick Billing Summary Header */}
                    <div className="bg-primary/5 border border-primary/20 rounded-xl p-3.5 flex justify-between items-center text-xs font-semibold">
                      <div>
                        <p className="text-muted-foreground">
                          Gross Event Total
                        </p>
                        <p className="text-base font-extrabold text-foreground">
                          ₹{b.grossTotal.toFixed(2)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-muted-foreground">
                          Advance Paid:{" "}
                          <span className="text-emerald-600 font-bold">
                            -₹{b.advancePaid.toFixed(2)}
                          </span>
                        </p>
                        <p className="text-sm font-black text-amber-600">
                          Net Due: ₹
                          {Math.max(0, b.grossTotal - b.advancePaid).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    {/* Payment Entry Form */}
                    <div className="border border-accent/15 rounded-xl p-4 space-y-3 bg-accent/5">
                      <h4 className="text-xs font-bold text-primary flex items-center gap-1.5 uppercase tracking-wider border-b pb-1.5">
                        <CreditCard className="h-4 w-4" /> Closing Payment Entry
                      </h4>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label
                            htmlFor="closingPaymentAmount"
                            className="text-xs font-semibold"
                          >
                            Payment Amount Paid Now (₹)
                          </Label>
                          <Input
                            id="closingPaymentAmount"
                            type="number"
                            value={closingPaymentForm.closingPaymentAmount}
                            onChange={(e) =>
                              setClosingPaymentForm({
                                ...closingPaymentForm,
                                closingPaymentAmount: e.target.value,
                              })
                            }
                            placeholder="0.00"
                            className="mt-1 h-9 text-xs font-bold text-foreground"
                          />
                        </div>
                        <div>
                          <Label
                            htmlFor="paymentMethod"
                            className="text-xs font-semibold"
                          >
                            Payment Method
                          </Label>
                          <Select
                            value={closingPaymentForm.paymentMethod}
                            onValueChange={(val) =>
                              setClosingPaymentForm({
                                ...closingPaymentForm,
                                paymentMethod: val,
                              })
                            }
                          >
                            <SelectTrigger className="mt-1 h-9 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="CASH">Cash</SelectItem>
                              <SelectItem value="CARD">
                                Credit / Debit Card
                              </SelectItem>
                              <SelectItem value="UPI">
                                UPI / Online Transfer
                              </SelectItem>
                              <SelectItem value="BANK_TRANSFER">
                                Bank Wire / NEFT
                              </SelectItem>
                              <SelectItem value="CHEQUE">Cheque</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <Label
                          htmlFor="closingNotes"
                          className="text-xs font-semibold"
                        >
                          Payment Note / Reference (Optional)
                        </Label>
                        <Input
                          id="closingNotes"
                          value={closingPaymentForm.notes}
                          onChange={(e) =>
                            setClosingPaymentForm({
                              ...closingPaymentForm,
                              notes: e.target.value,
                            })
                          }
                          placeholder="e.g. Transaction ID / Cheque #1042..."
                          className="mt-1 h-8 text-xs"
                        />
                      </div>
                    </div>

                    {/* Live Payment Status Banner */}
                    {b.netPending === 0 ? (
                      <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-3 flex items-center gap-2 text-emerald-600 text-xs font-bold">
                        <Check className="h-4 w-4 flex-shrink-0" />
                        <span>
                          PAID IN FULL: Account fully settled (₹0.00 remaining
                          balance).
                        </span>
                      </div>
                    ) : (
                      <div className="bg-rose-500/10 border border-rose-500/25 rounded-xl p-3.5 space-y-1">
                        <div className="flex justify-between items-center text-xs font-bold text-rose-600">
                          <span className="flex items-center gap-1.5">
                            <AlertCircle className="h-4 w-4" /> PENDING BALANCE
                            TO PAY:
                          </span>
                          <span className="text-base font-extrabold">
                            ₹{b.netPending.toFixed(2)}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          This uncollected balance of{" "}
                          <strong>₹{b.netPending.toFixed(2)}</strong> will be
                          automatically tracked in the{" "}
                          <strong>Pending Payments</strong> tab for future
                          payment recovery.
                        </p>
                      </div>
                    )}
                  </div>
                );
              })()}

            <DialogFooter className="flex gap-2 justify-between">
              {closingStep === 1 ? (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCloseEventDialog(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleProceedToPaymentStep}
                    className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold flex items-center gap-2 shadow-lg"
                  >
                    Close Event & Enter Payment →
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setClosingStep(1)}
                  >
                    ← Back to Expenses
                  </Button>
                  <Button
                    type="button"
                    onClick={handleConfirmEventClosing}
                    className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/20"
                  >
                    <Printer className="h-4.5 w-4.5" /> Confirm Payment & Print
                    Bill
                  </Button>
                </>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* MOCK BIOMETRICS FINGERPRINT VERIFICATION DIALOG */}
        <Dialog
          open={showFingerprintDialog}
          onOpenChange={setShowFingerprintDialog}
        >
          <DialogContent className="sm:max-w-[400px] border-accent/25 shadow-2xl backdrop-blur-md text-center p-6">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-foreground">
                {fingerprintAction === "DELETE"
                  ? "Delete Authorization Required"
                  : "Employee Biometrics Verification"}
              </DialogTitle>
              <DialogDescription>
                {fingerprintAction === "DELETE" ? (
                  <>
                    Deleting the booking for{" "}
                    <strong className="text-foreground">
                      {selectedBookingForFingerprint?.customerName}
                    </strong>{" "}
                    requires authorization using an employee's fingerprint scan.
                  </>
                ) : (
                  <>
                    Confirming the booking for{" "}
                    <strong className="text-foreground">
                      {selectedBookingForFingerprint?.customerName}
                    </strong>{" "}
                    requires authorization using an employee's fingerprint scan.
                  </>
                )}
              </DialogDescription>
            </DialogHeader>
            <div className="my-8 flex flex-col items-center justify-center space-y-4">
              <div
                className={`p-6 rounded-full border-2 transition-all ${
                  scanningFingerprint
                    ? "border-primary animate-pulse bg-primary/10"
                    : scanSuccess
                      ? "border-emerald-500 bg-emerald-500/10"
                      : "border-accent bg-accent/5"
                }`}
              >
                <Fingerprint
                  className={`h-16 w-16 ${
                    scanningFingerprint
                      ? "text-primary"
                      : scanSuccess
                        ? "text-emerald-500"
                        : "text-accent-foreground"
                  }`}
                />
              </div>

              {scanningFingerprint && (
                <p className="text-sm font-semibold text-primary animate-bounce">
                  Scanning Fingerprint Sensor...
                </p>
              )}
              {scanSuccess && (
                <p className="text-sm font-bold text-emerald-500">
                  Authentication Success!
                </p>
              )}
              {!scanningFingerprint && !scanSuccess && (
                <p className="text-sm text-muted-foreground">
                  Waiting for biometrics placement...
                </p>
              )}
            </div>
          </DialogContent>
        </Dialog>

        {/* LOG DAILY EXPENSE DIALOG */}
        <Dialog open={showExpenseDialog} onOpenChange={setShowExpenseDialog}>
          <DialogContent className="sm:max-w-[500px] border-accent/25 shadow-2xl backdrop-blur-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                End of Day Expense Tracker
              </DialogTitle>
              <DialogDescription>
                Log extra expenses incurred by the guests during the course of
                the ongoing event.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-3">
              {/* Quick Requirement & Expense Presets */}
              <div className="space-y-2.5 bg-accent/5 p-3.5 rounded-xl border border-accent/10">
                <Label className="text-xs font-bold text-foreground block">
                  Quick Requirement & Expense Presets:
                </Label>

                <div className="space-y-2">
                  <div>
                    <span className="text-[11px] font-bold text-primary flex items-center gap-1 mb-1">
                      <Users className="h-3.5 w-3.5 text-primary" /> Staffing
                      Expenses:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: "Extra Waiter Staff", defaultPrice: "500" },
                        { label: "Security & Bouncers", defaultPrice: "1000" },
                        { label: "Bartender / Bar Staff", defaultPrice: "800" },
                        {
                          label: "Housekeeping & Cleaning",
                          defaultPrice: "400",
                        },
                        {
                          label: "Event Captain / Supervisor",
                          defaultPrice: "1200",
                        },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setExpenseForm({
                              description: preset.label,
                              price: preset.defaultPrice,
                            })
                          }
                          className="text-[11px] px-2 py-1 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-all font-semibold border border-primary/20 cursor-pointer"
                        >
                          + {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] font-bold text-indigo-600 flex items-center gap-1 mb-1">
                      <DollarSign className="h-3.5 w-3.5 text-indigo-600" />{" "}
                      Other Expenses:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        {
                          label: "Vintage Champagne / Drinks",
                          defaultPrice: "2500",
                        },
                        {
                          label: "DJ & Sound System Rental",
                          defaultPrice: "3500",
                        },
                        {
                          label: "Stage & Lighting Effects",
                          defaultPrice: "2000",
                        },
                        {
                          label: "Flower Extras & Stage Decor",
                          defaultPrice: "1500",
                        },
                        {
                          label: "Generator Backup & Fuel",
                          defaultPrice: "1800",
                        },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() =>
                            setExpenseForm({
                              description: preset.label,
                              price: preset.defaultPrice,
                            })
                          }
                          className="text-[11px] px-2 py-1 rounded-lg bg-indigo-500/10 text-indigo-600 hover:bg-indigo-500/20 transition-all font-semibold border border-indigo-500/20 cursor-pointer"
                        >
                          + {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 items-end">
                <div className="col-span-2">
                  <Label
                    htmlFor="expenseDesc"
                    className="text-xs font-semibold"
                  >
                    Expense Description
                  </Label>
                  <Input
                    id="expenseDesc"
                    value={expenseForm.description}
                    onChange={(e) =>
                      setExpenseForm({
                        ...expenseForm,
                        description: e.target.value,
                      })
                    }
                    placeholder="e.g. Vintage Champagne / Waiter Charges"
                  />
                </div>
                <div>
                  <Label
                    htmlFor="expensePrice"
                    className="text-xs font-semibold"
                  >
                    Price (₹)
                  </Label>
                  <Input
                    id="expensePrice"
                    type="number"
                    value={expenseForm.price}
                    onChange={(e) =>
                      setExpenseForm({ ...expenseForm, price: e.target.value })
                    }
                    placeholder="250"
                  />
                </div>
              </div>

              <Button
                type="button"
                onClick={handleAddExpenseItem}
                className="w-full bg-accent hover:bg-accent/80 text-accent-foreground"
              >
                Add Item To Session List
              </Button>

              {tempExpenseItems.length > 0 && (
                <div className="border border-accent/15 rounded-xl p-3 max-h-[150px] overflow-y-auto space-y-2 bg-accent/5">
                  <h5 className="text-xs font-bold text-muted-foreground">
                    Session Log Items:
                  </h5>
                  {tempExpenseItems.map((item, index) => (
                    <div
                      key={index}
                      className="flex justify-between text-xs font-semibold border-b pb-1.5"
                    >
                      <span>{item.description}</span>
                      <span className="text-primary">
                        ₹{item.price.toFixed(2)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between text-xs font-extrabold border-t pt-2 text-foreground">
                    <span>Session Total:</span>
                    <span>
                      ₹
                      {tempExpenseItems
                        .reduce((acc, item) => acc + item.price, 0)
                        .toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button
                onClick={submitDailyExpense}
                className="w-full bg-primary text-white font-bold"
                disabled={tempExpenseItems.length === 0}
              >
                Log Expenses & Print End-of-Day Bill
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* OVERLAPPING SCHEDULE WARNING MODAL */}
        <Dialog open={overlapWarningOpen} onOpenChange={setOverlapWarningOpen}>
          <DialogContent className="max-w-md bg-white rounded-2xl p-6 space-y-4 shadow-2xl border border-amber-200">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-amber-700 font-black text-lg">
                <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0" />
                Schedule Conflict Warning
              </DialogTitle>
              <DialogDescription className="text-xs text-gray-600 font-medium">
                An inquiry or booking is already scheduled for this banquet hall during the selected date & time period.
              </DialogDescription>
            </DialogHeader>

            <div className="bg-amber-50/90 border border-amber-200/80 rounded-xl p-3 space-y-2 text-xs">
              <div className="font-bold text-amber-950 flex items-center justify-between">
                <span>Existing Event(s) Found:</span>
                <span className="text-[10px] bg-amber-200 text-amber-950 px-2 py-0.5 rounded-full font-extrabold">
                  {overlappingBookingsList.length} Conflict(s)
                </span>
              </div>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {overlappingBookingsList.map((b) => (
                  <div
                    key={b.id}
                    className="p-2 bg-white rounded-lg border border-amber-200/60 shadow-sm flex items-center justify-between"
                  >
                    <div>
                      <div className="font-bold text-gray-900">
                        {b.customerName}{" "}
                        <span className="font-semibold text-gray-500 text-[11px]">
                          ({b.eventType || "Event"})
                        </span>
                      </div>
                      <div className="text-[10px] text-gray-500 font-medium">
                        {formatBookingRange(b)}
                      </div>
                    </div>
                    <Badge
                      className={`text-[10px] font-bold ${
                        b.status === "CONFIRMED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {b.status}
                    </Badge>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-amber-950 font-semibold pt-1 border-t border-amber-200/60">
                📌 Multiple inquiries are permitted for the same schedule slot, but <strong>only ONE inquiry can be confirmed later</strong>.
              </p>
            </div>

            <DialogFooter className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setOverlapWarningOpen(false);
                  setPendingBookingPayload(null);
                }}
                className="flex-1 text-xs font-bold"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (pendingBookingPayload) {
                    const payload = pendingBookingPayload;
                    setOverlapWarningOpen(false);
                    setPendingBookingPayload(null);
                    executeCreateBooking(payload);
                  }
                }}
                className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-black text-xs shadow-md"
              >
                Proceed & Save Inquiry
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}
