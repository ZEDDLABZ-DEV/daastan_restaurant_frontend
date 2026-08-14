import React, { useEffect, useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { MenuItemCard } from '../menu/MenuItemCard';
import { menusApi } from '../../lib/api/menus';
import { itemsApi } from '../../lib/api/items';
import { roomsApi } from '../../lib/api/rooms';
import { cartApi, CartItem } from '../../lib/api/cart';
import { ordersApi, WaiterOrder } from '../../lib/api/orders';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { toast } from 'sonner';
import { Plus, Minus, Trash2, Receipt } from 'lucide-react';

interface OrderMenuModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tableId?: number;
  roomId?: number;
  menuId?: string;
  includedMeals?: string[];
  onOrderPlaced: () => void;
}

export default function OrderMenuModal({ open, onOpenChange, tableId, roomId, menuId, includedMeals, onOrderPlaced }: OrderMenuModalProps) {
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [quantityInput, setQuantityInput] = useState<number | string>(1);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [activeIncludedMeals, setActiveIncludedMeals] = useState<string[]>(includedMeals || []);
  const [existingOrders, setExistingOrders] = useState<WaiterOrder[]>([]);
  const [showExistingOrdersModal, setShowExistingOrdersModal] = useState(false);
  const [loadingExistingOrders, setLoadingExistingOrders] = useState(false);

  const quantityRef = useRef<HTMLInputElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setQuantityInput(1);
    fetchMenuItems();
    fetchCart();
    fetchExistingOrders();
    if (roomId) {
      fetchRoomBookingDetails();
    }
  }, [open, menuId, tableId, roomId, includedMeals]);

  const fetchExistingOrders = async () => {
    try {
      setLoadingExistingOrders(true);
      const allOrders = await ordersApi.getAll();
      let filtered: WaiterOrder[] = [];

      if (roomId) {
        let activeCheckInTime: number | null = null;
        try {
          const activeBookings = await roomsApi.getRoomBookings('ACTIVE');
          const activeBooking = activeBookings.find((b: any) => b.roomId === roomId || b.room?.id === roomId);
          if (activeBooking) {
            const checkInDate = activeBooking.checkInTime || activeBooking.createdAt;
            if (checkInDate) {
              // 5 minutes buffer before check-in timestamp
              activeCheckInTime = new Date(checkInDate).getTime() - 5 * 60 * 1000;
            }
          }
        } catch {
          console.log('Failed to fetch active room booking check-in date');
        }

        filtered = allOrders.filter((o: any) => {
          const isSameRoom = o.roomId === roomId || o.room?.id === roomId;
          if (!isSameRoom) return false;
          if (activeCheckInTime) {
            return new Date(o.createdAt).getTime() >= activeCheckInTime;
          }
          return true;
        });
      } else if (tableId) {
        filtered = allOrders.filter(
          (o: any) => o.tableId === tableId || o.table?.id === tableId
        );
      }

      filtered.sort(
        (a: any, b: any) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setExistingOrders(filtered);
    } catch (err) {
      console.error('Failed to fetch orders for booking:', err);
    } finally {
      setLoadingExistingOrders(false);
    }
  };

  const fetchRoomBookingDetails = async () => {
    if (includedMeals && includedMeals.length > 0) {
      setActiveIncludedMeals(includedMeals);
      return;
    }
    try {
      const activeBookings = await roomsApi.getRoomBookings('ACTIVE');
      const booking = activeBookings.find((b: any) => b.roomId === roomId);
      if (booking && booking.mealsIncluded && Array.isArray(booking.includedMeals) && booking.includedMeals.length > 0) {
        setActiveIncludedMeals(booking.includedMeals);
      } else {
        setActiveIncludedMeals([]);
      }
    } catch (err) {
      setActiveIncludedMeals([]);
    }
  };

  const fetchMenuItems = async () => {
    setLoading(true);
    try {
      let menuItems = [];
      if (menuId) {
        try {
          menuItems = await itemsApi.getByMenuId(menuId);
        } catch (menuErr) {
          console.log('Menu-specific items not available, fetching all items');
          menuItems = await itemsApi.getAll();
        }
      } else {
        menuItems = await itemsApi.getAll();
      }
      const rawItems = Array.isArray(menuItems) ? menuItems : [];
      // Deduplicate items by id
      const uniqueItems = Array.from(
        new Map(rawItems.map((item: any) => [item.id, item])).values()
      );
      setItems(uniqueItems);
    } catch (err) {
      console.error('Failed to load menu items:', err);
      toast.error('Failed to load menu items');
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchCart = async () => {
    try {
      let cartData;
      if (roomId) {
        cartData = await cartApi.getCartByRoomId(roomId);
      } else if (tableId) {
        cartData = await cartApi.getCartByTableId(tableId);
      } else {
        setCart([]);
        setCartTotal(0);
        return;
      }

      // Deduplicate cart items by itemId + isHalfPortion to fix duplicate card bug
      const itemsList = cartData.items || [];
      const deduplicatedMap = new Map<string, CartItem>();
      itemsList.forEach((cItem: CartItem) => {
        const key = `${cItem.itemId}_${Boolean(cItem.isHalfPortion)}`;
        if (deduplicatedMap.has(key)) {
          const existing = deduplicatedMap.get(key)!;
          existing.quantity += cItem.quantity;
        } else {
          deduplicatedMap.set(key, { ...cItem });
        }
      });
      const deduplicatedItems = Array.from(deduplicatedMap.values());
      setCart(deduplicatedItems);

      const calcTotal = deduplicatedItems.reduce((sum, cItem) => {
        const price = cItem.isHalfPortion && cItem.item?.halfPrice
          ? Number(cItem.item.halfPrice)
          : Number(cItem.item?.fullPrice || 0);
        return sum + (cItem.quantity * price);
      }, 0);
      setCartTotal(calcTotal);
    } catch (err) {
      setCart([]);
      setCartTotal(0);
    }
  };

  const handleUpdateQuantity = async (cartItemId: number, newQty: number) => {
    if (newQty <= 0) {
      await handleRemoveFromCart(cartItemId);
      return;
    }
    try {
      if (roomId) {
        await cartApi.updateRoomCartItem(cartItemId, newQty);
      } else if (tableId) {
        await cartApi.updateCartItem(cartItemId, newQty);
      }
      fetchCart();
    } catch {
      toast.error('Failed to update quantity');
    }
  };

  const handleAddToCart = async (item: any) => {
    const qtyToAdd = Math.max(1, parseInt(quantityInput.toString()) || 1);
    try {
      const existing = cart.find((c) => c.itemId === item.id);
      if (existing) {
        // Increment quantity on existing item - no duplicate card created!
        await handleUpdateQuantity(existing.id, existing.quantity + qtyToAdd);
      } else {
        if (roomId) {
          await cartApi.addToRoomCart(roomId, item.id, qtyToAdd, false);
        } else if (tableId) {
          await cartApi.addToCart(tableId, item.id, qtyToAdd, false);
        }
        fetchCart();
      }
      toast.success(`Added ${qtyToAdd}x ${item.name} to cart`);
      // Auto-focus on Quantity input field after selecting item!
      setTimeout(() => {
        quantityRef.current?.focus();
        quantityRef.current?.select();
      }, 50);
    } catch {
      toast.error('Failed to add item to cart');
    }
  };

  const handleRemoveFromCart = async (cartItemId: number) => {
    try {
      if (roomId) {
        await cartApi.removeFromRoomCart(cartItemId);
      } else if (tableId) {
        await cartApi.removeFromCart(cartItemId);
      }
      fetchCart();
    } catch {
      toast.error('Failed to remove item from cart');
    }
  };

  const getItemUnitPrice = (cartItem: CartItem) => {
    if (cartItem.isHalfPortion && cartItem.item?.halfPrice) {
      return Number(cartItem.item.halfPrice);
    }
    return Number(cartItem.item?.fullPrice || 0);
  };

  const handlePlaceOrder = async () => {
    setPlacingOrder(true);
    try {
      if (roomId) {
        await cartApi.placeRoomOrder(roomId);
      } else if (tableId) {
        await cartApi.placeOrder(tableId);
      }
      toast.success('Order placed!');
      onOrderPlaced();
      onOpenChange(false);
    } catch {
      toast.error('Failed to place order');
    } finally {
      setPlacingOrder(false);
    }
  };

  const trimmedSearch = search.trim().toLowerCase();

  const filteredItems = items.filter(item => {
    if (!item.isAvailable) return false;

    if (trimmedSearch.length > 0) {
      return (
        item.name.toLowerCase().includes(trimmedSearch) ||
        (item.category?.name && item.category.name.toLowerCase().includes(trimmedSearch)) ||
        (item.subcategory && item.subcategory.toLowerCase().includes(trimmedSearch)) ||
        (item.tags && item.tags.some((tag: string) => tag.toLowerCase().includes(trimmedSearch)))
      );
    }

    if (activeIncludedMeals.length > 0) {
      return activeIncludedMeals.some(meal => {
        const m = meal.toLowerCase();
        return (
          item.name.toLowerCase().includes(m) ||
          (item.category?.name && item.category.name.toLowerCase().includes(m)) ||
          (item.subcategory && item.subcategory.toLowerCase().includes(m)) ||
          (item.tags && item.tags.some((tag: string) => tag.toLowerCase().includes(m)))
        );
      });
    }

    return false;
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-full p-0 overflow-hidden">
        <DialogHeader className="p-6 border-b">
          <DialogTitle className="flex items-center justify-between pr-8">
            <div className="flex items-center gap-3">
              <span>New Order - {roomId ? 'Room' : 'Table'} {roomId || tableId}</span>
              {activeIncludedMeals.length > 0 && (
                <span className="text-xs font-normal text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full">
                  Included Meals: {activeIncludedMeals.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')}
                </span>
              )}
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowExistingOrdersModal(true)}
              className="bg-indigo-50/80 border-indigo-200 text-indigo-700 hover:bg-indigo-100 font-bold transition-all shadow-sm"
            >
              <Receipt className="h-4 w-4 mr-1.5 text-indigo-600" />
              Orders ({existingOrders.length})
            </Button>
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col md:flex-row h-[70vh]">
          {/* Menu Items */}
          <div className="flex-1 p-6 overflow-auto border-r bg-white flex flex-col">
            
            {/* Divided Search & Quantity Input Section */}
            <div className="flex gap-3 mb-4">
              <div className="flex-1">
                <Label className="text-xs font-semibold text-gray-500 mb-1 block">Item Search</Label>
                <Input
                  ref={searchRef}
                  placeholder="Search menu items..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="h-10 text-sm"
                />
              </div>
              <div className="w-28">
                <Label className="text-xs font-semibold text-indigo-700 mb-1 block">Quantity</Label>
                <Input
                  ref={quantityRef}
                  type="number"
                  min="1"
                  value={quantityInput}
                  onChange={e => setQuantityInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter' && filteredItems.length > 0) {
                      handleAddToCart(filteredItems[0]);
                    }
                  }}
                  className="h-10 text-sm text-center font-extrabold border-indigo-200 focus:ring-indigo-500"
                  placeholder="Qty"
                />
              </div>
            </div>

            {loading ? (
              <div className="flex items-center justify-center h-full">
                <div className="text-gray-400">Loading menu items...</div>
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="flex items-center justify-center flex-1">
                <div className="text-center text-gray-400 max-w-sm px-4">
                  {trimmedSearch.length > 0 ? (
                    <>
                      <p className="text-lg font-semibold mb-1 text-gray-600">No items found</p>
                      <p className="text-sm">Try adjusting your search query</p>
                    </>
                  ) : activeIncludedMeals.length > 0 ? (
                    <>
                      <p className="text-lg font-semibold mb-1 text-indigo-900">Included Meals: {activeIncludedMeals.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')}</p>
                      <p className="text-sm text-gray-500">No menu items automatically matched "{activeIncludedMeals.join(', ')}". Type in the search box above to search all items.</p>
                    </>
                  ) : (
                    <>
                      <p className="text-lg font-semibold mb-1 text-gray-700">Search Menu Items</p>
                      <p className="text-sm text-gray-500">Items are shown on search. Type item name or category in search box above to find items.</p>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-fr">
                {filteredItems.map(item => {
                  const existingCartItem = cart.find(c => c.itemId === item.id);
                  return (
                    <div key={item.id} className="relative group h-full cursor-pointer" onClick={() => handleAddToCart(item)}>
                      <MenuItemCard
                        item={item}
                        onEdit={() => {}}
                        onDelete={() => {}}
                        selectionMode={false}
                        onSelect={() => {}}
                        hideEdit={true}
                      />
                      {existingCartItem && (
                        <div className="absolute top-2 right-2 bg-indigo-600 text-white text-xs font-extrabold px-2 py-0.5 rounded-full shadow z-10">
                          In Cart: {existingCartItem.quantity}
                        </div>
                      )}
                      <button
                        className="absolute bottom-4 right-4 bg-primary text-white rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/90 z-10"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAddToCart(item);
                        }}
                        title="Add to cart"
                      >
                        <Plus className="h-5 w-5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          {/* Cart Summary */}
          <div className="w-full md:w-96 p-6 bg-gray-50 flex flex-col border-t md:border-t-0 md:border-l">
            <h3 className="font-bold text-lg mb-4">Cart</h3>
            <div className="flex-1 overflow-auto min-h-0">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-gray-400">
                  <div className="text-center">
                    <p className="text-lg mb-2">Cart is empty</p>
                    <p className="text-sm">Add items from the menu</p>
                  </div>
                </div>
              ) : (
                <ul className="space-y-2.5">
                  {cart.map(cartItem => {
                    const unitPrice = getItemUnitPrice(cartItem);
                    const itemTotal = unitPrice * cartItem.quantity;
                    return (
                      <li key={cartItem.id} className="p-3 bg-white rounded-xl border border-gray-200 hover:border-indigo-200 transition-all shadow-sm space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <div className="font-bold text-sm text-gray-900 truncate">{cartItem.item?.name}</div>
                            <div className="text-xs text-indigo-600 font-semibold mt-0.5">
                              ₹{unitPrice.toFixed(2)} each {cartItem.isHalfPortion ? '(Half)' : ''}
                            </div>
                          </div>
                          <Button 
                            size="icon" 
                            variant="ghost" 
                            onClick={() => handleRemoveFromCart(cartItem.id)}
                            className="h-7 w-7 text-gray-400 hover:text-red-600 hover:bg-red-50 flex-shrink-0 rounded-full"
                            title="Remove from cart"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                          {/* Quantity Plus/Minus & Direct Enter Input */}
                          <div className="flex items-center space-x-1 bg-gray-50 border border-gray-200 rounded-lg p-0.5">
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-gray-700 hover:bg-gray-200 rounded-md"
                              onClick={() => handleUpdateQuantity(cartItem.id, cartItem.quantity - 1)}
                              title="Decrease quantity"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </Button>
                            <Input
                              type="number"
                              min="1"
                              value={cartItem.quantity}
                              onChange={(e) => {
                                const val = parseInt(e.target.value);
                                if (!isNaN(val) && val > 0) {
                                  handleUpdateQuantity(cartItem.id, val);
                                }
                              }}
                              className="h-7 w-12 text-center text-xs font-extrabold p-0 border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-gray-900"
                            />
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-gray-700 hover:bg-gray-200 rounded-md"
                              onClick={() => handleUpdateQuantity(cartItem.id, cartItem.quantity + 1)}
                              title="Increase quantity"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </Button>
                          </div>

                          {/* Subtotal */}
                          <div className="text-sm font-bold text-gray-900">
                            ₹{itemTotal.toFixed(2)}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center font-bold text-lg mb-4">
                <span>Total:</span>
                <span className="text-indigo-900 font-extrabold">₹{cartTotal.toFixed(2)}</span>
              </div>
              <Button 
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold" 
                onClick={handlePlaceOrder} 
                disabled={placingOrder || cart.length === 0}
                size="lg"
              >
                {placingOrder ? 'Placing Order...' : 'Place Order'}
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>

      {/* Existing Orders Modal Popup */}
      <Dialog open={showExistingOrdersModal} onOpenChange={setShowExistingOrdersModal}>
        <DialogContent className="max-w-2xl w-full p-6">
          <DialogHeader className="pb-4 border-b">
            <DialogTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-xl font-bold text-gray-900">
                <Receipt className="h-5 w-5 text-indigo-600" />
                Orders for {roomId ? `Room ${roomId}` : `Table ${tableId}`}
              </span>
              <span className="text-xs font-extrabold bg-indigo-100 text-indigo-800 px-2.5 py-1 rounded-full border border-indigo-200">
                {existingOrders.length} Order{existingOrders.length !== 1 ? 's' : ''}
              </span>
            </DialogTitle>
          </DialogHeader>

          <div className="max-h-[60vh] overflow-y-auto space-y-4 pt-4">
            {loadingExistingOrders ? (
              <div className="py-12 text-center text-gray-400">Loading orders...</div>
            ) : existingOrders.length === 0 ? (
              <div className="py-12 text-center text-gray-500 space-y-2">
                <Receipt className="h-12 w-12 mx-auto text-gray-300" />
                <p className="font-semibold text-base text-gray-700">No orders found for this booking</p>
                <p className="text-xs text-gray-400">There are currently no orders placed for the current booking.</p>
              </div>
            ) : (
              existingOrders.map((order) => (
                <div key={order.id} className="p-4 rounded-xl border border-gray-200 bg-white shadow-sm space-y-3 hover:border-indigo-200 transition-all">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-extrabold text-gray-900 text-base">Order #{order.id}</span>
                      <span className="text-xs text-gray-500 ml-3">
                        {new Date(order.createdAt).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: true
                        })}
                      </span>
                    </div>
                    <span className={`px-2.5 py-0.5 text-xs font-bold rounded-full border ${
                      order.status === 'COMPLETED' ? 'bg-green-50 text-green-700 border-green-200' :
                      order.status === 'CANCELLED' ? 'bg-red-50 text-red-700 border-red-200' :
                      order.status === 'DELIVERED' || order.status === 'READY' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      'bg-amber-50 text-amber-800 border-amber-200'
                    }`}>
                      {order.status}
                    </span>
                  </div>

                  <div className="divide-y divide-gray-100 border-t border-b py-2 space-y-1.5">
                    {order.orderItems?.map((item: any) => (
                      <div key={item.id} className="flex justify-between items-center text-xs py-0.5">
                        <span className="font-medium text-gray-800">
                          {item.quantity}x {item.item?.name || `Item #${item.itemId}`}
                          {item.isHalfPortion ? ' (Half)' : ''}
                        </span>
                        <span className="font-semibold text-gray-900">
                          ₹{(Number(item.price) * item.quantity).toFixed(2)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center pt-1 font-bold text-sm">
                    <span className="text-gray-600">Total Order Amount</span>
                    <span className="text-indigo-900 text-base font-extrabold">₹{Number(order.total).toFixed(2)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </DialogContent>
      </Dialog>
    </Dialog>
  );
} 