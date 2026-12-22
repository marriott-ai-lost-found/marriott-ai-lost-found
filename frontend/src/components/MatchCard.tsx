import { Check, MapPin, Sparkles, X } from 'lucide-react';
import type { MatchResult } from '../types';
import { Badge, Button, ScoreBar } from './ui';
import ScoreRing from './ScoreRing';
import { formatDate, formatPercent, FOUND_STATUS_LABELS, foundStatusTone, matchLevelTone, MATCH_LEVEL_LABELS, REVIEW_LABELS, reviewTone } from '../lib/format';

interface Props {
  match: MatchResult;
  perspective: 'guest' | 'staff';
  onClaim?: (match: MatchResult) => void;
  onReview?: (match: MatchResult, decision: 'approved' | 'rejected') => void;
  reviewing?: boolean;
}

export default function MatchCard({ match, perspective, onClaim, onReview, reviewing }: Props) {
  const combined = match.combined_similarity ?? 0;
  const ringColor = match.match_level === 'high' ? '#1F8A55' : match.match_level === 'medium' ? '#FF8D6B' : '#9A9A9A';
  const pct = Math.max(0, Math.min(100, combined));
  return (
    <div className="lux-card group overflow-hidden rounded-2xl border border-[#E3E3E3] bg-white">
      <div className="grid gap-0 sm:grid-cols-[220px_1fr]">
        <div className="relative h-52 overflow-hidden bg-[#F2F2F2] sm:h-full sm:min-h-[232px]">
          {match.found_image_url ? (
            <img src={match.found_image_url} alt={match.found_item_name || 'Found item'} className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.05]" loading="lazy" />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-[#8A8A8A]">No photo</div>
          )}
          <span className="pointer-events-none absolute inset-y-0 -left-1/2 z-10 w-1/3 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 ease-out group-hover:translate-x-[520%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/5 to-black/10" />
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            <Badge tone={matchLevelTone(match.match_level)}>
              <Sparkles className="h-3 w-3" /> {MATCH_LEVEL_LABELS[match.match_level] ?? match.match_level}
            </Badge>
          </div>
          <div className="absolute bottom-3 left-3 flex items-center gap-2.5">
            <span title="Combined similarity">
              <ScoreRing
                value={pct}
                color={ringColor}
                size={58}
                stroke={5}
                label={formatPercent(combined, 0) ?? `${Math.round(pct)}%`}
                centerBg="#FFFFFF"
                textColor="#1C1C1C"
                textSize={13}
                trackColor="rgba(255,255,255,0.25)"
              />
            </span>
            <div className="text-white">
              <p className="text-[10px] font-bold uppercase tracking-[1.2px] text-white/80">Combined score</p>
              <p className="text-[11px] font-medium text-white/75">0.6 × visual + 0.4 × text</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[18px] font-bold leading-snug text-ink">{match.found_item_name || match.item_name}</h3>
                <span className="rounded bg-[#F2F2F2] px-1.5 py-0.5 font-mono text-[11px] text-[#555]">{match.item_code}</span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#707070]">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {match.found_property_name}
                  {match.found_city ? `, ${match.found_city}` : ''}
                  {match.found_country ? `, ${match.found_country}` : ''}
                </span>
                <span>·</span>
                <span>Found {formatDate(match.found_date)}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {match.found_status && <Badge tone={foundStatusTone(match.found_status)}>{FOUND_STATUS_LABELS[match.found_status] ?? match.found_status}</Badge>}
              <Badge tone={reviewTone(match.review_status)}>{REVIEW_LABELS[match.review_status] ?? match.review_status}</Badge>
            </div>
          </div>

          <p className="line-clamp-2 text-sm leading-relaxed text-[#555]">
            {match.found_description}
            {match.found_color || match.found_brand ? (
              <span className="mt-1 block text-xs text-[#8A8A8A]">
                {[match.found_color, match.found_brand].filter(Boolean).join(' · ')}
              </span>
            ) : null}
          </p>

          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="space-y-2.5">
              <ScoreBar label="Visual similarity (CLIP)" value={match.visual_similarity} tone="navy" />
              <ScoreBar label="Text similarity (multilingual)" value={match.text_similarity} tone="gold" />
            </div>
            <div className="flex flex-wrap justify-end gap-2 sm:items-end">
              {perspective === 'staff' && onReview && match.review_status === 'pending' && (
                <>
                  <Button size="sm" variant="outline" icon={<X className="h-3.5 w-3.5" />} disabled={reviewing} onClick={() => onReview(match, 'rejected')}>
                    Reject
                  </Button>
                  <Button size="sm" variant="primary" icon={<Check className="h-3.5 w-3.5" />} disabled={reviewing} onClick={() => onReview(match, 'approved')}>
                    Approve
                  </Button>
                </>
              )}
              {perspective === 'guest' && onClaim && (
                <>
                  {match.active_claim_id ? (
                    <Badge tone="amber">Claim in progress</Badge>
                  ) : match.review_status !== 'rejected' && match.found_status !== 'returned' && match.found_status !== 'unclaimed' ? (
                    <Button size="sm" variant="gold" onClick={() => onClaim(match)}>
                      Submit claim
                    </Button>
                  ) : match.review_status === 'rejected' ? (
                    <span className="text-xs text-[#707070]">Not a match</span>
                  ) : null}
                </>
              )}
              {perspective === 'staff' && match.reviewed_by_name && match.review_status !== 'pending' && (
                <span className="text-xs text-[#707070]">
                  {match.review_status === 'approved' ? 'Approved' : 'Rejected'} by {match.reviewed_by_name}
                  {match.reviewed_at ? ` · ${formatDate(match.reviewed_at)}` : ''}
                </span>
              )}
            </div>
          </div>
          <p className="text-[11px] text-[#8A8A8A]">Combined similarity: {formatPercent(match.combined_similarity, 1)}</p>
        </div>
      </div>
    </div>
  );
}
