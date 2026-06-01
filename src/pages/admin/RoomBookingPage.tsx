import {
  BedDouble,
  Calendar,
  CheckCircle,
  CreditCard,
  Edit,
  Edit3,
  Eye,
  Loader2,
  Phone,
  Plus,
  Receipt,
  User,
  Users,
  XCircle,
  Fingerprint,
  Check,
  AlertCircle
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AdminLayout } from '../../components/layout/AdminLayout';
import { generateRoomBookingReceipt } from '../../components/pos/ReceiptGenerator';
import { Badge } from '../../components/ui/badge';
import { Button } from '../../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Checkbox } from '../../components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { Label } from '../../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../components/ui/tabs';
import { Textarea } from '../../components/ui/textarea';
import { roomsApi } from '../../lib/api/rooms';
import { settingsApi } from '../../lib/api/settings';

interface RoomType {
  id: number;
  name: string;
  description?: string;
}

interface Room {
  id: number;
  roomNumber: string;
  status: string;
  type: RoomType | null;
  images: string[];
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

interface RoomBooking {
  id: number;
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
}

export default function RoomBookingPage() {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [roomPricing, setRoomPricing] = useState<RoomPricing[]>([]);
  const [bookings, setBookings] = useState<RoomBooking[]>([]);
  const [loading, setLoading] = useState(true);
  
  interface GuestDetail {
    name: string;
    phone: string;
  }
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
    { id: '1', roomTypeId: '', roomId: '', occupancy: 1, guestDetails: [], hasExtraBedding: false, extraBeddingCount: 0, mealsIncluded: false, includedMeals: [] }
  ]);
  
  const [bookingDialogOpen, setBookingDialogOpen] = useState(false);
  const [pricingDialogOpen, setPricingDialogOpen] = useState(false);
  const [editPricingDialogOpen, setEditPricingDialogOpen] = useState(false);
  const [currentPricing, setCurrentPricing] = useState<RoomPricing | null>(null);
  const [viewBookingDialogOpen, setViewBookingDialogOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<RoomBooking | null>(null);
  const [editBookingDialogOpen, setEditBookingDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('bookings');
  const [extraBeddingCost, setExtraBeddingCost] = useState(500);

  // Checkout Confirmation state
  const [checkoutConfirmOpen, setCheckoutConfirmOpen] = useState(false);
  const [checkoutBooking, setCheckoutBooking] = useState<any | null>(null);
  const [checkoutPaymentMethod, setCheckoutPaymentMethod] = useState('CASH');
  const [checkoutNotes, setCheckoutNotes] = useState('');

  // Fingerprint Scanning simulation state
  const [fingerprintScanning, setFingerprintScanning] = useState(false);
  const [fingerprintSuccess, setFingerprintSuccess] = useState(false);

  // Form states
  const [bookingForm, setBookingForm] = useState({
    bookingType: 'INDIVIDUAL' as 'INDIVIDUAL' | 'CORPORATE',
    customerName: '',
    customerPhone: '',
    customerEmail: '',
    companyName: '',
    companyGST: '',
    companyNumber: '',
    notes: '',
    checkInTime: new Date().toISOString().slice(0, 16),
    checkOutTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    customPrice: '',
    authorizedBy: '',
    advanceAmount: '',
    paymentMethod: 'CASH',
    isGstApplicable: false,
  });

  const [pricingForm, setPricingForm] = useState({
    roomTypeId: '',
    basePrice: '',
    pricePerHour: '',
    pricePerDay: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [roomsData, roomTypesData, pricingData, bookingsData] = await Promise.all([
        roomsApi.getRooms(),
        roomsApi.getRoomTypes(),
        roomsApi.getRoomPricing(),
        roomsApi.getRoomBookings(),
      ]);
      
      setRooms(roomsData);
      setRoomTypes(roomTypesData);
      setRoomPricing(pricingData);
      setBookings(bookingsData);

      try {
        const costSetting = await settingsApi.getSetting('extraBeddingCost');
        if (costSetting && costSetting.value) {
          setExtraBeddingCost(Number(costSetting.value) || 500);
        }
      } catch (e) {
        console.error('Failed to fetch extraBeddingCost setting', e);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBooking = async () => {
    try {
      if (roomSelections.some(rs => !rs.roomId)) {
        toast.error('Please select a room for all entries');
        return;
      }

      for (const selection of roomSelections) {
        const bookingData = {
          ...bookingForm,
          roomId: parseInt(selection.roomId),
          checkInTime: new Date(bookingForm.checkInTime).toISOString(),
          checkOutTime: bookingForm.checkOutTime ? new Date(bookingForm.checkOutTime).toISOString() : undefined,
          occupancy: selection.occupancy,
          guestDetails: selection.guestDetails,
          hasExtraBedding: selection.hasExtraBedding,
          extraBeddingCount: selection.extraBeddingCount,
          mealsIncluded: selection.mealsIncluded,
          includedMeals: selection.includedMeals,
          customPrice: bookingForm.customPrice ? parseFloat(bookingForm.customPrice) : undefined,
          authorizedBy: bookingForm.authorizedBy || undefined,
          advanceAmount: bookingForm.advanceAmount ? parseFloat(bookingForm.advanceAmount) : 0,
          paymentMethod: bookingForm.paymentMethod,
          isGstApplicable: bookingForm.isGstApplicable,
        };
        await roomsApi.createRoomBooking(bookingData);
      }

      toast.success('Rooms booked successfully!');
      setBookingDialogOpen(false);
      resetBookingForm();
      fetchData();
    } catch (error) {
      console.error('Error creating booking:', error);
      toast.error('Failed to create booking');
    }
  };

  const handleCreatePricing = async () => {
    try {
      const pricingData = {
        roomTypeId: parseInt(pricingForm.roomTypeId),
        category: 'INDIVIDUAL', // Default to individual pricing
        basePrice: parseFloat(pricingForm.basePrice),
        pricePerHour: 0,
        pricePerDay: 0,
      };

      await roomsApi.createRoomPricing(pricingData);
      toast.success('Room pricing created successfully!');
      setPricingDialogOpen(false);
      resetPricingForm();
      fetchData();
    } catch (error) {
      console.error('Error creating pricing:', error);
      toast.error('Failed to create pricing');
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
      toast.success('Room pricing updated successfully!');
      setEditPricingDialogOpen(false);
      setCurrentPricing(null);
      resetPricingForm();
      fetchData();
    } catch (error) {
      console.error('Error updating pricing:', error);
      toast.error('Failed to update pricing');
    }
  };

  const openCheckoutConfirm = (booking: any) => {
    setCheckoutBooking(booking);
    setCheckoutPaymentMethod('CASH');
    setCheckoutNotes('');
    setCheckoutConfirmOpen(true);
  };

  const handleConfirmCheckout = async () => {
    if (!checkoutBooking) return;
    try {
      await roomsApi.checkoutRoomBooking(checkoutBooking.id, {
        checkOutTime: new Date().toISOString(),
        paymentMethod: checkoutPaymentMethod,
        notes: checkoutNotes || undefined,
      });
      toast.success('Room checked out successfully!');
      setCheckoutConfirmOpen(false);
      setCheckoutBooking(null);
      fetchData();
    } catch (error) {
      console.error('Error checking out room:', error);
      toast.error('Failed to checkout room');
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    try {
      await roomsApi.cancelRoomBooking(bookingId, { notes: 'Cancelled by admin' });
      toast.success('Booking cancelled successfully!');
      fetchData();
    } catch (error) {
      console.error('Error cancelling booking:', error);
      toast.error('Failed to cancel booking');
    }
  };

  const resetBookingForm = () => {
    setBookingForm({
      bookingType: 'INDIVIDUAL',
      customerName: '',
      customerPhone: '',
      customerEmail: '',
      companyName: '',
      companyGST: '',
      companyNumber: '',
      notes: '',
      checkInTime: new Date().toISOString().slice(0, 16),
      checkOutTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
      customPrice: '',
      authorizedBy: '',
      advanceAmount: '',
      paymentMethod: 'CASH',
      isGstApplicable: false,
    });
    setRoomSelections([
      { id: Date.now().toString(), roomTypeId: '', roomId: '', occupancy: 1, guestDetails: [], hasExtraBedding: false, extraBeddingCount: 0, mealsIncluded: false, includedMeals: [] }
    ]);
    setFingerprintSuccess(false);
  };

  const resetPricingForm = () => {
    setPricingForm({
      roomTypeId: '',
      basePrice: '',
      pricePerHour: '',
      pricePerDay: '',
    });
  };

  const openEditPricing = (pricing: RoomPricing) => {
    setCurrentPricing(pricing);
    setPricingForm({
      roomTypeId: pricing.roomType.id.toString(),
      basePrice: pricing.basePrice.toString(),
      pricePerHour: pricing.pricePerHour.toString(),
      pricePerDay: pricing.pricePerDay.toString(),
    });
    setEditPricingDialogOpen(true);
  };

  const openViewBooking = (booking: RoomBooking) => {
    setSelectedBooking(booking);
    setViewBookingDialogOpen(true);
  };

  const openEditBooking = (booking: RoomBooking) => {
    setSelectedBooking(booking);
    setEditBookingDialogOpen(true);
  };

  const getFilteredRooms = (roomTypeId: string, currentSelectionId: string) => rooms.filter(room => {
    if (!room || !room.type || !room.type.id) return false;
    if (roomTypeId && room.type.id !== parseInt(roomTypeId)) return false;
    // Hide rooms already selected in another selection row
    if (roomSelections.some(rs => rs.id !== currentSelectionId && rs.roomId === room.id.toString())) return false;
    return room.status === 'AVAILABLE';
  });

  const addRoomSelection = () => {
    setRoomSelections([...roomSelections, { id: Date.now().toString(), roomTypeId: '', roomId: '', occupancy: 1, guestDetails: [], hasExtraBedding: false, extraBeddingCount: 0, mealsIncluded: false, includedMeals: [] }]);
  };

  const removeRoomSelection = (id: string) => {
    if (roomSelections.length > 1) {
      setRoomSelections(roomSelections.filter(rs => rs.id !== id));
    }
  };

  const updateRoomSelection = (id: string, field: string, value: any) => {
    setRoomSelections(roomSelections.map(rs => {
      if (rs.id === id) {
        const updated = { ...rs, [field]: value } as any;
        if (field === 'occupancy') {
          const newOccupancy = parseInt(value) || 1;
          const currentGuests = [...rs.guestDetails];
          while (currentGuests.length < newOccupancy - 1) {
            currentGuests.push({ name: '', phone: '' });
          }
          if (currentGuests.length > newOccupancy - 1) {
            currentGuests.length = Math.max(0, newOccupancy - 1);
          }
          updated.guestDetails = currentGuests;
        }
        if (field === 'roomTypeId') {
          updated.roomId = '';
        }
        return updated;
      }
      return rs;
    }));
  };

  const updateGuestDetail = (selectionId: string, guestIndex: number, field: string, value: string) => {
    setRoomSelections(roomSelections.map(rs => {
      if (rs.id === selectionId) {
        const newGuestDetails = [...rs.guestDetails];
        newGuestDetails[guestIndex] = { ...newGuestDetails[guestIndex], [field]: value };
        return { ...rs, guestDetails: newGuestDetails };
      }
      return rs;
    }));
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(price);
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleString('en-IN');
  };

  const getSelectedRoomPricing = (roomTypeId: string) => {
    if (!roomTypeId) return 0;
    const pricing = roomPricing.find(p => p.roomType?.id?.toString() === roomTypeId && p.isActive);
    return pricing ? Number(pricing.basePrice) : 0;
  };

  const handleScanFingerprint = () => {
    setFingerprintScanning(true);
    setTimeout(() => {
      setFingerprintScanning(false);
      setFingerprintSuccess(true);
      setBookingForm(f => ({ ...f, authorizedBy: 'Rachit Sharma - Senior Admin' }));
      toast.success('Fingerprint verified! Authorized by Rachit Sharma - Senior Admin');
    }, 2000);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex justify-center items-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </AdminLayout>
    );
  }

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
            <Button onClick={() => setPricingDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Pricing
            </Button>
            <Button onClick={() => setBookingDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              New Booking
            </Button>
          </div>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="bookings">Active Bookings</TabsTrigger>
            <TabsTrigger value="pricing">Room Pricing</TabsTrigger>
            <TabsTrigger value="rooms">Room Status</TabsTrigger>
          </TabsList>

          <TabsContent value="bookings" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {bookings.filter(b => b.status === 'ACTIVE').map((booking) => (
                <Card key={booking.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          Room {booking.room.roomNumber}
                        </CardTitle>
                        <CardDescription>
                          {booking.room.type?.name || 'Unknown Type'} • {booking.bookingType}
                        </CardDescription>
                      </div>
                      <Badge variant={booking.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {booking.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{booking.customerName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{booking.customerPhone}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm">{booking.occupancy} people</span>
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
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditBooking(booking)}
                      >
                        <Edit3 className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openCheckoutConfirm(booking)}
                      >
                        <CheckCircle className="h-4 w-4 mr-1" />
                        Checkout
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleCancelBooking(booking.id)}
                      >
                        <XCircle className="h-4 w-4 mr-1" />
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="pricing" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {roomPricing.map((pricing) => (
                <Card key={pricing.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          {pricing.roomType.name}
                        </CardTitle>
                        <CardDescription>
                          {pricing.category} Pricing
                        </CardDescription>
                      </div>
                      <Badge variant={pricing.isActive ? 'default' : 'secondary'}>
                        {pricing.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Base Price:</span>
                        <span className="text-sm font-medium">{formatPrice(pricing.basePrice)}</span>
                      </div>
                    </div>
                  </CardContent>
                  <CardContent className="pt-0">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditPricing(pricing)}
                      >
                        <Edit className="h-4 w-4 mr-1" />
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          roomsApi.updateRoomPricing(pricing.id, { isActive: !pricing.isActive });
                          fetchData();
                        }}
                      >
                        {pricing.isActive ? 'Deactivate' : 'Activate'}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="rooms" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rooms.map((room) => (
                <Card key={room.id}>
                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-lg">
                          Room {room.roomNumber}
                        </CardTitle>
                        <CardDescription>
                          {room.type?.name || 'Unknown Type'}
                        </CardDescription>
                      </div>
                      <Badge 
                        variant={room.status === 'AVAILABLE' ? 'default' : 'secondary'}
                      >
                        {room.status}
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2">
                      <BedDouble className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">{room.type?.name || 'Unknown Type'}</span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>
        </Tabs>

        {/* New Booking Dialog */}
        <Dialog open={bookingDialogOpen} onOpenChange={setBookingDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>New Room Booking</DialogTitle>
            </DialogHeader>
            <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2">
              {/* Customer Details */}
              <div className="space-y-4">
                <Tabs value={bookingForm.bookingType} onValueChange={(value) => setBookingForm({ ...bookingForm, bookingType: value as 'INDIVIDUAL' | 'CORPORATE' })}>
                  <TabsList>
                    <TabsTrigger value="INDIVIDUAL">Individual</TabsTrigger>
                    <TabsTrigger value="CORPORATE">Corporate</TabsTrigger>
                  </TabsList>
                  <TabsContent value="INDIVIDUAL" className="space-y-4 mt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Customer Name</Label>
                        <Input
                          value={bookingForm.customerName}
                          onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                          placeholder="Enter customer name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone Number</Label>
                        <Input
                          value={bookingForm.customerPhone}
                          onChange={(e) => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                          placeholder="Enter phone number"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Email (Optional)</Label>
                      <Input
                        value={bookingForm.customerEmail}
                        onChange={(e) => setBookingForm({ ...bookingForm, customerEmail: e.target.value })}
                        placeholder="Enter email address"
                      />
                    </div>
                  </TabsContent>
                  <TabsContent value="CORPORATE" className="space-y-4 mt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Company Name</Label>
                        <Input
                          value={bookingForm.companyName}
                          onChange={(e) => setBookingForm({ ...bookingForm, companyName: e.target.value })}
                          placeholder="Enter company name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Company GST</Label>
                        <Input
                          value={bookingForm.companyGST}
                          onChange={(e) => setBookingForm({ ...bookingForm, companyGST: e.target.value })}
                          placeholder="Enter GST number"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>Contact Person</Label>
                        <Input
                          value={bookingForm.customerName}
                          onChange={(e) => setBookingForm({ ...bookingForm, customerName: e.target.value })}
                          placeholder="Enter contact person name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone Number</Label>
                        <Input
                          value={bookingForm.customerPhone}
                          onChange={(e) => setBookingForm({ ...bookingForm, customerPhone: e.target.value })}
                          placeholder="Enter phone number"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Company Number</Label>
                      <Input
                        value={bookingForm.companyNumber}
                        onChange={(e) => setBookingForm({ ...bookingForm, companyNumber: e.target.value })}
                        placeholder="Enter company number"
                      />
                    </div>
                  </TabsContent>
                </Tabs>

                <div className="space-y-2">
                  <Label>Notes (Optional)</Label>
                  <Input
                    value={bookingForm.notes}
                    onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
                    placeholder="Any special requirements for the whole booking"
                  />
                </div>
              </div>

              {/* Room Selections */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="font-semibold text-lg">Rooms</h3>
                  <Button type="button" variant="outline" size="sm" onClick={addRoomSelection}>
                    <Plus className="h-4 w-4 mr-2" /> Add Room
                  </Button>
                </div>
                
                {roomSelections.map((selection, index) => {
                  const filteredRoomsForType = getFilteredRooms(selection.roomTypeId, selection.id);
                  return (
                    <Card key={selection.id} className="p-4 relative">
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
                            <Select value={selection.roomTypeId} onValueChange={(val) => updateRoomSelection(selection.id, 'roomTypeId', val)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select type" />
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
                          <div className="space-y-2">
                            <Label>Room</Label>
                            <Select value={selection.roomId} onValueChange={(val) => updateRoomSelection(selection.id, 'roomId', val)}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select room" />
                              </SelectTrigger>
                              <SelectContent>
                                {filteredRoomsForType.length === 0 ? (
                                  <SelectItem value="no-rooms" disabled>
                                    No available rooms found
                                  </SelectItem>
                                ) : (
                                  filteredRoomsForType.map((room) => (
                                    <SelectItem key={room.id} value={room.id.toString()}>
                                      Room {room.roomNumber}
                                    </SelectItem>
                                  ))
                                )}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>Occupancy</Label>
                            <Input
                              type="number"
                              min="1"
                              value={selection.occupancy}
                              onChange={(e) => updateRoomSelection(selection.id, 'occupancy', e.target.value)}
                            />
                          </div>
                        </div>

                        {/* Additional Guests */}
                        {selection.guestDetails.length > 0 && (
                          <div className="space-y-3 mt-4 border-t pt-4">
                            <Label className="text-sm font-medium text-muted-foreground">Additional Guest Details</Label>
                            {selection.guestDetails.map((guest, gIndex) => (
                              <div key={gIndex} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-1">
                                  <Label className="text-xs">Guest {gIndex + 2} Name</Label>
                                  <Input
                                    value={guest.name}
                                    onChange={(e) => updateGuestDetail(selection.id, gIndex, 'name', e.target.value)}
                                    placeholder="Name"
                                  />
                                </div>
                                <div className="space-y-1">
                                  <Label className="text-xs">Guest {gIndex + 2} Phone</Label>
                                  <Input
                                    value={guest.phone}
                                    onChange={(e) => updateGuestDetail(selection.id, gIndex, 'phone', e.target.value)}
                                    placeholder="Phone"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Extra Bedding */}
                        <div className="space-y-3 mt-4 border-t pt-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id={`extra-bedding-${selection.id}`}
                              checked={selection.hasExtraBedding}
                              onCheckedChange={(checked) => {
                                updateRoomSelection(selection.id, 'hasExtraBedding', !!checked);
                                if (checked && selection.extraBeddingCount === 0) {
                                  updateRoomSelection(selection.id, 'extraBeddingCount', 1);
                                }
                              }}
                            />
                            <Label htmlFor={`extra-bedding-${selection.id}`} className="text-sm font-medium">
                              Need Extra Bedding? (₹{extraBeddingCost} per bedding)
                            </Label>
                          </div>
                          
                          {selection.hasExtraBedding && (
                            <div className="space-y-1 w-1/3">
                              <Label className="text-xs">Number of Beddings</Label>
                              <Input
                                type="number"
                                min="1"
                                value={selection.extraBeddingCount}
                                onChange={(e) => updateRoomSelection(selection.id, 'extraBeddingCount', parseInt(e.target.value) || 1)}
                              />
                            </div>
                          )}
                        </div>

                        {/* Meals Included */}
                        <div className="space-y-3 mt-4 border-t pt-4">
                          <div className="flex items-center space-x-2">
                            <Checkbox 
                              id={`meals-included-${selection.id}`}
                              checked={selection.mealsIncluded}
                              onCheckedChange={(checked) => {
                                updateRoomSelection(selection.id, 'mealsIncluded', !!checked);
                                if (!checked) {
                                  updateRoomSelection(selection.id, 'includedMeals', []);
                                }
                              }}
                            />
                            <Label htmlFor={`meals-included-${selection.id}`} className="text-sm font-medium">
                              Meals Included?
                            </Label>
                          </div>
                          
                          {selection.mealsIncluded && (
                            <div className="flex flex-col space-y-2 mt-2">
                              <Label className="text-xs mb-1">Select Meals</Label>
                              <div className="flex space-x-4">
                                {['Breakfast', 'Lunch', 'Dinner'].map((meal) => (
                                  <div key={meal} className="flex items-center space-x-2">
                                    <Checkbox 
                                      id={`meal-${meal}-${selection.id}`}
                                      checked={selection.includedMeals.includes(meal)}
                                      onCheckedChange={(checked) => {
                                        const currentMeals = [...selection.includedMeals];
                                        if (checked) {
                                          if (!currentMeals.includes(meal)) currentMeals.push(meal);
                                        } else {
                                          const index = currentMeals.indexOf(meal);
                                          if (index > -1) currentMeals.splice(index, 1);
                                        }
                                        updateRoomSelection(selection.id, 'includedMeals', currentMeals);
                                      }}
                                    />
                                    <Label htmlFor={`meal-${meal}-${selection.id}`} className="text-sm">
                                      {meal}
                                    </Label>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              {/* Future Booking Date Selection */}
              <div className="space-y-4 border-t pt-4">
                <h3 className="font-semibold text-lg flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-indigo-600" />
                  Booking Dates
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Check-in Date & Time</Label>
                    <Input
                      type="datetime-local"
                      value={bookingForm.checkInTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, checkInTime: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Check-out Date & Time</Label>
                    <Input
                      type="datetime-local"
                      value={bookingForm.checkOutTime}
                      onChange={(e) => setBookingForm({ ...bookingForm, checkOutTime: e.target.value })}
                    />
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
                    {/* Base Pricing Display */}
                    <div className="space-y-1">
                      <Label className="text-xs text-muted-foreground">Standard Base Price</Label>
                      <div className="text-lg font-bold text-gray-800">
                        {roomSelections[0]?.roomTypeId ? (
                          `₹${getSelectedRoomPricing(roomSelections[0].roomTypeId)}`
                        ) : (
                          "Select a Room Type first"
                        )}
                      </div>
                    </div>

                    {/* Custom / Modified Price Input */}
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
                            authorizedBy: '' 
                          });
                          setFingerprintSuccess(false);
                        }}
                      />
                    </div>
                  </div>

                  {/* Fingerprint Authentication Requirement */}
                  {bookingForm.customPrice && 
                   parseFloat(bookingForm.customPrice) !== getSelectedRoomPricing(roomSelections[0]?.roomTypeId) && (
                    <div className="p-3 bg-amber-50 rounded-md border border-amber-200 flex flex-col md:flex-row md:items-center justify-between gap-3 animate-pulse">
                      <div className="flex items-center gap-2 text-amber-800 text-sm">
                        <AlertCircle className="h-5 w-5 shrink-0" />
                        <div>
                          <p className="font-semibold">Price Modification Detected</p>
                          <p className="text-xs">Fingerprint authorization required to track responsible employee.</p>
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

                  {/* GST Configuration Toggle */}
                  <div className="flex items-center justify-between border-t pt-3">
                    <div>
                      <Label className="font-medium text-sm">Include GST (18%)</Label>
                      <p className="text-xs text-muted-foreground">Toggle to apply CGST (9%) and SGST (9%) to the room bill</p>
                    </div>
                    <Checkbox
                      checked={bookingForm.isGstApplicable}
                      onCheckedChange={(checked) => setBookingForm({ ...bookingForm, isGstApplicable: !!checked })}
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
                      onChange={(e) => setBookingForm({ ...bookingForm, advanceAmount: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Payment Method</Label>
                    <div className="flex gap-2">
                      {['CASH', 'CARD', 'UPI'].map((method) => (
                        <Button
                          key={method}
                          type="button"
                          variant={bookingForm.paymentMethod === method ? 'default' : 'outline'}
                          className="flex-1"
                          onClick={() => setBookingForm({ ...bookingForm, paymentMethod: method })}
                        >
                          {method}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setBookingDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={handleCreateBooking}
                disabled={!!(bookingForm.customPrice && parseFloat(bookingForm.customPrice) !== getSelectedRoomPricing(roomSelections[0]?.roomTypeId) && !bookingForm.authorizedBy)}
              >
                Create Booking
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
                 <Select value={pricingForm.roomTypeId} onValueChange={(value) => setPricingForm({ ...pricingForm, roomTypeId: value })}>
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
                    onChange={(e) => setPricingForm({ ...pricingForm, basePrice: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPricingDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreatePricing}>
                Create Pricing
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Pricing Dialog */}
        <Dialog open={editPricingDialogOpen} onOpenChange={setEditPricingDialogOpen}>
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
                    onChange={(e) => setPricingForm({ ...pricingForm, basePrice: e.target.value })}
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditPricingDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleUpdatePricing}>
                Update Pricing
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* View Booking Dialog */}
        <Dialog open={viewBookingDialogOpen} onOpenChange={setViewBookingDialogOpen}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Booking Details</DialogTitle>
            </DialogHeader>
            {selectedBooking && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Room</Label>
                    <p className="text-sm text-muted-foreground">
                      Room {selectedBooking.room.roomNumber} - {selectedBooking.room.type?.name || 'Unknown Type'}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Status</Label>
                    <Badge variant={selectedBooking.status === 'ACTIVE' ? 'default' : 'secondary'}>
                      {selectedBooking.status}
                    </Badge>
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Customer Name</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.customerName}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Phone</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.customerPhone}</p>
                  </div>
                </div>
                {selectedBooking.bookingType === 'CORPORATE' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label className="text-sm font-medium">Company Name</Label>
                      <p className="text-sm text-muted-foreground">{selectedBooking.companyName}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium">Company GST</Label>
                      <p className="text-sm text-muted-foreground">{selectedBooking.companyGST}</p>
                    </div>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Check-in Time</Label>
                    <p className="text-sm text-muted-foreground">
                      {formatDateTime(selectedBooking.checkInTime)}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Occupancy</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.occupancy} people</p>
                  </div>
                </div>
                <div>
                  <Label className="text-sm font-medium">Total Amount</Label>
                  <p className="text-lg font-bold">{formatPrice(selectedBooking.totalAmount)}</p>
                </div>
                {selectedBooking.notes && (
                  <div>
                    <Label className="text-sm font-medium">Notes</Label>
                    <p className="text-sm text-muted-foreground">{selectedBooking.notes}</p>
                  </div>
                )}
              </div>
            )}
            <DialogFooter>
              <Button 
                variant="outline" 
                onClick={() => generateRoomBookingReceipt(selectedBooking)}
              >
                <Receipt className="h-4 w-4 mr-2" />
                Print Receipt
              </Button>
              <Button variant="outline" onClick={() => setViewBookingDialogOpen(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Booking Dialog */}
        <Dialog open={editBookingDialogOpen} onOpenChange={setEditBookingDialogOpen}>
          <DialogContent className="max-w-2xl">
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
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, customerName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Phone Number</Label>
                    <Input
                      value={selectedBooking.customerPhone}
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, customerPhone: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Occupancy</Label>
                    <Input
                      type="number"
                      min="1"
                      value={selectedBooking.occupancy}
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, occupancy: parseInt(e.target.value) })}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Total Amount</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={selectedBooking.totalAmount}
                      onChange={(e) => setSelectedBooking({ ...selectedBooking, totalAmount: parseFloat(e.target.value) })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notes</Label>
                  <Textarea
                    value={selectedBooking.notes || ''}
                    onChange={(e) => setSelectedBooking({ ...selectedBooking, notes: e.target.value })}
                    placeholder="Any special requirements or notes"
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditBookingDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={async () => {
                if (selectedBooking) {
                  await roomsApi.updateRoomBooking(selectedBooking.id, {
                    customerName: selectedBooking.customerName,
                    customerPhone: selectedBooking.customerPhone,
                    occupancy: selectedBooking.occupancy,
                    totalAmount: selectedBooking.totalAmount,
                    notes: selectedBooking.notes,
                  });
                  toast.success('Booking updated successfully!');
                  setEditBookingDialogOpen(false);
                  fetchData();
                }
              }}>
                Update Booking
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Checkout Confirmation & Generated Bill Dialog */}
        <Dialog open={checkoutConfirmOpen} onOpenChange={setCheckoutConfirmOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <Receipt className="h-5 w-5 text-indigo-600" />
                Checkout Bill Confirmation
              </DialogTitle>
            </DialogHeader>
            {checkoutBooking && (
              <div className="space-y-4 py-2">
                <div className="border border-indigo-100 bg-indigo-50/50 rounded-lg p-3 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-700">Guest Name:</span>
                    <span className="font-medium text-gray-900">{checkoutBooking.customerName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-700">Room Number:</span>
                    <span className="font-medium text-indigo-700 font-bold">Room {checkoutBooking.room?.roomNumber || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-gray-700">Stay Duration:</span>
                    <span className="font-medium text-gray-950">
                      {new Date(checkoutBooking.checkInTime).toLocaleDateString()} - {new Date().toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold text-sm text-gray-800 border-b pb-1">Bill Breakdown</h4>
                  
                  <div className="space-y-1.5 text-sm">
                    {/* Room charge */}
                    <div className="flex justify-between text-gray-600">
                      <span>Room Base Charge:</span>
                      <span>{formatPrice(checkoutBooking.totalAmount || 0)}</span>
                    </div>

                    {/* Extra Bedding charge */}
                    {checkoutBooking.hasExtraBedding && (
                      <div className="flex justify-between text-gray-600">
                        <span>Extra Bedding ({checkoutBooking.extraBeddingCount}x):</span>
                        <span>{formatPrice((checkoutBooking.extraBeddingCount || 0) * extraBeddingCost)}</span>
                      </div>
                    )}

                    {/* Taxes */}
                    {checkoutBooking.isGstApplicable && (
                      <div className="flex justify-between text-amber-700 font-medium">
                        <span>GST (18%):</span>
                        <span>{formatPrice(Number(checkoutBooking.totalAmount || 0) * 0.18)}</span>
                      </div>
                    )}

                    {/* Total Bill */}
                    <div className="flex justify-between font-bold text-gray-800 border-t pt-1 text-base">
                      <span>Total Invoice Amount:</span>
                      <span>
                        {formatPrice(
                          Number(checkoutBooking.totalAmount || 0) + 
                          (checkoutBooking.hasExtraBedding ? Number(checkoutBooking.extraBeddingCount || 0) * Number(extraBeddingCost) : 0) +
                          (checkoutBooking.isGstApplicable ? Number(checkoutBooking.totalAmount || 0) * 0.18 : 0)
                        )}
                      </span>
                    </div>

                    {/* Advance Deducted */}
                    {checkoutBooking.advanceAmount > 0 && (
                      <div className="flex justify-between text-green-700 font-semibold bg-green-50 px-2 py-1 rounded">
                        <span>Advance Paid ({checkoutBooking.paymentMethod}):</span>
                        <span>-{formatPrice(Number(checkoutBooking.advanceAmount))}</span>
                      </div>
                    )}

                    {/* Net Outstanding Balance */}
                    <div className="flex justify-between font-extrabold text-indigo-900 border-t-2 border-double pt-1.5 text-lg">
                      <span>Net Outstanding:</span>
                      <span>
                        {formatPrice(
                          Math.max(0, 
                            (Number(checkoutBooking.totalAmount || 0) + 
                            (checkoutBooking.hasExtraBedding ? Number(checkoutBooking.extraBeddingCount || 0) * Number(extraBeddingCost) : 0) +
                            (checkoutBooking.isGstApplicable ? Number(checkoutBooking.totalAmount || 0) * 0.18 : 0)) - 
                            Number(checkoutBooking.advanceAmount || 0)
                          )
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Final Checkout Payment Configuration */}
                <div className="space-y-3 border-t pt-3">
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Select Checkout Payment Method</Label>
                    <div className="flex gap-2">
                      {['CASH', 'CARD', 'UPI'].map((method) => (
                        <Button
                          key={method}
                          type="button"
                          variant={checkoutPaymentMethod === method ? 'default' : 'outline'}
                          className="flex-1"
                          onClick={() => setCheckoutPaymentMethod(method)}
                        >
                          {method}
                        </Button>
                      ))}
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label className="text-sm font-semibold">Checkout Notes (Optional)</Label>
                    <Input
                      placeholder="e.g. guest checked out without issues..."
                      value={checkoutNotes}
                      onChange={(e) => setCheckoutNotes(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}
            <DialogFooter className="mt-4">
              <Button variant="outline" onClick={() => setCheckoutConfirmOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmCheckout} className="bg-green-600 hover:bg-green-700 text-white">
                Confirm & Checkout
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Fingerprint Scanning Simulation Dialog */}
        <Dialog open={fingerprintScanning} onOpenChange={setFingerprintScanning}>
          <DialogContent className="max-w-sm text-center p-8 bg-slate-900 text-white border-slate-800">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold text-center text-white">Biometric Authorization</DialogTitle>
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
                <p className="text-sm text-slate-400">Please place your authorized thumb on the USB biometric scanner.</p>
              </div>
              <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                <div className="bg-indigo-500 h-1.5 rounded-full animate-pulse" style={{ width: '80%' }}></div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
}
