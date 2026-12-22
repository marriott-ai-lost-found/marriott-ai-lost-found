import { Check, MapPin, Sparkles, X } from 'lucide-react';
import type { MatchResult } from '../types';
import { Badge, Button, ScoreBar } from './ui';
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
  const ringColor = match.match_level === 'high' ? '#059669' : match.match_level === 'medium' ? '#B9975B' : '#64748B';
  const pct = Math.max(0, Math.min(100, combined));
  return (
    <div className="group holo-frame overflow-hidden rounded-2xl border border-slate-200/70 bg-white shadow-card transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_26px_60px_-28px_rgba(56,189,248,0.55)]">
      <div className="grid gap-0 sm:grid-cols-[210px_1fr]">
        <div className="sweep-host relative h-48 overflow-hidden bg-gradient-to-br from-navy-100 to-slate-100 sm:h-full sm:min-h-[220px]">
          {match.found_image_url ? (
            <img src={match.found_image_url} alt={match.found_item_name || 'Found item'} className="h-full w-full object-cover transition duration-700 group-hover:scale-105" loading="lazy" />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-slate-400">No photo</div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-navy-950/60 via-transparent to-navy-950/20" />
          <div className="absolute left-3 top-3 flex flex-col gap-1.5">
            <Badge tone={matchLevelTone(match.match_level)} className="shadow-sm">
              <Sparkles className="h-3 w-3" /> {MATCH_LEVEL_LABELS[match.match_level] ?? match.match_level}
            </Badge>
          </div>
          <div className="absolute bottom-3 left-3 flex items-center gap-2.5">
            <div
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full shadow-lg"
              style={{ background: `conic-gradient(${ringColor} ${pct * 3.6}deg, rgba(255,255,255,0.28) 0deg)`, boxShadow: `0 0 22px 2px ${ringColor}80` }}
              title="Combined similarity"
            >
              <span className="flex h-[44px] w-[44px] items-center justify-center rounded-full bg-white/95 text-[13px] font-bold tabular-nums text-navy-900">
                {formatPercent(combined, 0)}
              </span>
            </div>
            <div className="text-white drop-shadow">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-200">Combined score</p>
              <p className="text-xs font-medium">0.6 × visual + 0.4 × text</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-navy-900">{match.found_item_name || match.item_name}</h3>
                <span className="rounded-md bg-navy-50 px-1.5 py-0.5 font-mono text-[11px] text-navy-700">{match.item_code}</span>
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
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

          <p className="line-clamp-2 text-sm leading-relaxed text-slate-600">
            {match.found_description}
            {match.found_color || match.found_brand ? (
              <span className="mt-1 block text-xs text-slate-400">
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
                    <span className="text-xs text-slate-500">Not a match</span>
                  ) : null}
                </>
              )}
              {perspective === 'staff' && match.reviewed_by_name && match.review_status !== 'pending' && (
                <span className="text-xs text-slate-500">
                  {match.review_status === 'approved' ? 'Approved' : 'Rejected'} by {match.reviewed_by_name}
                  {match.reviewed_at ? ` · ${formatDate(match.reviewed_at)}` : ''}
                </span>
              )}
            </div>
          </div>
          <p className="text-[11px] text-slate-400">Combined similarity: {formatPercent(match.combined_similarity, 1)}</p>
        </div>
      </div>
    </div>
  );
}
