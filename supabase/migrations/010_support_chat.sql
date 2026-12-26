-- =============================================================================
-- 010_support_chat.sql
-- Built-in Customer Support Chat Conversations & Messages
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.support_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  access_token TEXT NOT NULL UNIQUE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT,
  subject TEXT NOT NULL DEFAULT 'Storefront Support Question',
  page_url TEXT,
  page_title TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'waiting_customer', 'resolved')),
  unread_by_admin INTEGER NOT NULL DEFAULT 1 CHECK (unread_by_admin >= 0),
  unread_by_customer INTEGER NOT NULL DEFAULT 0 CHECK (unread_by_customer >= 0),
  last_message_preview TEXT,
  last_message_sender TEXT NOT NULL DEFAULT 'customer' CHECK (last_message_sender IN ('customer', 'admin')),
  last_message_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_conversations_status_last
  ON public.support_conversations(status, last_message_at DESC);

CREATE INDEX IF NOT EXISTS idx_support_conversations_user_id
  ON public.support_conversations(user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_support_conversations_unread_admin
  ON public.support_conversations(last_message_at DESC)
  WHERE unread_by_admin > 0;

CREATE TABLE IF NOT EXISTS public.support_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.support_conversations(id) ON DELETE CASCADE,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('customer', 'admin')),
  sender_name TEXT NOT NULL,
  sender_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  body TEXT NOT NULL,
  email_sent BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_support_messages_conv_created
  ON public.support_messages(conversation_id, created_at ASC);

-- Updated-at trigger
DROP TRIGGER IF EXISTS trg_support_conversations_updated ON public.support_conversations;
CREATE TRIGGER trg_support_conversations_updated
  BEFORE UPDATE ON public.support_conversations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- =============================================================================
-- ROW LEVEL SECURITY POLICIES
-- =============================================================================

ALTER TABLE public.support_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;

-- Conversations: signed-in customers can view their own threads; staff can view/manage all.
-- Guest access is strictly mediated by server-side API validating cryptographically random access_token.
DROP POLICY IF EXISTS "Customers view own support conversations" ON public.support_conversations;
CREATE POLICY "Customers view own support conversations"
  ON public.support_conversations FOR SELECT
  TO authenticated
  USING (
    (SELECT auth.uid()) = user_id
    OR public.has_permission('orders.read')
  );

DROP POLICY IF EXISTS "Staff manage all support conversations" ON public.support_conversations;
CREATE POLICY "Staff manage all support conversations"
  ON public.support_conversations FOR ALL
  TO authenticated
  USING (public.has_permission('orders.write'))
  WITH CHECK (public.has_permission('orders.write'));

-- Messages: signed-in customers view messages in their own conversations; staff manage all.
DROP POLICY IF EXISTS "Customers view own support messages" ON public.support_messages;
CREATE POLICY "Customers view own support messages"
  ON public.support_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.support_conversations c
      WHERE c.id = support_messages.conversation_id
        AND (
          c.user_id = (SELECT auth.uid())
          OR public.has_permission('orders.read')
        )
    )
  );

DROP POLICY IF EXISTS "Staff manage all support messages" ON public.support_messages;
CREATE POLICY "Staff manage all support messages"
  ON public.support_messages FOR ALL
  TO authenticated
  USING (public.has_permission('orders.write'))
  WITH CHECK (public.has_permission('orders.write'));
