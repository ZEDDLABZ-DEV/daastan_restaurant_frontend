import React, { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog';
import { MenuItemCard } from '../menu/MenuItemCard';
import { menusApi } from '../../lib/api/menus';
import { itemsApi } from '../../lib/api/items';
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
  onOrderPlaced: () => void;
}

export default function OrderMenuModal({ open, onOpenChange, tableId, roomId, menuId, onOrderPlaced }: OrderMenuModalProps) {
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartTotal, setCartTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    if (!open) return;
    fetchMenuItems();
    fetchCart();
  }, [open, menuId, tableId, roomId]);

  const fetchMenuItems = async () => {
    setLoading(true);
    try {
      let menuItems = [];
      if (menuId) {
        try {
          menuItems = await itemsApi.getByMenuId(menuId);
        } catch (menuErr) {
          console.log('Menu-specific items not available, fetching all items');
          // fallback: fetch all items if menu-specific endpoint fails
          menuItems = await itemsApi.getAll();
        }
      } else {
        // fallback: fetch all items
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

  const filteredItems = items.filter(item =>
    item.isAvailable && item.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl w-full p-0 overflow-hidden">
        <DialogHeader className="p-6 border-b">
          <DialogTitle>New Order - {roomId ? 'Room' : 'Table'} {roomId || tableId}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col md:flex-row h-[70vh]">
          {/* Menu Items */}
          <div className="flex-1 p-6 overflow-auto border-r bg-white">
            <Input
              placeholder="Search menu items..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="mb-4"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {loading ? (
                <div>Loading...</div>
              ) : filteredItems.length === 0 ? (
                <div className="col-span-3 text-center text-gray-400">No items found</div>
              ) : (
                filteredItems.map(item => (
                  <div key={item.id} className="relative group">
                    <MenuItemCard
                      item={item}
                      onEdit={() => {}}
                      onDelete={() => {}}
                      selectionMode={false}
                      onSelect={() => {}}
                    />
                    <button
                      className="absolute bottom-4 right-4 bg-primary text-white rounded-full p-2 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleAddToCart(item)}
                      style={{ zIndex: 10 }}
                    >
                      <Plus className="h-5 w-5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
          {/* Cart Summary */}
          <div className="w-full md:w-96 p-6 bg-gray-50 flex flex-col">
            <h3 className="font-bold text-lg mb-4">Cart</h3>
            <div className="flex-1 overflow-auto">
              {cart.length === 0 ? (
                <div className="text-gray-400 text-center">Cart is empty</div>
              ) : (
                <ul className="divide-y">
                  {cart.map(cartItem => (
                    <li key={cartItem.id} className="flex items-center justify-between py-2">
                      <div>
                        <div className="font-medium">{cartItem.item.name}</div>
                        <div className="text-xs text-gray-500">Qty: {cartItem.quantity}</div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold">₹{cartItem.item.fullPrice * cartItem.quantity}</span>
                        <Button size="icon" variant="ghost" onClick={() => handleRemoveFromCart(cartItem.id)}>
                          ×
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="mt-4 flex justify-between items-center font-bold text-lg">
              <span>Total:</span>
              <span>₹{cartTotal}</span>
            </div>
            <Button className="mt-6 w-full" onClick={handlePlaceOrder} disabled={placingOrder || cart.length === 0}>
              {placingOrder ? 'Placing Order...' : 'Place Order'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
} 