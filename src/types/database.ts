export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type ProductCondition = "new" | "used" | "refurbished";
export type ProductStatus = "draft" | "published" | "archived";
export type ShippingClass = "parcel" | "freight_ltl" | "local_pickup_only";
export type CustomerSegment = "residential" | "commercial_fleet" | "municipal";

export type OrderPaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "partially_refunded"
  | "refunded"
  | "failed"
  | "expired";

export type OrderFulfillmentStatus =
  | "pending"
  | "processing"
  | "pdi_pending"
  | "ready_to_pack"
  | "shipped"
  | "delivered"
  | "cancelled";

export type PaymentTransactionStatus =
  | "initiated"
  | "pending"
  | "paid"
  | "failed"
  | "expired"
  | "refunded";

export type CouponDiscountType = "percentage" | "fixed_cents";
export type ReviewStatus = "pending" | "approved" | "rejected";
export type ContentStatus = "draft" | "published" | "archived";
export type TradeInStatus =
  | "new"
  | "reviewing"
  | "quoted"
  | "accepted"
  | "declined";

export type InventoryMovementType =
  | "initial"
  | "manual_adjustment"
  | "order_sale"
  | "order_cancel_restock"
  | "purchase_order"
  | "csv_import";

export type RoleSlug =
  | "super_admin"
  | "store_manager"
  | "inventory_manager"
  | "order_manager"
  | "content_manager";

export type PermissionKey =
  | "dashboard.read"
  | "products.read"
  | "products.write"
  | "taxonomy.read"
  | "taxonomy.write"
  | "inventory.read"
  | "inventory.write"
  | "orders.read"
  | "orders.write"
  | "customers.read"
  | "customers.write"
  | "coupons.read"
  | "coupons.write"
  | "shipping.read"
  | "shipping.write"
  | "payments.read"
  | "payments.write"
  | "content.read"
  | "content.write"
  | "reviews.moderate"
  | "settings.read"
  | "settings.write"
  | "roles.manage"
  | "audit.read";

export interface MoonPayConfig {
  enabled: boolean;
  mode: "sandbox" | "live";
  min_order_cents: number;
  max_order_cents: number;
  enabled_regions: string[];
  restricted_regions: string[];
  settlement_mode: string;
}

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: "12";
  };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          company_name: string | null;
          phone: string | null;
          segment: CustomerSegment;
          tax_exempt: boolean;
          tax_exempt_certificate_id: string | null;
          net30_limit_cents: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          company_name?: string | null;
          phone?: string | null;
          segment?: CustomerSegment;
          tax_exempt?: boolean;
          tax_exempt_certificate_id?: string | null;
          net30_limit_cents?: number;
          is_active?: boolean;
        };
        Update: {
          email?: string;
          full_name?: string | null;
          company_name?: string | null;
          phone?: string | null;
          segment?: CustomerSegment;
          tax_exempt?: boolean;
          tax_exempt_certificate_id?: string | null;
          net30_limit_cents?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      roles: {
        Row: {
          id: string;
          slug: RoleSlug;
          name: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          slug: RoleSlug;
          name: string;
          description?: string | null;
        };
        Update: {
          slug?: RoleSlug;
          name?: string;
          description?: string | null;
        };
        Relationships: [];
      };
      permissions: {
        Row: {
          id: string;
          key: PermissionKey;
          module: string;
          description: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          key: PermissionKey;
          module: string;
          description?: string | null;
        };
        Update: {
          key?: PermissionKey;
          module?: string;
          description?: string | null;
        };
        Relationships: [];
      };
      role_permissions: {
        Row: {
          role_id: string;
          permission_id: string;
        };
        Insert: {
          role_id: string;
          permission_id: string;
        };
        Update: {
          role_id?: string;
          permission_id?: string;
        };
        Relationships: [];
      };
      user_roles: {
        Row: {
          user_id: string;
          role_id: string;
          assigned_by: string | null;
          assigned_at: string;
        };
        Insert: {
          user_id: string;
          role_id: string;
          assigned_by?: string | null;
        };
        Update: {
          user_id?: string;
          role_id?: string;
          assigned_by?: string | null;
        };
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          metadata: Json;
          ip_address: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          actor_id?: string | null;
          action: string;
          entity_type: string;
          entity_id?: string | null;
          metadata?: Json;
          ip_address?: string | null;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      brands: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          description: string | null;
          website_url: string | null;
          is_featured: boolean;
          is_active: boolean;
          sort_order: number;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          logo_url?: string | null;
          description?: string | null;
          website_url?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Update: {
          name?: string;
          slug?: string;
          logo_url?: string | null;
          description?: string | null;
          website_url?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          parent_id: string | null;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          is_featured: boolean;
          is_active: boolean;
          sort_order: number;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          parent_id?: string | null;
          name: string;
          slug: string;
          description?: string | null;
          image_url?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Update: {
          parent_id?: string | null;
          name?: string;
          slug?: string;
          description?: string | null;
          image_url?: string | null;
          is_featured?: boolean;
          is_active?: boolean;
          sort_order?: number;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          sku: string;
          mpn: string | null;
          cross_reference_mpns: string[];
          name: string;
          slug: string;
          brand_id: string | null;
          category_id: string | null;
          condition: ProductCondition;
          status: ProductStatus;
          short_description: string | null;
          description: string | null;
          specifications: Json;
          price_cents: number;
          sale_price_cents: number | null;
          cost_cents: number | null;
          shipping_class: ShippingClass;
          weight_lbs: number | null;
          is_featured: boolean;
          is_bestseller: boolean;
          moonpay_eligible: boolean;
          used_year: number | null;
          used_hours: number | null;
          used_inspection_notes: string | null;
          seo_title: string | null;
          seo_description: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          sku: string;
          mpn?: string | null;
          cross_reference_mpns?: string[];
          name: string;
          slug: string;
          brand_id?: string | null;
          category_id?: string | null;
          condition?: ProductCondition;
          status?: ProductStatus;
          short_description?: string | null;
          description?: string | null;
          specifications?: Json;
          price_cents: number;
          sale_price_cents?: number | null;
          cost_cents?: number | null;
          shipping_class?: ShippingClass;
          weight_lbs?: number | null;
          is_featured?: boolean;
          is_bestseller?: boolean;
          moonpay_eligible?: boolean;
          used_year?: number | null;
          used_hours?: number | null;
          used_inspection_notes?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          published_at?: string | null;
        };
        Update: {
          sku?: string;
          mpn?: string | null;
          cross_reference_mpns?: string[];
          name?: string;
          slug?: string;
          brand_id?: string | null;
          category_id?: string | null;
          condition?: ProductCondition;
          status?: ProductStatus;
          short_description?: string | null;
          description?: string | null;
          specifications?: Json;
          price_cents?: number;
          sale_price_cents?: number | null;
          cost_cents?: number | null;
          shipping_class?: ShippingClass;
          weight_lbs?: number | null;
          is_featured?: boolean;
          is_bestseller?: boolean;
          moonpay_eligible?: boolean;
          used_year?: number | null;
          used_hours?: number | null;
          used_inspection_notes?: string | null;
          seo_title?: string | null;
          seo_description?: string | null;
          published_at?: string | null;
        };
        Relationships: [];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          url: string;
          alt_text: string | null;
          sort_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          url: string;
          alt_text?: string | null;
          sort_order?: number;
          is_primary?: boolean;
        };
        Update: {
          url?: string;
          alt_text?: string | null;
          sort_order?: number;
          is_primary?: boolean;
        };
        Relationships: [];
      };
      inventory: {
        Row: {
          product_id: string;
          quantity_on_hand: number;
          quantity_reserved: number;
          reorder_point: number;
          warehouse_bin: string | null;
          track_inventory: boolean;
          allow_backorder: boolean;
          updated_at: string;
        };
        Insert: {
          product_id: string;
          quantity_on_hand?: number;
          quantity_reserved?: number;
          reorder_point?: number;
          warehouse_bin?: string | null;
          track_inventory?: boolean;
          allow_backorder?: boolean;
        };
        Update: {
          quantity_on_hand?: number;
          quantity_reserved?: number;
          reorder_point?: number;
          warehouse_bin?: string | null;
          track_inventory?: boolean;
          allow_backorder?: boolean;
        };
        Relationships: [];
      };
      equipment_types: {
        Row: {
          id: string;
          name: string;
          slug: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          slug?: string;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      equipment_models: {
        Row: {
          id: string;
          brand_id: string;
          equipment_type_id: string;
          model_number: string;
          model_name: string;
          slug: string;
          year_start: number | null;
          year_end: number | null;
          deck_size_inches: number | null;
          engine_spec: string | null;
          transaxle_spec: string | null;
          notes: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          brand_id: string;
          equipment_type_id: string;
          model_number: string;
          model_name: string;
          slug: string;
          year_start?: number | null;
          year_end?: number | null;
          deck_size_inches?: number | null;
          engine_spec?: string | null;
          transaxle_spec?: string | null;
          notes?: string | null;
          is_active?: boolean;
        };
        Update: {
          brand_id?: string;
          equipment_type_id?: string;
          model_number?: string;
          model_name?: string;
          slug?: string;
          year_start?: number | null;
          year_end?: number | null;
          deck_size_inches?: number | null;
          engine_spec?: string | null;
          transaxle_spec?: string | null;
          notes?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      product_compatibility: {
        Row: {
          product_id: string;
          equipment_model_id: string;
          fitment_notes: string | null;
          is_verified: boolean;
          created_at: string;
        };
        Insert: {
          product_id: string;
          equipment_model_id: string;
          fitment_notes?: string | null;
          is_verified?: boolean;
        };
        Update: {
          fitment_notes?: string | null;
          is_verified?: boolean;
        };
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: number;
          store_name: string;
          tagline: string;
          logo_url: string | null;
          support_email: string;
          support_phone: string;
          address_line: string;
          operating_hours: string;
          currency: string;
          default_tax_rate_bps: number;
          announcement_tag: string;
          announcement_message: string;
          announcement_active: boolean;
          free_ground_threshold_cents: number;
          flat_ltl_rate_cents: number;
          same_day_cutoff_label: string;
          will_call_enabled: boolean;
          auto_tax_exempt_fleet: boolean;
          moonpay_config: Json;
          social_links: Json;
          email_settings: Json;
          updated_at: string;
        };
        Insert: {
          id?: number;
          store_name?: string;
          tagline?: string;
          logo_url?: string | null;
          support_email?: string;
          support_phone?: string;
          address_line?: string;
          operating_hours?: string;
          currency?: string;
          default_tax_rate_bps?: number;
          announcement_tag?: string;
          announcement_message?: string;
          announcement_active?: boolean;
          free_ground_threshold_cents?: number;
          flat_ltl_rate_cents?: number;
          same_day_cutoff_label?: string;
          will_call_enabled?: boolean;
          auto_tax_exempt_fleet?: boolean;
          moonpay_config?: Json;
          social_links?: Json;
          email_settings?: Json;
        };
        Update: {
          store_name?: string;
          tagline?: string;
          logo_url?: string | null;
          support_email?: string;
          support_phone?: string;
          address_line?: string;
          operating_hours?: string;
          currency?: string;
          default_tax_rate_bps?: number;
          announcement_tag?: string;
          announcement_message?: string;
          announcement_active?: boolean;
          free_ground_threshold_cents?: number;
          flat_ltl_rate_cents?: number;
          same_day_cutoff_label?: string;
          will_call_enabled?: boolean;
          auto_tax_exempt_fleet?: boolean;
          moonpay_config?: Json;
          social_links?: Json;
          email_settings?: Json;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      is_admin: {
        Args: { uid?: string };
        Returns: boolean;
      };
      has_role: {
        Args: { role_slug: string; uid?: string };
        Returns: boolean;
      };
      has_permission: {
        Args: { perm_key: string; uid?: string };
        Returns: boolean;
      };
      generate_order_number: {
        Args: Record<PropertyKey, never>;
        Returns: string;
      };
      adjust_inventory: {
        Args: {
          p_product_id: string;
          p_delta: number;
          p_movement_type: InventoryMovementType;
          p_reason?: string;
          p_reference_id?: string;
          p_actor_id?: string;
        };
        Returns: number;
      };
      deduct_order_inventory: {
        Args: {
          p_order_id: string;
          p_actor_id?: string;
        };
        Returns: boolean;
      };
    };
    Enums: {
      product_condition: ProductCondition;
      product_status: ProductStatus;
      shipping_class: ShippingClass;
      customer_segment: CustomerSegment;
      order_payment_status: OrderPaymentStatus;
      order_fulfillment_status: OrderFulfillmentStatus;
      payment_transaction_status: PaymentTransactionStatus;
      coupon_discount_type: CouponDiscountType;
      review_status: ReviewStatus;
      content_status: ContentStatus;
      trade_in_status: TradeInStatus;
      inventory_movement_type: InventoryMovementType;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
