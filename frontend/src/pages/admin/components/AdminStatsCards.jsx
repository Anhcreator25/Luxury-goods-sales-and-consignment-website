import React from 'react'
import { formatPrice } from '../../../utils/formatters'
import { PLATFORM_CONFIG } from '../../../config/platformConfig'

export default function AdminStatsCards({ stats, loadingStats }) {
  const cards = [
    {
      label: 'Tổng Doanh Thu',
      value: loadingStats ? '—' : formatPrice(stats.revenue),
      sub: 'Từ đơn thanh toán thành công',
      accent: 'border-t-[#C5A059]',
      dot: 'bg-[#C5A059]',
    },
    {
      label: `Hoa Hồng Sàn (${PLATFORM_CONFIG.commissionPercent}%)`,
      value: loadingStats ? '—' : formatPrice(stats.commission),
      sub: 'Thực thu từ các đơn đã giải ngân (Disbursed)',
      accent: 'border-t-[#B08D44]',
      dot: 'bg-[#B08D44]',
    },
    {
      label: 'Đơn Thành Công',
      value: loadingStats ? '—' : stats.paidOrders.toLocaleString(),
      sub: `${stats.pendingOrders} chờ • ${stats.cancelledOrders} huỷ • ${stats.orders} tổng`,
      accent: 'border-t-[#1E7E34]',
      dot: 'bg-[#1E7E34]',
    },
    {
      label: 'Sản Phẩm Đang Bán',
      value: loadingStats ? '—' : stats.products.toLocaleString(),
      sub: 'Tin đăng đang hoạt động',
      accent: 'border-t-[#334155]',
      dot: 'bg-[#334155]',
    },
  ]

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map(card => (
        <div key={card.label} className={`bg-white rounded-xl border border-[#D4D4D0] border-t-2 ${card.accent} p-5 shadow-[0_2px_10px_rgba(17,17,17,0.03)]`}>
          <p className="text-xs font-mono uppercase tracking-wider text-[#444444] mb-3 flex items-center gap-2">
            <span className={`w-1.5 h-1.5 rounded-full ${card.dot}`} />
            <span>{card.label}</span>
          </p>
          <p className="text-2xl font-bold text-[#111111] leading-none mb-2">
            {card.value}
          </p>
          <p className="text-xs text-[#888888]">{card.sub}</p>
        </div>
      ))}
    </div>
  )
}

