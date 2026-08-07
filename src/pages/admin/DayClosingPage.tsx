import { format } from "date-fns";
import {
  BedDouble,
  Calendar,
  Coins,
  CreditCard,
  DollarSign,
  Loader2,
  Package,
  Printer,
  Receipt,
  Table as TableIcon,
  Wallet,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { DashboardLayout } from "../../components/layout/DashboardLayout";
import { Button } from "../../components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../../components/ui/card";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../../components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "../../components/ui/tabs";
import { ordersApi } from "../../lib/api/orders";
import { roomsApi } from "../../lib/api/rooms";

interface DayClosingSummary {
  date: string;
  summary: {
    totalRevenue: number;
    orderRevenue: number;
    roomBookingRevenue: number;
    totalOrders: number;
    tableOrders: number;
    roomOrders: number;
    totalRoomBookings: number;
    totalRoomsOccupied: number;
    totalItemsSold: number;
    subtotal: number;
    totalGst: number;
    totalDiscounts: number;
    netRevenue: number;
  };
  paymentBreakdown: {
    cash: { count: number; amount: number };
    card: { count: number; amount: number };
  };
  orders: Array<{
    id: number;
    billNumber: string | null;
    tableNumber?: number;
    roomNumber?: string;
    total: number;
    paymentMethod: string;
    createdAt: string;
    updatedAt: string;
  }>;
}

interface RoomDayClosingSummary {
  date: string;
  summary: {
    totalRevenue: number;
    totalCheckoutRevenue: number;
    totalAdvanceCollected: number;
    totalRoomBookings: number;
    totalRoomsOccupied: number;
    totalGst: number;
    totalCgst: number;
    totalSgst: number;
    netRevenue: number;
  };
  paymentBreakdown: {
    checkout: {
      cash: { count: number; amount: number };
      card: { count: number; amount: number };
      upi: { count: number; amount: number };
    };
    advance: {
      cash: { count: number; amount: number };
      card: { count: number; amount: number };
      upi: { count: number; amount: number };
    };
  };
  roomBookings: Array<{
    id: number;
    roomNumber: string;
    roomType: string;
    customerName: string;
    customerPhone: string;
    totalAmount: number;
    advanceAmount: number;
    isGstApplicable: boolean;
    cgstAmount: number;
    sgstAmount: number;
    checkInTime: string;
    checkOutTime: string;
    paymentMethod: string;
  }>;
  advances: Array<{
    id: number;
    roomNumber: string;
    roomType: string;
    customerName: string;
    customerPhone: string;
    advanceAmount: number;
    paymentMethod: string;
    createdAt: string;
  }>;
}

export default function DayClosingPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();

  const tabFromQuery = searchParams.get("tab");
  const isRoomRoute =
    location.pathname.includes("room-day-closing") || tabFromQuery === "rooms";

  const [restaurantSummary, setRestaurantSummary] =
    useState<DayClosingSummary | null>(null);
  const [roomSummary, setRoomSummary] = useState<RoomDayClosingSummary | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(
    isRoomRoute ? "rooms" : "restaurant",
  );
  const [selectedDate, setSelectedDate] = useState<string>(
    format(new Date(), "yyyy-MM-dd"),
  );
  const printRestaurantRef = useRef<HTMLDivElement>(null);
  const printRoomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (
      tabFromQuery === "rooms" ||
      location.pathname.includes("room-day-closing")
    ) {
      setActiveTab("rooms");
    } else if (tabFromQuery === "restaurant") {
      setActiveTab("restaurant");
    }
  }, [tabFromQuery, location.pathname]);

  const handleTabChange = (newTab: string) => {
    setActiveTab(newTab);
    setSearchParams({ tab: newTab });
  };

  useEffect(() => {
    fetchDayClosing();
  }, []);

  const fetchDayClosing = async () => {
    try {
      setLoading(true);
      const [restData, roomData] = await Promise.all([
        ordersApi.getDayClosingSummary(selectedDate),
        roomsApi.getRoomDayClosingSummary(selectedDate),
      ]);
      setRestaurantSummary(restData);
      setRoomSummary(roomData);
    } catch (error: any) {
      console.error("Error fetching day closing:", error);
      toast.error(
        error.response?.data?.error || "Failed to load day closing summaries",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  const handlePrint = () => {
    const targetRef =
      activeTab === "restaurant" ? printRestaurantRef : printRoomRef;
    if (!targetRef.current) return;

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Please allow popups to print");
      return;
    }

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${activeTab === "restaurant" ? "Restaurant" : "Room"} Day Closing Report - ${selectedDate}</title>
          <style>
            @page { size: A4; margin: 1cm; }
            body { font-family: Arial, sans-serif; margin: 0; padding: 20px; }
            .header { text-align: center; margin-bottom: 30px; border-bottom: 2px solid #000; padding-bottom: 20px; }
            .header h1 { margin: 0; font-size: 24px; }
            .header p { margin: 5px 0; }
            .summary-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; margin: 20px 0; }
            .summary-card { border: 1px solid #ddd; padding: 15px; border-radius: 5px; }
            .summary-card h3 { margin: 0 0 10px 0; font-size: 14px; color: #666; }
            .summary-card .value { font-size: 20px; font-weight: bold; }
            .table { width: 100%; border-collapse: collapse; margin: 20px 0; }
            .table th, .table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            .table th { background-color: #f5f5f5; font-weight: bold; }
            .footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #000; text-align: center; }
          </style>
        </head>
        <body>
          ${targetRef.current.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();

    setTimeout(() => {
      printWindow.print();
    }, 250);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
    }).format(price);
  };

  if (loading && !restaurantSummary && !roomSummary) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Day Closing Reports</h1>
            <p className="text-muted-foreground">
              Detailed day-wise sales and booking reconciliations
            </p>
          </div>
          <div className="flex gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="date">Date:</Label>
              <Input
                id="date"
                type="date"
                value={selectedDate}
                onChange={handleDateChange}
                className="w-40"
              />
            </div>
            <Button onClick={fetchDayClosing} disabled={loading}>
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <Calendar className="mr-2 h-4 w-4" />
                  Load Reports
                </>
              )}
            </Button>
            {((activeTab === "restaurant" && restaurantSummary) ||
              (activeTab === "rooms" && roomSummary)) && (
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                Print Tab Report
              </Button>
            )}
          </div>
        </div>

        {/* Tab Controls */}
        <Tabs
          value={activeTab}
          onValueChange={handleTabChange}
          className="space-y-4"
        >
          <TabsList className="grid w-full grid-cols-2 max-w-[400px]">
            <TabsTrigger value="restaurant" className="flex items-center gap-2">
              <TableIcon className="h-4 w-4" />
              Restaurant Closing
            </TabsTrigger>
            <TabsTrigger value="rooms" className="flex items-center gap-2">
              <BedDouble className="h-4 w-4" />
              Rooms Closing
            </TabsTrigger>
          </TabsList>

          {/* Restaurant Tab */}
          <TabsContent value="restaurant" className="space-y-4">
            {restaurantSummary ? (
              <div className="space-y-6" ref={printRestaurantRef}>
                <div className="hidden print:block header">
                  <h1>Restaurant Day Closing Report</h1>
                  <p>Date: {selectedDate}</p>
                  <p>Generated: {format(new Date(), "dd/MM/yyyy HH:mm:ss")}</p>
                </div>

                {/* Restaurant Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Total Restaurant Revenue
                      </CardTitle>
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {formatPrice(restaurantSummary.summary.orderRevenue)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Net Revenue:{" "}
                        {formatPrice(restaurantSummary.summary.netRevenue)}
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Restaurant Orders
                      </CardTitle>
                      <Receipt className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {restaurantSummary.summary.totalOrders}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Table: {restaurantSummary.summary.tableOrders} • Room
                        Service: {restaurantSummary.summary.roomOrders}
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Items Sold
                      </CardTitle>
                      <Package className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {restaurantSummary.summary.totalItemsSold}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Total quantity of food & drinks
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Restaurant Financial Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Sales Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-semibold">
                          {formatPrice(restaurantSummary.summary.subtotal)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          GST (Food):
                        </span>
                        <span className="font-semibold">
                          {formatPrice(restaurantSummary.summary.totalGst)}
                        </span>
                      </div>
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-muted-foreground">
                          Discounts Applied:
                        </span>
                        <span className="font-semibold text-red-650">
                          -
                          {formatPrice(
                            restaurantSummary.summary.totalDiscounts,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 text-base font-bold">
                        <span>Net Revenue:</span>
                        <span className="text-green-700">
                          {formatPrice(restaurantSummary.summary.netRevenue)}
                        </span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Payment Methods Summary</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex justify-between items-center text-sm border-b pb-2">
                        <div className="flex items-center gap-2">
                          <Wallet className="h-4 w-4 text-green-600" />
                          <div>
                            <p className="font-semibold">Cash Payments</p>
                            <p className="text-xs text-muted-foreground">
                              {restaurantSummary.paymentBreakdown.cash.count}{" "}
                              transactions
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-base">
                          {formatPrice(
                            restaurantSummary.paymentBreakdown.cash.amount,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between items-center text-sm">
                        <div className="flex items-center gap-2">
                          <CreditCard className="h-4 w-4 text-blue-600" />
                          <div>
                            <p className="font-semibold">Card Payments</p>
                            <p className="text-xs text-muted-foreground">
                              {restaurantSummary.paymentBreakdown.card.count}{" "}
                              transactions
                            </p>
                          </div>
                        </div>
                        <span className="font-bold text-base">
                          {formatPrice(
                            restaurantSummary.paymentBreakdown.card.amount,
                          )}
                        </span>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Orders List Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Restaurant Orders List</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table className="print:table">
                        <TableHeader>
                          <TableRow>
                            <TableHead>Order ID</TableHead>
                            <TableHead>Bill #</TableHead>
                            <TableHead>Table/Room</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Payment Method</TableHead>
                            <TableHead>Time</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {restaurantSummary.orders.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={6}
                                className="text-center text-muted-foreground py-8"
                              >
                                No restaurant orders recorded on this date.
                              </TableCell>
                            </TableRow>
                          ) : (
                            restaurantSummary.orders.map((order) => (
                              <TableRow key={order.id}>
                                <TableCell className="font-medium">
                                  #{order.id}
                                </TableCell>
                                <TableCell>
                                  {order.billNumber || "N/A"}
                                </TableCell>
                                <TableCell>
                                  {order.tableNumber ? (
                                    <span className="flex items-center gap-1">
                                      <TableIcon className="h-3.5 w-3.5 text-gray-500" />
                                      Table {order.tableNumber}
                                    </span>
                                  ) : order.roomNumber ? (
                                    <span className="flex items-center gap-1">
                                      <BedDouble className="h-3.5 w-3.5 text-gray-500" />
                                      Room {order.roomNumber}
                                    </span>
                                  ) : (
                                    "N/A"
                                  )}
                                </TableCell>
                                <TableCell className="font-semibold">
                                  {formatPrice(order.total)}
                                </TableCell>
                                <TableCell>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium uppercase ${
                                      order.paymentMethod.toLowerCase() ===
                                      "cash"
                                        ? "bg-green-100 text-green-700"
                                        : "bg-blue-100 text-blue-700"
                                    }`}
                                  >
                                    {order.paymentMethod.toUpperCase()}
                                  </span>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                  {format(
                                    new Date(order.updatedAt),
                                    "HH:mm:ss",
                                  )}
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  Select a date and click "Load Reports" to view restaurant
                  closing data.
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {/* Rooms Tab */}
          <TabsContent value="rooms" className="space-y-4">
            {roomSummary ? (
              <div className="space-y-6" ref={printRoomRef}>
                <div className="hidden print:block header">
                  <h1>Rooms Day Closing Report</h1>
                  <p>Date: {selectedDate}</p>
                  <p>Generated: {format(new Date(), "dd/MM/yyyy HH:mm:ss")}</p>
                </div>

                {/* Rooms Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Total Room Revenue
                      </CardTitle>
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {formatPrice(roomSummary.summary.totalRevenue)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        Net (Excl. GST):{" "}
                        {formatPrice(roomSummary.summary.netRevenue)}
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Checkout Revenue
                      </CardTitle>
                      <Receipt className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {formatPrice(roomSummary.summary.totalCheckoutRevenue)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        From completed checkouts
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Advances Collected
                      </CardTitle>
                      <Coins className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {formatPrice(roomSummary.summary.totalAdvanceCollected)}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        From bookings created today
                      </p>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <CardTitle className="text-sm font-medium">
                        Rooms Checked Out
                      </CardTitle>
                      <BedDouble className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                      <div className="text-2xl font-bold">
                        {roomSummary.summary.totalRoomBookings}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">
                        {roomSummary.summary.totalRoomsOccupied} distinct rooms
                      </p>
                    </CardContent>
                  </Card>
                </div>

                {/* Rooms Financial Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>Room Closing Tax Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Checkout Revenue:
                        </span>
                        <span className="font-semibold">
                          {formatPrice(
                            roomSummary.summary.totalCheckoutRevenue,
                          )}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          CGST collected (9%):
                        </span>
                        <span className="font-semibold text-amber-800">
                          {formatPrice(roomSummary.summary.totalCgst)}
                        </span>
                      </div>
                      <div className="flex justify-between border-b pb-2">
                        <span className="text-muted-foreground">
                          SGST collected (9%):
                        </span>
                        <span className="font-semibold text-amber-800">
                          {formatPrice(roomSummary.summary.totalSgst)}
                        </span>
                      </div>
                      <div className="flex justify-between pt-1 text-base font-bold text-indigo-900">
                        <span>Total Room Taxes (GST):</span>
                        <span>{formatPrice(roomSummary.summary.totalGst)}</span>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>Rooms Payment Methods Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2 border-b pb-3">
                        <p className="text-xs font-semibold text-indigo-600 uppercase tracking-wider">
                          At Checkout
                        </p>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-muted-foreground">
                              Cash
                            </p>
                            <p className="font-bold text-sm">
                              {formatPrice(
                                roomSummary.paymentBreakdown.checkout.cash
                                  .amount,
                              )}
                            </p>
                          </div>
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-muted-foreground">
                              Card
                            </p>
                            <p className="font-bold text-sm">
                              {formatPrice(
                                roomSummary.paymentBreakdown.checkout.card
                                  .amount,
                              )}
                            </p>
                          </div>
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-muted-foreground">UPI</p>
                            <p className="font-bold text-sm">
                              {formatPrice(
                                roomSummary.paymentBreakdown.checkout.upi
                                  .amount,
                              )}
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="text-xs font-semibold text-green-600 uppercase tracking-wider">
                          Advances Collected
                        </p>
                        <div className="grid grid-cols-3 gap-2 text-center">
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-muted-foreground">
                              Cash
                            </p>
                            <p className="font-bold text-sm">
                              {formatPrice(
                                roomSummary.paymentBreakdown.advance.cash
                                  .amount,
                              )}
                            </p>
                          </div>
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-muted-foreground">
                              Card
                            </p>
                            <p className="font-bold text-sm">
                              {formatPrice(
                                roomSummary.paymentBreakdown.advance.card
                                  .amount,
                              )}
                            </p>
                          </div>
                          <div className="bg-gray-50 p-2 rounded">
                            <p className="text-xs text-muted-foreground">UPI</p>
                            <p className="font-bold text-sm">
                              {formatPrice(
                                roomSummary.paymentBreakdown.advance.upi.amount,
                              )}
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                {/* Checked Out Bookings Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Rooms Checked Out Today</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table className="print:table">
                        <TableHeader>
                          <TableRow>
                            <TableHead>Room</TableHead>
                            <TableHead>Guest Name</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>GST (CGST+SGST)</TableHead>
                            <TableHead>Payment</TableHead>
                            <TableHead>Checked Out</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {roomSummary.roomBookings.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={7}
                                className="text-center text-muted-foreground py-8"
                              >
                                No checkouts recorded on this date.
                              </TableCell>
                            </TableRow>
                          ) : (
                            roomSummary.roomBookings.map((booking) => (
                              <TableRow key={booking.id}>
                                <TableCell className="font-medium">
                                  Room {booking.roomNumber}
                                </TableCell>
                                <TableCell>{booking.customerName}</TableCell>
                                <TableCell>{booking.roomType}</TableCell>
                                <TableCell className="font-semibold">
                                  {formatPrice(booking.totalAmount)}
                                </TableCell>
                                <TableCell className="text-amber-850">
                                  {booking.isGstApplicable
                                    ? formatPrice(
                                        booking.cgstAmount + booking.sgstAmount,
                                      )
                                    : "Excl. GST"}
                                </TableCell>
                                <TableCell>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-indigo-55 text-indigo-700 uppercase">
                                    {booking.paymentMethod?.toUpperCase() ||
                                      "CASH"}
                                  </span>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                  {format(
                                    new Date(booking.checkOutTime),
                                    "HH:mm",
                                  )}
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>

                {/* Advance Payments Collected Table */}
                <Card>
                  <CardHeader>
                    <CardTitle>Advance Payments Collected Today</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="overflow-x-auto">
                      <Table className="print:table">
                        <TableHeader>
                          <TableRow>
                            <TableHead>Room</TableHead>
                            <TableHead>Guest Name</TableHead>
                            <TableHead>Room Type</TableHead>
                            <TableHead>Advance Collected</TableHead>
                            <TableHead>Payment Method</TableHead>
                            <TableHead>Logged Time</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {roomSummary.advances.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={6}
                                className="text-center text-muted-foreground py-8"
                              >
                                No advance payments collected today.
                              </TableCell>
                            </TableRow>
                          ) : (
                            roomSummary.advances.map((advance) => (
                              <TableRow key={advance.id}>
                                <TableCell className="font-medium">
                                  Room {advance.roomNumber}
                                </TableCell>
                                <TableCell>{advance.customerName}</TableCell>
                                <TableCell>{advance.roomType}</TableCell>
                                <TableCell className="font-bold text-green-700">
                                  {formatPrice(advance.advanceAmount)}
                                </TableCell>
                                <TableCell>
                                  <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-green-55 text-green-700 uppercase">
                                    {advance.paymentMethod?.toUpperCase()}
                                  </span>
                                </TableCell>
                                <TableCell className="text-muted-foreground">
                                  {format(
                                    new Date(advance.createdAt),
                                    "HH:mm:ss",
                                  )}
                                </TableCell>
                              </TableRow>
                            ))
                          )}
                        </TableBody>
                      </Table>
                    </div>
                  </CardContent>
                </Card>
              </div>
            ) : (
              <Card>
                <CardContent className="py-12 text-center text-muted-foreground">
                  Select a date and click "Load Reports" to view room day
                  closing data.
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
