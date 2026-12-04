import { useState, useEffect, useCallback } from 'react';
import { cartServices } from '../services';
import { authStorage } from '../utils/authStorage';

// Manage cart items and sync cart updates
export function useCart() {
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const token = authStorage.getToken();

  // Get cart items from backend
  const fetchCart = useCallback(async () => {
    if (!token) {
      setCartItems([]);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await cartServices.getCart();
      const items = res.data?.data ?? res.data ?? [];
      setCartItems(Array.isArray(items) ? items : []);
    } catch (err) {
      setError(typeof err === 'string' ? err : 'Không thể tải giỏ hàng.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchCart();

    const handleCartUpdate = () => fetchCart();
    window.addEventListener('cart-updated', handleCartUpdate);
    return () => window.removeEventListener('cart-updated', handleCartUpdate);
  }, [fetchCart]);

  // Add item to cart and notify listeners
  const addToCart = async (listingId, quantity = 1) => {
    try {
      const res = await cartServices.addToCart(listingId, quantity);
      await fetchCart();
      window.dispatchEvent(new Event('cart-updated'));
      return { success: true, data: res.data };
    } catch (err) {
      const msg = typeof err === 'string' ? err : err?.message || 'Không thể thêm vào giỏ hàng.';
      return { success: false, error: msg };
    }
  };

  // Remove item from cart and update state
  const removeFromCart = async (cartItemId) => {
    try {
      await cartServices.removeCartItem(cartItemId);
      setCartItems((prev) => prev.filter((item) => (item.cart_item_id || item.id) !== cartItemId));
      window.dispatchEvent(new Event('cart-updated'));
      return { success: true };
    } catch {
      return { success: false, error: 'Không thể xóa sản phẩm khỏi giỏ hàng.' };
    }
  };

  const cartCount = cartItems.length;

  return {
    cartItems,
    cartCount,
    loading,
    error,
    fetchCart,
    addToCart,
    removeFromCart,
  };
}

