import React, { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import Footer from '../../components/Footer'
import { formatPrice, CONDITION_MAP, formatConditionGrade } from '../../utils/formatters'
import { listingServices, cartServices } from '../../services'
import MakeOfferModal from '../../components/MakeOfferModal'
import SellerReputationCard from '../../components/SellerReputationCard'
import ProductGallery from './components/ProductGallery'
import ProductTrustAndSpecs from './components/ProductTrustAndSpecs'

export default function ProductDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const token = localStorage.getItem('token')

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [cartLoading, setCartLoading] = useState(false)
  const [isOfferModalOpen, setIsOfferModalOpen] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [id])

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      try {
        const res = await listingServices.getListingById(id)
        setProduct(res.data?.data || res.data || null)
      } catch (err) {
        console.error("Lỗi lấy chi tiết sản phẩm:", err)
        setProduct(null)
      } finally {
        setLoading(false)
      }
    }
    fetchProduct()
  }, [id])

  const handleAddToCart = async () => {
    setError('')
    setSuccess('')

    if (!token) {
      setError('Vui lòng đăng nhập để thêm vào giỏ hàng')
      return
    }

    setCartLoading(true)
    try {
      await cartServices.addToCart(id, 1)
      setSuccess('Đã thêm tác phẩm vào giỏ hàng thành công!')
      window.dispatchEvent(new Event('cart-updated'))
    } catch (err) {
      const errorMsg =
        (typeof err === 'string' ? err : null) ||
        err?.message ||
        err?.response?.data?.message ||
        'Không thể thêm vào giỏ hàng. Vui lòng thử lại.'
      setError(errorMsg)
    } finally {
      setCartLoading(false)
    }
  }

  const handleBuyNow = async () => {
    setError('')
    setSuccess('')

    if (!token) {
      navigate('/login')
      return
    }

    setCartLoading(true)
    try {
      await cartServices.addToCart(id, 1)
      window.dispatchEvent(new Event('cart-updated'))
      navigate('/cart')
    } catch (err) {
      setError('Không thể xử lý yêu cầu. Vui lòng thử lại.')
      setCartLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FBFBFA]">
        <Navbar />
        <div className="flex items-center justify-center h-[70vh]">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border border-[#111111] border-t-transparent rounded-full animate-spin" />
            <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#888888]">
              Đang đối soát chứng thư sản phẩm...
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-[#FBFBFA]">
        <Navbar />
        <div className="max-w-2xl mx-auto px-6 py-28 text-center">
          <div className="w-16 h-16 bg-white border border-[#E5E5E3] flex items-center justify-center mx-auto mb-5 text-2xl font-serif text-[#999999]">
            ◇
          </div>
          <h2 className="text-2xl font-serif text-[#111111] mb-2 font-normal">Không Tìm Thấy Tác Phẩm</h2>
          <p className="text-xs text-[#777777] font-sans mb-8 leading-relaxed max-w-md mx-auto">
            Vật phẩm này có thể đã được giao dịch thành công hoặc đang trong quy trình tái kiểm định của Aura Vault.
          </p>
          <Link
            to="/shop"
            className="inline-block px-8 py-3.5 bg-[#111111] text-white text-xs font-mono uppercase tracking-[0.2em] hover:bg-[#2A2A2A] transition"
          >
            Khám phá bộ sưu tập khác →
          </Link>
        </div>
        <Footer />
      </div>
    )
  }

  const images = Array.isArray(product?.images) && product.images.length > 0
    ? product.images.map(img => typeof img === 'string' ? img : img.image_url)
    : (product?.primary_image ? [product.primary_image] : (product?.image_url ? [product.image_url] : []))

  const conditionInfo = CONDITION_MAP[product?.condition_grade] || { label: formatConditionGrade(product?.condition_grade) }
  const badgeLabel = formatConditionGrade(product?.condition_grade) || conditionInfo.label

  return (
    <div className="min-h-screen bg-[#FBFBFA] selection:bg-[#111111] selection:text-white">
      <Navbar />

      {/* ── Breadcrumb ── */}
      <div className="border-b border-[#EAEAE8] bg-white/60">
        <div className="max-w-7xl mx-auto px-6 lg:px-12 py-3.5">
          <nav className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[#888888]">
            <Link to="/" className="hover:text-[#111111] transition-colors">
              Trang Chủ
            </Link>
            <span className="text-[#CCCCCC]">/</span>
            <Link to="/shop" className="hover:text-[#111111] transition-colors">
              Bộ Sưu Tập
            </Link>
            <span className="text-[#CCCCCC]">/</span>
            <span className="text-[#111111] truncate max-w-[280px] font-medium">{product?.title}</span>
          </nav>
        </div>
      </div>

      {/* ── Main Showcase Grid ── */}
      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-12 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">

          {/* ── LEFT: Studio Gallery ── */}
          <ProductGallery
            images={images}
            title={product?.title}
            badgeLabel={badgeLabel}
          />

          {/* ── RIGHT: Acquisition & Provenance Dossier (5 Columns) ── */}
          <div className="lg:col-span-5 flex flex-col space-y-7">

            {/* Header: Maison & Title */}
            <div className="border-b border-[#EAEAE8] pb-6 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono uppercase tracking-[0.25em] text-[#888888]">
                <span className="text-[#111111] font-semibold tracking-[0.3em]">{product?.brand_name || product?.brand || 'Haute Maison'}</span>
                <span>Mã số: #{String(product?.id ?? id).padStart(5, '0')}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-serif text-[#111111] leading-tight font-normal">
                {product?.title}
              </h1>
            </div>

            {/* Price Box */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#888888] block">
                {product?.has_accepted_offer ? 'Giá Thỏa Thuận Ưu Đãi Của Bạn' : 'Giá Ký Gửi Niêm Yết'}
              </span>
              <div className="flex items-baseline gap-4">
                <span className="text-3xl sm:text-4xl font-mono font-medium text-[#111111]">
                  {formatPrice(product?.selling_price ?? product?.price ?? 0)}
                </span>
                {product?.original_price && product.original_price > (product.selling_price || product.price) && (
                  <span className="text-xs font-mono text-[#999999] line-through">
                    {formatPrice(product.original_price)}
                  </span>
                )}
              </div>
              {product?.has_accepted_offer && (
                <div className="inline-block bg-[#F2F8F4] text-[#1E7E34] border border-[#C3E6CB] px-2.5 py-1 text-[11px] font-mono mt-1">
                  ✓ Người bán đã chấp thuận mức giá đề xuất này cho bạn
                </div>
              )}
            </div>

            {/* Action Buttons: Add to Cart & Buy Now */}
            <div className="space-y-3 pt-2">
              {error && (
                <div className="bg-[#FDF2F2] border-l-2 border-[#D93838] text-[#9A2222] px-4 py-2.5 text-xs font-mono">
                  {error}
                </div>
              )}
              {success && (
                <div className="bg-[#F2F8F4] border-l-2 border-[#1E7E34] text-[#155724] px-4 py-2.5 text-xs font-mono">
                  {success}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  onClick={handleAddToCart}
                  disabled={cartLoading}
                  className="w-full py-2.5 bg-white border border-[#111111] text-[#111111] hover:bg-[#F5F5F3] text-[11px] font-mono uppercase tracking-[0.18em] rounded-lg transition-all cursor-pointer disabled:opacity-50"
                >
                  {cartLoading ? 'Đang Xử Lý...' : 'Thêm Vào Giỏ'}
                </button>
                <button
                  onClick={handleBuyNow}
                  disabled={cartLoading}
                  className="w-full py-2.5 bg-[#111111] text-white hover:bg-[#2A2A2A] text-[11px] font-mono uppercase tracking-[0.18em] rounded-lg transition-all cursor-pointer shadow-sm disabled:opacity-50"
                >
                  Mua Ngay →
                </button>
              </div>

              {/* Make an Offer Button */}
              <button
                type="button"
                onClick={() => {
                  if (!token) {
                    navigate('/login')
                    return
                  }
                  setIsOfferModalOpen(true)
                }}
                className="w-full py-2.5 bg-[#FAF7F0] hover:bg-[#F3EBD8] border border-[#C5A059] text-[#7A5C1E] text-[11px] font-mono uppercase tracking-[0.18em] rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer font-medium"
              >
                <svg className="w-3.5 h-3.5 text-[#B08D44]" fill="none" stroke="currentColor" strokeWidth={1.6} viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 6h.008v.008H6V6z" />
                </svg>
                <span>Thương lượng giá</span>
              </button>

              {!token && (
                <p className="text-[11px] text-[#888888] font-mono text-center pt-1">
                  Đã có tài khoản?{' '}
                  <Link to="/login" className="text-[#111111] underline underline-offset-2 hover:text-black">
                    Đăng nhập
                  </Link>{' '}
                  để hoàn tất giao dịch bảo chứng.
                </p>
              )}
            </div>

            {/* ── Seller Reputation & Trust Dossier ── */}
            <SellerReputationCard
              sellerName={product?.seller_name}
              completedSales={product?.seller_completed_sales}
              joinedDate={product?.seller_joined}
            />

            {/* ── Trust Pillars, Specs & Description ── */}
            <ProductTrustAndSpecs product={product} badgeLabel={badgeLabel} />

          </div>
        </div>
      </main>

      <Footer />

      {/* ── Modal Đề Xuất Giá (Make an Offer) ── */}
      <MakeOfferModal
        isOpen={isOfferModalOpen}
        onClose={() => setIsOfferModalOpen(false)}
        product={product}
        onSuccess={() => {
          setSuccess('Đã gửi đề xuất giá thành công! Người bán sẽ phản hồi sớm nhất.')
        }}
      />
    </div>
  )
}
