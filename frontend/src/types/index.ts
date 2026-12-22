export type Role = 'guest' | 'housekeeping' | 'admin' | 'global_manager';

export interface User {
  id: string;
  full_name: string;
  email: string;
  phone?: string | null;
  role: Role;
  property_id: string | null;
  property_name?: string | null;
  property_code?: string | null;
  country?: string | null;
  timezone?: string | null;
  created_at?: string;
}

export interface Property {
  id: string;
  property_name: string;
  property_code: string;
  country: string;
  city: string;
  address?: string | null;
  timezone?: string | null;
  created_at?: string;
}

export interface LostReport {
  id: string;
  report_code: string;
  guest_id: string;
  property_id: string;
  item_name: string;
  category: string;
  description: string;
  color?: string | null;
  brand?: string | null;
  lost_date: string;
  lost_location?: string | null;
  image_url?: string | null;
  contact_information?: Record<string, string> | null;
  status: string;
  created_at: string;
  updated_at?: string;
  property_name?: string;
  property_city?: string;
  property_country?: string;
  guest_name?: string;
  guest_email?: string;
  match_count?: number;
  top_score?: number | null;
  image_signed_url?: string | null;
}

export interface FoundItem {
  id: string;
  item_code: string;
  recorded_by: string;
  property_id: string;
  item_name: string;
  category: string;
  description: string;
  color?: string | null;
  brand?: string | null;
  found_date: string;
  found_location?: string | null;
  storage_location?: string | null;
  image_url: string;
  status: string;
  created_at: string;
  updated_at?: string;
  property_name?: string;
  property_city?: string;
  property_country?: string;
  recorded_by_name?: string;
  match_count?: number;
  image_signed_url?: string | null;
}

export interface FoundCatalogItem {
  id: string;
  item_code: string;
  item_name: string;
  category: string;
  description: string;
  color?: string | null;
  brand?: string | null;
  found_date: string;
  property_id: string;
  status: 'stored' | 'matched' | string;
  created_at: string;
  property_name: string;
  property_city: string;
  property_country: string;
  image_signed_url?: string | null;
}

export interface MatchResult {
  id: string;
  lost_report_id: string;
  found_item_id: string;
  visual_similarity: number | null;
  text_similarity: number | null;
  combined_similarity: number | null;
  match_level: 'high' | 'medium' | 'low';
  review_status: 'pending' | 'approved' | 'rejected';
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  // joined
  report_code?: string;
  lost_item_name?: string;
  lost_category?: string;
  lost_description?: string;
  lost_status?: string;
  lost_image_path?: string | null;
  lost_image_url?: string | null;
  lost_property_name?: string;
  lost_city?: string;
  lost_country?: string;
  item_code?: string;
  item_name?: string;
  found_item_name?: string;
  found_category?: string;
  found_description?: string;
  found_color?: string | null;
  found_brand?: string | null;
  found_date?: string;
  found_location?: string | null;
  storage_location?: string | null;
  found_status?: string;
  found_image_path?: string | null;
  found_image_url?: string | null;
  found_property_name?: string;
  found_city?: string;
  found_country?: string;
  reviewed_by_name?: string | null;
  guest_name?: string;
  guest_id?: string;
  active_claim_id?: string | null;
}

export interface Claim {
  id: string;
  lost_report_id: string;
  found_item_id: string;
  guest_id: string;
  verification_details: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by?: string | null;
  review_notes?: string | null;
  reviewed_at?: string | null;
  created_at: string;
  updated_at?: string;
  report_code?: string;
  lost_item_name?: string;
  lost_description?: string;
  item_code?: string;
  found_item_name?: string;
  found_description?: string;
  color?: string | null;
  brand?: string | null;
  found_image_path?: string | null;
  found_image_url?: string | null;
  found_item_status?: string;
  found_property_name?: string;
  found_city?: string;
  found_country?: string;
  found_property_id?: string;
  lost_property_name?: string;
  guest_name?: string;
  guest_email?: string;
  reviewed_by_name?: string | null;
  certificate_code?: string | null;
  certificate_issued_at?: string | null;
  return_id?: string | null;
  return_status?: string | null;
  return_method?: string | null;
  return_record?: ReturnRecord | null;
}

export interface ReturnRecord {
  id: string;
  claim_id: string;
  return_method: 'pickup' | 'shipping';
  return_status: string;
  tracking_number?: string | null;
  notes?: string | null;
  processed_by?: string | null;
  returned_at?: string | null;
  created_at: string;
  updated_at?: string;
  guest_id?: string;
  lost_report_id?: string;
  found_item_id?: string;
  report_code?: string;
  lost_item_name?: string;
  lost_report_status?: string;
  item_code?: string;
  found_item_name?: string;
  found_image_url?: string | null;
  found_status?: string;
  found_property_name?: string;
  found_city?: string;
  found_country?: string;
  found_property_address?: string | null;
  guest_name?: string;
  guest_email?: string;
  processed_by_name?: string | null;
  storage_location?: string | null;
  claim_status?: string;
  certificate_code?: string | null;
  certificate_issued_at?: string | null;
  history?: Array<{ action: string; details: Record<string, unknown>; created_at: string }>;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  message: string;
  notification_type?: string | null;
  related_report_id?: string | null;
  is_read: boolean;
  created_at: string;
  report_code?: string | null;
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  per_page: number;
  unread?: number;
}
