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

export type JunkyardUnitStatus = "active" | "sold" | "archived";
export type PullRequestStatus = "new" | "reviewing" | "quoted" | "pulled" | "closed";
export type InquiryStatus = "new" | "replied" | "closed";
export type SupportConversationStatus = "open" | "waiting_customer" | "resolved";
export type SupportSenderRole = "customer" | "admin";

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
          part_system: string | null;
          part_type: string | null;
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
          part_system?: string | null;
          part_type?: string | null;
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
          part_system?: string | null;
          part_type?: string | null;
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
      inventory_movements: {
        Row: {
          id: string;
          product_id: string;
          delta: number;
          quantity_after: number;
          movement_type: InventoryMovementType;
          reference_id: string | null;
          reason: string | null;
          actor_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          delta: number;
          quantity_after: number;
          movement_type: InventoryMovementType;
          reference_id?: string | null;
          reason?: string | null;
          actor_id?: string | null;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      media: {
        Row: {
          id: string;
          bucket: string;
          storage_path: string;
          public_url: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          alt_text: string | null;
          uploaded_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          bucket?: string;
          storage_path: string;
          public_url: string;
          file_name: string;
          mime_type: string;
          size_bytes: number;
          alt_text?: string | null;
          uploaded_by?: string | null;
        };
        Update: {
          alt_text?: string | null;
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
          series_name: string | null;
          sort_order: number;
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
          series_name?: string | null;
          sort_order?: number;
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
          series_name?: string | null;
          sort_order?: number;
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
      addresses: {
        Row: {
          id: string;
          user_id: string;
          label: string | null;
          full_name: string;
          company: string | null;
          line1: string;
          line2: string | null;
          city: string;
          state: string;
          postal_code: string;
          country: string;
          phone: string | null;
          is_default_shipping: boolean;
          is_default_billing: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          label?: string | null;
          full_name: string;
          company?: string | null;
          line1: string;
          line2?: string | null;
          city: string;
          state: string;
          postal_code: string;
          country?: string;
          phone?: string | null;
          is_default_shipping?: boolean;
          is_default_billing?: boolean;
        };
        Update: {
          label?: string | null;
          full_name?: string;
          company?: string | null;
          line1?: string;
          line2?: string | null;
          city?: string;
          state?: string;
          postal_code?: string;
          country?: string;
          phone?: string | null;
          is_default_shipping?: boolean;
          is_default_billing?: boolean;
        };
        Relationships: [];
      };
      coupons: {
        Row: {
          id: string;
          code: string;
          description: string | null;
          discount_type: CouponDiscountType;
          discount_value: number;
          min_order_cents: number;
          max_discount_cents: number | null;
          usage_limit: number | null;
          per_customer_limit: number;
          usage_count: number;
          starts_at: string | null;
          expires_at: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          description?: string | null;
          discount_type: CouponDiscountType;
          discount_value: number;
          min_order_cents?: number;
          max_discount_cents?: number | null;
          usage_limit?: number | null;
          per_customer_limit?: number;
          usage_count?: number;
          starts_at?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
        };
        Update: {
          code?: string;
          description?: string | null;
          discount_type?: CouponDiscountType;
          discount_value?: number;
          min_order_cents?: number;
          max_discount_cents?: number | null;
          usage_limit?: number | null;
          per_customer_limit?: number;
          usage_count?: number;
          starts_at?: string | null;
          expires_at?: string | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      carts: {
        Row: {
          id: string;
          user_id: string | null;
          session_token: string | null;
          coupon_id: string | null;
          expires_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          session_token?: string | null;
          coupon_id?: string | null;
          expires_at?: string;
        };
        Update: {
          user_id?: string | null;
          session_token?: string | null;
          coupon_id?: string | null;
          expires_at?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          product_id: string;
          quantity: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          cart_id: string;
          product_id: string;
          quantity: number;
        };
        Update: {
          quantity?: number;
        };
        Relationships: [];
      };
      wishlists: {
        Row: {
          id: string;
          user_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
        };
        Update: {
          user_id?: string;
        };
        Relationships: [];
      };
      wishlist_items: {
        Row: {
          id: string;
          wishlist_id: string;
          product_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          wishlist_id: string;
          product_id: string;
        };
        Update: {
          wishlist_id?: string;
          product_id?: string;
        };
        Relationships: [];
      };
      shipping_zones: {
        Row: {
          id: string;
          name: string;
          countries: string[];
          states: string[];
          is_default: boolean;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          countries?: string[];
          states?: string[];
          is_default?: boolean;
          is_active?: boolean;
        };
        Update: {
          name?: string;
          countries?: string[];
          states?: string[];
          is_default?: boolean;
          is_active?: boolean;
        };
        Relationships: [];
      };
      shipping_methods: {
        Row: {
          id: string;
          zone_id: string;
          code: string;
          name: string;
          description: string | null;
          shipping_class: ShippingClass;
          base_rate_cents: number;
          free_over_cents: number | null;
          estimated_days_min: number | null;
          estimated_days_max: number | null;
          is_pickup: boolean;
          is_active: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          zone_id: string;
          code: string;
          name: string;
          description?: string | null;
          shipping_class?: ShippingClass;
          base_rate_cents?: number;
          free_over_cents?: number | null;
          estimated_days_min?: number | null;
          estimated_days_max?: number | null;
          is_pickup?: boolean;
          is_active?: boolean;
          sort_order?: number;
        };
        Update: {
          code?: string;
          name?: string;
          description?: string | null;
          shipping_class?: ShippingClass;
          base_rate_cents?: number;
          free_over_cents?: number | null;
          estimated_days_min?: number | null;
          estimated_days_max?: number | null;
          is_pickup?: boolean;
          is_active?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      shipping_rates: {
        Row: {
          id: string;
          method_id: string;
          min_weight_lbs: number;
          max_weight_lbs: number | null;
          min_subtotal_cents: number;
          max_subtotal_cents: number | null;
          rate_cents: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          method_id: string;
          min_weight_lbs?: number;
          max_weight_lbs?: number | null;
          min_subtotal_cents?: number;
          max_subtotal_cents?: number | null;
          rate_cents: number;
        };
        Update: {
          min_weight_lbs?: number;
          max_weight_lbs?: number | null;
          min_subtotal_cents?: number;
          max_subtotal_cents?: number | null;
          rate_cents?: number;
        };
        Relationships: [];
      };
      coupon_redemptions: {
        Row: {
          id: string;
          coupon_id: string;
          order_id: string;
          user_id: string | null;
          discount_applied_cents: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          coupon_id: string;
          order_id: string;
          user_id?: string | null;
          discount_applied_cents: number;
        };
        Update: Record<string, never>;
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: string;
          user_id: string | null;
          customer_email: string;
          customer_phone: string | null;
          customer_name: string;
          shipping_address_snapshot: Json;
          billing_address_snapshot: Json;
          shipping_method_snapshot: Json;
          coupon_code_snapshot: string | null;
          subtotal_cents: number;
          discount_cents: number;
          shipping_cents: number;
          tax_cents: number;
          total_cents: number;
          currency: string;
          payment_status: OrderPaymentStatus;
          fulfillment_status: OrderFulfillmentStatus;
          inventory_deducted: boolean;
          customer_notes: string | null;
          internal_notes: string | null;
          paid_at: string | null;
          cancelled_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_number: string;
          user_id?: string | null;
          customer_email: string;
          customer_phone?: string | null;
          customer_name: string;
          shipping_address_snapshot: Json;
          billing_address_snapshot: Json;
          shipping_method_snapshot: Json;
          coupon_code_snapshot?: string | null;
          subtotal_cents: number;
          discount_cents?: number;
          shipping_cents?: number;
          tax_cents?: number;
          total_cents: number;
          currency?: string;
          payment_status?: OrderPaymentStatus;
          fulfillment_status?: OrderFulfillmentStatus;
          inventory_deducted?: boolean;
          customer_notes?: string | null;
          internal_notes?: string | null;
          paid_at?: string | null;
          cancelled_at?: string | null;
        };
        Update: {
          payment_status?: OrderPaymentStatus;
          fulfillment_status?: OrderFulfillmentStatus;
          inventory_deducted?: boolean;
          internal_notes?: string | null;
          paid_at?: string | null;
          cancelled_at?: string | null;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          product_title: string;
          product_slug: string | null;
          sku: string;
          mpn: string | null;
          condition: ProductCondition;
          shipping_class: ShippingClass;
          image_url: string | null;
          unit_price_cents: number;
          quantity: number;
          line_total_cents: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          product_id?: string | null;
          product_title: string;
          product_slug?: string | null;
          sku: string;
          mpn?: string | null;
          condition?: ProductCondition;
          shipping_class?: ShippingClass;
          image_url?: string | null;
          unit_price_cents: number;
          quantity: number;
          line_total_cents: number;
        };
        Update: {
          quantity?: number;
          line_total_cents?: number;
        };
        Relationships: [];
      };
      shipments: {
        Row: {
          id: string;
          order_id: string;
          carrier: string | null;
          service_level: string | null;
          tracking_number: string | null;
          tracking_url: string | null;
          bol_number: string | null;
          is_ltl_freight: boolean;
          shipped_at: string | null;
          delivered_at: string | null;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          carrier?: string | null;
          service_level?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          bol_number?: string | null;
          is_ltl_freight?: boolean;
          shipped_at?: string | null;
          delivered_at?: string | null;
          notes?: string | null;
        };
        Update: {
          carrier?: string | null;
          service_level?: string | null;
          tracking_number?: string | null;
          tracking_url?: string | null;
          bol_number?: string | null;
          is_ltl_freight?: boolean;
          shipped_at?: string | null;
          delivered_at?: string | null;
          notes?: string | null;
        };
        Relationships: [];
      };
      payments: {
        Row: {
          id: string;
          order_id: string;
          provider: string;
          provider_session_id: string | null;
          provider_transaction_id: string | null;
          idempotency_key: string;
          amount_cents: number;
          fee_cents: number;
          net_cents: number | null;
          currency: string;
          settlement_mode: string | null;
          status: PaymentTransactionStatus;
          raw_payload: Json;
          webhook_received_at: string | null;
          paid_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          order_id: string;
          provider: string;
          provider_session_id?: string | null;
          provider_transaction_id?: string | null;
          idempotency_key: string;
          amount_cents: number;
          fee_cents?: number;
          net_cents?: number | null;
          currency?: string;
          settlement_mode?: string | null;
          status?: PaymentTransactionStatus;
          raw_payload?: Json;
          webhook_received_at?: string | null;
          paid_at?: string | null;
        };
        Update: {
          provider_session_id?: string | null;
          provider_transaction_id?: string | null;
          status?: PaymentTransactionStatus;
          raw_payload?: Json;
          webhook_received_at?: string | null;
          paid_at?: string | null;
        };
        Relationships: [];
      };
      newsletter_subscribers: {
        Row: {
          id: string;
          email: string;
          source: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          source?: string;
          is_active?: boolean;
        };
        Update: {
          source?: string;
          is_active?: boolean;
        };
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          product_id: string | null;
          user_id: string | null;
          author_name: string;
          rating: number;
          title: string | null;
          body: string;
          is_verified_purchase: boolean;
          status: ReviewStatus;
          rejection_reason: string | null;
          experience_date: string | null;
          submitter_ip_hash: string | null;
          moderated_by: string | null;
          moderated_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          product_id?: string | null;
          user_id?: string | null;
          author_name: string;
          rating: number;
          title?: string | null;
          body: string;
          is_verified_purchase?: boolean;
          status?: ReviewStatus;
          rejection_reason?: string | null;
          experience_date?: string | null;
          submitter_ip_hash?: string | null;
          moderated_by?: string | null;
          moderated_at?: string | null;
        };
        Update: {
          status?: ReviewStatus;
          rejection_reason?: string | null;
          experience_date?: string | null;
          moderated_by?: string | null;
          moderated_at?: string | null;
          title?: string | null;
          body?: string;
        };
        Relationships: [];
      };
      blog_posts: {
        Row: {
          id: string;
          title: string;
          slug: string;
          excerpt: string | null;
          content_md: string;
          cover_image_url: string | null;
          category: string;
          author_name: string;
          status: ContentStatus;
          seo_title: string | null;
          seo_description: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          excerpt?: string | null;
          content_md: string;
          cover_image_url?: string | null;
          category?: string;
          author_name?: string;
          status?: ContentStatus;
          seo_title?: string | null;
          seo_description?: string | null;
          published_at?: string | null;
        };
        Update: {
          title?: string;
          slug?: string;
          excerpt?: string | null;
          content_md?: string;
          cover_image_url?: string | null;
          category?: string;
          author_name?: string;
          status?: ContentStatus;
          seo_title?: string | null;
          seo_description?: string | null;
          published_at?: string | null;
        };
        Relationships: [];
      };
      pages: {
        Row: {
          id: string;
          title: string;
          slug: string;
          content_md: string;
          status: ContentStatus;
          seo_title: string | null;
          seo_description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          title: string;
          slug: string;
          content_md: string;
          status?: ContentStatus;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Update: {
          title?: string;
          slug?: string;
          content_md?: string;
          status?: ContentStatus;
          seo_title?: string | null;
          seo_description?: string | null;
        };
        Relationships: [];
      };
      faqs: {
        Row: {
          id: string;
          category: string;
          question: string;
          answer: string;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          category?: string;
          question: string;
          answer: string;
          sort_order?: number;
          is_active?: boolean;
        };
        Update: {
          category?: string;
          question?: string;
          answer?: string;
          sort_order?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      trade_in_requests: {
        Row: {
          id: string;
          user_id: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string | null;
          brand_name: string;
          model_number: string;
          equipment_year: number | null;
          estimated_hours: number | null;
          condition_summary: string | null;
          notes: string | null;
          status: TradeInStatus;
          quoted_cents: number | null;
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone?: string | null;
          brand_name: string;
          model_number: string;
          equipment_year?: number | null;
          estimated_hours?: number | null;
          condition_summary?: string | null;
          notes?: string | null;
          status?: TradeInStatus;
          quoted_cents?: number | null;
          admin_notes?: string | null;
        };
        Update: {
          status?: TradeInStatus;
          quoted_cents?: number | null;
          admin_notes?: string | null;
        };
        Relationships: [];
      };
      junkyard_units: {
        Row: {
          id: string;
          yard_stock_number: string;
          year: number;
          brand_id: string | null;
          brand_name_snapshot: string;
          brand_slug_snapshot: string;
          model: string;
          equipment_type: string;
          deck_size: string;
          engine_info: string;
          donor_reason: string;
          yard_row: string;
          good_parts: string[];
          whole_chassis_price_cents: number | null;
          image_url: string;
          status: JunkyardUnitStatus;
          arrived_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          yard_stock_number: string;
          year: number;
          brand_id?: string | null;
          brand_name_snapshot: string;
          brand_slug_snapshot: string;
          model: string;
          equipment_type?: string;
          deck_size: string;
          engine_info: string;
          donor_reason: string;
          yard_row?: string;
          good_parts?: string[];
          whole_chassis_price_cents?: number | null;
          image_url?: string;
          status?: JunkyardUnitStatus;
          arrived_at?: string;
        };
        Update: {
          yard_stock_number?: string;
          year?: number;
          brand_id?: string | null;
          brand_name_snapshot?: string;
          brand_slug_snapshot?: string;
          model?: string;
          equipment_type?: string;
          deck_size?: string;
          engine_info?: string;
          donor_reason?: string;
          yard_row?: string;
          good_parts?: string[];
          whole_chassis_price_cents?: number | null;
          image_url?: string;
          status?: JunkyardUnitStatus;
        };
        Relationships: [];
      };
      junkyard_pull_requests: {
        Row: {
          id: string;
          ticket_code: string;
          user_id: string | null;
          junkyard_unit_id: string | null;
          requester_name: string;
          requester_contact: string;
          mower_brand: string | null;
          mower_model: string | null;
          donor_stock_number: string | null;
          part_needed: string;
          status: PullRequestStatus;
          quoted_cents: number | null;
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          ticket_code: string;
          user_id?: string | null;
          junkyard_unit_id?: string | null;
          requester_name: string;
          requester_contact: string;
          mower_brand?: string | null;
          mower_model?: string | null;
          donor_stock_number?: string | null;
          part_needed: string;
          status?: PullRequestStatus;
          quoted_cents?: number | null;
          admin_notes?: string | null;
        };
        Update: {
          status?: PullRequestStatus;
          quoted_cents?: number | null;
          admin_notes?: string | null;
        };
        Relationships: [];
      };
      contact_inquiries: {
        Row: {
          id: string;
          user_id: string | null;
          full_name: string;
          email: string;
          phone: string | null;
          topic: string;
          equipment_brand: string | null;
          model_or_mpn: string | null;
          message: string;
          status: InquiryStatus;
          admin_notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          full_name: string;
          email: string;
          phone?: string | null;
          topic?: string;
          equipment_brand?: string | null;
          model_or_mpn?: string | null;
          message: string;
          status?: InquiryStatus;
          admin_notes?: string | null;
        };
        Update: {
          status?: InquiryStatus;
          admin_notes?: string | null;
        };
        Relationships: [];
      };
      support_conversations: {
        Row: {
          id: string;
          access_token: string;
          user_id: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string | null;
          subject: string;
          page_url: string | null;
          page_title: string | null;
          status: SupportConversationStatus;
          unread_by_admin: number;
          unread_by_customer: number;
          last_message_preview: string | null;
          last_message_sender: SupportSenderRole;
          last_message_at: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          access_token: string;
          user_id?: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone?: string | null;
          subject?: string;
          page_url?: string | null;
          page_title?: string | null;
          status?: SupportConversationStatus;
          unread_by_admin?: number;
          unread_by_customer?: number;
          last_message_preview?: string | null;
          last_message_sender?: SupportSenderRole;
          last_message_at?: string;
        };
        Update: {
          status?: SupportConversationStatus;
          unread_by_admin?: number;
          unread_by_customer?: number;
          last_message_preview?: string | null;
          last_message_sender?: SupportSenderRole;
          last_message_at?: string;
          subject?: string;
        };
        Relationships: [];
      };
      support_messages: {
        Row: {
          id: string;
          conversation_id: string;
          sender_role: SupportSenderRole;
          sender_name: string;
          sender_user_id: string | null;
          body: string;
          email_sent: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          conversation_id: string;
          sender_role: SupportSenderRole;
          sender_name: string;
          sender_user_id?: string | null;
          body: string;
          email_sent?: boolean;
        };
        Update: {
          email_sent?: boolean;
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
      junkyard_unit_status: JunkyardUnitStatus;
      pull_request_status: PullRequestStatus;
      inquiry_status: InquiryStatus;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
