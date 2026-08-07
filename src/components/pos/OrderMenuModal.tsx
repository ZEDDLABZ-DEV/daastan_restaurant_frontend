import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { MenuItemCard } from '../menu/MenuItemCard';
import { menusApi } from '../../lib/api/menus';
import { itemsApi } from '../../lib/api/items';
import { roomsApi } from '../../lib/api/rooms';
import { cartApi, CartItem } from '../../lib/api/cart';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';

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
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [activeIncludedMeals, setActiveIncludedMeals] = useState<string[]>(includedMeals || []);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    fetchMenuItems();
    fetchCart();
    if (roomId) {
      fetchRoomBookingDetails();
    }
  }, [open, menuId, tableId, roomId, includedMeals]);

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
      setItems(Array.isArray(menuItems) ? menuItems : []);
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
      setCart(cartData.items);
      setCartTotal(cartData.total);
    } catch (err) {
      setCart([]);
      setCartTotal(0);
    }
  };

  const handleAddToCart = async (item: any) => {
    try {
      if (roomId) {
        await cartApi.addToRoomCart(roomId, item.id, 1, false);
      } else if (tableId) {
        await cartApi.addToCart(tableId, item.id, 1, false);
      }
      fetchCart();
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
          <DialogTitle className="flex items-center justify-between">
            <span>New Order - {roomId ? 'Room' : 'Table'} {roomId || tableId}</span>
            {activeIncludedMeals.length > 0 && (
              <span className="text-xs font-normal text-indigo-700 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-full">
                Included Meals: {activeIncludedMeals.map(m => m.charAt(0).toUpperCase() + m.slice(1)).join(', ')}
              </span>
            )}
          </DialogTitle>
        </DialogHeader>
        <div className="flex flex-col md:flex-row h-[70vh]">
          {/* Menu Items */}
          <div className="flex-1 p-6 overflow-auto border-r bg-white flex flex-col">
            <Input
              placeholder="Search menu items..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="mb-4"
            />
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
                {filteredItems.map(item => (
                  <div key={item.id} className="relative group h-full">
                    <MenuItemCard
                      item={item}
                      onEdit={() => {}}
                      onDelete={() => {}}
                      selectionMode={false}
                      onSelect={() => {}}
                      hideEdit={true}
                    />
                    <button
                      className="absolute bottom-4 right-4 bg-primary text-white rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/90 z-10"
                      onClick={() => handleAddToCart(item)}
                      title="Add to cart"
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                ))}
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
                <ul className="space-y-2">
                  {cart.map(cartItem => (
                    <li key={cartItem.id} className="flex items-start justify-between p-3 bg-white rounded-lg border border-gray-200 hover:border-gray-300 transition-colors">
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-sm truncate">{cartItem.item.name}</div>
                        <div className="text-xs text-gray-500 mt-1">Qty: {cartItem.quantity}</div>
                        <div className="text-sm font-semibold text-gray-700 mt-1">
                          ₹{(cartItem.item.fullPrice * cartItem.quantity).toFixed(2)}
                        </div>
                      </div>
                      <Button 
                        size="icon" 
                        variant="ghost" 
                        onClick={() => handleRemoveFromCart(cartItem.id)}
                        className="ml-2 h-8 w-8 text-gray-500 hover:text-destructive hover:bg-destructive/10 flex-shrink-0"
                        title="Remove from cart"
                      >
                        ×
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-4 pt-4 border-t border-gray-200">
              <div className="flex justify-between items-center font-bold text-lg mb-4">
                <span>Total:</span>
                <span>₹{cartTotal.toFixed(2)}</span>
              </div>
              <Button 
                className="w-full" 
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
    </Dialog>
  );
} 