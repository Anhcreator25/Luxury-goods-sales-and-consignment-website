/**
 * Platform Global Configuration
 * Chỉnh sửa tỷ lệ hoa hồng hoặc cấu hình sàn tại đây.
 */
export const PLATFORM_CONFIG = {
  // Platform fee rate (0.05 = 5%)
  COMMISSION_RATE: 0.05,

  // Platform fee percentage (5)
  get commissionPercent() {
    return Math.round(this.COMMISSION_RATE * 100)
  },

  // Seller payout percentage (95)
  get sellerPayoutPercent() {
    return 100 - this.commissionPercent
  },
}
