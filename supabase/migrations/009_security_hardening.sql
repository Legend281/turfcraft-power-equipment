-- =============================================================================
-- 009_security_hardening.sql
-- Explicitly revoke anon & authenticated EXECUTE on privileged SECURITY DEFINER RPCs
-- =============================================================================

REVOKE ALL ON FUNCTION public.adjust_inventory(UUID, INTEGER, public.inventory_movement_type, TEXT, TEXT, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.deduct_order_inventory(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.generate_order_number() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.adjust_inventory(UUID, INTEGER, public.inventory_movement_type, TEXT, TEXT, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.deduct_order_inventory(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.generate_order_number() TO service_role;
