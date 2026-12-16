/**
 * Admin Dashboard — Listings Moderation Tab (`مراقبة الإعلانات`)
 * Allows authorized moderators to search, hide/reopen, or permanently delete listings.
 */
import { useMemo, useState } from 'react';
import { EyeOff, RotateCcw, Search, ShieldCheck, Trash2 } from 'lucide-react';
import { formatWilayaLabel } from '../../../data/wilayas';
import { Listing, ListingStatus, TRUCK_TYPE_MAP } from '../../../types/marketplace';
import { formatDzd } from '../../../utils/logistics';
import { formatArabicTons } from '../../../utils/arabicGrammar';

const LISTING_STATUS_LABELS: Record<ListingStatus, { label: string; color: string }> = {
  open: { label: 'مفتوح', color: 'text-[#0B6E4F]' },
  agreed: { label: 'مغلق بالاتفاق', color: 'text-amber-700' },
  completed: { label: 'مكتمل', color: 'text-slate-600' },
  cancelled: { label: 'موقوف / مخفي', color: 'text-red-700' },
};

interface AdminListingsTabProps {
  listings: Listing[];
  canModerateListings: boolean;
  onModerateListingStatus: (
    listingId: string,
    status: ListingStatus
  ) => Promise<{ ok: boolean; error?: string }>;
  onDeleteListingAdmin: (listingId: string) => Promise<{ ok: boolean; error?: string }>;
}

export function AdminListingsTab({
  listings,
  canModerateListings,
  onModerateListingStatus,
  onDeleteListingAdmin,
}: AdminListingsTabProps) {
  const [listingSearch, setListingSearch] = useState('');
  const [listingStatusFilter, setListingStatusFilter] = useState<ListingStatus | 'all'>('all');

  const filteredListings = useMemo(() => {
    const q = listingSearch.trim().toLowerCase();
    return listings.filter((item) => {
      if (listingStatusFilter !== 'all' && item.status !== listingStatusFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.ownerName.toLowerCase().includes(q) ||
        formatWilayaLabel(item.originWilayaCode).toLowerCase().includes(q) ||
        formatWilayaLabel(item.destinationWilayaCode).toLowerCase().includes(q)
      );
    });
  }, [listings, listingSearch, listingStatusFilter]);

  return (
    <div className="space-y-5">
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900">
            مراقبة الإعلانات (بضائع + روطور فارغ)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            إيقاف أي إعلان مخالف أو وهمي يخفيه فوراً من القائمة العامة للسائقين والتجار.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="بحث في الإعلانات"
            value={listingSearch}
            onChange={(e) => setListingSearch(e.target.value)}
            placeholder="ابحث بالعنوان، الولاية، أو صاحب الإعلان..."
            className="w-full min-h-[40px] pr-9 pl-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B6E4F]"
          />
        </div>
        <select
          aria-label="تصفية حسب حالة الإعلان"
          value={listingStatusFilter}
          onChange={(e) => setListingStatusFilter(e.target.value as ListingStatus | 'all')}
          className="min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
        >
          <option value="all">كل الحالات ({listings.length})</option>
          <option value="open">مفتوح</option>
          <option value="agreed">مغلق بالاتفاق</option>
          <option value="cancelled">موقوف / مخفي</option>
        </select>
      </div>

      <div className="overflow-x-auto border border-slate-200 rounded-xl">
        <table className="w-full text-right text-sm border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600">
              <th className="py-3 px-4">الإعلان والناشر</th>
              <th className="py-3 px-4">المسار والشاحنة</th>
              <th className="py-3 px-4">السعر المقترح</th>
              <th className="py-3 px-4">الحالة</th>
              <th className="py-3 px-4 text-left">إجراءات المراقبة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredListings.map((item) => {
              const statusMeta = LISTING_STATUS_LABELS[item.status];
              return (
                <tr key={item.id} className="hover:bg-slate-50/50">
                  <td className="py-3 px-4 max-w-[260px]">
                    <div className="font-semibold text-slate-900 line-clamp-1">{item.title}</div>
                    <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
                      <span>{item.ownerName}</span>
                      {item.ownerVerified && (
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0B6E4F] shrink-0" />
                      )}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700">
                    <div>
                      {formatWilayaLabel(item.originWilayaCode)} ←{' '}
                      {formatWilayaLabel(item.destinationWilayaCode)}
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {item.kind === 'empty_return' ? 'روطور فارغ' : 'طلب بضاعة'} ·{' '}
                      {TRUCK_TYPE_MAP[item.truckType].shortAr} ({formatArabicTons(item.weightTons)})
                    </div>
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {item.suggestedPriceDzd ? formatDzd(item.suggestedPriceDzd) : 'بالتفاوض'}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span className={`text-xs font-semibold ${statusMeta.color}`}>
                      {statusMeta.label}
                    </span>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap text-left">
                    <div className="inline-flex items-center gap-1.5">
                      {item.status === 'open' ? (
                        <button
                          type="button"
                          disabled={!canModerateListings}
                          onClick={() => void onModerateListingStatus(item.id, 'cancelled')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-amber-200 text-xs font-medium text-amber-800 hover:bg-amber-50 disabled:opacity-40"
                        >
                          <EyeOff className="w-3.5 h-3.5" />
                          <span>إخفاء</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={!canModerateListings}
                          onClick={() => void onModerateListingStatus(item.id, 'open')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-200 text-xs font-medium text-[#0B6E4F] hover:bg-emerald-50 disabled:opacity-40"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>إعادة فتح</span>
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={!canModerateListings}
                        onClick={() => void onDeleteListingAdmin(item.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-red-200 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-40"
                        aria-label={`حذف الإعلان ${item.title}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
