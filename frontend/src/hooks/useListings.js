import { useState, useEffect, useCallback } from 'react';
import { listingServices } from '../services';

// Load product list with filters and manual refresh
export function useListings(initialParams = { status: 'active' }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Fetch product list from API with filters
  const fetchListings = useCallback(async (customParams = {}) => {
    setLoading(true);
    setError('');
    try {
      const mergedParams = { ...initialParams, ...customParams };
      const res = await listingServices.getListings(mergedParams);
      const data = res.data?.data ?? res.data ?? [];
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Lỗi khi tải sản phẩm:', err);
      setError('Không thể tải danh sách sản phẩm.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [initialParams]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  return {
    products,
    loading,
    error,
    refetch: fetchListings,
  };
}

