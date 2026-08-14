import {
  AlertCircle,
  ArrowRight,
  BedDouble,
  Briefcase,
  Calendar,
  Camera,
  Check,
  CheckCircle,
  CheckSquare,
  ChevronDown,
  Clock,
  Coffee,
  CreditCard,
  Eye,
  Fingerprint,
  Gift,
  Loader2,
  Pencil,
  Phone,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  User,
  Users,
  XCircle
} from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AdminLayout } from "../../components/layout/AdminLayout";
import OrderMenuModal from "../../components/pos/OrderMenuModal";
import { generateRoomBookingReceipt } from "../../components/pos/ReceiptGenerator";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Checkbox } from "../../components/ui/checkbox";
import {
  DatePickerDDMMYYYY,
  DateTimePickerDDMMYYYY,
} from "../../components/ui/date-picker-ddmmyyyy";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../../components/ui/dropdown-menu";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { PhoneInputWithCountry } from "../../components/ui/phone-input-with-country";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../components/ui/select";
import { SuggestiveInput } from "../../components/ui/SuggestiveInput";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import { Textarea } from "../../components/ui/textarea";
import { approvalApi } from "../../lib/api/approvals";
import { roomsApi } from "../../lib/api/rooms";
import { settingsApi } from "../../lib/api/settings";
import { useAuth } from "../../lib/AuthContext";

interface RoomType {
  id: number;
  name: string;
  description?: string;
  basePrice?: number;
  maxOccupancy?: number;
}

interface Room {
  id: number;
  roomNumber: string;
  status: string;
  type: RoomType | null;
  typeId?: number;
  images: string[];
  checklist?: any;
}

interface RoomPricing {
  id: number;
  roomType: RoomType;
  category: string;
  basePrice: number;
  pricePerHour: number;
  pricePerDay: number;
  isActive: boolean;
}

interface OrderItem {
  id: number;
  quantity: number;
  price: number;
  item: {
    name: string;
  };
}

interface Order {
  id: number;
  billNumber?: string;
  orderTime: string;
  total: number;
  status: string;
  orderItems: OrderItem[];
}

interface GuestDetail {
  name: string;
  phone: string;
}

interface RoomBooking {
  id: number;
  roomId?: number;
  room: Room;
  bookingType: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  companyName?: string;
  companyGST?: string;
  companyNumber?: string;
  checkInTime: string;
  checkOutTime?: string;
  occupancy: number;
  totalAmount: number;
  status: string;
  notes?: string;
  createdAt: string;
  hasExtraBedding?: boolean;
  extraBeddingCount?: number;
  advanceAmount: number;
  paymentMethod?: string;
  isGstApplicable?: boolean;
  foodOrders?: Order[];
  mealsIncluded?: boolean;
  includedMeals?: string[];
  guestDetails?: GuestDetail[];
}

export default function RoomBookingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [roomPricing, setRoomPricing] = useState<RoomPricing[]>([]);
  const [bookings, setBookings] = useState<RoomBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [submittingBooking, setSubmittingBooking] = useState(false);

  interface RoomSelection {
    id: string;
    roomTypeId: string;
    roomId: string;
    occupancy: number;
    guestDetails: GuestDetail[];
    hasExtraBedding: boolean;
    extraBeddingCount: number;
    mealsIncluded: boolean;
    includedMeals: string[];
  }
  const [roomSelections, setRoomSelections] = useState<RoomSelection[]>([
    {
      id: "1",
      roomTypeId: "",
      roomId: "",
      occupancy: 1,
      guestDetails: [],
      hasExtraBedding: false,
      extraBeddingCount: 0,
      mealsIncluded: false,
      includedMeals: [],
    },
  ]);

  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [pricingDialogOpen, setPricingDialogOpen] = useState(false);
  const [editPricingDialogOpen, setEditPricingDialogOpen] = useState(false);
  const [currentPricing, setCurrentPricing] = useState<RoomPricing | null>(
    null,
  );
  const [viewBookingDialogOpen, setViewBookingDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<RoomBooking | null>(
    null,
  );
  const [editBookingDialogOpen, setEditBookingDialogOpen] = useState(false);
  const [isEditingBedding, setIsEditingBedding] = useState(false);
  const [isEditingMeals, setIsEditingMeals] = useState(false);
  const [activeTab, setActiveTab] = useState("rooms");
  const [extraBeddingCost, setExtraBeddingCost] = useState(500);
  const [bookingPrefix, setBookingPrefix] = useState<string>("DN-");
  const [corporateBookingPrefix, setCorporateBookingPrefix] =
    useState<string>("CORP-");

  // Search, sorting & cancellation states
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("checkInTimeDesc");
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [bookingToCancel, setBookingToCancel] = useState<RoomBooking | null>(
    null,
  );
  const [cancelNotes, setCancelNotes] = useState("");

  // Food ordering states
  const [orderMenuOpen, setOrderMenuOpen] = useState(false);
  const [selectedRoomForOrder, setSelectedRoomForOrder] = useState<Room | null>(
    null,
  );

  // Checklist items configuration state
  const [checklistItems, setChecklistItems] = useState<any[]>([]);

  // Attendance tracking state
  const [attendanceStatus, setAttendanceStatus] = useState<string>(() => {
    return localStorage.getItem("receptionist-attendance") || "IN";
  });
  const [lastAttendanceTime, setLastAttendanceTime] = useState<string>(() => {
    return (
      localStorage.getItem("receptionist-attendance-time") ||
      new Date().toLocaleTimeString("en-IN")
    );
  });

  const formatBookingNumber = (id: number, bookingType?: string) => {
    const formattedId = id.toString().padStart(5, "0");
    if (bookingType === "CORPORATE") {
      return `${corporateBookingPrefix}${formattedId}`;
    }
    return `${bookingPrefix}${formattedId}`;
  };

  // Checkout Confirmation state
  interface PaymentSplit {
    id: string;
    method:
      | "CASH"
      | "CARD"
      | "UPI"
      | "BANK_TRANSFER"
      | "CHEQUE"
      | "OTHER"
      | "CREDIT"
      | "COMPLIMENTARY";
    amount: string;
  }

  const [checkoutConfirmOpen, setCheckoutConfirmOpen] = useState(false);
  const [checkoutBooking, setCheckoutBooking] = useState<any | null>(null);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState("CASH");
  const [checkoutNotes, setCheckoutNotes] = useState("");
  const [checkoutStep, setCheckoutStep] = useState<1 | 2>(1);
  const [isSplitPayment, setIsSplitPayment] = useState<boolean>(false);
  const [paymentSplits, setPaymentSplits] = useState<PaymentSplit[]>([
    { id: "1", method: "CASH", amount: "" },
  ]);
  const [checkoutExtraExpenses, setCheckoutExtraExpenses] = useState<
    Array<{ description: string; price: number }>
  >([]);
  const [checkoutExpenseForm, setCheckoutExpenseForm] = useState({
    description: "",
    price: "",
  });

  // Other (Credit / Complimentary) Payment Details
  const [otherPaymentType, setOtherPaymentType] = useState<
    "CREDIT" | "COMPLIMENTARY"
  >("CREDIT");
  const [creditCustomerName, setCreditCustomerName] = useState("");
  const [creditPhone, setCreditPhone] = useState("");
  const [creditAuthorizedBy, setCreditAuthorizedBy] = useState("");
  const [creditRemarks, setCreditRemarks] = useState("");
  const [complimentaryAuthorizedBy, setComplimentaryAuthorizedBy] = useState("");
  const [complimentaryReason, setComplimentaryReason] = useState("");

  // Change Room State
  const [changeRoomDialogOpen, setChangeRoomDialogOpen] = useState(false);
  const [targetRoomId, setTargetRoomId] = useState("");
  const [submittingRoomChange, setSubmittingRoomChange] = useState(false);

  // Extend Stay State
  const [extendStayDialogOpen, setExtendStayDialogOpen] = useState(false);
  const [extendBooking, setExtendBooking] = useState<any | null>(null);
  const [extendType, setExtendType] = useState<"LATE_CHECKOUT" | "NEXT_DAY">(
    "LATE_CHECKOUT",
  );
  const [lateCheckoutTime, setLateCheckoutTime] = useState<string>("18:00");
  const [additionalNights, setAdditionalNights] = useState<number>(1);
  const [submittingExtension, setSubmittingExtension] = useState(false);

  // Fingerprint Scanning simulation state
  const [fingerprintScanning, setFingerprintScanning] = useState(false);
  const [fingerprintSuccess, setFingerprintSuccess] = useState(false);

  // Edit Final Bill State (Admin)
  const [editFinalBillOpen, setEditFinalBillOpen] = useState(false);
  const [editingBillBooking, setEditingBillBooking] =
    useState<RoomBooking | null>(null);
  const [finalBillForm, setFinalBillForm] = useState({
    totalAmount: "",
    advanceAmount: "",
    notes: "",
  });
  const [submittingFinalBill, setSubmittingFinalBill] = useState(false);

  const openEditFinalBill = (booking: RoomBooking) => {
    setEditingBillBooking(booking);
    setFinalBillForm({
      totalAmount: (booking.totalAmount || 0).toString(),
      advanceAmount: (booking.advanceAmount || 0).toString(),
      notes: "",
    });
    setEditFinalBillOpen(true);
  };

  const handleSaveFinalBill = async () => {
    if (!editingBillBooking || submittingFinalBill) return;
    try {
      setSubmittingFinalBill(true);
      const newTotal = parseFloat(finalBillForm.totalAmount) || 0;
      const newAdvance = parseFloat(finalBillForm.advanceAmount) || 0;

      let updatedNotes = editingBillBooking.notes || "";
      if (finalBillForm.notes.trim()) {
        updatedNotes = updatedNotes
          ? `${updatedNotes}\n[Bill Updated by Admin: ${finalBillForm.notes.trim()}]`
          : `[Bill Updated by Admin: ${finalBillForm.notes.trim()}]`;
      }

      const updated = await roomsApi.updateRoomBooking(editingBillBooking.id, {
        totalAmount: newTotal,
        advanceAmount: newAdvance,
        notes: updatedNotes,
      });

      toast.success("Final bill updated successfully!");
      setBookings((prev) =>
        prev.map((b) =>
          b.id === editingBillBooking.id ? { ...b, ...updated } : b,
        ),
      );
      if (selectedBooking && selectedBooking.id === editingBillBooking.id) {
        setSelectedBooking((prev) => (prev ? { ...prev, ...updated } : null));
      }
      setEditFinalBillOpen(false);
    } catch (error: any) {
      console.error("Error updating final bill:", error);
      toast.error(error.response?.data?.error || "Failed to update final bill");
    } finally {
      setSubmittingFinalBill(false);
    }
  };

  const handleSendBillApproval = async () => {
    if (!editingBillBooking || submittingFinalBill) return;
    try {
      setSubmittingFinalBill(true);
      const newTotal = parseFloat(finalBillForm.totalAmount) || 0;
      const newAdvance = parseFloat(finalBillForm.advanceAmount) || 0;
      const roomNum =
        editingBillBooking.room?.roomNumber || editingBillBooking.roomId;

      await approvalApi.createApproval({
        title: `Bill Adjustment Request: Room ${roomNum}`,
        type: "BILL_EDIT",
        requestedBy: "Staff User",
        details: `Requested total stay bill modification from ₹${editingBillBooking.totalAmount} to ₹${newTotal}. Advance: ₹${newAdvance}. Reason: ${finalBillForm.notes.trim() || "Staff bill modification request"}`,
        amount: newTotal,
        actionData: {
          bookingId: editingBillBooking.id,
          newTotal,
          newAdvance,
          reason: finalBillForm.notes.trim(),
        },
      });

      toast.success("Bill adjustment request sent for Admin Approval!");
      setEditFinalBillOpen(false);
    } catch (error: any) {
      console.error("Error submitting approval request:", error);
      toast.error(
        error.response?.data?.message || "Failed to submit approval request",
      );
    } finally {
      setSubmittingFinalBill(false);
    }
  };

  // Global GST settings state
  const [gstPercentage, setGstPercentage] = useState<number>(18);
  const [isGlobalGstApplicable, setIsGlobalGstApplicable] =
    useState<boolean>(true);

  // Bills Tab Filter & Search state (Defaulting to Today's date)
  const [billFilterMode, setBillFilterMode] = useState<
    "TODAY" | "3_DAYS" | "7_DAYS" | "30_DAYS" | "ALL" | "CUSTOM"
  >("TODAY");
  const [allowedBillFilterModes, setAllowedBillFilterModes] = useState<
    string[]
  >(["TODAY", "3_DAYS"]);
  const [billStartDate, setBillStartDate] = useState<string>("");
  const [billEndDate, setBillEndDate] = useState<string>("");
  const [billSearchQuery, setBillSearchQuery] = useState<string>("");

  // Helper datetime functions for local ISO format YYYY-MM-DDTHH:mm
  const getCurrentLocalDateTime = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const getDateOnlyString = (isoOrLocalStr: string) => {
    if (!isoOrLocalStr) return "";
    return isoOrLocalStr.split("T")[0] || "";
  };

  const calculateDefaultEndTime = (startVal: string, hoursGap = 24) => {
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

  const getInitialBookingForm = () => {
    const nowStr = getCurrentLocalDateTime();
    const endStr = calculateDefaultEndTime(nowStr, 24);
    return {
      bookingType: "INDIVIDUAL" as "INDIVIDUAL" | "CORPORATE",
      customerName: "",
      customerPhone: "",
      customerEmail: "",
      companyName: "",
      companyGST: "",
      companyNumber: "",
      notes: "",
      checkInTime: nowStr,
      checkOutTime: endStr,
      customPrice: "",
      authorizedBy: "",
      advanceAmount: "",
      paymentMethod: "CASH",
      isGstApplicable: true,
    };
  };

  // Form states
  const [isLaterCheckIn, setIsLaterCheckIn] = useState(false);
  const [bookingForm, setBookingForm] = useState(getInitialBookingForm());

  const [pricingForm, setPricingForm] = useState({
    roomTypeId: "",
    basePrice: "",
    pricePerHour: "",
    pricePerDay: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const isActiveToday = (booking: RoomBooking) => {
    if (booking.status !== "ACTIVE") return false;
    const checkIn = new Date(booking.checkInTime);
    const now = new Date();
    const checkInDate = new Date(
      checkIn.getFullYear(),
      checkIn.getMonth(),
      checkIn.getDate(),
    );
    const todayDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    return checkInDate <= todayDate;
  };

  const isReservedToday = (booking: RoomBooking) => {
    if (booking.status !== "CONFIRMED" && booking.status !== "RESERVED")
      return false;
    const checkIn = new Date(booking.checkInTime);
    const now = new Date();
    return (
      checkIn.getFullYear() === now.getFullYear() &&
      checkIn.getMonth() === now.getMonth() &&
      checkIn.getDate() === now.getDate()
    );
  };

  const isUpcoming = (booking: RoomBooking) => {
    if (
      booking.status !== "CONFIRMED" &&
      booking.status !== "RESERVED" &&
      booking.status !== "ACTIVE"
    )
      return false;
    const checkIn = new Date(booking.checkInTime);
    const now = new Date();
    const checkInDate = new Date(
      checkIn.getFullYear(),
      checkIn.getMonth(),
      checkIn.getDate(),
    );
    const todayDate = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    );
    return checkInDate > todayDate;
  };

  const isWithinLastThreeDays = (booking: any) => {
    const rawDate = booking.checkOutTime || booking.checkInTime;
    if (!rawDate) return true;
    const bookingDate = new Date(rawDate);
    const threeDaysAgo = new Date();
    threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
    threeDaysAgo.setHours(0, 0, 0, 0);
    return bookingDate >= threeDaysAgo;
  };

  const getFilteredBills = (bookingList: any[]) => {
    return bookingList.filter((booking) => {
      if (
        booking.status !== "COMPLETED" &&
        booking.status !== "PAYMENT_PENDING"
      )
        return false;
      const rawDate =
        booking.checkOutTime || booking.checkInTime || booking.createdAt;
      if (rawDate) {
        const bookingDate = new Date(rawDate);
        const now = new Date();

        if (billFilterMode === "TODAY") {
          const startToday = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            0,
            0,
            0,
            0,
          );
          const endToday = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate(),
            23,
            59,
            59,
            999,
          );
          if (bookingDate < startToday || bookingDate > endToday) return false;
        } else if (billFilterMode === "3_DAYS") {
          const threeDaysAgo = new Date();
          threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);
          threeDaysAgo.setHours(0, 0, 0, 0);
          if (bookingDate < threeDaysAgo) return false;
        } else if (billFilterMode === "7_DAYS") {
          const sevenDaysAgo = new Date();
          sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
          sevenDaysAgo.setHours(0, 0, 0, 0);
          if (bookingDate < sevenDaysAgo) return false;
        } else if (billFilterMode === "30_DAYS") {
          const thirtyDaysAgo = new Date();
          thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
          thirtyDaysAgo.setHours(0, 0, 0, 0);
          if (bookingDate < thirtyDaysAgo) return false;
        } else if (billFilterMode === "CUSTOM") {
          if (billStartDate) {
            const start = new Date(`${billStartDate}T00:00:00`);
            if (bookingDate < start) return false;
          }
          if (billEndDate) {
            const end = new Date(`${billEndDate}T23:59:59`);
            if (bookingDate > end) return false;
          }
        }
      }

      const query = billSearchQuery.trim().toLowerCase();
      if (query) {
        const customerName = (booking.customerName || "").toLowerCase();
        const customerPhone = (booking.customerPhone || "").toLowerCase();
        const roomNumber = (booking.room?.roomNumber || "").toLowerCase();
        const companyName = (booking.companyName || "").toLowerCase();
        const formattedId = formatBookingNumber(
          booking.id,
          booking.bookingType,
        ).toLowerCase();
        const rawId = booking.id.toString();

        const matches =
          customerName.includes(query) ||
          customerPhone.includes(query) ||
          roomNumber.includes(query) ||
          companyName.includes(query) ||
          formattedId.includes(query) ||
          rawId.includes(query);

        if (!matches) return false;
      }

      return true;
    });
  };

  const PrintBillDropdownButton = ({
    booking,
    variant = "outline",
    className = "border-indigo-600 text-indigo-700 hover:bg-indigo-50 flex items-center justify-center gap-1.5 h-8 text-xs font-medium",
    size = "sm",
  }: {
    booking: any;
    variant?: "outline" | "default" | "secondary" | "ghost";
    className?: string;
    size?: "default" | "sm" | "lg" | "icon";
  }) => {
    const handlePrint = (type: "COMBINED" | "ROOM_ONLY" | "FOOD_ONLY") => {
      if (!booking) return;
      const bookingToPrint = {
        ...booking,
        status: "COMPLETED",
        foodOrders: booking.foodOrders || [],
      };
      generateRoomBookingReceipt(
        bookingToPrint,
        bookingPrefix,
        corporateBookingPrefix,
        type,
        gstPercentage,
      );
      toast.success(
        `${type === "COMBINED" ? "Combined" : type === "ROOM_ONLY" ? "Room Stay" : "Food & Beverage"} bill sent to printer!`,
      );
    };

    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant={variant} size={size} className={className}>
            <Printer className="h-3.5 w-3.5" />
            Print Bill
            <ChevronDown className="h-3 w-3 opacity-60 ml-0.5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuItem
            onClick={() => handlePrint("COMBINED")}
            className="cursor-pointer text-xs font-medium flex items-center gap-2 py-2"
          >
            <Receipt className="h-4 w-4 text-indigo-600 shrink-0" />
            <div className="flex flex-col">
              <span>Combined Bill</span>
              <span className="text-[10px] text-gray-500 font-normal">
                Room Stay + Food & Beverages
              </span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handlePrint("ROOM_ONLY")}
            className="cursor-pointer text-xs font-medium flex items-center gap-2 py-2"
          >
            <BedDouble className="h-4 w-4 text-emerald-600 shrink-0" />
            <div className="flex flex-col">
              <span>Room Bill Only</span>
              <span className="text-[10px] text-gray-500 font-normal">
                Room Stay & Extra Bedding
              </span>
            </div>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => handlePrint("FOOD_ONLY")}
            className="cursor-pointer text-xs font-medium flex items-center gap-2 py-2"
          >
            <Coffee className="h-4 w-4 text-amber-600 shrink-0" />
            <div className="flex flex-col">
              <span>Food Bill Only</span>
              <span className="text-[10px] text-gray-500 font-normal">
                Food & Beverage Orders
              </span>
            </div>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  const calculateInvoiceBill = (booking: any) => {
    if (!booking)
      return {
        roomBase: 0,
        extraBedding: 0,
        roomSubtotal: 0,
        gst: 0,
        foodOrdersTotal: 0,
        checkoutExtraTotal: 0,
        totalInvoice: 0,
        netOutstanding: 0,
      };
    const extraBedding = booking.hasExtraBedding
      ? Number(booking.extraBeddingCount || 0) * Number(extraBeddingCost)
      : 0;
    const roomSubtotal = Number(booking.totalAmount || 0);
    const roomBase = Math.max(0, roomSubtotal - extraBedding); // room stay charge including GST
    const isGstEnabled =
      isGlobalGstApplicable && booking.isGstApplicable !== false;
    const rate = Number(gstPercentage || 18);
    const gst = isGstEnabled ? (roomBase * rate) / (100 + rate) : 0;
    const roomBaseExclGst = roomBase - gst;
    const foodOrdersTotal = booking.foodOrders
      ? booking.foodOrders.reduce(
          (sum: number, order: any) => sum + Number(order.total),
          0,
        )
      : 0;
    const pendingExtraPrice = Number(checkoutExpenseForm.price) || 0;
    const checkoutExtraTotal =
      checkoutExtraExpenses.reduce(
        (sum, item) => sum + (Number(item.price) || 0),
        0,
      ) + pendingExtraPrice;

    const complimentaryFoodItems: Array<{
      orderId: number;
      name: string;
      quantity: number;
      originalPrice: number;
      guestName?: string;
    }> = [];

    if (booking.foodOrders) {
      booking.foodOrders.forEach((order: any) => {
        const isOrderComplimentary =
          order.paymentDetails?.paymentMethod === "complimentary";
        order.orderItems?.forEach((item: any) => {
          if (
            item.isComplimentary ||
            isOrderComplimentary ||
            Number(item.discountPercentage) === 100
          ) {
            complimentaryFoodItems.push({
              orderId: order.id,
              name: item.item?.name || "Food Item",
              quantity: item.quantity,
              originalPrice: Number(item.price) * item.quantity,
              guestName:
                item.complimentaryCustomerName ||
                order.paymentDetails?.complimentaryCustomerName,
            });
          }
        });
      });
    }

    const complimentaryFoodValue = complimentaryFoodItems.reduce(
      (sum, item) => sum + item.originalPrice,
      0,
    );

    const totalInvoice = roomSubtotal + foodOrdersTotal + checkoutExtraTotal;
    const netOutstanding = Math.max(
      0,
      totalInvoice - Number(booking.advanceAmount || 0),
    );
    return {
      roomBase: roomBaseExclGst,
      extraBedding,
      roomSubtotal,
      gst,
      foodOrdersTotal,
      checkoutExtraTotal,
      totalInvoice,
      netOutstanding,
      complimentaryFoodItems,
      complimentaryFoodValue,
    };
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [
        roomsData,
        roomTypesData,
        pricingData,
        bookingsData,
        checklistData,
      ] = await Promise.all([
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
        roomsApi.getRoomPricing(),
        roomsApi.getRoomBookings(),
        roomsApi.getChecklistItems(),
      ]);

      setRooms(roomsData);
      setRoomTypes(roomTypesData);
      setRoomPricing(pricingData);
      setBookings(bookingsData);
      setChecklistItems(checklistData || []);
      setLoading(false);

      // Load optional settings asynchronously without blocking UI
      loadBackgroundSettings();
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load data");
      setLoading(false);
    }
  };

  const loadBackgroundSettings = async () => {
    try {
      const [
        costSetting,
        gstConfig,
        prefixSetting,
        corpPrefixSetting,
        filterSetting,
      ] = await Promise.allSettled([
        settingsApi.getSetting("extraBeddingCost"),
        settingsApi.getGstSettings(),
        settingsApi.getSetting("roomBookingPrefix"),
        settingsApi.getSetting("corporateBookingPrefix"),
        settingsApi.getSetting("defaultBillFilter"),
      ]);

      if (costSetting.status === "fulfilled" && costSetting.value?.value) {
        setExtraBeddingCost(Number(costSetting.value.value) || 500);
      }
      if (gstConfig.status === "fulfilled" && gstConfig.value) {
        setGstPercentage(gstConfig.value.gstPercentage ?? 18);
        setIsGlobalGstApplicable(gstConfig.value.isGstApplicable ?? true);
      }
      if (
        prefixSetting.status === "fulfilled" &&
        prefixSetting.value?.value?.prefix
      ) {
        setBookingPrefix(prefixSetting.value.value.prefix);
      }
      if (
        corpPrefixSetting.status === "fulfilled" &&
        corpPrefixSetting.value?.value?.prefix
      ) {
        setCorporateBookingPrefix(corpPrefixSetting.value.value.prefix);
      }
      if (filterSetting.status === "fulfilled" && filterSetting.value?.value) {
        const allowed =
          Array.isArray(filterSetting.value.value.allowedModes) &&
          filterSetting.value.value.allowedModes.length > 0
            ? filterSetting.value.value.allowedModes
            : ["TODAY", "3_DAYS"];
        setAllowedBillFilterModes(allowed);
        if (
          filterSetting.value.value.mode &&
          allowed.includes(filterSetting.value.value.mode)
        ) {
          setBillFilterMode(filterSetting.value.value.mode);
        } else if (allowed.length > 0) {
          setBillFilterMode(allowed[0] as any);
        }
      }
    } catch (e) {
      console.error("Failed to fetch background settings", e);
    }
  };

  const handleCreateBooking = async (status: "ACTIVE" | "CONFIRMED") => {
    if (submittingBooking) return;
    try {
      setSubmittingBooking(true);
      // Validate customer information based on booking type
      if (bookingForm.bookingType === "INDIVIDUAL") {
        if (!bookingForm.customerName.trim()) {
          toast.error("Customer Name is required");
          return;
        }
        if (!bookingForm.customerPhone.trim()) {
          toast.error("Phone Number is required");
          return;
        }
      } else {
        if (!bookingForm.companyName.trim()) {
          toast.error("Company Name is required");
          return;
        }
        if (!bookingForm.companyGST.trim()) {
          toast.error("Company GST is required");
          return;
        }
        if (!bookingForm.customerName.trim()) {
          toast.error("Contact Person Name is required");
          return;
        }
        if (!bookingForm.customerPhone.trim()) {
          toast.error("Phone Number is required");
          return;
        }
      }

      // Validate check-in / check-out times
      if (status === "CONFIRMED" && !bookingForm.checkInTime) {
        toast.error("Check-in Date & Time is required");
        return;
      }
      if (!bookingForm.checkOutTime) {
        toast.error("Check-out Date & Time is required");
        return;
      }

      // Validate room selections
      if (
        roomSelections.some(
          (rs) => !rs.roomTypeId || !rs.roomId || rs.roomId === "none",
        )
      ) {
        toast.error("Please select Room Type and Room for all entries");
        return;
      }

      const checkInTimeValue =
        status === "ACTIVE"
          ? new Date().toISOString()
          : bookingForm.checkInTime
            ? new Date(bookingForm.checkInTime).toISOString()
            : new Date().toISOString();

      for (const selection of roomSelections) {
        const bookingData = {
          ...bookingForm,
          roomId: parseInt(selection.roomId),
          checkInTime: checkInTimeValue,
          checkOutTime: bookingForm.checkOutTime
            ? new Date(bookingForm.checkOutTime).toISOString()
            : undefined,
          occupancy: selection.occupancy,
          guestDetails: selection.guestDetails,
          hasExtraBedding: selection.hasExtraBedding,
          extraBeddingCount: selection.extraBeddingCount,
          mealsIncluded: selection.mealsIncluded,
          includedMeals: selection.includedMeals,
          customPrice: bookingForm.customPrice
            ? parseFloat(bookingForm.customPrice)
            : undefined,
          authorizedBy: bookingForm.authorizedBy || undefined,
          advanceAmount: bookingForm.advanceAmount
            ? parseFloat(bookingForm.advanceAmount)
            : 0,
          paymentMethod: bookingForm.paymentMethod,
          isGstApplicable: bookingForm.isGstApplicable,
          status: status,
        };
        const createdBooking = await roomsApi.createRoomBooking(bookingData);
        // Automatically print booking confirmation / receipt
        generateRoomBookingReceipt(
          createdBooking,
          bookingPrefix,
          corporateBookingPrefix,
          "COMBINED",
          gstPercentage,
        );
      }

      toast.success(
        status === "ACTIVE"
          ? "Rooms checked in successfully!"
          : "Rooms reserved successfully!",
      );
      setBookingDialogOpen(false);
      resetBookingForm();
      fetchData();
    } catch (error) {
      console.error("Error creating booking:", error);
      toast.error("Failed to create booking");
    } finally {
      setSubmittingBooking(false);
    }
  };

  const handleConfirmRoomChange = async () => {
    if (!selectedBooking || !targetRoomId || targetRoomId === "none") return;
    try {
      setSubmittingRoomChange(true);
      const updated = await roomsApi.updateRoomBooking(selectedBooking.id, {
        roomId: parseInt(targetRoomId),
      });
      toast.success(
        `Room successfully changed to Room ${updated.room?.roomNumber || ""}!`,
      );
      setChangeRoomDialogOpen(false);
      setViewBookingDialogOpen(false);
      setEditBookingDialogOpen(false);
      fetchData();
    } catch (error: any) {
      console.error("Error changing room:", error);
      toast.error(error.response?.data?.error || "Failed to change room");
    } finally {
      setSubmittingRoomChange(false);
    }
  };

  const handleOpenExtendStay = (booking: any) => {
    setExtendBooking(booking);
    setExtendType("LATE_CHECKOUT");
    setLateCheckoutTime("18:00");
    setAdditionalNights(1);
    setExtendStayDialogOpen(true);
  };

  const handleConfirmExtendStay = async () => {
    if (!extendBooking) return;
    setSubmittingExtension(true);
    try {
      let baseDate = extendBooking.checkOutTime
        ? new Date(extendBooking.checkOutTime)
        : new Date();
      if (baseDate < new Date()) {
        baseDate = new Date();
      }
      let newCheckOutDate = new Date(baseDate);
      let newTotalAmount = Number(extendBooking.totalAmount || 0);

      const roomNightlyRate = extendBooking.room?.type?.id
        ? getSelectedRoomPricing(extendBooking.room.type.id.toString()) || 0
        : Number(extendBooking.room?.type?.basePrice || 0);

      if (extendType === "LATE_CHECKOUT") {
        const [hours, minutes] = lateCheckoutTime.split(":").map(Number);
        newCheckOutDate.setHours(hours, minutes, 0, 0);
        // No extra charge
      } else {
        newCheckOutDate.setDate(newCheckOutDate.getDate() + additionalNights);
        newCheckOutDate.setHours(12, 0, 0, 0);
        newTotalAmount += roomNightlyRate * additionalNights;
      }

      await roomsApi.updateRoomBooking(extendBooking.id, {
        checkOutTime: newCheckOutDate.toISOString(),
        totalAmount: newTotalAmount,
        notes:
          `${extendBooking.notes || ""}\n[Stay Extended on ${new Date().toLocaleDateString()}: ${extendType === "LATE_CHECKOUT" ? "Late Checkout (No Charge)" : `+${additionalNights} Night(s) (+₹${roomNightlyRate * additionalNights})`}]`.trim(),
      });

      toast.success(
        extendType === "LATE_CHECKOUT"
          ? "Stay extended with Late Checkout (No Extra Charge)!"
          : `Stay extended by ${additionalNights} Night(s) (+₹${formatPrice(roomNightlyRate * additionalNights)})!`,
      );
      setExtendStayDialogOpen(false);
      setViewBookingDialogOpen(false);
      fetchData();
    } catch (error) {
      console.error("Error extending stay:", error);
      toast.error("Failed to extend stay");
    } finally {
      setSubmittingExtension(false);
    }
  };

  const handleCreatePricing = async () => {
    try {
      const pricingData = {
        roomTypeId: parseInt(pricingForm.roomTypeId),
        category: "INDIVIDUAL", // Default to individual pricing
        basePrice: parseFloat(pricingForm.basePrice),
        pricePerHour: 0,
        pricePerDay: 0,
      };

      await roomsApi.createRoomPricing(pricingData);
      toast.success("Room pricing created successfully!");
      setPricingDialogOpen(false);
      resetPricingForm();
      fetchData();
    } catch (error) {
      console.error("Error creating pricing:", error);
      toast.error("Failed to create pricing");
    }
  };

  const handleUpdatePricing = async () => {
    try {
      if (!currentPricing) return;

      const pricingData = {
        basePrice: parseFloat(pricingForm.basePrice),
        pricePerHour: 0,
        pricePerDay: 0,
      };

      await roomsApi.updateRoomPricing(currentPricing.id, pricingData);
      toast.success("Room pricing updated successfully!");
      setEditPricingDialogOpen(false);
      setCurrentPricing(null);
      resetPricingForm();
      fetchData();
    } catch (error) {
      console.error("Error updating pricing:", error);
      toast.error("Failed to update pricing");
    }
  };

  const openCheckoutConfirm = (booking: any) => {
    if (booking.status === "PAYMENT_PENDING") {
      openCompletePayment(booking);
      return;
    }

    const currentCheckoutTime = new Date().toISOString();
    const preparedBooking = {
      ...booking,
      checkOutTime: currentCheckoutTime,
    };
    const invoice = calculateInvoiceBill(preparedBooking);

    setCheckoutBooking(preparedBooking);
    setCheckoutPaymentMethod("CASH");
    setCheckoutNotes("");
    setCheckoutStep(1);
    setCheckoutExtraExpenses([]);
    setCheckoutExpenseForm({ description: "", price: "" });
    setOtherPaymentType("CREDIT");
    setCreditCustomerName("");
    setCreditPhone("");
    setCreditAuthorizedBy("");
    setCreditRemarks("");
    setComplimentaryAuthorizedBy("");
    setComplimentaryReason("");

    setIsSplitPayment(false);
    setPaymentSplits([
      {
        id: "1",
        method: "CASH",
        amount:
          invoice.netOutstanding > 0 ? invoice.netOutstanding.toString() : "0",
      },
    ]);

    setCheckoutConfirmOpen(true);
  };

  const openCompletePayment = (booking: any) => {
    const currentCheckoutTime =
      booking.checkOutTime || new Date().toISOString();
    const preparedBooking = {
      ...booking,
      checkOutTime: currentCheckoutTime,
    };
    const invoice = calculateInvoiceBill(preparedBooking);

    setCheckoutBooking(preparedBooking);
    setCheckoutPaymentMethod("CASH");
    setCheckoutNotes("");
    setCheckoutStep(2);
    setCheckoutExtraExpenses([]);
    setCheckoutExpenseForm({ description: "", price: "" });
    setOtherPaymentType("CREDIT");
    setCreditCustomerName("");
    setCreditPhone("");
    setCreditAuthorizedBy("");
    setCreditRemarks("");
    setComplimentaryAuthorizedBy("");
    setComplimentaryReason("");

    setIsSplitPayment(false);
    setPaymentSplits([
      {
        id: "1",
        method: "CASH",
        amount:
          invoice.netOutstanding > 0 ? invoice.netOutstanding.toString() : "0",
      },
    ]);

    setCheckoutConfirmOpen(true);
  };

  const commitPendingExpense = () => {
    if (checkoutExpenseForm.price) {
      const priceVal = parseFloat(checkoutExpenseForm.price) || 0;
      if (priceVal > 0) {
        const desc =
          checkoutExpenseForm.description.trim() || "Additional Expense";
        setCheckoutExtraExpenses((prev) => [
          ...prev,
          { description: desc, price: priceVal },
        ]);
        setCheckoutExpenseForm({ description: "", price: "" });
      }
    }
  };

  const handlePrintBillInCheckout = () => {
    if (!checkoutBooking) return;
    try {
      const invoice = calculateInvoiceBill(checkoutBooking);
      const bookingToPrint = {
        ...checkoutBooking,
        status: "COMPLETED",
        totalAmount: invoice.totalInvoice,
        foodOrders: checkoutBooking.foodOrders || [],
      };
      generateRoomBookingReceipt(
        bookingToPrint,
        bookingPrefix,
        corporateBookingPrefix,
        "COMBINED",
        gstPercentage,
      );
    } catch (err) {
      console.error("Error printing receipt in checkout step 1:", err);
    }
  };

  const handleProceedToPayment = async () => {
    if (!checkoutBooking) return;
    commitPendingExpense();

    try {
      await roomsApi.updateRoomBooking(checkoutBooking.id, {
        status: "PAYMENT_PENDING",
      });
      setBookings((prev) =>
        prev.map((b) =>
          b.id === checkoutBooking.id ? { ...b, status: "PAYMENT_PENDING" } : b,
        ),
      );
    } catch (err) {
      console.error("Error setting checkout status to PAYMENT_PENDING", err);
    }

    handlePrintBillInCheckout();
    setCheckoutStep(2);
  };

  const handleConfirmCheckout = async () => {
    if (!checkoutBooking) return;
    try {
      const invoice = calculateInvoiceBill(checkoutBooking);
      let fullNotes = checkoutNotes || "";
      let finalPaymentMethod = checkoutPaymentMethod;

      if (checkoutPaymentMethod === "OTHER") {
        if (otherPaymentType === "CREDIT") {
          finalPaymentMethod = "CREDIT";
          const custName =
            creditCustomerName.trim() || checkoutBooking.customerName;
          const custPhone =
            creditPhone.trim() || checkoutBooking.customerPhone;
          const authBy = creditAuthorizedBy.trim() || "Staff Authorized";
          const remarks = creditRemarks.trim();
          const creditDetailStr = `Credit Details: [Customer: ${custName}, Phone: ${custPhone}, Auth By: ${authBy}${remarks ? `, Remarks: ${remarks}` : ""}]`;
          fullNotes = fullNotes
            ? `${fullNotes} | ${creditDetailStr}`
            : creditDetailStr;
        } else {
          finalPaymentMethod = "COMPLIMENTARY";
          const authBy =
            complimentaryAuthorizedBy.trim() || "Management Authorized";
          const reason =
            complimentaryReason.trim() || "Complimentary Checkout";
          const beneficiary =
            creditCustomerName.trim() || checkoutBooking.customerName;
          const compDetailStr = `Complimentary Details: [Beneficiary: ${beneficiary}, Auth By: ${authBy}, Reason: ${reason}]`;
          fullNotes = fullNotes
            ? `${fullNotes} | ${compDetailStr}`
            : compDetailStr;
        }
      }

      if (isSplitPayment && paymentSplits.length > 0) {
        const splitBreakdown = paymentSplits
          .map(
            (s) =>
              `${s.method}: ₹${(parseFloat(s.amount) || 0).toLocaleString("en-IN")}`,
          )
          .join(", ");

        finalPaymentMethod = "SPLIT";
        const splitNote = `Split Payments: ${splitBreakdown}`;
        fullNotes = fullNotes ? `${fullNotes} | ${splitNote}` : splitNote;
      }

      if (checkoutExtraExpenses.length > 0) {
        const extraDesc = checkoutExtraExpenses
          .map((e) => `${e.description} (₹${e.price})`)
          .join(", ");
        fullNotes = fullNotes
          ? `${fullNotes} | Extras: ${extraDesc}`
          : `Extras: ${extraDesc}`;
      }

      const updatedBookingRes = await roomsApi.checkoutRoomBooking(
        checkoutBooking.id,
        {
          checkOutTime: new Date().toISOString(),
          finalAmount: invoice.totalInvoice,
          paymentMethod: finalPaymentMethod,
          notes: fullNotes || undefined,
        },
      );

      const bookingToPrint = {
        ...updatedBookingRes,
        foodOrders: checkoutBooking.foodOrders || [],
      };

      toast.success("Room checked out successfully!");
      setCheckoutConfirmOpen(false);
      setCheckoutBooking(null);
      fetchData();

      // Trigger print receipt automatically
      generateRoomBookingReceipt(
        bookingToPrint,
        bookingPrefix,
        corporateBookingPrefix,
        "COMBINED",
        gstPercentage,
      );
    } catch (error) {
      console.error("Error checking out room:", error);
      toast.error("Failed to checkout room");
    }
  };

  // Filter and sort bookings in memory
  const getFilteredAndSortedBookings = (rawBookings: RoomBooking[]) => {
    let result = [...rawBookings];

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (b) =>
          b.customerName.toLowerCase().includes(q) ||
          b.customerPhone.includes(q) ||
          (b.room?.roomNumber && b.room.roomNumber.toLowerCase().includes(q)) ||
          (b.companyName && b.companyName.toLowerCase().includes(q)) ||
          formatBookingNumber(b.id, b.bookingType).toLowerCase().includes(q),
      );
    }

    // Sort order logic
    result.sort((a, b) => {
      if (sortBy === "checkInTimeDesc") {
        return (
          new Date(b.checkInTime).getTime() - new Date(a.checkInTime).getTime()
        );
      }
      if (sortBy === "checkInTimeAsc") {
        return (
          new Date(a.checkInTime).getTime() - new Date(b.checkInTime).getTime()
        );
      }
      if (sortBy === "roomNumber") {
        return (a.room?.roomNumber || "").localeCompare(
          b.room?.roomNumber || "",
        );
      }
      if (sortBy === "customerName") {
        return a.customerName.localeCompare(b.customerName);
      }
      return 0;
    });

    return result;
  };

  const getChecklistCategories = () => {
    if (!checklistItems || checklistItems.length === 0) return ["Housekeeping"];
    const cats = Array.from(
      new Set(checklistItems.map((item) => item.category || "Housekeeping")),
    );
    return cats.length > 0 ? cats : ["Housekeeping"];
  };

  // Checklist helper methods
  const isRoomChecklistCompleted = (room: Room | any) => {
    const categories = getChecklistCategories();
    if (!categories || categories.length === 0) return true;
    const checkedCount = categories.filter((category) => {
      const state = getChecklistItemState(room, category);
      return state.checked || state.doubleChecked;
    }).length;
    return checkedCount === categories.length;
  };

  const getChecklistItemState = (room: Room | any, key: string) => {
    const rawVal = room.checklist?.[key];
    if (typeof rawVal === "boolean") {
      return { checked: rawVal, doubleChecked: false, photos: [] };
    }
    if (rawVal && typeof rawVal === "object") {
      return {
        checked: !!rawVal.checked,
        doubleChecked: !!rawVal.doubleChecked,
        photos: Array.isArray(rawVal.photos) ? rawVal.photos : [],
      };
    }
    return { checked: false, doubleChecked: false, photos: [] };
  };

  const updateChecklistItem = async (
    room: Room,
    key: string,
    updates: { checked?: boolean; doubleChecked?: boolean; photos?: string[] },
  ) => {
    try {
      const currentState = getChecklistItemState(room, key);
      const newState = {
        ...currentState,
        ...updates,
      };

      const newChecklist = {
        ...(room.checklist || {}),
        [key]: newState,
      };

      await roomsApi.updateRoomChecklist(room.id, newChecklist);

      // Update local state immediately
      setRooms((prevRooms) =>
        prevRooms.map((r) =>
          r.id === room.id ? { ...r, checklist: newChecklist } : r,
        ),
      );
      toast.success(`Checklist Category "${key}" updated!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to update room checklist state");
    }
  };

  const handleChecklistPhotoUpload = async (
    room: Room,
    itemLabel: string,
    file: File,
  ) => {
    try {
      const reader = new FileReader();
      reader.onload = async (e) => {
        const base64 = e.target?.result as string;
        toast.info("Uploading checklist photo...");
        const res = await roomsApi.uploadRoomImage(base64);
        if (res && res.url) {
          const currentState = getChecklistItemState(room, itemLabel);
          const updatedPhotos = [...currentState.photos, res.url];
          await updateChecklistItem(room, itemLabel, { photos: updatedPhotos });
          toast.success("Photo uploaded successfully!");
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error(err);
      toast.error("Failed to upload photo");
    }
  };

  // Decode receptionist details from current active token
  const getReceptionistDetails = () => {
    try {
      const token = localStorage.getItem("auth-token");
      if (!token) return { name: "Rachit Sharma", role: "Senior Receptionist" };

      const payload = token.split(".")[1];
      if (!payload)
        return { name: "Rachit Sharma", role: "Senior Receptionist" };

      const decoded = JSON.parse(atob(payload));
      let roleName = "Receptionist";
      if (decoded.role === 0) roleName = "Administrator";
      else if (decoded.role === 3) roleName = "POS Admin";
      else if (decoded.role === 5) roleName = "Cashier";
      else if (decoded.role === 6) roleName = "Supervisor";
      else if (decoded.role === 7) roleName = "Manager";

      const emailName = decoded.email ? decoded.email.split("@")[0] : "";
      const name = emailName
        ? emailName.charAt(0).toUpperCase() + emailName.slice(1)
        : decoded.phone || "Receptionist";
      return {
        name:
          name === "Rachit" || name === "Rachit_sharma"
            ? "Rachit Sharma"
            : name,
        role: roleName,
      };
    } catch (e) {
      return { name: "Rachit Sharma", role: "Senior Receptionist" };
    }
  };

  // Handle upcoming booking cancellation
  const handleConfirmCancel = async () => {
    if (!bookingToCancel) return;
    try {
      await roomsApi.cancelRoomBooking(bookingToCancel.id, {
        notes: cancelNotes || undefined,
      });
      toast.success("Room booking cancelled successfully!");
      setCancelDialogOpen(false);
      setBookingToCancel(null);
      setCancelNotes("");
      fetchData();
    } catch (err) {
      console.error("Failed to cancel booking:", err);
      toast.error("Failed to cancel booking");
    }
  };

  const handleAttendanceChange = (status: string) => {
    setAttendanceStatus(status);
    const timeStr = new Date().toLocaleTimeString("en-IN");
    setLastAttendanceTime(timeStr);
    localStorage.setItem("receptionist-attendance", status);
    localStorage.setItem("receptionist-attendance-time", timeStr);
    toast.info(`Attendance logged: ${status}`);
  };

  const resetBookingForm = () => {
    setIsLaterCheckIn(false);
    setBookingForm(getInitialBookingForm());
    setRoomSelections([
      {
        id: Date.now().toString(),
        roomTypeId: "",
        roomId: "",
        occupancy: 1,
        guestDetails: [],
        hasExtraBedding: false,
        extraBeddingCount: 0,
        mealsIncluded: false,
        includedMeals: [],
      },
    ]);
  };

  const resetPricingForm = () => {
    setPricingForm({
      roomTypeId: "",
      basePrice: "",
      pricePerHour: "",
      pricePerDay: "",
    });
  };

  const openViewBooking = (booking: RoomBooking) => {
    setSelectedBooking(booking);
    setViewBookingDialogOpen(true);
  };

  const handleRoomCardClick = (room: Room) => {
    const activeBooking = bookings.find(
      (b) =>
        (b.room?.id === room.id || b.roomId === room.id) && isActiveToday(b),
    );
    const reservedToday = bookings.find(
      (b) =>
        (b.room?.id === room.id || b.roomId === room.id) && isReservedToday(b),
    );

    if (activeBooking) {
      openViewBooking(activeBooking);
      return;
    }

    if (reservedToday) {
      openViewBooking(reservedToday);
      return;
    }

    // Otherwise, room is available for booking today!
    if (!isAuthenticated) {
      toast.error("Please sign in to book rooms");
      return;
    }
    if (!isRoomChecklistCompleted(room)) {
      toast.warning(
        `Room ${room.roomNumber} has a pending checklist and cannot be booked yet.`,
      );
      return;
    }
    resetBookingForm();
    setRoomSelections([
      {
        id: Date.now().toString(),
        roomTypeId: room.type?.id?.toString() || "",
        roomId: room.id.toString(),
        occupancy: 1,
        guestDetails: [],
        hasExtraBedding: false,
        extraBeddingCount: 0,
        mealsIncluded: false,
        includedMeals: [],
      },
    ]);
    setBookingDialogOpen(true);
  };

  const getFilteredRooms = (roomTypeId: string, currentSelectionId: string) =>
    rooms.filter((room) => {
      if (!room || !room.type || !room.type.id) return false;
      if (roomTypeId && room.type.id !== parseInt(roomTypeId)) return false;
      // Hide rooms already selected in another selection row
      if (
        roomSelections.some(
          (rs) =>
            rs.id !== currentSelectionId && rs.roomId === room.id.toString(),
        )
      )
        return false;

      const activeBooking = bookings.find(
        (b) =>
          (b.room?.id === room.id || b.roomId === room.id) && isActiveToday(b),
      );
      const reservedToday = bookings.find(
        (b) =>
          (b.room?.id === room.id || b.roomId === room.id) &&
          isReservedToday(b),
      );

      return !activeBooking && !reservedToday && isRoomChecklistCompleted(room);
    });

  const addRoomSelection = () => {
    setRoomSelections([
      ...roomSelections,
      {
        id: Date.now().toString(),
        roomTypeId: "",
        roomId: "",
        occupancy: 1,
        guestDetails: [],
        hasExtraBedding: false,
        extraBeddingCount: 0,
        mealsIncluded: false,
        includedMeals: [],
      },
    ]);
  };

  const removeRoomSelection = (id: string) => {
    if (roomSelections.length > 1) {
      setRoomSelections(roomSelections.filter((rs) => rs.id !== id));
    }
  };

  const updateRoomSelection = (id: string, field: string, value: any) => {
    setRoomSelections((prev) =>
      prev.map((rs) => {
        if (rs.id === id) {
          const updated = { ...rs, [field]: value } as any;
          if (field === "occupancy") {
            const newOccupancy = parseInt(value) || 1;
            const currentGuests = [...rs.guestDetails];
            while (currentGuests.length < newOccupancy - 1) {
              currentGuests.push({ name: "", phone: "" });
            }
            if (currentGuests.length > newOccupancy - 1) {
              currentGuests.length = Math.max(0, newOccupancy - 1);
            }
            updated.guestDetails = currentGuests;

            if (newOccupancy > 2) {
              updated.hasExtraBedding = true;
              updated.extraBeddingCount = newOccupancy - 2;
            } else {
              updated.hasExtraBedding = false;
              updated.extraBeddingCount = 0;
            }
          }
          if (field === "roomTypeId") {
            updated.roomId = "";
          }
          if (field === "hasExtraBedding") {
            updated.extraBeddingCount = value
              ? rs.occupancy > 2
                ? rs.occupancy - 2
                : 1
              : 0;
          }
          if (field === "mealsIncluded") {
            updated.includedMeals = value ? ["breakfast"] : [];
          }
          return updated;
        }
        return rs;
      }),
    );
  };

  const updateCompanionGuestDetail = (
    selectionId: string,
    guestIndex: number,
    key: "name" | "phone",
    val: string,
  ) => {
    setRoomSelections((prev) =>
      prev.map((rs) => {
        if (rs.id === selectionId) {
          const currentGuests = [...(rs.guestDetails || [])];
          while (currentGuests.length <= guestIndex) {
            currentGuests.push({ name: "", phone: "" });
          }
          currentGuests[guestIndex] = {
            ...currentGuests[guestIndex],
            [key]: key === "phone" ? val.replace(/\D/g, "") : val,
          };
          return { ...rs, guestDetails: currentGuests };
        }
        return rs;
      }),
    );
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price);
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    const dd = String(date.getDate()).padStart(2, "0");
    const mm = String(date.getMonth() + 1).padStart(2, "0");
    const yyyy = date.getFullYear();
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const ampm = hours >= 12 ? "PM" : "AM";
    hours = hours % 12;
    hours = hours ? hours : 12;
    return `${dd}/${mm}/${yyyy} ${hours}:${minutes} ${ampm}`;
  };

  const getSelectedRoomPricing = (
    roomTypeId: string | number | undefined | null,
    category?: string,
  ) => {
    if (!roomTypeId) return 0;
    const targetIdStr = roomTypeId.toString();
    const targetCat = (
      category ||
      bookingForm?.bookingType ||
      "INDIVIDUAL"
    ).toUpperCase();

    const categoryPricing = roomPricing.find(
      (p) =>
        p.roomType?.id?.toString() === targetIdStr &&
        p.category?.toUpperCase() === targetCat &&
        p.isActive,
    );
    if (categoryPricing) return Number(categoryPricing.basePrice);

    const fallbackPricing = roomPricing.find(
      (p) => p.roomType?.id?.toString() === targetIdStr && p.isActive,
    );
    return fallbackPricing ? Number(fallbackPricing.basePrice) : 0;
  };

  const handleScanFingerprint = () => {
    setFingerprintScanning(true);
    setTimeout(() => {
      setFingerprintScanning(false);
      setFingerprintSuccess(true);
      setBookingForm((f) => ({
        ...f,
        authorizedBy: "Rachit Sharma - Senior Admin",
      }));
      toast.success(
        "Fingerprint verified! Authorized by Rachit Sharma - Senior Admin",
      );
    }, 2000);
  };

  return (
    <AdminLayout>
      <div className="flex flex-col gap-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Room Booking Management</h1>
            <p className="text-muted-foreground">
              Manage room bookings, pricing, and availability
            </p>
          </div>
          <div className="flex gap-2">
            {isAuthenticated && (
              <Button
                variant="outline"
                onClick={() => navigate("/admin/day-closing?tab=rooms")}
              >
                <Receipt className="mr-2 h-4 w-4" />
                Day Closing
              </Button>
            )}
            {isAuthenticated && (
              <Button
                onClick={() => {
                  resetBookingForm();
                  setBookingDialogOpen(true);
                }}
              >
                <Plus className="h-4 w-4 mr-2" />
                New Booking
              </Button>
            )}
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="rooms">Room status</TabsTrigger>
            <TabsTrigger value="upcoming-bookings">
              Upcoming bookings
            </TabsTrigger>
            <TabsTrigger value="bills">Bills</TabsTrigger>
            <TabsTrigger value="checklist">Room Checklist</TabsTrigger>
          </TabsList>

          {/* Search and Sort Filter Bar */}
          {(activeTab === "rooms" ||
            activeTab === "upcoming-bookings" ||
            activeTab === "bills") && (
            <div className="flex flex-col sm:flex-row gap-4 justify-between items-center bg-white p-4 rounded-lg border shadow-sm my-4">
              <div className="relative flex-1 w-full max-w-md">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
                <Input
                  placeholder="Search by room, guest name, phone or company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 text-sm"
                />
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <label className="text-xs font-semibold text-gray-500 whitespace-nowrap">
                  Sort By:
                </label>
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="w-[180px] text-xs h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="checkInTimeDesc">
                      Check-in (Newest)
                    </SelectItem>
                    <SelectItem value="checkInTimeAsc">
                      Check-in (Oldest)
                    </SelectItem>
                    <SelectItem value="roomNumber">Room Number</SelectItem>
                    <SelectItem value="customerName">Guest Name</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <TabsContent value="rooms" className="space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border shadow-sm">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm font-semibold text-muted-foreground">
                  Loading room status & bookings...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rooms
                  .filter((room) => {
                    if (searchQuery.trim()) {
                      const q = searchQuery.toLowerCase();
                      const activeBooking = bookings.find(
                        (b) =>
                          (b.room?.id === room.id || b.roomId === room.id) &&
                          isActiveToday(b),
                      );
                      const reservedBooking = bookings.find(
                        (b) =>
                          (b.room?.id === room.id || b.roomId === room.id) &&
                          (b.status === "CONFIRMED" ||
                            b.status === "RESERVED" ||
                            isUpcoming(b)),
                      );

                      const matchesRoomNumber = room.roomNumber
                        .toLowerCase()
                        .includes(q);
                      const matchesRoomType = room.type?.name
                        ?.toLowerCase()
                        .includes(q);
                      const matchesActiveGuest =
                        activeBooking &&
                        (activeBooking.customerName.toLowerCase().includes(q) ||
                          activeBooking.customerPhone.includes(q) ||
                          (activeBooking.companyName &&
                            activeBooking.companyName
                              .toLowerCase()
                              .includes(q)) ||
                          formatBookingNumber(
                            activeBooking.id,
                            activeBooking.bookingType,
                          )
                            .toLowerCase()
                            .includes(q));
                      const matchesReservedGuest =
                        reservedBooking &&
                        (reservedBooking.customerName
                          .toLowerCase()
                          .includes(q) ||
                          reservedBooking.customerPhone.includes(q));

                      return (
                        matchesRoomNumber ||
                        matchesRoomType ||
                        matchesActiveGuest ||
                        matchesReservedGuest
                      );
                    }
                    return true;
                  })
                  .map((room) => {
                    const activeBooking = bookings.find(
                      (b) =>
                        (b.room?.id === room.id || b.roomId === room.id) &&
                        isActiveToday(b),
                    );
                    const isCheckoutPending =
                      activeBooking &&
                      activeBooking.checkOutTime &&
                      new Date(activeBooking.checkOutTime) < new Date();
                    const reservedTodayBooking = bookings.find(
                      (b) =>
                        (b.room?.id === room.id || b.roomId === room.id) &&
                        isReservedToday(b),
                    );
                    const futureBooking = bookings.find(
                      (b) =>
                        (b.room?.id === room.id || b.roomId === room.id) &&
                        isUpcoming(b),
                    );
                    const pendingPaymentBooking = bookings.find(
                      (b) =>
                        (b.room?.id === room.id || b.roomId === room.id) &&
                        b.status === "PAYMENT_PENDING",
                    );
                    const roomPrice = room.type?.id
                      ? getSelectedRoomPricing(room.type.id.toString())
                      : room.type?.basePrice;

                    return (
                      <Card
                        key={room.id}
                        className="hover:shadow-md transition-all duration-250 border hover:border-indigo-200 flex flex-col justify-between"
                      >
                        <CardHeader className="pb-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-lg font-bold text-gray-900">
                                Room {room.roomNumber}
                              </CardTitle>
                              {activeBooking ? (
                                <CardDescription className="text-xs">
                                  <span className="font-semibold text-indigo-650 block">
                                    Booking #:{" "}
                                    {formatBookingNumber(
                                      activeBooking.id,
                                      activeBooking.bookingType,
                                    )}
                                  </span>
                                  {room.type?.name || "Standard Room"} •{" "}
                                  {activeBooking.bookingType}
                                </CardDescription>
                              ) : (
                                <CardDescription className="text-xs">
                                  {room.type?.name || "Standard Room"}
                                </CardDescription>
                              )}
                            </div>
                            {activeBooking ? (
                              isCheckoutPending ? (
                                <Badge className="bg-amber-100 text-amber-900 border border-amber-300 font-bold flex items-center gap-1">
                                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                  CHECKOUT PENDING
                                </Badge>
                              ) : (
                                <Badge className="bg-rose-100 text-rose-800 border border-rose-200 font-semibold">
                                  OCCUPIED
                                </Badge>
                              )
                            ) : pendingPaymentBooking ? (
                              <Badge className="bg-amber-100 text-amber-900 border border-amber-300 font-bold flex items-center gap-1">
                                <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                PAYMENT PENDING
                              </Badge>
                            ) : reservedTodayBooking ? (
                              <Badge className="bg-purple-100 text-purple-800 border border-purple-300 font-semibold flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-purple-600" />
                                RESERVED
                              </Badge>
                            ) : isRoomChecklistCompleted(room) ? (
                              <Badge
                                variant="default"
                                className="bg-emerald-600 hover:bg-emerald-700"
                              >
                                AVAILABLE
                              </Badge>
                            ) : (
                              <Badge className="bg-amber-100 text-amber-800 border border-amber-200 hover:bg-amber-100 font-semibold">
                                DIRTY
                              </Badge>
                            )}
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
                          {activeBooking ? (
                            <div className="space-y-2 text-sm bg-gray-50/70 p-3 rounded-lg border border-gray-100">
                              <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-muted-foreground shrink-0" />
                                <span className="font-medium text-gray-900 truncate">
                                  {activeBooking.customerName}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 text-gray-600">
                                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                                <span>{activeBooking.customerPhone}</span>
                              </div>
                              <div className="flex items-center gap-2 text-gray-600">
                                <Users className="h-4 w-4 text-muted-foreground shrink-0" />
                                <span>{activeBooking.occupancy} people</span>
                              </div>
                              <div className="flex items-center gap-2 text-gray-600 text-xs">
                                <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                                <span>
                                  Check-in:{" "}
                                  {formatDateTime(activeBooking.checkInTime)}
                                </span>
                              </div>
                              {isCheckoutPending && (
                                <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-900 text-xs px-2.5 py-1.5 rounded-md font-medium mt-1">
                                  <AlertCircle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                                  <span>Checkout Overdue (Pending)</span>
                                </div>
                              )}
                              <div className="flex items-center gap-2 pt-1 border-t border-gray-200/60 font-semibold text-indigo-900">
                                <CreditCard className="h-4 w-4 text-indigo-600 shrink-0" />
                                <span>
                                  Total:{" "}
                                  {formatPrice(activeBooking.totalAmount)}
                                </span>
                              </div>

                              {/* Food orders summary for this room if any */}
                              {activeBooking.foodOrders &&
                                activeBooking.foodOrders.length > 0 && (
                                  <div className="mt-2.5 px-2.5 py-1.5 bg-indigo-50/70 border border-indigo-100 rounded-lg text-xs flex justify-between items-center font-semibold text-indigo-900">
                                    <span className="flex items-center gap-1.5">
                                      <Coffee className="h-3.5 w-3.5 text-indigo-600" />
                                      Food Orders (
                                      {activeBooking.foodOrders.length}):
                                    </span>
                                    <span className="font-bold text-indigo-950">
                                      {formatPrice(
                                        activeBooking.foodOrders.reduce(
                                          (sum: number, o: any) =>
                                            sum + Number(o.total),
                                          0,
                                        ),
                                      )}
                                    </span>
                                  </div>
                                )}
                            </div>
                          ) : reservedTodayBooking ? (
                            <div className="p-3 bg-purple-50 rounded-lg border border-purple-100 text-xs text-purple-900 space-y-1">
                              <div className="font-semibold flex items-center gap-1.5 text-purple-900">
                                <Calendar className="h-4 w-4 text-purple-600" />
                                Reserved for:{" "}
                                {reservedTodayBooking.customerName}
                              </div>
                              <div className="text-[11px] text-purple-750">
                                Phone: {reservedTodayBooking.customerPhone} •{" "}
                                {reservedTodayBooking.occupancy} guests
                              </div>
                              <div className="text-[11px] text-purple-750 font-medium">
                                Expected Check-in:{" "}
                                {formatDateTime(
                                  reservedTodayBooking.checkInTime,
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-2">
                              <div
                                className={`space-y-2.5 ${
                                  isRoomChecklistCompleted(room)
                                    ? "bg-emerald-50/50 border-emerald-100"
                                    : "bg-amber-50/50 border-amber-200/80"
                                } p-3.5 rounded-lg border text-xs`}
                              >
                                <div className="flex justify-between items-center">
                                  <span
                                    className={`font-semibold ${
                                      isRoomChecklistCompleted(room)
                                        ? "text-emerald-950"
                                        : "text-amber-950"
                                    } flex items-center gap-1.5`}
                                  >
                                    <BedDouble
                                      className={`h-4 w-4 ${
                                        isRoomChecklistCompleted(room)
                                          ? "text-emerald-700"
                                          : "text-amber-700"
                                      } shrink-0`}
                                    />
                                    {room.type?.name || "Standard Room"}
                                  </span>
                                  {!!roomPrice && roomPrice > 0 && (
                                    <span
                                      className={`font-bold ${
                                        isRoomChecklistCompleted(room)
                                          ? "text-emerald-900 border-emerald-200"
                                          : "text-amber-900 border-amber-200"
                                      } bg-white px-2 py-0.5 rounded border text-xs`}
                                    >
                                      {formatPrice(roomPrice)}/night
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center justify-end text-gray-600 text-[11px] pt-1 border-t border-emerald-100">
                                  <span
                                    className={`font-medium px-1.5 py-0.5 rounded text-[10px] ${
                                      isRoomChecklistCompleted(room)
                                        ? "text-emerald-700 bg-emerald-100/70"
                                        : "text-amber-800 bg-amber-100"
                                    }`}
                                  >
                                    {isRoomChecklistCompleted(room)
                                      ? "Ready for Guest"
                                      : "Housekeeping Pending"}
                                  </span>
                                </div>
                              </div>
                              {futureBooking && (
                                <div className="p-2 bg-indigo-50/70 border border-indigo-100 rounded-lg text-xs flex justify-between items-center text-indigo-950">
                                  <span className="flex items-center gap-1.5 font-medium text-[11px]">
                                    <Calendar className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                                    Upcoming:{" "}
                                    {formatDateTime(futureBooking.checkInTime)}
                                  </span>
                                  <span className="font-bold text-[11px] truncate max-w-[120px]">
                                    {futureBooking.customerName}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Checklist progress */}
                          <div className="mt-3 pt-2.5 border-t border-dashed space-y-1">
                            <div className="flex justify-between items-center text-xs text-muted-foreground">
                              <span>Checklist Categories:</span>
                              <span className="font-semibold text-gray-750 text-[11px]">
                                {(() => {
                                  const categories = getChecklistCategories();
                                  const total = categories.length;
                                  const checkedCount = categories.filter(
                                    (cat) =>
                                      getChecklistItemState(room, cat).checked,
                                  ).length;
                                  const doubleCheckedCount = categories.filter(
                                    (cat) =>
                                      getChecklistItemState(room, cat)
                                        .doubleChecked,
                                  ).length;
                                  return `${checkedCount}/${total} checked (${doubleCheckedCount} verified)`;
                                })()}
                              </span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-1.5 overflow-hidden">
                              <div
                                className="bg-indigo-600 h-1.5 rounded-full transition-all duration-300"
                                style={{
                                  width: `${
                                    getChecklistCategories().length > 0
                                      ? (getChecklistCategories().filter(
                                          (cat) =>
                                            getChecklistItemState(room, cat)
                                              .checked,
                                        ).length /
                                          getChecklistCategories().length) *
                                        100
                                      : 0
                                  }%`,
                                }}
                              />
                            </div>
                          </div>
                        </CardContent>
                        <CardContent className="pt-0">
                          <div className="flex flex-wrap gap-2">
                            {activeBooking ? (
                              <>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openViewBooking(activeBooking);
                                  }}
                                  className="flex-1 min-w-[70px]"
                                >
                                  <Eye className="h-3.5 w-3.5 mr-1" />
                                  View
                                </Button>
                                {isAuthenticated && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openCheckoutConfirm(activeBooking);
                                    }}
                                    className="flex-1 min-w-[80px]"
                                  >
                                    <CheckCircle className="h-3.5 w-3.5 mr-1" />
                                    Checkout
                                  </Button>
                                )}
                                {isAuthenticated && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="flex-1 min-w-[95px] border-amber-300 text-amber-900 hover:bg-amber-50"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleOpenExtendStay(activeBooking);
                                    }}
                                  >
                                    <Clock className="h-3.5 w-3.5 mr-1 text-amber-600" />
                                    Extend Stay
                                  </Button>
                                )}
                                {isAuthenticated && (
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="flex-1 min-w-[90px] border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setSelectedRoomForOrder(room);
                                      setOrderMenuOpen(true);
                                    }}
                                  >
                                    <Coffee className="h-3.5 w-3.5 mr-1 text-indigo-600" />
                                    Order Food
                                  </Button>
                                )}
                              </>
                            ) : reservedTodayBooking ? (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openViewBooking(reservedTodayBooking);
                                }}
                                className="w-full"
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" />
                                View Reservation Details
                              </Button>
                            ) : (
                              <div className="flex flex-col gap-2 w-full">
                                {pendingPaymentBooking && (
                                  <Button
                                    size="sm"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      openCompletePayment(
                                        pendingPaymentBooking,
                                      );
                                    }}
                                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-sm"
                                  >
                                    <CreditCard className="h-4 w-4" />
                                    Complete Payment (
                                    {formatPrice(
                                      calculateInvoiceBill(
                                        pendingPaymentBooking,
                                      ).netOutstanding,
                                    )}
                                    )
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRoomCardClick(room);
                                  }}
                                  className="w-full border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-semibold"
                                >
                                  <Plus className="h-3.5 w-3.5 mr-1" />
                                  Book / Check-in Room
                                </Button>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
              </div>
            )}
          </TabsContent>

          <TabsContent value="upcoming-bookings" className="space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border shadow-sm">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm font-semibold text-muted-foreground">
                  Loading upcoming bookings...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {getFilteredAndSortedBookings(bookings.filter(isUpcoming))
                  .length === 0 ? (
                  <div className="col-span-full text-center py-12 text-muted-foreground bg-gray-50 rounded-lg border border-dashed">
                    No upcoming bookings found matching search criteria.
                  </div>
                ) : (
                  getFilteredAndSortedBookings(bookings.filter(isUpcoming)).map(
                    (booking) => (
                      <Card key={booking.id}>
                        <CardHeader>
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-lg">
                                Room {booking.room.roomNumber}
                              </CardTitle>
                              <CardDescription>
                                <span className="font-semibold text-indigo-600 block mb-0.5">
                                  Booking #:{" "}
                                  {formatBookingNumber(
                                    booking.id,
                                    booking.bookingType,
                                  )}
                                </span>
                                {booking.room.type?.name || "Unknown Type"} •{" "}
                                {booking.bookingType}
                              </CardDescription>
                            </div>
                            <Badge className="bg-purple-100 text-purple-800 border border-purple-300 font-semibold flex items-center gap-1">
                              <Calendar className="h-3 w-3 text-purple-600" />
                              RESERVED
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          <div className="space-y-2">
                            <div className="flex items-center gap-2">
                              <User className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                {booking.customerName}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Phone className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                {booking.customerPhone}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Users className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                {booking.occupancy} people
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <Calendar className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">
                                Check-in: {formatDateTime(booking.checkInTime)}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <CreditCard className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm font-medium">
                                {formatPrice(booking.totalAmount)}
                              </span>
                            </div>
                          </div>
                        </CardContent>
                        <CardContent className="pt-0">
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openViewBooking(booking)}
                            >
                              <Eye className="h-4 w-4 mr-1" />
                              View
                            </Button>
                            {isAuthenticated && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                                onClick={() => {
                                  setBookingToCancel(booking);
                                  setCancelNotes("");
                                  setCancelDialogOpen(true);
                                }}
                              >
                                <Trash2 className="h-4 w-4 mr-1" />
                                Cancel
                              </Button>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ),
                  )
                )}
              </div>
            )}
          </TabsContent>

          {/* Generated Bills Tab */}
          <TabsContent value="bills" className="space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border shadow-sm">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm font-semibold text-muted-foreground">
                  Loading room bills & statements...
                </p>
              </div>
            ) : (
              <>
                <div className="bg-white border border-indigo-100 p-4 rounded-xl shadow-sm space-y-3">
                  {/* Filter Header & Preset Buttons */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                    <div className="flex items-center gap-2">
                      <Receipt className="h-5 w-5 text-indigo-600 shrink-0" />
                      <div>
                        <h3 className="font-bold text-sm text-gray-900">
                          Room Booking Bills
                        </h3>
                        <p className="text-xs text-gray-500">
                          {billFilterMode === "TODAY" &&
                            "Showing today's bills"}
                          {billFilterMode === "3_DAYS" &&
                            "Showing bills from the last 3 days"}
                          {billFilterMode === "7_DAYS" &&
                            "Showing bills from the last 7 days"}
                          {billFilterMode === "30_DAYS" &&
                            "Showing bills from the last 30 days"}
                          {billFilterMode === "ALL" &&
                            "Showing all historical bills"}
                          {billFilterMode === "CUSTOM" &&
                            "Showing bills for custom date range"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">
                        {getFilteredBills(bookings).length} Bills Found
                      </span>
                    </div>
                  </div>

                  {/* Search & Filter Controls */}
                  <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
                    {/* Search Input for Bills */}
                    <div className="relative flex-1 min-w-[240px]">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                      <Input
                        placeholder="Search bill #, guest name, room #, phone, company..."
                        value={billSearchQuery}
                        onChange={(e) => setBillSearchQuery(e.target.value)}
                        className="pl-9 h-9 text-xs border-gray-200 focus:border-indigo-500"
                      />
                      {billSearchQuery && (
                        <button
                          onClick={() => setBillSearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-xs"
                        >
                          ✕
                        </button>
                      )}
                    </div>

                    {/* Preset Range Buttons */}
                    <div className="flex flex-wrap items-center gap-1.5 bg-gray-50 p-1 rounded-lg border border-gray-200">
                      {allowedBillFilterModes.includes("TODAY") && (
                        <button
                          type="button"
                          onClick={() => setBillFilterMode("TODAY")}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                            billFilterMode === "TODAY"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
                          }`}
                        >
                          Today
                        </button>
                      )}
                      {allowedBillFilterModes.includes("3_DAYS") && (
                        <button
                          type="button"
                          onClick={() => setBillFilterMode("3_DAYS")}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                            billFilterMode === "3_DAYS"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
                          }`}
                        >
                          Last 3 Days
                        </button>
                      )}
                      {allowedBillFilterModes.includes("7_DAYS") && (
                        <button
                          type="button"
                          onClick={() => setBillFilterMode("7_DAYS")}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                            billFilterMode === "7_DAYS"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
                          }`}
                        >
                          Last 7 Days
                        </button>
                      )}
                      {allowedBillFilterModes.includes("30_DAYS") && (
                        <button
                          type="button"
                          onClick={() => setBillFilterMode("30_DAYS")}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                            billFilterMode === "30_DAYS"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
                          }`}
                        >
                          Last 30 Days
                        </button>
                      )}
                      {allowedBillFilterModes.includes("ALL") && (
                        <button
                          type="button"
                          onClick={() => setBillFilterMode("ALL")}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                            billFilterMode === "ALL"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
                          }`}
                        >
                          All
                        </button>
                      )}
                      {allowedBillFilterModes.includes("CUSTOM") && (
                        <button
                          type="button"
                          onClick={() => setBillFilterMode("CUSTOM")}
                          className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${
                            billFilterMode === "CUSTOM"
                              ? "bg-indigo-600 text-white shadow-sm"
                              : "text-gray-600 hover:text-gray-900 hover:bg-gray-200/60"
                          }`}
                        >
                          Custom Date
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Custom Date Range Pickers */}
                  {billFilterMode === "CUSTOM" && (
                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-gray-100 bg-indigo-50/40 p-2.5 rounded-lg border border-indigo-100">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-gray-700">
                          From:
                        </span>
                        <DatePickerDDMMYYYY
                          value={billStartDate}
                          onChange={(dateStr) => setBillStartDate(dateStr)}
                          className="h-8 text-xs bg-white border-gray-200 w-36"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-medium text-gray-700">
                          To:
                        </span>
                        <DatePickerDDMMYYYY
                          value={billEndDate}
                          onChange={(dateStr) => setBillEndDate(dateStr)}
                          className="h-8 text-xs bg-white border-gray-200 w-36"
                        />
                      </div>
                      {(billStartDate || billEndDate) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setBillStartDate("");
                            setBillEndDate("");
                          }}
                          className="h-8 text-xs text-gray-500 hover:text-gray-800"
                        >
                          Clear Dates
                        </Button>
                      )}
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {getFilteredAndSortedBookings(getFilteredBills(bookings))
                    .length === 0 ? (
                    <div className="col-span-full text-center py-12 text-muted-foreground bg-gray-50 rounded-xl border border-dashed flex flex-col items-center justify-center">
                      <Receipt className="h-10 w-10 text-gray-400 mb-2 opacity-50" />
                      <p className="font-semibold text-gray-700">
                        No bills found
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        No room booking bills match the selected date filter or
                        search query.
                      </p>
                    </div>
                  ) : (
                    getFilteredAndSortedBookings(
                      getFilteredBills(bookings),
                    ).map((booking) => {
                      const invoice = calculateInvoiceBill(booking);
                      return (
                        <Card
                          key={booking.id}
                          className="border-indigo-100 hover:shadow-md transition-shadow"
                        >
                          <CardHeader className="pb-3">
                            <div className="flex justify-between items-start">
                              <div>
                                <CardTitle className="text-lg text-indigo-950 flex items-center gap-2">
                                  <Receipt className="h-5 w-5 text-indigo-600 shrink-0" />
                                  Room {booking.room?.roomNumber || "N/A"}
                                </CardTitle>
                                <CardDescription className="text-xs mt-1">
                                  <span className="font-semibold text-indigo-700 block">
                                    Bill #:{" "}
                                    {formatBookingNumber(
                                      booking.id,
                                      booking.bookingType,
                                    )}
                                  </span>
                                  {booking.room?.type?.name || "Standard Room"}{" "}
                                  • {booking.bookingType}
                                </CardDescription>
                              </div>
                              <Badge
                                className={`px-2.5 py-0.5 font-semibold text-[10px] rounded-full ${
                                  booking.status === "COMPLETED"
                                    ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                                    : booking.status === "PAYMENT_PENDING"
                                      ? "bg-amber-100 text-amber-900 border-amber-300 font-bold"
                                      : booking.status === "ACTIVE"
                                        ? "bg-blue-100 text-blue-800 border-blue-200"
                                        : booking.status === "CANCELLED"
                                          ? "bg-red-100 text-red-800 border-red-200"
                                          : "bg-purple-100 text-purple-800 border-purple-200"
                                }`}
                              >
                                {booking.status === "COMPLETED"
                                  ? "PAID / CHECKED OUT"
                                  : booking.status === "PAYMENT_PENDING"
                                    ? "PAYMENT PENDING"
                                    : booking.status}
                              </Badge>
                            </div>
                          </CardHeader>
                          <CardContent className="space-y-3">
                            <div className="space-y-1.5 text-xs">
                              <div className="flex justify-between text-gray-700">
                                <span className="text-gray-500 font-medium">
                                  Customer:
                                </span>
                                <span className="font-semibold">
                                  {booking.customerName}
                                </span>
                              </div>
                              <div className="flex justify-between text-gray-700">
                                <span className="text-gray-500 font-medium">
                                  Contact:
                                </span>
                                <span>{booking.customerPhone}</span>
                              </div>
                              {booking.companyName && (
                                <div className="flex justify-between text-gray-700">
                                  <span className="text-gray-500 font-medium">
                                    Company:
                                  </span>
                                  <span className="font-medium text-indigo-900">
                                    {booking.companyName}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between text-gray-700">
                                <span className="text-gray-500 font-medium">
                                  Check-in:
                                </span>
                                <span>
                                  {formatDateTime(booking.checkInTime)}
                                </span>
                              </div>
                              {booking.checkOutTime && (
                                <div className="flex justify-between text-gray-700">
                                  <span className="text-gray-500 font-medium">
                                    Check-out:
                                  </span>
                                  <span>
                                    {formatDateTime(booking.checkOutTime)}
                                  </span>
                                </div>
                              )}
                            </div>

                            {/* Charges breakdown box */}
                            <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 space-y-1 text-xs">
                              <div className="flex justify-between text-gray-600">
                                <span>Room Base Charge:</span>
                                <span>{formatPrice(invoice.roomBase)}</span>
                              </div>
                              {booking.hasExtraBedding && (
                                <div className="flex justify-between text-gray-600">
                                  <span>Extra Bedding:</span>
                                  <span>
                                    {formatPrice(invoice.extraBedding)}
                                  </span>
                                </div>
                              )}
                              {booking.isGstApplicable && (
                                <div className="flex justify-between text-amber-700 font-medium">
                                  <span>GST ({gstPercentage}%):</span>
                                  <span>{formatPrice(invoice.gst)}</span>
                                </div>
                              )}
                              {invoice.foodOrdersTotal > 0 && (
                                <div className="flex justify-between text-indigo-700 font-medium">
                                  <span>Food Orders Subtotal:</span>
                                  <span>
                                    {formatPrice(invoice.foodOrdersTotal)}
                                  </span>
                                </div>
                              )}
                              <div className="flex justify-between font-bold text-gray-900 border-t pt-1 mt-1 text-sm">
                                <span>Total Invoice:</span>
                                <span className="text-indigo-900">
                                  {formatPrice(invoice.totalInvoice)}
                                </span>
                              </div>
                            </div>
                          </CardContent>
                          <CardContent className="pt-0">
                            <div className="flex gap-2 flex-wrap">
                              {booking.status === "PAYMENT_PENDING" && (
                                <Button
                                  size="sm"
                                  className="h-8 text-xs font-bold bg-amber-600 hover:bg-amber-700 text-white"
                                  onClick={() => openCompletePayment(booking)}
                                >
                                  <CreditCard className="h-3.5 w-3.5 mr-1" />
                                  Complete Payment
                                </Button>
                              )}
                              <PrintBillDropdownButton booking={booking} />
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs font-medium"
                                onClick={() => openViewBooking(booking)}
                              >
                                <Eye className="h-3.5 w-3.5 mr-1" />
                                Details
                              </Button>
                              {isAuthenticated && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="h-8 text-xs font-medium border-amber-300 text-amber-900 hover:bg-amber-50"
                                  onClick={() => openEditFinalBill(booking)}
                                >
                                  <Pencil className="h-3.5 w-3.5 mr-1 text-amber-600" />
                                  Edit Bill
                                </Button>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </>
            )}
          </TabsContent>

          {/* Room Checklist Tab */}
          <TabsContent value="checklist" className="space-y-4">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 bg-white rounded-xl border shadow-sm">
                <Loader2 className="h-8 w-8 animate-spin text-primary mb-3" />
                <p className="text-sm font-semibold text-muted-foreground">
                  Loading room checklist...
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {rooms.filter((room) => !isRoomChecklistCompleted(room))
                  .length === 0 ? (
                  <div className="col-span-full text-center py-16 text-muted-foreground flex flex-col items-center justify-center">
                    <CheckCircle className="h-12 w-12 text-green-500/50 mb-3" />
                    <p className="text-base font-semibold text-indigo-900">
                      All Rooms Cleaned & Double-Verified
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      No pending or dirty rooms requiring checklist
                      verification.
                    </p>
                  </div>
                ) : (
                  rooms
                    .filter((room) => !isRoomChecklistCompleted(room))
                    .map((room) => (
                      <Card
                        key={room.id}
                        className="border-indigo-100 bg-indigo-50/5"
                      >
                        <CardHeader className="pb-2">
                          <div className="flex justify-between items-start">
                            <div>
                              <CardTitle className="text-lg text-indigo-900">
                                Room {room.roomNumber}
                              </CardTitle>
                              <CardDescription className="text-xs">
                                {room.type?.name || "Unknown Type"} • Status:{" "}
                                <span
                                  className={`font-semibold ${room.status === "AVAILABLE" && !isRoomChecklistCompleted(room) ? "text-amber-650" : "text-indigo-700"}`}
                                >
                                  {room.status === "AVAILABLE" &&
                                  !isRoomChecklistCompleted(room)
                                    ? "DIRTY"
                                    : room.status}
                                </span>
                              </CardDescription>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {getChecklistCategories().length === 0 ? (
                            <div className="text-xs text-muted-foreground py-2 text-center">
                              No checklist items configured. Configure them in
                              Room Management page.
                            </div>
                          ) : (
                            <div className="space-y-3.5">
                              {getChecklistCategories().map(
                                (category, cIdx) => {
                                  const state = getChecklistItemState(
                                    room,
                                    category,
                                  );
                                  const subItems = checklistItems.filter(
                                    (item) =>
                                      (item.category || "Housekeeping") ===
                                      category,
                                  );
                                  return (
                                    <div
                                      key={cIdx}
                                      className="border-b pb-3 last:border-0 last:pb-0 space-y-2"
                                    >
                                      <div className="flex justify-between items-start">
                                        <div>
                                          <div className="text-sm font-bold text-indigo-950 flex items-center gap-1.5">
                                            <CheckSquare className="h-4 w-4 text-indigo-600" />
                                            {category}
                                          </div>
                                          {subItems.length > 0 && (
                                            <div className="flex flex-wrap gap-1 mt-1">
                                              {subItems.map((sItem) => (
                                                <span
                                                  key={sItem.id}
                                                  className="text-[10px] text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded"
                                                >
                                                  {sItem.label}
                                                </span>
                                              ))}
                                            </div>
                                          )}
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                          {isAuthenticated && (
                                            <label
                                              htmlFor={`file-${room.id}-${cIdx}`}
                                              className="cursor-pointer p-1 text-gray-400 hover:text-indigo-600 rounded hover:bg-indigo-50 transition-colors"
                                              title="Upload Photo Verification"
                                            >
                                              <Camera className="h-4.5 w-4.5" />
                                              <input
                                                id={`file-${room.id}-${cIdx}`}
                                                type="file"
                                                accept="image/*"
                                                className="hidden"
                                                onChange={(e) => {
                                                  const file =
                                                    e.target.files?.[0];
                                                  if (file)
                                                    handleChecklistPhotoUpload(
                                                      room,
                                                      category,
                                                      file,
                                                    );
                                                }}
                                              />
                                            </label>
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-4 text-xs">
                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-600 h-4 w-4 disabled:opacity-50"
                                            checked={state.checked}
                                            disabled={
                                              !isAuthenticated || state.checked
                                            }
                                            onChange={(e) =>
                                              updateChecklistItem(
                                                room,
                                                category,
                                                {
                                                  checked: e.target.checked,
                                                },
                                              )
                                            }
                                          />
                                          <span className="text-[11px] text-gray-600 ml-1">
                                            Staff Checked
                                          </span>
                                        </label>
                                        <label className="flex items-center gap-1.5 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-600 h-4 w-4 disabled:opacity-50"
                                            checked={state.doubleChecked}
                                            disabled={
                                              !state.checked ||
                                              !isAuthenticated ||
                                              state.doubleChecked
                                            }
                                            onChange={(e) =>
                                              updateChecklistItem(
                                                room,
                                                category,
                                                {
                                                  doubleChecked:
                                                    e.target.checked,
                                                },
                                              )
                                            }
                                          />
                                          <span
                                            className={`text-[11px] font-semibold ml-1 ${state.checked && isAuthenticated && !state.doubleChecked ? "text-indigo-750" : "text-gray-400"}`}
                                          >
                                            Double-Check Verification
                                          </span>
                                        </label>
                                      </div>

                                      {state.photos.length > 0 && (
                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                          {state.photos.map(
                                            (
                                              photoUrl: string,
                                              pIdx: number,
                                            ) => (
                                              <div
                                                key={pIdx}
                                                className="relative w-12 h-12 rounded border overflow-hidden group"
                                              >
                                                <img
                                                  src={photoUrl}
                                                  alt="Checklist"
                                                  className="w-full h-full object-cover"
                                                />
                                                <a
                                                  href={photoUrl}
                                                  target="_blank"
                                                  rel="noopener noreferrer"
                                                  className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[9px] text-white font-medium transition-opacity"
                                                >
                                                  View
                                                </a>
                                              </div>
                                            ),
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  );
                                },
                              )}
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    ))
                )}
              </div>
            )}
          </TabsContent>
        </Tabs>

        {/* New Booking Dialog */}
        <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-600" />
                Create New Room Booking
              </DialogTitle>
              <DialogDescription>
                Enter details to book rooms and log advance payments.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 pr-2">
              {/* Customer Details */}
              <div className="space-y-4">
                <Tabs
                  value={bookingForm.bookingType}
                  onValueChange={(value) =>
                    setBookingForm({
                      ...bookingForm,
                      bookingType: value as "INDIVIDUAL" | "CORPORATE",
                    })
                  }
                >
                  <TabsList>
                    <TabsTrigger value="INDIVIDUAL">Individual</TabsTrigger>
                    <TabsTrigger value="CORPORATE">Corporate</TabsTrigger>
                  </TabsList>
                  <TabsContent value="INDIVIDUAL" className="space-y-4 mt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Customer Name</Label>
                        <SuggestiveInput
                          field="customerName"
                          value={bookingForm.customerName}
                          onChange={(val) =>
                            setBookingForm({
                              ...bookingForm,
                              customerName: val,
                            })
                          }
                          placeholder="Enter customer name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone Number</Label>
                        <SuggestiveInput
                          field="customerPhone"
                          value={bookingForm.customerPhone}
                          onChange={(val) =>
                            setBookingForm({
                              ...bookingForm,
                              customerPhone: val,
                            })
                          }
                          placeholder="Enter phone number"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Email (Optional)</Label>
                      <SuggestiveInput
                        field="customerEmail"
                        value={bookingForm.customerEmail || ""}
                        onChange={(val) =>
                          setBookingForm({ ...bookingForm, customerEmail: val })
                        }
                        placeholder="Enter email address"
                      />
                    </div>
                  </TabsContent>
                  <TabsContent value="CORPORATE" className="space-y-4 mt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Company Name</Label>
                        <SuggestiveInput
                          field="companyName"
                          value={bookingForm.companyName || ""}
                          onChange={(val) =>
                            setBookingForm({ ...bookingForm, companyName: val })
                          }
                          placeholder="Enter company name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Company GST</Label>
                        <SuggestiveInput
                          field="companyGST"
                          value={bookingForm.companyGST || ""}
                          onChange={(val) =>
                            setBookingForm({ ...bookingForm, companyGST: val })
                          }
                          placeholder="Enter GST number"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Contact Person</Label>
                        <SuggestiveInput
                          field="customerName"
                          value={bookingForm.customerName}
                          onChange={(val) =>
                            setBookingForm({
                              ...bookingForm,
                              customerName: val,
                            })
                          }
                          placeholder="Enter contact person name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone Number</Label>
                        <SuggestiveInput
                          field="customerPhone"
                          value={bookingForm.customerPhone}
                          onChange={(val) =>
                            setBookingForm({
                              ...bookingForm,
                              customerPhone: val,
                            })
                          }
                          placeholder="Enter phone number"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Company Number (Optional)</Label>
                      <SuggestiveInput
                        field="companyNumber"
                        value={bookingForm.companyNumber || ""}
                        onChange={(val) =>
                          setBookingForm({ ...bookingForm, companyNumber: val })
                        }
                        placeholder="Enter company number"
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="space-y-2">
                  <Label>Notes (Optional)</Label>
                  <Input
                    value={bookingForm.notes}
                    onChange={(e) =>
                      setBookingForm({ ...bookingForm, notes: e.target.value })
                    }
                    placeholder="Any special requirements for the whole booking"
                  />
                </div>
              </div>

              {/* Room Selections */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-lg">Rooms</h3>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addRoomSelection}
                  >
                    <Plus className="h-4 w-4 mr-2" /> Add Room
                  </Button>
                </div>

                {roomSelections.map((selection) => {
                  const filteredRoomsForType = getFilteredRooms(
                    selection.roomTypeId,
                    selection.id,
                  );
                  return (
                    <Card
                      key={selection.id}
                      className="p-4 relative border border-gray-100 bg-gray-50/50"
                    >
                      {roomSelections.length > 1 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="absolute top-2 right-2 text-red-500 hover:text-red-700 hover:bg-red-50"
                          onClick={() => removeRoomSelection(selection.id)}
                        >
                          <XCircle className="h-5 w-5" />
                        </Button>
                      )}
                      <div className="space-y-4 pt-2">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="space-y-2">
                            <Label>Room Type</Label>
                            <Select
                              value={selection.roomTypeId}
                              onValueChange={(val) =>
                                updateRoomSelection(
                                  selection.id,
                                  "roomTypeId",
                                  val,
                                )
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
                              </SelectTrigger>
                              <SelectContent>
                                {roomTypes.map((type) => {
                                  const basePrice = getSelectedRoomPricing(
                                    type.id,
                                    bookingForm.bookingType,
                                  );
                                  return (
                                    <SelectItem
                                      key={type.id}
                                      value={type.id.toString()}
                                    >
                                      <div className="flex items-center justify-between w-full gap-2">
                                        <span>{type.name}</span>
                                        {basePrice > 0 && (
                                          <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100 ml-2">
                                            ₹{basePrice.toLocaleString("en-IN")}
                                            /night (
                                            {bookingForm.bookingType ===
                                            "CORPORATE"
                                              ? "Corporate"
                                              : "Individual"}
                                            )
                                          </span>
                                        )}
                                      </div>
                                    </SelectItem>
                                  );
                                })}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Room</Label>
                            <Select
                              value={selection.roomId}
                              onValueChange={(val) =>
                                updateRoomSelection(selection.id, "roomId", val)
                              }
                            >
                              <SelectTrigger>
                                <SelectValue placeholder="Select room" />
                              </SelectTrigger>
                              <SelectContent>
                                {filteredRoomsForType.length === 0 ? (
                                  <SelectItem value="none" disabled>
                                    No rooms available
                                  </SelectItem>
                                ) : (
                                  filteredRoomsForType.map((room) => {
                                    const roomPrice = getSelectedRoomPricing(
                                      room.typeId || room.type?.id,
                                      bookingForm.bookingType,
                                    );
                                    return (
                                      <SelectItem
                                        key={room.id}
                                        value={room.id.toString()}
                                      >
                                        <div className="flex items-center justify-between w-full gap-2">
                                          <span>
                                            Room {room.roomNumber} (
                                            {room.status})
                                          </span>
                                          {roomPrice > 0 && (
                                            <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 ml-2">
                                              ₹
                                              {roomPrice.toLocaleString(
                                                "en-IN",
                                              )}
                                              /night
                                            </span>
                                          )}
                                        </div>
                                      </SelectItem>
                                    );
                                  })
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Occupancy (People)</Label>
                            <Input
                              type="number"
                              min="1"
                              value={selection.occupancy}
                              onChange={(e) =>
                                updateRoomSelection(
                                  selection.id,
                                  "occupancy",
                                  parseInt(e.target.value) || 1,
                                )
                              }
                            />
                          </div>
                        </div>

                        {/* Additional Companion Guest Details if Occupancy > 1 */}
                        {selection.occupancy > 1 && (
                          <div className="mt-3 pt-3 border-t border-indigo-100 space-y-3 bg-indigo-50/40 p-3.5 rounded-xl">
                            <div className="flex items-center gap-2 text-xs font-bold text-indigo-900 uppercase tracking-wider">
                              <Users className="h-4 w-4 text-indigo-600" />
                              <span>
                                Additional Companion Details (
                                {selection.occupancy - 1} Guest
                                {selection.occupancy > 2 ? "s" : ""})
                              </span>
                            </div>
                            <div className="space-y-2.5">
                              {Array.from({
                                length: selection.occupancy - 1,
                              }).map((_, gIdx) => {
                                const guest = selection.guestDetails?.[
                                  gIdx
                                ] || { name: "", phone: "" };
                                return (
                                  <div
                                    key={gIdx}
                                    className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white rounded-lg border border-indigo-100 shadow-sm"
                                  >
                                    <div className="space-y-1">
                                      <Label className="text-xs font-semibold text-gray-700">
                                        Companion {gIdx + 1} Name
                                      </Label>
                                      <Input
                                        placeholder={`Guest ${gIdx + 2} Full Name`}
                                        value={guest.name || ""}
                                        onChange={(e) =>
                                          updateCompanionGuestDetail(
                                            selection.id,
                                            gIdx,
                                            "name",
                                            e.target.value,
                                          )
                                        }
                                        className="h-9 text-xs"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-xs font-semibold text-gray-700">
                                        Companion {gIdx + 1} Phone Number
                                      </Label>
                                      <PhoneInputWithCountry
                                        placeholder={`Guest ${gIdx + 2} Phone Number`}
                                        value={guest.phone || ""}
                                        onChange={(val) =>
                                          updateCompanionGuestDetail(
                                            selection.id,
                                            gIdx,
                                            "phone",
                                            val,
                                          )
                                        }
                                        className="h-9 text-xs"
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {/* Extra Bedding & Meal Options */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-dashed border-gray-200">
                          {/* Extra Bedding */}
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id={`extra-bedding-${selection.id}`}
                                checked={selection.hasExtraBedding}
                                onCheckedChange={(checked) => {
                                  updateRoomSelection(
                                    selection.id,
                                    "hasExtraBedding",
                                    !!checked,
                                  );
                                }}
                              />
                              <Label
                                htmlFor={`extra-bedding-${selection.id}`}
                                className="cursor-pointer font-medium text-sm"
                              >
                                Extra Bedding
                              </Label>
                            </div>

                            {selection.hasExtraBedding && (
                              <div className="pl-6 pt-1">
                                <Label className="text-xs mb-1 block text-muted-foreground">
                                  Number of Extra Beds
                                </Label>
                                <Input
                                  type="number"
                                  min="1"
                                  value={selection.extraBeddingCount || 1}
                                  onChange={(e) =>
                                    updateRoomSelection(
                                      selection.id,
                                      "extraBeddingCount",
                                      parseInt(e.target.value) || 1,
                                    )
                                  }
                                  className="w-24 h-8 text-sm"
                                />
                              </div>
                            )}
                          </div>

                          {/* Meals Included */}
                          <div className="space-y-2">
                            <div className="flex items-center space-x-2">
                              <Checkbox
                                id={`meals-included-${selection.id}`}
                                checked={selection.mealsIncluded}
                                onCheckedChange={(checked) => {
                                  updateRoomSelection(
                                    selection.id,
                                    "mealsIncluded",
                                    !!checked,
                                  );
                                }}
                              />
                              <Label
                                htmlFor={`meals-included-${selection.id}`}
                                className="cursor-pointer font-medium text-sm"
                              >
                                Meals Included
                              </Label>
                            </div>

                            {selection.mealsIncluded && (
                              <div className="pl-6 pt-1 space-y-2">
                                <Label className="text-xs mb-1 block text-muted-foreground">
                                  Select Meals:
                                </Label>
                                <div className="flex flex-wrap gap-4">
                                  {["breakfast", "lunch", "dinner"].map(
                                    (meal) => {
                                      const isChecked =
                                        selection.includedMeals?.includes(meal);
                                      return (
                                        <div
                                          key={meal}
                                          className="flex items-center space-x-2"
                                        >
                                          <Checkbox
                                            id={`meal-${meal}-${selection.id}`}
                                            checked={isChecked}
                                            onCheckedChange={(checked) => {
                                              const currentMeals =
                                                selection.includedMeals || [];
                                              const updatedMeals = checked
                                                ? [...currentMeals, meal]
                                                : currentMeals.filter(
                                                    (m: string) => m !== meal,
                                                  );
                                              updateRoomSelection(
                                                selection.id,
                                                "includedMeals",
                                                updatedMeals,
                                              );
                                            }}
                                          />
                                          <Label
                                            htmlFor={`meal-${meal}-${selection.id}`}
                                            className="cursor-pointer capitalize text-xs"
                                          >
                                            {meal}
                                          </Label>
                                        </div>
                                      );
                                    },
                                  )}
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Booking Dates */}
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-semibold text-lg flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-indigo-600" />
                    Booking Dates
                  </h3>
                  <div className="flex items-center space-x-2 bg-indigo-50/70 border border-indigo-100 px-3 py-1.5 rounded-lg">
                    <Checkbox
                      id="isLaterCheckIn"
                      checked={isLaterCheckIn}
                      onCheckedChange={(checked) => {
                        const isLater = !!checked;
                        setIsLaterCheckIn(isLater);
                        if (!isLater) {
                          // Normal case: lock to current date and time
                          const nowStr = getCurrentLocalDateTime();
                          const endStr = calculateDefaultEndTime(nowStr, 24);
                          setBookingForm((f) => ({
                            ...f,
                            checkInTime: nowStr,
                            checkOutTime: endStr,
                          }));
                        } else {
                          // Later check-in: default to tomorrow date (date-only)
                          const d = new Date();
                          d.setDate(d.getDate() + 1);
                          const tomorrowDate = d.toISOString().split("T")[0];
                          const tomorrowCheckIn = `${tomorrowDate}T12:00`;
                          const dayAfter = new Date(d);
                          dayAfter.setDate(dayAfter.getDate() + 1);
                          const dayAfterDate = dayAfter
                            .toISOString()
                            .split("T")[0];
                          const dayAfterCheckOut = `${dayAfterDate}T12:00`;
                          setBookingForm((f) => ({
                            ...f,
                            checkInTime: tomorrowCheckIn,
                            checkOutTime: dayAfterCheckOut,
                          }));
                        }
                      }}
                    />
                    <Label
                      htmlFor="isLaterCheckIn"
                      className="cursor-pointer text-xs font-semibold text-indigo-900"
                    >
                      Later Check-in (Reserve for Later Date)
                    </Label>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="font-semibold">
                        Check-in Date {isLaterCheckIn ? "" : "& Time"}
                      </Label>
                      {isLaterCheckIn ? (
                        <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-semibold">
                          Later Check-in Active (Select Date Only)
                        </span>
                      ) : (
                        <span className="text-[10px] bg-emerald-100 text-emerald-800 px-1.5 py-0.5 rounded font-semibold">
                          Current Date & Time (Immediate)
                        </span>
                      )}
                    </div>

                    {isLaterCheckIn ? (
                      // Later Check-in Case: Only allow selecting Date formatted in dd/mm/yyyy
                      <DatePickerDDMMYYYY
                        min={new Date().toISOString().split("T")[0]}
                        value={getDateOnlyString(bookingForm.checkInTime)}
                        onChange={(selectedDate) => {
                          if (!selectedDate) return;
                          const newCheckIn = `${selectedDate}T12:00`;
                          const d = new Date(selectedDate);
                          d.setDate(d.getDate() + 1);
                          const nextDayStr = d.toISOString().split("T")[0];
                          const newCheckOut = `${nextDayStr}T12:00`;
                          setBookingForm((f) => ({
                            ...f,
                            checkInTime: newCheckIn,
                            checkOutTime: newCheckOut,
                          }));
                        }}
                      />
                    ) : (
                      // Normal Case: Only allow current date and time formatted in dd/mm/yyyy
                      <div className="space-y-1">
                        <Input
                          value={formatDateTime(getCurrentLocalDateTime())}
                          disabled
                          className="bg-gray-100 text-gray-700 font-semibold cursor-not-allowed border-gray-300"
                        />
                        <p className="text-[11px] text-muted-foreground">
                          Immediate check-in is locked to current date & time.
                        </p>
                      </div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label className="font-semibold">
                      Check-out Date {isLaterCheckIn ? "" : "& Time"}
                    </Label>

                    {isLaterCheckIn ? (
                      // Later Check-in Case: Only allow selecting Date formatted in dd/mm/yyyy
                      <DatePickerDDMMYYYY
                        min={
                          getDateOnlyString(bookingForm.checkInTime) ||
                          new Date().toISOString().split("T")[0]
                        }
                        value={getDateOnlyString(bookingForm.checkOutTime)}
                        onChange={(selectedDate) => {
                          if (!selectedDate) return;
                          const newCheckOut = `${selectedDate}T12:00`;
                          setBookingForm((f) => ({
                            ...f,
                            checkOutTime: newCheckOut,
                          }));
                        }}
                      />
                    ) : (
                      // Normal Case: Pick Check-out Date & Time formatted in dd/mm/yyyy
                      <DateTimePickerDDMMYYYY
                        min={getCurrentLocalDateTime()}
                        value={bookingForm.checkOutTime}
                        onChange={(val) =>
                          setBookingForm({
                            ...bookingForm,
                            checkOutTime: val,
                          })
                        }
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* Pricing & GST Configuration */}
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-indigo-600" />
                  Pricing & GST Configuration
                </h3>

                <div className="bg-gray-50 p-4 rounded-lg space-y-4 border border-gray-100">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">
                        Standard Base Price
                      </Label>
                      <div className="text-lg font-bold text-gray-800">
                        {roomSelections[0]?.roomTypeId
                          ? `₹${getSelectedRoomPricing(roomSelections[0].roomTypeId)}`
                          : "Select a Room Type first"}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label>Custom Price (Optional)</Label>
                      <Input
                        type="number"
                        placeholder="Modify base price..."
                        value={bookingForm.customPrice}
                        onChange={(e) => {
                          const val = e.target.value;
                          setBookingForm({
                            ...bookingForm,
                            customPrice: val,
                            authorizedBy: "",
                          });
                          setFingerprintSuccess(false);
                        }}
                      />
                    </div>
                  </div>

                  {bookingForm.customPrice &&
                    parseFloat(bookingForm.customPrice) !==
                      getSelectedRoomPricing(roomSelections[0]?.roomTypeId) && (
                      <div className="p-3 bg-amber-50 rounded-md border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-amber-800 text-sm">
                          <AlertCircle className="h-5 w-5 shrink-0" />
                          <div>
                            <p className="font-semibold">
                              Price Modification Detected
                            </p>
                            <p className="text-xs">
                              Fingerprint authorization required to track
                              responsible employee.
                            </p>
                          </div>
                        </div>

                        {!bookingForm.authorizedBy ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleScanFingerprint}
                            className="border-amber-500 text-amber-700 hover:bg-amber-100 flex items-center gap-2"
                          >
                            <Fingerprint className="h-4 w-4" />
                            Scan Fingerprint
                          </Button>
                        ) : (
                          <div className="flex items-center gap-1.5 text-green-700 text-sm font-semibold bg-green-50 px-3 py-1.5 rounded-md border border-green-200">
                            <Check className="h-4 w-4" />
                            Authorized: {bookingForm.authorizedBy}
                          </div>
                        )}
                      </div>
                    )}

                  <div className="flex items-center justify-between border-t pt-3">
                    <div>
                      <Label className="font-medium text-sm">
                        Including GST
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        The price already includes GST and it will not add
                        anything more
                      </p>
                    </div>
                    <Checkbox
                      checked={bookingForm.isGstApplicable}
                      onCheckedChange={(checked) =>
                        setBookingForm({
                          ...bookingForm,
                          isGstApplicable: !!checked,
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Advance Payment Section */}
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-indigo-600" />
                  Advance Payment
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
                  <div className="space-y-2">
                    <Label>Advance Paid (Optional)</Label>
                    <Input
                      type="number"
                      placeholder="e.g. 1000"
                      value={bookingForm.advanceAmount}
                      onChange={(e) =>
                        setBookingForm({
                          ...bookingForm,
                          advanceAmount: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Method</Label>
                    <div className="flex gap-2">
                      {["CASH", "CARD", "UPI"].map((method) => (
                        <Button
                          key={method}
                          type="button"
                          variant={
                            bookingForm.paymentMethod === method
                              ? "default"
                              : "outline"
                          }
                          className="flex-1"
                          onClick={() =>
                            setBookingForm({
                              ...bookingForm,
                              paymentMethod: method,
                            })
                          }
                        >
                          {method}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <DialogFooter className="mt-6 border-t pt-4 flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setBookingDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={() =>
                  handleCreateBooking(isLaterCheckIn ? "CONFIRMED" : "ACTIVE")
                }
                disabled={
                  submittingBooking ||
                  !!(
                    bookingForm.customPrice &&
                    parseFloat(bookingForm.customPrice) !==
                      getSelectedRoomPricing(roomSelections[0]?.roomTypeId) &&
                    !bookingForm.authorizedBy
                  )
                }
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium min-w-[100px]"
              >
                {submittingBooking ? "Saving..." : "Confirm"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Pricing Dialog */}
        <Dialog open={pricingDialogOpen} onOpenChange={setPricingDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Room Pricing</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Room Type</Label>
                <Select
                  value={pricingForm.roomTypeId}
                  onValueChange={(value) =>
                    setPricingForm({ ...pricingForm, roomTypeId: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select room type" />
                  </SelectTrigger>
                  <SelectContent>
                    {roomTypes.map((type) => (
                      <SelectItem key={type.id} value={type.id.toString()}>
                        {type.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Base Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.basePrice}
                    onChange={(e) =>
                      setPricingForm({
                        ...pricingForm,
                        basePrice: e.target.value,
                      })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setPricingDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleCreatePricing}>Create Pricing</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Pricing Dialog */}
        <Dialog
          open={editPricingDialogOpen}
          onOpenChange={setEditPricingDialogOpen}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Room Pricing</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Base Price</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={pricingForm.basePrice}
                    onChange={(e) =>
                      setPricingForm({
                        ...pricingForm,
                        basePrice: e.target.value,
                      })
                    }
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditPricingDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button onClick={handleUpdatePricing}>Update Pricing</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Booking Dialog */}
        <Dialog
          open={viewBookingDialogOpen}
          onOpenChange={setViewBookingDialogOpen}
        >
          <DialogContent className="sm:max-w-3xl max-w-[95vw] w-full max-h-[90vh] overflow-y-auto overflow-x-hidden">
            <DialogHeader className="flex flex-row items-center justify-between pb-2 border-b">
              <DialogTitle className="text-xl font-bold">
                Booking Details
              </DialogTitle>
              {isAuthenticated && (
                <Button
                  variant="outline"
                  size="sm"
                  className="border-indigo-200 text-indigo-700 hover:bg-indigo-50 font-semibold flex items-center gap-1.5 mr-6"
                  onClick={() => {
                    setEditBookingDialogOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5 text-indigo-600" />
                  Edit Booking Details
                </Button>
              )}
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-6">
                {/* Hero / Quick Status Banner */}
                <div className="flex items-center justify-between p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className="p-3 bg-indigo-600 text-white rounded-lg">
                      <BedDouble className="h-6 w-6" />
                    </div>
                    <div>
                      <h4 className="font-bold text-lg text-indigo-950">
                        Room {selectedBooking.room.roomNumber}
                      </h4>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-semibold text-indigo-650">
                          Booking #:{" "}
                          {formatBookingNumber(
                            selectedBooking.id,
                            selectedBooking.bookingType,
                          )}
                        </span>
                        <p className="text-sm text-indigo-700 font-medium">
                          {selectedBooking.room.type?.name || "Unknown Type"}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <Badge
                      className={`px-3 py-1 font-semibold text-xs rounded-full ${
                        selectedBooking.status === "ACTIVE"
                          ? "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-100"
                          : "bg-gray-100 text-gray-800 border-gray-200 hover:bg-gray-100"
                      }`}
                    >
                      {selectedBooking.status}
                    </Badge>
                    <Badge
                      variant="outline"
                      className="capitalize text-gray-600"
                    >
                      {selectedBooking.bookingType.toLowerCase()}
                    </Badge>
                  </div>
                </div>

                {/* Main Details Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Customer Information Card */}
                  <div className="p-4 border rounded-xl bg-white shadow-sm space-y-3">
                    <div className="flex items-center gap-2 border-b pb-2 text-indigo-900 font-semibold">
                      <User className="h-4 w-4" />
                      <span>Guest Profile</span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Name</span>
                        <span className="font-medium text-gray-900">
                          {selectedBooking.customerName}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Phone</span>
                        <span className="font-medium text-gray-900 flex items-center gap-1">
                          <Phone className="h-3 w-3 text-gray-400" />
                          {selectedBooking.customerPhone}
                        </span>
                      </div>
                      {selectedBooking.customerEmail && (
                        <div className="flex justify-between">
                          <span className="text-gray-500">Email</span>
                          <span className="font-medium text-gray-900">
                            {selectedBooking.customerEmail}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Corporate Information Card (conditional) */}
                  {selectedBooking.bookingType === "CORPORATE" ? (
                    <div className="p-4 border rounded-xl bg-white shadow-sm space-y-3">
                      <div className="flex items-center gap-2 border-b pb-2 text-indigo-900 font-semibold">
                        <Briefcase className="h-4 w-4" />
                        <span>Corporate Details</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Company</span>
                          <span className="font-medium text-gray-900">
                            {selectedBooking.companyName || "N/A"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">GSTIN</span>
                          <span className="font-medium text-gray-900">
                            {selectedBooking.companyGST || "N/A"}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Reg. Number</span>
                          <span className="font-medium text-gray-900">
                            {selectedBooking.companyNumber || "N/A"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    // Default fallback / General Info Card
                    <div className="p-4 border rounded-xl bg-white shadow-sm space-y-3">
                      <div className="flex items-center gap-2 border-b pb-2 text-indigo-900 font-semibold">
                        <Users className="h-4 w-4" />
                        <span>Stay Info</span>
                      </div>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Occupancy</span>
                          <span className="font-medium text-gray-900">
                            {selectedBooking.occupancy} guest
                            {selectedBooking.occupancy > 1 ? "s" : ""}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">GST Status</span>
                          <span className="font-medium text-gray-900">
                            {selectedBooking.isGstApplicable
                              ? `GST Included (${gstPercentage}%)`
                              : "GST Exempt"}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Stay Duration Calendar Card */}
                <div className="p-4 border rounded-xl bg-white shadow-sm space-y-3">
                  <div className="flex items-center gap-2 border-b pb-2 text-indigo-900 font-semibold">
                    <Calendar className="h-4 w-4" />
                    <span>Duration & Schedule</span>
                  </div>
                  <div className="grid grid-cols-2 gap-4 text-sm divide-x">
                    <div className="space-y-1">
                      <span className="text-xs text-gray-400 font-medium uppercase tracking-wider block font-bold">
                        Check-in
                      </span>
                      <span className="font-semibold text-gray-905">
                        {formatDateTime(selectedBooking.checkInTime)}
                      </span>
                    </div>
                    <div className="pl-4 space-y-1">
                      <span className="text-xs text-gray-400 font-medium uppercase tracking-wider block font-bold">
                        Check-out
                      </span>
                      <span className="font-semibold text-gray-905">
                        {selectedBooking.status === "ACTIVE"
                          ? `${formatDateTime(new Date().toISOString())} (Current Time)`
                          : selectedBooking.checkOutTime
                            ? formatDateTime(selectedBooking.checkOutTime)
                            : "Not Checked Out"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Services & Extras Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 border rounded-xl bg-white shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <div className="flex items-center gap-2 text-indigo-900 font-semibold">
                        <BedDouble className="h-4 w-4" />
                        <span>Extra Bedding</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50 font-semibold"
                        onClick={() => setIsEditingBedding(!isEditingBedding)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        {isEditingBedding ? "Cancel" : "Edit Bedding"}
                      </Button>
                    </div>
                    {isEditingBedding ? (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-gray-700">
                            Requires Extra Bedding?
                          </span>
                          <input
                            type="checkbox"
                            checked={selectedBooking.hasExtraBedding || false}
                            onChange={(e) =>
                              setSelectedBooking({
                                ...selectedBooking,
                                hasExtraBedding: e.target.checked,
                                extraBeddingCount: e.target.checked
                                  ? selectedBooking.extraBeddingCount || 1
                                  : 0,
                              })
                            }
                            className="h-4 w-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
                          />
                        </div>
                        {selectedBooking.hasExtraBedding && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-gray-700">
                              Number of Extra Beds
                            </span>
                            <Input
                              type="number"
                              min="1"
                              value={selectedBooking.extraBeddingCount || 1}
                              onChange={(e) =>
                                setSelectedBooking({
                                  ...selectedBooking,
                                  extraBeddingCount:
                                    parseInt(e.target.value) || 1,
                                })
                              }
                              className="w-24 h-8 text-xs"
                            />
                          </div>
                        )}
                        <Button
                          size="sm"
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-8 text-xs font-semibold"
                          onClick={async () => {
                            try {
                              const updated = await roomsApi.updateRoomBooking(
                                selectedBooking.id,
                                {
                                  hasExtraBedding:
                                    selectedBooking.hasExtraBedding,
                                  extraBeddingCount:
                                    selectedBooking.hasExtraBedding
                                      ? selectedBooking.extraBeddingCount || 1
                                      : 0,
                                  roomId:
                                    selectedBooking.roomId ||
                                    selectedBooking.room?.id,
                                },
                              );
                              setSelectedBooking(updated);
                              toast.success(
                                "Extra bedding updated successfully!",
                              );
                              setIsEditingBedding(false);
                              fetchData();
                            } catch (err) {
                              toast.error("Failed to update extra bedding");
                            }
                          }}
                        >
                          Save Bedding Changes
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-650">
                          Requested Bedding
                        </span>
                        {selectedBooking.hasExtraBedding ? (
                          <Badge className="bg-amber-100 text-amber-855 border-amber-200 hover:bg-amber-100">
                            {selectedBooking.extraBeddingCount ?? 0} Extra Bed
                            {(selectedBooking.extraBeddingCount ?? 0) > 1
                              ? "s"
                              : ""}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            None
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="p-4 border rounded-xl bg-white shadow-sm space-y-3">
                    <div className="flex items-center justify-between border-b pb-2">
                      <div className="flex items-center gap-2 text-indigo-900 font-semibold">
                        <Coffee className="h-4 w-4" />
                        <span>Meals Plan</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 px-2 text-xs text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50 font-semibold"
                        onClick={() => setIsEditingMeals(!isEditingMeals)}
                      >
                        <Pencil className="h-3 w-3 mr-1" />
                        {isEditingMeals ? "Cancel" : "Edit Meals"}
                      </Button>
                    </div>
                    {isEditingMeals ? (
                      <div className="space-y-3 pt-1">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-semibold text-gray-700">
                            Include Meals Plan?
                          </span>
                          <input
                            type="checkbox"
                            checked={selectedBooking.mealsIncluded || false}
                            onChange={(e) =>
                              setSelectedBooking({
                                ...selectedBooking,
                                mealsIncluded: e.target.checked,
                                includedMeals: e.target.checked
                                  ? selectedBooking.includedMeals?.length
                                    ? selectedBooking.includedMeals
                                    : ["BREAKFAST"]
                                  : [],
                              })
                            }
                            className="h-4 w-4 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500 cursor-pointer"
                          />
                        </div>
                        {selectedBooking.mealsIncluded && (
                          <div className="space-y-1.5 bg-gray-50 p-2.5 rounded-lg border border-gray-200 text-xs">
                            <Label className="text-xs font-semibold text-gray-700 block mb-1">
                              Select Meals Included
                            </Label>
                            {["BREAKFAST", "LUNCH", "DINNER"].map((meal) => {
                              const isChecked =
                                selectedBooking.includedMeals?.includes(meal) ||
                                false;
                              return (
                                <label
                                  key={meal}
                                  className="flex items-center gap-2 cursor-pointer py-0.5"
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onChange={(ev) => {
                                      const current =
                                        selectedBooking.includedMeals || [];
                                      const next = ev.target.checked
                                        ? [...current, meal]
                                        : current.filter((m) => m !== meal);
                                      setSelectedBooking({
                                        ...selectedBooking,
                                        includedMeals: next,
                                      });
                                    }}
                                    className="h-3.5 w-3.5 text-indigo-600 rounded border-gray-300"
                                  />
                                  <span className="capitalize font-medium text-gray-800">
                                    {meal.toLowerCase()}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                        <Button
                          size="sm"
                          className="w-full bg-indigo-600 hover:bg-indigo-700 text-white h-8 text-xs font-semibold"
                          onClick={async () => {
                            try {
                              const updated = await roomsApi.updateRoomBooking(
                                selectedBooking.id,
                                {
                                  mealsIncluded: selectedBooking.mealsIncluded,
                                  includedMeals: selectedBooking.mealsIncluded
                                    ? selectedBooking.includedMeals || []
                                    : [],
                                  roomId:
                                    selectedBooking.roomId ||
                                    selectedBooking.room?.id,
                                },
                              );
                              setSelectedBooking(updated);
                              toast.success("Meal plan updated successfully!");
                              setIsEditingMeals(false);
                              fetchData();
                            } catch (err) {
                              toast.error("Failed to update meal plan");
                            }
                          }}
                        >
                          Save Meal Plan Changes
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-650">
                          Included Meals
                        </span>
                        {selectedBooking.mealsIncluded ? (
                          <Badge className="bg-emerald-100 text-emerald-850 border-emerald-200 hover:bg-emerald-100 uppercase tracking-wide text-[10px]">
                            {selectedBooking.includedMeals?.join(", ") || "Yes"}
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            None
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Guests List (if any) */}
                {selectedBooking.guestDetails &&
                  Array.isArray(selectedBooking.guestDetails) &&
                  selectedBooking.guestDetails.length > 0 && (
                    <div className="p-4 border rounded-xl bg-white shadow-sm space-y-3">
                      <div className="flex items-center gap-2 border-b pb-2 text-indigo-900 font-semibold">
                        <Users className="h-4 w-4" />
                        <span>Additional Companions</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedBooking.guestDetails.map(
                          (guest: any, idx: number) => (
                            <div
                              key={idx}
                              className="flex items-center justify-between p-2.5 bg-gray-50 rounded-lg border text-sm"
                            >
                              <span className="font-medium text-gray-800">
                                {guest.name || `Guest ${idx + 1}`}
                              </span>
                              <span className="text-xs text-muted-foreground">
                                {guest.phone || "No phone"}
                              </span>
                            </div>
                          ),
                        )}
                      </div>
                    </div>
                  )}

                {/* Pricing / Payment Box */}
                <div className="p-5 bg-gradient-to-r from-indigo-950 to-indigo-900 text-white rounded-xl shadow-md space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-indigo-200">
                      Advance Deposit Paid
                    </span>
                    <span className="text-sm font-semibold">
                      {Number(selectedBooking.advanceAmount) > 0
                        ? `${formatPrice(selectedBooking.advanceAmount)} [${selectedBooking.paymentMethod || "CASH"}]`
                        : "₹0.00"}
                    </span>
                  </div>
                  <div className="border-t border-indigo-800/60 pt-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-base text-indigo-100 font-semibold">
                        Grand Total Stay Charge
                      </span>
                      {isAuthenticated && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEditFinalBill(selectedBooking)}
                          className="text-xs text-indigo-200 hover:text-white hover:bg-indigo-800/80 h-7 px-2 font-medium border border-indigo-700/60 flex items-center gap-1 transition-colors"
                          title="Edit final bill amount (Admin)"
                        >
                          <Pencil className="h-3 w-3 text-indigo-300" />
                          Edit Bill
                        </Button>
                      )}
                    </div>
                    <span className="text-2xl font-extrabold text-white">
                      {formatPrice(selectedBooking.totalAmount)}
                    </span>
                  </div>
                </div>

                {/* Notes */}
                {selectedBooking.notes && (
                  <div className="p-4 bg-amber-50/60 border border-amber-100 rounded-xl space-y-1">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                      Booking Notes / Logs
                    </Label>
                    <p className="text-sm text-amber-900 whitespace-pre-line leading-relaxed">
                      {selectedBooking.notes}
                    </p>
                  </div>
                )}
              </div>
            )}
            <DialogFooter className="flex flex-wrap items-center justify-between gap-2 w-full">
              <div className="flex flex-wrap items-center gap-2">
                {selectedBooking?.status === "ACTIVE" && isAuthenticated && (
                  <Button
                    className="bg-indigo-600 hover:bg-indigo-750 text-white flex items-center gap-1.5"
                    onClick={() => {
                      setViewBookingDialogOpen(false);
                      openCheckoutConfirm(selectedBooking);
                    }}
                  >
                    <CheckCircle className="h-4 w-4" />
                    Checkout Room
                  </Button>
                )}
                {(selectedBooking?.status === "ACTIVE" ||
                  selectedBooking?.status === "CONFIRMED" ||
                  selectedBooking?.status === "RESERVED") && (
                  <Button
                    variant="outline"
                    className="border-indigo-600 text-indigo-600 hover:bg-indigo-50 flex items-center gap-1.5 font-medium"
                    onClick={() => {
                      setTargetRoomId(
                        selectedBooking?.room?.id?.toString() ||
                          selectedBooking?.roomId?.toString() ||
                          "",
                      );
                      setChangeRoomDialogOpen(true);
                    }}
                  >
                    <RefreshCw className="h-4 w-4 text-indigo-600" />
                    Change Room
                  </Button>
                )}
                {selectedBooking?.status === "ACTIVE" && isAuthenticated && (
                  <Button
                    variant="outline"
                    className="border-amber-400 text-amber-900 hover:bg-amber-50 flex items-center gap-1.5 font-medium"
                    onClick={() => {
                      handleOpenExtendStay(selectedBooking);
                    }}
                  >
                    <Clock className="h-4 w-4 text-amber-600" />
                    Extend Stay
                  </Button>
                )}
                {isAuthenticated && (
                  <Button
                    variant="outline"
                    className="border-indigo-300 text-indigo-900 hover:bg-indigo-50 flex items-center gap-1.5 font-medium"
                    onClick={() => {
                      setEditBookingDialogOpen(true);
                    }}
                  >
                    <Pencil className="h-4 w-4 text-indigo-600" />
                    Edit Booking Details
                  </Button>
                )}
                {isAuthenticated && selectedBooking && (
                  <Button
                    variant="outline"
                    className="border-amber-300 text-amber-900 hover:bg-amber-50 flex items-center gap-1.5 font-medium"
                    onClick={() => {
                      openEditFinalBill(selectedBooking);
                    }}
                  >
                    <Receipt className="h-4 w-4 text-amber-600" />
                    Edit Final Bill
                  </Button>
                )}
              </div>
              <Button
                variant="outline"
                onClick={() => setViewBookingDialogOpen(false)}
              >
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Final Bill Dialog (Admin Override) */}
        <Dialog open={editFinalBillOpen} onOpenChange={setEditFinalBillOpen}>
          <DialogContent className="sm:max-w-xl max-w-[92vw] w-full">
            <DialogHeader>
              <DialogTitle className="text-lg font-bold flex items-center gap-2 text-indigo-900">
                <Receipt className="h-5 w-5 text-indigo-600" />
                Edit Final Bill (Admin Override)
              </DialogTitle>
              <DialogDescription className="text-xs">
                Modify the total stay charge or advance deposit for this
                booking.
              </DialogDescription>
            </DialogHeader>

            {editingBillBooking && (
              <div className="space-y-4 py-2">
                <div className="p-3 bg-indigo-50/70 border border-indigo-100 rounded-lg text-xs space-y-1">
                  <p className="font-bold text-indigo-950">
                    Room {editingBillBooking.room?.roomNumber} • Booking #:{" "}
                    {formatBookingNumber(
                      editingBillBooking.id,
                      editingBillBooking.bookingType,
                    )}
                  </p>
                  <p className="text-gray-600">
                    Guest:{" "}
                    <span className="font-semibold text-gray-800">
                      {editingBillBooking.customerName}
                    </span>{" "}
                    ({editingBillBooking.customerPhone})
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Grand Total Stay Charge (₹)
                  </Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={finalBillForm.totalAmount}
                    onChange={(e) =>
                      setFinalBillForm({
                        ...finalBillForm,
                        totalAmount: e.target.value,
                      })
                    }
                    placeholder="Enter total bill amount"
                    className="font-bold text-base text-indigo-900"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    Adjusting this updates the grand total charge for the room
                    stay.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Advance Deposit Paid (₹)
                  </Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={finalBillForm.advanceAmount}
                    onChange={(e) =>
                      setFinalBillForm({
                        ...finalBillForm,
                        advanceAmount: e.target.value,
                      })
                    }
                    placeholder="Enter advance deposit"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs font-semibold">
                    Reason for Bill Adjustment (Notes)
                  </Label>
                  <Textarea
                    value={finalBillForm.notes}
                    onChange={(e) =>
                      setFinalBillForm({
                        ...finalBillForm,
                        notes: e.target.value,
                      })
                    }
                    placeholder="e.g. Special Admin Discount / Extra Bedding waived"
                    className="text-xs"
                    rows={2}
                  />
                </div>
              </div>
            )}

            <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditFinalBillOpen(false)}
                disabled={submittingFinalBill}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleSendBillApproval}
                  disabled={submittingFinalBill}
                  className="border-amber-400 text-amber-900 hover:bg-amber-50 font-bold flex items-center justify-center gap-1.5 flex-1 sm:flex-none"
                >
                  <Clock className="h-4 w-4 text-amber-600" />
                  Send for Admin Approval
                </Button>
                {isAuthenticated && (
                  <Button
                    type="button"
                    onClick={handleSaveFinalBill}
                    disabled={submittingFinalBill}
                    className="bg-indigo-600 hover:bg-indigo-700 font-bold flex items-center justify-center gap-1.5 flex-1 sm:flex-none"
                  >
                    {submittingFinalBill ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4" />
                        Save & Update Directly
                      </>
                    )}
                  </Button>
                )}
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Change Room Dialog */}
        <Dialog
          open={changeRoomDialogOpen}
          onOpenChange={setChangeRoomDialogOpen}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-indigo-900">
                <RefreshCw className="h-5 w-5 text-indigo-600" />
                Change / Shift Room
              </DialogTitle>
              <DialogDescription>
                Shift guest {selectedBooking?.customerName} from Room{" "}
                {selectedBooking?.room?.roomNumber} to another available room
                before checkout.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-2">
              <div className="space-y-2">
                <Label className="font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Current Room
                </Label>
                <div className="p-3 bg-gray-100/80 rounded-xl text-sm font-semibold text-gray-800 flex items-center gap-2 border">
                  <BedDouble className="h-4 w-4 text-gray-500" />
                  Room {selectedBooking?.room?.roomNumber} (
                  {selectedBooking?.room?.type?.name || "Standard"})
                </div>
              </div>
              <div className="space-y-2">
                <Label className="font-semibold text-xs uppercase tracking-wider text-indigo-900">
                  Select New Room
                </Label>
                <Select value={targetRoomId} onValueChange={setTargetRoomId}>
                  <SelectTrigger className="w-full h-10">
                    <SelectValue placeholder="Choose an available room..." />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.filter(
                      (r) =>
                        r.id !==
                          (selectedBooking?.room?.id ||
                            selectedBooking?.roomId) &&
                        r.status === "AVAILABLE",
                    ).length === 0 ? (
                      <SelectItem value="none" disabled>
                        No other available rooms
                      </SelectItem>
                    ) : (
                      rooms
                        .filter(
                          (r) =>
                            r.id !==
                              (selectedBooking?.room?.id ||
                                selectedBooking?.roomId) &&
                            r.status === "AVAILABLE",
                        )
                        .map((r) => (
                          <SelectItem key={r.id} value={r.id.toString()}>
                            Room {r.roomNumber} ({r.type?.name || "Standard"})
                          </SelectItem>
                        ))
                    )}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button
                variant="outline"
                onClick={() => setChangeRoomDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                disabled={
                  !targetRoomId ||
                  targetRoomId === "none" ||
                  submittingRoomChange
                }
                onClick={handleConfirmRoomChange}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium min-w-[120px]"
              >
                {submittingRoomChange
                  ? "Transferring..."
                  : "Confirm Room Transfer"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Extend Stay Dialog */}
        <Dialog
          open={extendStayDialogOpen}
          onOpenChange={setExtendStayDialogOpen}
        >
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2 text-indigo-950">
                <Clock className="h-5 w-5 text-indigo-600" />
                Extend Guest Stay
              </DialogTitle>
              <DialogDescription className="text-xs">
                Extend stay duration for Room{" "}
                {extendBooking?.room?.roomNumber || "N/A"} (
                {extendBooking?.customerName})
              </DialogDescription>
            </DialogHeader>

            {extendBooking && (
              <div className="space-y-4 py-2">
                {/* Summary Info */}
                <div className="bg-indigo-50/60 border border-indigo-100 p-3 rounded-lg text-xs space-y-1.5">
                  <div className="flex justify-between font-semibold text-indigo-950">
                    <span>Guest: {extendBooking.customerName}</span>
                    <span>
                      Room {extendBooking.room?.roomNumber || "N/A"} (
                      {extendBooking.room?.type?.name || "Standard"})
                    </span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>
                      Check-in: {formatDateTime(extendBooking.checkInTime)}
                    </span>
                    <span>
                      Check-out:{" "}
                      {formatDateTime(extendBooking.checkOutTime || new Date())}
                    </span>
                  </div>
                  <div className="flex justify-between text-indigo-700 font-medium pt-1 border-t border-indigo-100/70">
                    <span>
                      Stay Charge: {formatPrice(extendBooking.totalAmount)}
                    </span>
                    <span>
                      Nightly Rate:{" "}
                      {formatPrice(
                        extendBooking.room?.type?.id
                          ? getSelectedRoomPricing(
                              extendBooking.room.type.id.toString(),
                            ) || 0
                          : extendBooking.room?.type?.basePrice || 0,
                      )}
                      /night
                    </span>
                  </div>
                </div>

                {/* Extension Options Selection */}
                <div className="space-y-3">
                  <Label className="text-xs font-semibold text-gray-700 uppercase tracking-wider block">
                    Choose Extension Type
                  </Label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Option 1: Late Checkout */}
                    <div
                      onClick={() => setExtendType("LATE_CHECKOUT")}
                      className={`cursor-pointer border-2 rounded-xl p-3 transition-all flex flex-col justify-between space-y-2 ${
                        extendType === "LATE_CHECKOUT"
                          ? "border-indigo-600 bg-indigo-50/50 shadow-sm"
                          : "border-gray-200 hover:border-indigo-300 bg-white"
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="font-bold text-indigo-950 flex items-center gap-1.5 text-xs">
                          <Clock className="h-4 w-4 text-indigo-600" />
                          Late Checkout
                        </div>
                        <Badge className="bg-emerald-100 text-emerald-800 border-emerald-200 text-[10px] font-semibold">
                          NO CHARGE
                        </Badge>
                      </div>
                      <p className="text-[11px] text-gray-600">
                        Extend checkout by hours today. No extra cost added.
                      </p>
                    </div>

                    {/* Option 2: Next Day (+Nights) */}
                    <div
                      onClick={() => setExtendType("NEXT_DAY")}
                      className={`cursor-pointer border-2 rounded-xl p-3 transition-all flex flex-col justify-between space-y-2 ${
                        extendType === "NEXT_DAY"
                          ? "border-indigo-600 bg-indigo-50/50 shadow-sm"
                          : "border-gray-200 hover:border-indigo-300 bg-white"
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="font-bold text-indigo-950 flex items-center gap-1.5 text-xs">
                          <Calendar className="h-4 w-4 text-indigo-600" />
                          Next Day
                        </div>
                        <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[10px] font-semibold">
                          CHARGED
                        </Badge>
                      </div>
                      <p className="text-[11px] text-gray-600">
                        Extend stay by additional night(s). Nightly rate added.
                      </p>
                    </div>
                  </div>

                  {/* Option Configuration Details */}
                  {extendType === "LATE_CHECKOUT" ? (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
                      <Label className="text-xs font-semibold text-gray-800">
                        Select Extended Checkout Time Today
                      </Label>
                      <div className="flex items-center gap-2">
                        <Input
                          type="time"
                          value={lateCheckoutTime}
                          onChange={(e) => setLateCheckoutTime(e.target.value)}
                          className="w-40 h-9 text-sm"
                        />
                        <span className="text-xs text-gray-500">
                          (Standard is 12:00 PM)
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 space-y-2">
                      <Label className="text-xs font-semibold text-gray-800">
                        Number of Additional Nights
                      </Label>
                      <div className="flex items-center gap-3">
                        <Select
                          value={additionalNights.toString()}
                          onValueChange={(val) =>
                            setAdditionalNights(parseInt(val))
                          }
                        >
                          <SelectTrigger className="w-36 h-9 text-sm">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="1">+1 Night</SelectItem>
                            <SelectItem value="2">+2 Nights</SelectItem>
                            <SelectItem value="3">+3 Nights</SelectItem>
                            <SelectItem value="4">+4 Nights</SelectItem>
                            <SelectItem value="5">+5 Nights</SelectItem>
                          </SelectContent>
                        </Select>
                        <div className="text-xs font-semibold text-emerald-700">
                          Additional Charge: +
                          {formatPrice(
                            (extendBooking.room?.type?.id
                              ? getSelectedRoomPricing(
                                  extendBooking.room.type.id.toString(),
                                ) || 0
                              : extendBooking.room?.type?.basePrice || 0) *
                              additionalNights,
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Price Summary Preview */}
                  <div className="p-3 bg-indigo-950 text-white rounded-lg flex justify-between items-center text-sm font-semibold">
                    <span>Updated Stay Total:</span>
                    <span className="text-base font-bold text-emerald-400">
                      {formatPrice(
                        Number(extendBooking.totalAmount || 0) +
                          (extendType === "NEXT_DAY"
                            ? (extendBooking.room?.type?.id
                                ? getSelectedRoomPricing(
                                    extendBooking.room.type.id.toString(),
                                  ) || 0
                                : extendBooking.room?.type?.basePrice || 0) *
                              additionalNights
                            : 0),
                      )}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="flex justify-end gap-2 mt-2">
              <Button
                variant="outline"
                onClick={() => setExtendStayDialogOpen(false)}
                disabled={submittingExtension}
              >
                Cancel
              </Button>
              <Button
                onClick={handleConfirmExtendStay}
                disabled={submittingExtension}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold"
              >
                {submittingExtension ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Updating...
                  </>
                ) : (
                  "Confirm Extension"
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Booking Dialog */}
        <Dialog
          open={editBookingDialogOpen}
          onOpenChange={setEditBookingDialogOpen}
        >
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Booking</DialogTitle>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Customer Name</Label>
                    <Input
                      value={selectedBooking.customerName}
                      onChange={(e) =>
                        setSelectedBooking({
                          ...selectedBooking,
                          customerName: e.target.value,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <PhoneInputWithCountry
                      value={selectedBooking.customerPhone}
                      onChange={(val) =>
                        setSelectedBooking({
                          ...selectedBooking,
                          customerPhone: val,
                        })
                      }
                    />
                  </div>
                </div>

                {selectedBooking.customerEmail !== undefined && (
                  <div className="space-y-2">
                    <Label>Customer Email (Optional)</Label>
                    <Input
                      value={selectedBooking.customerEmail || ""}
                      onChange={(e) =>
                        setSelectedBooking({
                          ...selectedBooking,
                          customerEmail: e.target.value,
                        })
                      }
                      placeholder="Email address"
                    />
                  </div>
                )}

                {selectedBooking.bookingType === "CORPORATE" && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3 bg-indigo-50/40 rounded-xl border border-indigo-100">
                    <div className="space-y-1">
                      <Label className="text-xs">Company Name</Label>
                      <Input
                        value={selectedBooking.companyName || ""}
                        onChange={(e) =>
                          setSelectedBooking({
                            ...selectedBooking,
                            companyName: e.target.value,
                          })
                        }
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Company GSTIN</Label>
                      <Input
                        value={selectedBooking.companyGST || ""}
                        onChange={(e) =>
                          setSelectedBooking({
                            ...selectedBooking,
                            companyGST: e.target.value,
                          })
                        }
                        className="h-9 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">Reg. Number</Label>
                      <Input
                        value={selectedBooking.companyNumber || ""}
                        onChange={(e) =>
                          setSelectedBooking({
                            ...selectedBooking,
                            companyNumber: e.target.value,
                          })
                        }
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Occupancy</Label>
                    <Input
                      type="number"
                      min="1"
                      value={selectedBooking.occupancy}
                      onChange={(e) => {
                        const newOcc = parseInt(e.target.value) || 1;
                        const extraBeds = newOcc > 2 ? newOcc - 2 : 0;
                        setSelectedBooking({
                          ...selectedBooking,
                          occupancy: newOcc,
                          hasExtraBedding:
                            extraBeds > 0
                              ? true
                              : selectedBooking.hasExtraBedding,
                          extraBeddingCount:
                            extraBeds > 0
                              ? extraBeds
                              : newOcc <= 2
                                ? 0
                                : selectedBooking.extraBeddingCount,
                        });
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Total Amount (₹)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={selectedBooking.totalAmount}
                      onChange={(e) =>
                        setSelectedBooking({
                          ...selectedBooking,
                          totalAmount: parseFloat(e.target.value) || 0,
                        })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Assigned Room</Label>
                    <Select
                      value={(
                        selectedBooking.roomId ||
                        selectedBooking.room?.id ||
                        ""
                      ).toString()}
                      onValueChange={(val) => {
                        setSelectedBooking({
                          ...selectedBooking,
                          roomId: parseInt(val),
                        });
                      }}
                    >
                      <SelectTrigger className="h-10">
                        <SelectValue placeholder="Select room" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem
                          value={(
                            selectedBooking.room?.id ||
                            selectedBooking.roomId ||
                            ""
                          ).toString()}
                        >
                          <div className="flex items-center justify-between w-full gap-2">
                            <span>
                              Room {selectedBooking.room?.roomNumber} (Current)
                            </span>
                            {getSelectedRoomPricing(
                              selectedBooking.room?.typeId ||
                                selectedBooking.room?.type?.id,
                            ) > 0 && (
                              <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 ml-2">
                                ₹
                                {getSelectedRoomPricing(
                                  selectedBooking.room?.typeId ||
                                    selectedBooking.room?.type?.id,
                                ).toLocaleString("en-IN")}
                                /night
                              </span>
                            )}
                          </div>
                        </SelectItem>
                        {rooms
                          .filter(
                            (r) =>
                              r.id !==
                                (selectedBooking.room?.id ||
                                  selectedBooking.roomId) &&
                              r.status === "AVAILABLE",
                          )
                          .map((r) => {
                            const roomPrice = getSelectedRoomPricing(
                              r.typeId || r.type?.id,
                            );
                            return (
                              <SelectItem key={r.id} value={r.id.toString()}>
                                <div className="flex items-center justify-between w-full gap-2">
                                  <span>
                                    Room {r.roomNumber} (
                                    {r.type?.name || "Standard"})
                                  </span>
                                  {roomPrice > 0 && (
                                    <span className="text-xs font-semibold text-indigo-600 bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-100 ml-2">
                                      ₹{roomPrice.toLocaleString("en-IN")}/night
                                    </span>
                                  )}
                                </div>
                              </SelectItem>
                            );
                          })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Extra Bedding & Meal Plan in Edit Booking Dialog */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-3">
                  <div className="space-y-2 p-3 bg-indigo-50/40 rounded-xl border border-indigo-100">
                    <div className="flex items-center justify-between">
                      <Label className="font-bold text-xs text-indigo-950 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer">
                        <BedDouble className="h-4 w-4 text-indigo-600" />
                        Extra Bedding
                      </Label>
                      <input
                        type="checkbox"
                        checked={selectedBooking.hasExtraBedding || false}
                        onChange={(e) =>
                          setSelectedBooking({
                            ...selectedBooking,
                            hasExtraBedding: e.target.checked,
                            extraBeddingCount: e.target.checked
                              ? selectedBooking.extraBeddingCount || 1
                              : 0,
                          })
                        }
                        className="h-4 w-4 text-indigo-600 rounded border-gray-300 cursor-pointer"
                      />
                    </div>
                    {selectedBooking.hasExtraBedding && (
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-gray-700 font-medium">
                          Extra Bed Count
                        </span>
                        <Input
                          type="number"
                          min="1"
                          value={selectedBooking.extraBeddingCount || 1}
                          onChange={(e) =>
                            setSelectedBooking({
                              ...selectedBooking,
                              extraBeddingCount: parseInt(e.target.value) || 1,
                            })
                          }
                          className="w-24 h-8 text-xs"
                        />
                      </div>
                    )}
                  </div>

                  <div className="space-y-2 p-3 bg-indigo-50/40 rounded-xl border border-indigo-100">
                    <div className="flex items-center justify-between">
                      <Label className="font-bold text-xs text-indigo-950 uppercase tracking-wider flex items-center gap-1.5 cursor-pointer">
                        <Coffee className="h-4 w-4 text-indigo-600" />
                        Meal Plan
                      </Label>
                      <input
                        type="checkbox"
                        checked={selectedBooking.mealsIncluded || false}
                        onChange={(e) =>
                          setSelectedBooking({
                            ...selectedBooking,
                            mealsIncluded: e.target.checked,
                            includedMeals: e.target.checked
                              ? selectedBooking.includedMeals?.length
                                ? selectedBooking.includedMeals
                                : ["BREAKFAST"]
                              : [],
                          })
                        }
                        className="h-4 w-4 text-indigo-600 rounded border-gray-300 cursor-pointer"
                      />
                    </div>
                    {selectedBooking.mealsIncluded && (
                      <div className="flex items-center gap-3 pt-1 text-xs">
                        {["BREAKFAST", "LUNCH", "DINNER"].map((meal) => (
                          <label
                            key={meal}
                            className="flex items-center gap-1 cursor-pointer font-medium text-gray-800"
                          >
                            <input
                              type="checkbox"
                              checked={
                                selectedBooking.includedMeals?.includes(meal) ||
                                false
                              }
                              onChange={(e) => {
                                const current =
                                  selectedBooking.includedMeals || [];
                                const next = e.target.checked
                                  ? [...current, meal]
                                  : current.filter((m) => m !== meal);
                                setSelectedBooking({
                                  ...selectedBooking,
                                  includedMeals: next,
                                });
                              }}
                              className="h-3.5 w-3.5 text-indigo-600 rounded"
                            />
                            <span className="capitalize">
                              {meal.toLowerCase()}
                            </span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Additional Companions Editing */}
                {selectedBooking.occupancy > 1 && (
                  <div className="space-y-3 p-3 bg-indigo-50/30 rounded-xl border border-indigo-100 text-xs">
                    <Label className="font-bold text-xs text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-indigo-600" />
                      Companion Details ({selectedBooking.occupancy - 1} Guest
                      {selectedBooking.occupancy > 2 ? "s" : ""})
                    </Label>
                    <div className="space-y-2">
                      {Array.from({
                        length: selectedBooking.occupancy - 1,
                      }).map((_, idx) => {
                        const currentGuests = Array.isArray(
                          selectedBooking.guestDetails,
                        )
                          ? [...selectedBooking.guestDetails]
                          : [];
                        const guest = currentGuests[idx] || {
                          name: "",
                          phone: "",
                        };
                        return (
                          <div
                            key={idx}
                            className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-2 bg-white rounded-lg border"
                          >
                            <Input
                              placeholder={`Guest ${idx + 2} Name`}
                              value={guest.name || ""}
                              onChange={(e) => {
                                currentGuests[idx] = {
                                  ...guest,
                                  name: e.target.value,
                                };
                                setSelectedBooking({
                                  ...selectedBooking,
                                  guestDetails: currentGuests,
                                });
                              }}
                              className="h-8 text-xs"
                            />
                            <PhoneInputWithCountry
                              placeholder={`Guest ${idx + 2} Phone`}
                              value={guest.phone || ""}
                              onChange={(val) => {
                                currentGuests[idx] = { ...guest, phone: val };
                                setSelectedBooking({
                                  ...selectedBooking,
                                  guestDetails: currentGuests,
                                });
                              }}
                              className="h-8 text-xs"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea
                    value={selectedBooking.notes || ""}
                    onChange={(e) =>
                      setSelectedBooking({
                        ...selectedBooking,
                        notes: e.target.value,
                      })
                    }
                    placeholder="Any special requirements or notes"
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setEditBookingDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={async () => {
                  if (selectedBooking) {
                    const updated = await roomsApi.updateRoomBooking(
                      selectedBooking.id,
                      {
                        customerName: selectedBooking.customerName,
                        customerPhone: selectedBooking.customerPhone,
                        customerEmail: selectedBooking.customerEmail,
                        companyName: selectedBooking.companyName,
                        companyGST: selectedBooking.companyGST,
                        companyNumber: selectedBooking.companyNumber,
                        occupancy: selectedBooking.occupancy,
                        totalAmount: selectedBooking.totalAmount,
                        notes: selectedBooking.notes,
                        roomId:
                          selectedBooking.roomId || selectedBooking.room?.id,
                        hasExtraBedding: selectedBooking.hasExtraBedding,
                        extraBeddingCount: selectedBooking.hasExtraBedding
                          ? selectedBooking.extraBeddingCount || 1
                          : 0,
                        mealsIncluded: selectedBooking.mealsIncluded,
                        includedMeals: selectedBooking.mealsIncluded
                          ? selectedBooking.includedMeals || []
                          : [],
                        guestDetails: selectedBooking.guestDetails,
                      },
                    );
                    setSelectedBooking(updated);
                    toast.success("Booking updated successfully!");
                    setEditBookingDialogOpen(false);
                    fetchData();
                  }
                }}
              >
                Update Booking
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Checkout Confirmation & Generated Bill Dialog */}
        <Dialog
          open={checkoutConfirmOpen}
          onOpenChange={setCheckoutConfirmOpen}
        >
          <DialogContent className="max-w-4xl sm:max-w-4xl w-[95vw] max-h-[92vh] overflow-y-auto overflow-x-hidden">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {checkoutStep === 1 ? (
                    <Receipt className="h-5 w-5 text-indigo-600" />
                  ) : (
                    <CreditCard className="h-5 w-5 text-green-600" />
                  )}
                  {checkoutStep === 1
                    ? "Room Checkout & Expenses"
                    : "Checkout Payment Entry & Print"}
                </div>
                <Badge
                  variant="outline"
                  className={`text-xs font-bold px-2.5 py-1 rounded-full ${checkoutStep === 1 ? "text-indigo-700 bg-indigo-50 border-indigo-200" : "text-emerald-700 bg-emerald-50 border-emerald-200"}`}
                >
                  Step {checkoutStep} of 2
                </Badge>
              </DialogTitle>
              <DialogDescription>
                {checkoutStep === 1
                  ? `Review bill breakdown and log any additional room expenses for ${checkoutBooking?.customerName}.`
                  : `Record payment method, notes, and print the final room checkout receipt for ${checkoutBooking?.customerName}.`}
              </DialogDescription>
            </DialogHeader>

            {checkoutBooking && (
              <>
                {checkoutStep === 1 ? (
                  /* Step 1: Bill Breakdown & Additional Expenses */
                  <div className="space-y-4 py-2">
                    <div className="border border-indigo-100 bg-indigo-50/50 rounded-lg p-3 space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="font-semibold text-gray-750">
                          Guest Name:
                        </span>
                        <span className="font-medium text-gray-900">
                          {checkoutBooking.customerName}
                        </span>
                      </div>
                      {checkoutBooking.bookingType === "CORPORATE" && (
                        <>
                          <div className="flex justify-between border-t border-indigo-100/50 pt-1.5 mt-1.5">
                            <span className="font-semibold text-gray-750">
                              Company Name:
                            </span>
                            <span className="font-medium text-gray-900">
                              {checkoutBooking.companyName || "N/A"}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span className="font-semibold text-gray-750">
                              Company GSTIN:
                            </span>
                            <span className="font-medium text-indigo-800 font-semibold">
                              {checkoutBooking.companyGST || "N/A"}
                            </span>
                          </div>
                          {checkoutBooking.companyNumber && (
                            <div className="flex justify-between">
                              <span className="font-semibold text-gray-750">
                                Company Phone:
                              </span>
                              <span className="font-medium text-gray-900">
                                {checkoutBooking.companyNumber}
                              </span>
                            </div>
                          )}
                        </>
                      )}
                      <div className="flex justify-between border-t border-indigo-100/50 pt-1.5">
                        <span className="font-semibold text-gray-755">
                          Room Number:
                        </span>
                        <span className="font-medium text-indigo-700 font-bold">
                          Room {checkoutBooking.room?.roomNumber || "N/A"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="font-semibold text-gray-755">
                          Stay Duration:
                        </span>
                        <span className="font-medium text-gray-950">
                          {new Date(
                            checkoutBooking.checkInTime,
                          ).toLocaleDateString()}{" "}
                          - {new Date().toLocaleDateString()}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-semibold text-sm text-gray-800 border-b pb-1">
                        Bill Breakdown
                      </h4>

                      <div className="space-y-1.5 text-sm">
                        {/* Room charge */}
                        <div className="flex justify-between text-gray-600">
                          <span>Room Base Charge:</span>
                          <span>
                            {formatPrice(
                              calculateInvoiceBill(checkoutBooking).roomBase,
                            )}
                          </span>
                        </div>

                        {/* Extra Bedding charge */}
                        {checkoutBooking.hasExtraBedding && (
                          <div className="flex justify-between text-gray-600">
                            <span>
                              Extra Bedding ({checkoutBooking.extraBeddingCount}
                              x):
                            </span>
                            <span>
                              {formatPrice(
                                calculateInvoiceBill(checkoutBooking)
                                  .extraBedding,
                              )}
                            </span>
                          </div>
                        )}

                        {/* Taxes */}
                        {checkoutBooking.isGstApplicable && (
                          <>
                            {checkoutBooking.bookingType === "CORPORATE" ? (
                              <div className="bg-amber-50/50 border border-amber-150 rounded-lg p-2.5 space-y-1.5 my-2 text-xs text-amber-900">
                                <div className="flex justify-between font-medium">
                                  <span>Room Stay Subtotal (Excl. GST):</span>
                                  <span>
                                    {formatPrice(
                                      calculateInvoiceBill(checkoutBooking)
                                        .roomBase,
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span>
                                    CGST ({(gstPercentage / 2).toFixed(1)}%):
                                  </span>
                                  <span>
                                    {formatPrice(
                                      calculateInvoiceBill(checkoutBooking)
                                        .gst / 2,
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between">
                                  <span>
                                    SGST ({(gstPercentage / 2).toFixed(1)}%):
                                  </span>
                                  <span>
                                    {formatPrice(
                                      calculateInvoiceBill(checkoutBooking)
                                        .gst / 2,
                                    )}
                                  </span>
                                </div>
                                <div className="flex justify-between font-bold border-t border-amber-200/50 pt-1 mt-1">
                                  <span>Total GST ({gstPercentage}%):</span>
                                  <span>
                                    {formatPrice(
                                      calculateInvoiceBill(checkoutBooking).gst,
                                    )}
                                  </span>
                                </div>
                              </div>
                            ) : (
                              <div className="flex justify-between text-amber-700 font-medium">
                                <span>GST ({gstPercentage}% included):</span>
                                <span>
                                  {formatPrice(
                                    calculateInvoiceBill(checkoutBooking).gst,
                                  )}
                                </span>
                              </div>
                            )}
                          </>
                        )}

                        {/* Food orders list if any */}
                        {checkoutBooking.foodOrders &&
                          checkoutBooking.foodOrders.length > 0 && (
                            <div className="space-y-1 border-t border-dashed pt-1.5 mt-1.5">
                              <span className="text-xs font-semibold text-gray-500 block font-bold">
                                Food & Beverages:
                              </span>
                              {checkoutBooking.foodOrders.map((order: any) => (
                                <div
                                  key={order.id}
                                  className="text-xs text-gray-650 pl-2"
                                >
                                  <div className="flex justify-between font-medium">
                                    <span>
                                      Order #{order.id}{" "}
                                      {order.billNumber
                                        ? `(${order.billNumber})`
                                        : ""}
                                      :
                                    </span>
                                    <span>{formatPrice(order.total)}</span>
                                  </div>
                                  <div className="pl-2 text-[11px] text-gray-500">
                                    {order.orderItems.map((item: any) => (
                                      <div
                                        key={item.id}
                                        className="flex justify-between"
                                      >
                                        <span>
                                          {item.quantity}x {item.item?.name}
                                        </span>
                                        <span>
                                          {formatPrice(
                                            Number(item.price) * item.quantity,
                                          )}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                              <div className="flex justify-between text-indigo-700 font-medium text-xs pt-1 border-t border-indigo-50 border-dotted pl-2">
                                <span>Food Subtotal:</span>
                                <span>
                                  {formatPrice(
                                    calculateInvoiceBill(checkoutBooking)
                                      .foodOrdersTotal,
                                  )}
                                </span>
                              </div>
                            </div>
                          )}

                        {/* Food Complimentary Section if any */}
                        {(() => {
                          const bill = calculateInvoiceBill(checkoutBooking);
                          if (
                            bill.complimentaryFoodItems &&
                            bill.complimentaryFoodItems.length > 0
                          ) {
                            return (
                              <div className="border border-emerald-200 bg-emerald-50/60 rounded-xl p-3 space-y-2 text-xs text-emerald-950 mt-2">
                                <div className="flex items-center justify-between border-b border-emerald-200/60 pb-1.5 font-bold">
                                  <span className="flex items-center gap-1.5 text-emerald-800 uppercase tracking-wider">
                                    <Gift className="h-4 w-4 text-emerald-600" />{" "}
                                    Food & Beverage Complimentary Section
                                  </span>
                                  <Badge className="bg-emerald-600 text-white font-bold text-[10px]">
                                    {bill.complimentaryFoodItems.length} Free
                                    Item
                                    {bill.complimentaryFoodItems.length > 1
                                      ? "s"
                                      : ""}
                                  </Badge>
                                </div>
                                <div className="space-y-1.5 pt-1">
                                  {bill.complimentaryFoodItems.map(
                                    (cItem: any, idx: number) => (
                                      <div
                                        key={idx}
                                        className="flex justify-between items-center bg-white/80 p-1.5 rounded border border-emerald-100"
                                      >
                                        <div>
                                          <span className="font-semibold text-gray-900">
                                            {cItem.quantity}x {cItem.name}
                                          </span>
                                          {cItem.guestName && (
                                            <span className="text-[10px] text-emerald-700 block font-medium">
                                              Recipient: {cItem.guestName}
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-right">
                                          <span className="text-emerald-700 font-bold text-[11px] block">
                                            COMPLIMENTARY
                                          </span>
                                          <span className="text-[10px] text-gray-400 line-through">
                                            ₹{cItem.originalPrice.toFixed(2)}
                                          </span>
                                        </div>
                                      </div>
                                    ),
                                  )}
                                  <div className="flex justify-between font-bold border-t border-emerald-200/60 pt-1.5 mt-1 text-emerald-900 text-xs">
                                    <span>Complimentary Food Savings:</span>
                                    <span className="text-emerald-700">
                                      ₹0.00 (Saved ₹
                                      {bill.complimentaryFoodValue.toFixed(2)})
                                    </span>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        })()}

                        {/* Logged Checkout Extra Expenses */}
                        {checkoutExtraExpenses.length > 0 && (
                          <div className="flex justify-between text-indigo-700 font-semibold border-t border-dashed pt-1.5">
                            <span>Added Checkout Extras:</span>
                            <span>
                              +
                              {formatPrice(
                                calculateInvoiceBill(checkoutBooking)
                                  .checkoutExtraTotal,
                              )}
                            </span>
                          </div>
                        )}

                        {/* Total Bill */}
                        <div className="flex justify-between font-bold text-gray-800 border-t pt-1.5 text-base">
                          <span>Total Invoice Amount:</span>
                          <span>
                            {formatPrice(
                              calculateInvoiceBill(checkoutBooking)
                                .totalInvoice,
                            )}
                          </span>
                        </div>

                        {/* Advance Deducted */}
                        {checkoutBooking.advanceAmount > 0 && (
                          <div className="flex justify-between text-green-700 font-semibold bg-green-50 px-2 py-1 rounded">
                            <span>
                              Advance Paid ({checkoutBooking.paymentMethod}):
                            </span>
                            <span>
                              -
                              {formatPrice(
                                Number(checkoutBooking.advanceAmount),
                              )}
                            </span>
                          </div>
                        )}

                        {/* Net Outstanding Balance */}
                        <div className="flex justify-between font-extrabold text-indigo-900 border-t-2 border-double pt-1.5 text-lg">
                          <span>Net Outstanding:</span>
                          <span>
                            {formatPrice(
                              calculateInvoiceBill(checkoutBooking)
                                .netOutstanding,
                            )}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Additional Checkout Expenses Tracker */}
                    <div className="border border-indigo-100 rounded-xl p-3.5 space-y-3 bg-indigo-50/30 my-2">
                      <h4 className="text-xs font-bold text-indigo-900 flex items-center justify-between uppercase tracking-wider border-b border-indigo-100 pb-1.5">
                        <span className="flex items-center gap-1.5">
                          <Plus className="h-4 w-4 text-indigo-600" />{" "}
                          Additional Checkout Expenses
                        </span>
                        {checkoutExtraExpenses.length > 0 && (
                          <Badge
                            variant="outline"
                            className="text-[10px] bg-indigo-100 text-indigo-800 border-indigo-200 font-bold"
                          >
                            +
                            {formatPrice(
                              checkoutExtraExpenses.reduce(
                                (acc, curr) => acc + curr.price,
                                0,
                              ),
                            )}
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
                            { label: "Laundry Charges", price: "200" },
                            { label: "Minibar / Snacks", price: "300" },
                            { label: "Room Service Extra", price: "500" },
                            { label: "Room Damage Fee", price: "1000" },
                            { label: "Late Checkout Fee", price: "800" },
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                const priceVal = parseFloat(preset.price) || 0;
                                setCheckoutExtraExpenses((prev) => [
                                  ...prev,
                                  {
                                    description: preset.label,
                                    price: priceVal,
                                  },
                                ]);
                                setCheckoutExpenseForm({
                                  description: "",
                                  price: "",
                                });
                                toast.success(
                                  `Added ${preset.label} (+₹${preset.price})`,
                                );
                              }}
                              className="text-[10px] px-2 py-0.5 rounded-lg bg-indigo-100/70 text-indigo-900 hover:bg-indigo-200/70 transition-all font-semibold border border-indigo-200/50 cursor-pointer"
                            >
                              + {preset.label} (₹{preset.price})
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 items-end">
                        <div className="col-span-2">
                          <Label
                            htmlFor="roomExpenseDesc"
                            className="text-xs font-semibold"
                          >
                            Expense Description
                          </Label>
                          <Input
                            id="roomExpenseDesc"
                            value={checkoutExpenseForm.description}
                            onChange={(e) =>
                              setCheckoutExpenseForm({
                                ...checkoutExpenseForm,
                                description: e.target.value,
                              })
                            }
                            placeholder="e.g. Laundry / Minibar / Damage"
                            className="h-8 text-xs"
                          />
                        </div>
                        <div>
                          <Label
                            htmlFor="roomExpensePrice"
                            className="text-xs font-semibold"
                          >
                            Price (₹)
                          </Label>
                          <Input
                            id="roomExpensePrice"
                            type="number"
                            value={checkoutExpenseForm.price}
                            onChange={(e) =>
                              setCheckoutExpenseForm({
                                ...checkoutExpenseForm,
                                price: e.target.value,
                              })
                            }
                            placeholder="200"
                            className="h-8 text-xs font-bold"
                          />
                        </div>
                      </div>

                      <Button
                        type="button"
                        onClick={() => {
                          if (
                            !checkoutExpenseForm.description ||
                            !checkoutExpenseForm.price
                          ) {
                            toast.error(
                              "Please provide both expense description and price",
                            );
                            return;
                          }
                          const priceVal =
                            parseFloat(checkoutExpenseForm.price) || 0;
                          if (priceVal <= 0) {
                            toast.error("Please enter a valid price amount");
                            return;
                          }
                          setCheckoutExtraExpenses([
                            ...checkoutExtraExpenses,
                            {
                              description: checkoutExpenseForm.description,
                              price: priceVal,
                            },
                          ]);
                          setCheckoutExpenseForm({
                            description: "",
                            price: "",
                          });
                          toast.success("Checkout expense item added!");
                        }}
                        size="sm"
                        variant="outline"
                        className="w-full text-xs font-bold border-indigo-200 hover:bg-indigo-100/50 text-indigo-800"
                      >
                        + Add Item To Checkout Expense List
                      </Button>

                      {checkoutExtraExpenses.length > 0 && (
                        <div className="border border-indigo-100 rounded-xl p-2.5 max-h-[130px] overflow-y-auto space-y-1.5 bg-white">
                          <div className="flex justify-between text-[11px] font-bold text-muted-foreground border-b pb-1">
                            <span>Added Checkout Items</span>
                            <span>Amount (₹)</span>
                          </div>
                          {checkoutExtraExpenses.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex justify-between items-center text-xs font-semibold py-0.5"
                            >
                              <span className="text-gray-900">
                                {item.description}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-indigo-700 font-bold">
                                  ₹{item.price.toFixed(2)}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCheckoutExtraExpenses(
                                      checkoutExtraExpenses.filter(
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
                ) : (
                  /* Step 2: Payment Details & Complete Checkout */
                  <div className="space-y-4 py-2">
                    <div className="bg-indigo-50/70 border border-indigo-100 p-4 rounded-xl space-y-2">
                      <div className="flex justify-between items-center text-sm">
                        <span className="text-gray-600 font-medium">
                          Guest & Room:
                        </span>
                        <span className="font-bold text-indigo-950">
                          {checkoutBooking.customerName} • Room{" "}
                          {checkoutBooking.room?.roomNumber}
                        </span>
                      </div>
                      <div className="flex justify-between items-center border-t border-indigo-100 pt-2 text-sm">
                        <span className="text-gray-600 font-medium">
                          Bill Status:
                        </span>
                        <Badge className="bg-amber-100 text-amber-900 border border-amber-300 font-bold uppercase text-[11px]">
                          PAYMENT PENDING
                        </Badge>
                      </div>
                      <div className="flex justify-between items-center border-t border-indigo-100 pt-2 text-base">
                        <span className="font-semibold text-gray-700">
                          Net Outstanding to Pay:
                        </span>
                        <span className="text-xl font-extrabold text-indigo-900">
                          {formatPrice(
                            calculateInvoiceBill(checkoutBooking)
                              .netOutstanding,
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Single vs. Multi / Split Payment Toggle */}
                    <div className="flex items-center justify-between bg-gray-100 p-1 rounded-xl border border-gray-200">
                      <button
                        type="button"
                        onClick={() => {
                          setIsSplitPayment(false);
                          const netDue =
                            calculateInvoiceBill(
                              checkoutBooking,
                            ).netOutstanding;
                          setPaymentSplits([
                            {
                              id: "1",
                              method: (checkoutPaymentMethod as any) || "CASH",
                              amount: netDue.toString(),
                            },
                          ]);
                        }}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                          !isSplitPayment
                            ? "bg-white text-indigo-900 shadow-sm border border-gray-200"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        Single Payment Method
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsSplitPayment(true);
                          const netDue =
                            calculateInvoiceBill(
                              checkoutBooking,
                            ).netOutstanding;
                          const half = (netDue / 2).toFixed(2);
                          setPaymentSplits([
                            { id: "1", method: "CASH", amount: half },
                            {
                              id: "2",
                              method: "CARD",
                              amount: (netDue - parseFloat(half)).toFixed(2),
                            },
                          ]);
                        }}
                        className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all ${
                          isSplitPayment
                            ? "bg-indigo-600 text-white shadow-sm"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        Multi / Split Payment
                      </button>
                    </div>

                    {!isSplitPayment ? (
                      /* Single Payment Method */
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <Label className="text-sm font-semibold">
                            Select Checkout Payment Method
                          </Label>
                          <div className="flex flex-wrap gap-2">
                            {[
                              "CASH",
                              "CARD",
                              "UPI",
                              "BANK_TRANSFER",
                              "CHEQUE",
                              "OTHER",
                            ].map((method) => (
                              <Button
                                key={method}
                                type="button"
                                variant={
                                  checkoutPaymentMethod === method
                                    ? "default"
                                    : "outline"
                                }
                                className={`flex-1 font-semibold text-xs py-1.5 ${checkoutPaymentMethod === method ? "bg-indigo-600 hover:bg-indigo-700 text-white" : ""}`}
                                onClick={() => {
                                  setCheckoutPaymentMethod(method);
                                  const netDue =
                                    calculateInvoiceBill(
                                      checkoutBooking,
                                    ).netOutstanding;
                                  setPaymentSplits([
                                    {
                                      id: "1",
                                      method: method as any,
                                      amount: netDue.toString(),
                                    },
                                  ]);
                                }}
                              >
                                {method.replace("_", " ")}
                              </Button>
                            ))}
                          </div>

                          {/* OTHER Payment Option Details: Credit or Complimentary */}
                          {checkoutPaymentMethod === "OTHER" && (
                            <div className="p-3 bg-purple-50/80 border border-purple-200 rounded-xl space-y-3 mt-2">
                              <div className="flex items-center justify-between">
                                <Label className="text-xs font-bold text-purple-950 uppercase tracking-wider">
                                  Other Checkout Type
                                </Label>
                                <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-purple-200">
                                  <button
                                    type="button"
                                    onClick={() => setOtherPaymentType("CREDIT")}
                                    className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                                      otherPaymentType === "CREDIT"
                                        ? "bg-purple-600 text-white shadow-sm"
                                        : "text-purple-700 hover:bg-purple-100"
                                    }`}
                                  >
                                    Credit
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setOtherPaymentType("COMPLIMENTARY")}
                                    className={`px-3 py-1 text-xs font-bold rounded-md transition-all ${
                                      otherPaymentType === "COMPLIMENTARY"
                                        ? "bg-emerald-600 text-white shadow-sm"
                                        : "text-emerald-700 hover:bg-emerald-100"
                                    }`}
                                  >
                                    Complimentary
                                  </button>
                                </div>
                              </div>

                              {otherPaymentType === "CREDIT" ? (
                                <div className="space-y-2 pt-1">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                      <Label className="text-[11px] font-semibold text-gray-700">
                                        Credit Customer / Entity Name
                                      </Label>
                                      <Input
                                        placeholder={checkoutBooking?.customerName || "Customer Name"}
                                        value={creditCustomerName}
                                        onChange={(e) => setCreditCustomerName(e.target.value)}
                                        className="h-8 text-xs font-medium bg-white"
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-[11px] font-semibold text-gray-700">
                                        Credit Phone / Contact
                                      </Label>
                                      <Input
                                        placeholder={checkoutBooking?.customerPhone || "Phone Number"}
                                        value={creditPhone}
                                        onChange={(e) => setCreditPhone(e.target.value)}
                                        className="h-8 text-xs font-medium bg-white"
                                      />
                                    </div>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                      <Label className="text-[11px] font-semibold text-gray-700">
                                        Authorized By *
                                      </Label>
                                      <Input
                                        placeholder="e.g. Manager / Staff Name"
                                        value={creditAuthorizedBy}
                                        onChange={(e) => setCreditAuthorizedBy(e.target.value)}
                                        className="h-8 text-xs font-medium bg-white"
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-[11px] font-semibold text-gray-700">
                                        Credit Terms / Remarks
                                      </Label>
                                      <Input
                                        placeholder="e.g. Pay within 15 days / Corporate Ledger"
                                        value={creditRemarks}
                                        onChange={(e) => setCreditRemarks(e.target.value)}
                                        className="h-8 text-xs font-medium bg-white"
                                      />
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-2 pt-1">
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    <div>
                                      <Label className="text-[11px] font-semibold text-gray-700">
                                        Approved / Authorized By *
                                      </Label>
                                      <Input
                                        placeholder="e.g. Owner / General Manager"
                                        value={complimentaryAuthorizedBy}
                                        onChange={(e) => setComplimentaryAuthorizedBy(e.target.value)}
                                        className="h-8 text-xs font-medium bg-white"
                                      />
                                    </div>
                                    <div>
                                      <Label className="text-[11px] font-semibold text-gray-700">
                                        Beneficiary Guest Name
                                      </Label>
                                      <Input
                                        placeholder={checkoutBooking?.customerName || "Guest Name"}
                                        value={creditCustomerName}
                                        onChange={(e) => setCreditCustomerName(e.target.value)}
                                        className="h-8 text-xs font-medium bg-white"
                                      />
                                    </div>
                                  </div>
                                  <div>
                                    <Label className="text-[11px] font-semibold text-gray-700">
                                      Complimentary Reason / Notes *
                                    </Label>
                                    <Input
                                      placeholder="e.g. Management VIP Guest / Service Recovery / Owner Stay"
                                      value={complimentaryReason}
                                      onChange={(e) => setComplimentaryReason(e.target.value)}
                                      className="h-8 text-xs font-medium bg-white"
                                    />
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      /* Multi / Split Payment Methods */
                      <div className="space-y-3 border border-indigo-100 p-3.5 rounded-xl bg-indigo-50/20">
                        <div className="flex items-center justify-between pb-1.5 border-b border-indigo-100">
                          <Label className="text-xs font-bold text-indigo-950 uppercase tracking-wider">
                            Split Payment Method Breakdown
                          </Label>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              const netDue =
                                calculateInvoiceBill(
                                  checkoutBooking,
                                ).netOutstanding;
                              const currentAllocated = paymentSplits.reduce(
                                (acc, curr) =>
                                  acc + (parseFloat(curr.amount) || 0),
                                0,
                              );
                              const remaining = Math.max(
                                0,
                                netDue - currentAllocated,
                              );
                              setPaymentSplits([
                                ...paymentSplits,
                                {
                                  id: Date.now().toString(),
                                  method: "UPI",
                                  amount:
                                    remaining > 0 ? remaining.toFixed(2) : "0",
                                },
                              ]);
                            }}
                            className="h-7 text-xs border-indigo-300 text-indigo-700 hover:bg-indigo-50 font-semibold"
                          >
                            <Plus className="h-3.5 w-3.5 mr-1" /> Add Payment
                            Method
                          </Button>
                        </div>

                        <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                          {paymentSplits.map((split, index) => (
                            <div
                              key={split.id}
                              className="flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-200 shadow-sm"
                            >
                              <span className="text-xs font-bold text-gray-500 w-5 text-center">
                                #{index + 1}
                              </span>
                              <Select
                                value={split.method}
                                onValueChange={(val: any) => {
                                  setPaymentSplits(
                                    paymentSplits.map((s) =>
                                      s.id === split.id
                                        ? { ...s, method: val }
                                        : s,
                                    ),
                                  );
                                }}
                              >
                                <SelectTrigger className="h-8 text-xs font-semibold w-44">
                                  <SelectValue placeholder="Method" />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="CASH">Cash</SelectItem>
                                  <SelectItem value="CARD">
                                    Credit / Debit Card
                                  </SelectItem>
                                  <SelectItem value="UPI">
                                    UPI / QR Code
                                  </SelectItem>
                                  <SelectItem value="BANK_TRANSFER">
                                    Bank Transfer
                                  </SelectItem>
                                  <SelectItem value="CHEQUE">Cheque</SelectItem>
                                  <SelectItem value="OTHER">
                                    Other
                                  </SelectItem>
                                  <SelectItem value="CREDIT">Credit</SelectItem>
                                  <SelectItem value="COMPLIMENTARY">Complimentary</SelectItem>
                                </SelectContent>
                              </Select>

                              <div className="relative flex-1">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-500">
                                  ₹
                                </span>
                                <Input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  placeholder="Amount"
                                  value={split.amount}
                                  onChange={(e) => {
                                    setPaymentSplits(
                                      paymentSplits.map((s) =>
                                        s.id === split.id
                                          ? { ...s, amount: e.target.value }
                                          : s,
                                      ),
                                    );
                                  }}
                                  className="pl-6 h-8 text-xs font-bold text-gray-900"
                                />
                              </div>

                              {paymentSplits.length > 1 && (
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  onClick={() =>
                                    setPaymentSplits(
                                      paymentSplits.filter(
                                        (s) => s.id !== split.id,
                                      ),
                                    )
                                  }
                                  className="h-8 w-8 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full"
                                  title="Remove method"
                                >
                                  ×
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>

                        {/* Live Allocation Summary */}
                        {(() => {
                          const netDue =
                            calculateInvoiceBill(
                              checkoutBooking,
                            ).netOutstanding;
                          const totalAllocated = paymentSplits.reduce(
                            (acc, curr) => acc + (parseFloat(curr.amount) || 0),
                            0,
                          );
                          const diff =
                            Math.round((netDue - totalAllocated) * 100) / 100;

                          return (
                            <div className="flex items-center justify-between text-xs p-2 rounded-lg bg-white border border-gray-200">
                              <div>
                                <span className="text-gray-500 font-medium">
                                  Total Allocated:{" "}
                                </span>
                                <span className="font-bold text-gray-900">
                                  ₹{totalAllocated.toFixed(2)}
                                </span>
                              </div>
                              {Math.abs(diff) < 0.01 ? (
                                <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 font-bold">
                                  ✓ Fully Balanced (₹0.00)
                                </span>
                              ) : diff > 0 ? (
                                <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200 font-bold">
                                  ⚠️ Unallocated: ₹{diff.toFixed(2)}
                                </span>
                              ) : (
                                <span className="text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 font-bold">
                                  ℹ️ Overallocated: ₹{Math.abs(diff).toFixed(2)}
                                </span>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    )}

                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">
                        Checkout Notes / Reference (Optional)
                      </Label>
                      <Input
                        placeholder="e.g. Transaction IDs / Cheque numbers or checkout notes..."
                        value={checkoutNotes}
                        onChange={(e) => setCheckoutNotes(e.target.value)}
                      />
                    </div>
                  </div>
                )}
              </>
            )}

            <DialogFooter className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-2">
              {checkoutStep === 1 ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() => setCheckoutConfirmOpen(false)}
                  >
                    Cancel
                  </Button>
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Button
                      onClick={handleProceedToPayment}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5 flex-1 sm:flex-none font-medium"
                    >
                      Confirm & Proceed to Payment
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </>
              ) : (
                <Button
                  onClick={handleConfirmCheckout}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold flex items-center gap-1.5 shadow-lg w-full sm:w-auto"
                >
                  <Printer className="h-4.5 w-4.5" /> Confirm Payment & Checkout
                  & Print Bill
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Fingerprint Scanning Simulation Dialog */}
        <Dialog
          open={fingerprintScanning}
          onOpenChange={setFingerprintScanning}
        >
          <DialogContent className="max-w-sm text-center p-8 bg-slate-900 text-white border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-center text-white">
                Biometric Authorization
              </DialogTitle>
            </DialogHeader>
            <div className="flex flex-col items-center justify-center space-y-6 py-6">
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-indigo-500/20 blur-xl animate-pulse"></div>
                <div className="w-24 h-24 rounded-full bg-slate-800 border-2 border-indigo-500 flex items-center justify-center text-indigo-400">
                  <Fingerprint className="w-12 h-12 text-indigo-500 animate-pulse" />
                </div>
              </div>
              <div className="space-y-2">
                <p className="font-semibold text-lg">Scanning Fingerprint...</p>
                <p className="text-sm text-slate-400">
                  Please place your authorized thumb on the USB biometric
                  scanner.
                </p>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-indigo-500 h-1.5 rounded-full animate-pulse"
                  style={{ width: "80%" }}
                ></div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
        {/* Cancel Booking Dialog */}
        <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2 text-red-600">
                <Trash2 className="h-5 w-5 text-red-600" />
                Cancel Room Booking
              </DialogTitle>
              <DialogDescription>
                Are you sure you want to cancel this booking? This action cannot
                be undone.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2">
              <Label htmlFor="cancel-notes" className="text-sm font-semibold">
                Cancellation Reason / Notes
              </Label>
              <Textarea
                id="cancel-notes"
                placeholder="e.g. guest requested, plan change..."
                value={cancelNotes}
                onChange={(e) => setCancelNotes(e.target.value)}
                rows={3}
              />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setCancelDialogOpen(false);
                  setBookingToCancel(null);
                  setCancelNotes("");
                }}
              >
                Keep Booking
              </Button>
              <Button
                onClick={handleConfirmCancel}
                className="bg-red-600 hover:bg-red-750 text-white"
              >
                Confirm Cancellation
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Food ordering modal from active bookings */}
        {selectedRoomForOrder && (
          <OrderMenuModal
            open={orderMenuOpen}
            onOpenChange={setOrderMenuOpen}
            roomId={selectedRoomForOrder.id}
            includedMeals={
              bookings.find(
                (b) =>
                  b.roomId === selectedRoomForOrder.id &&
                  (b.status === "ACTIVE" ||
                    b.status === "CONFIRMED" ||
                    b.status === "RESERVED"),
              )?.mealsIncluded
                ? bookings.find(
                    (b) =>
                      b.roomId === selectedRoomForOrder.id &&
                      (b.status === "ACTIVE" ||
                        b.status === "CONFIRMED" ||
                        b.status === "RESERVED"),
                  )?.includedMeals
                : []
            }
            onOrderPlaced={() => {
              toast.success(
                `Food ordered successfully for Room ${selectedRoomForOrder.roomNumber}!`,
              );
              fetchData();
            }}
          />
        )}

        {/* Bottom Operational Tracking Panel */}
        {isAuthenticated && (
          <div className="mt-8 pt-6 border-t border-gray-200 flex flex-col md:flex-row justify-end items-stretch md:items-center gap-4">
            <div className="flex flex-col sm:flex-row gap-4 bg-white p-4 rounded-xl border shadow-sm w-full max-w-2xl">
              {/* Receptionist Profile Column */}
              <div className="flex items-center gap-3 pr-6 sm:border-r border-gray-200 shrink-0">
                <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-750 font-bold text-sm">
                  {getReceptionistDetails().name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    Active Agent
                  </p>
                  <p className="text-sm font-bold text-gray-800">
                    {getReceptionistDetails().name}
                  </p>
                  <p className="text-[10px] text-gray-500 font-medium">
                    {getReceptionistDetails().role}
                  </p>
                </div>
              </div>

              {/* Attendance Status Column */}
              <div className="flex-1 space-y-1.5 min-w-[300px]">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                    Duty Tracker
                  </span>
                  <span className="text-[10px] text-gray-500 font-medium">
                    Logged: {lastAttendanceTime}
                  </span>
                </div>
                <div className="flex gap-1.5">
                  {[
                    { value: "IN", label: "In-Duty", color: "bg-green-500" },
                    { value: "OUT", label: "Off-Duty", color: "bg-red-500" },
                    {
                      value: "BREAK",
                      label: "On Break",
                      color: "bg-amber-500",
                    },
                  ].map((status) => (
                    <Button
                      key={status.value}
                      size="sm"
                      variant={
                        attendanceStatus === status.value
                          ? "default"
                          : "outline"
                      }
                      className={`flex-1 text-[10px] px-1 h-7 font-bold ${
                        attendanceStatus === status.value
                          ? "bg-indigo-600 text-white"
                          : "text-gray-600 hover:bg-gray-50"
                      }`}
                      onClick={() => handleAttendanceChange(status.value)}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full mr-1 ${status.color}`}
                      ></span>
                      {status.label}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
