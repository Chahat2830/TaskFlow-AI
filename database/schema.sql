
-- ==========================================
-- TaskFlow AI Database Schema
-- ==========================================

-- 1. Boards
CREATE TABLE IF NOT EXISTS public.boards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL DEFAULT auth.uid()
        REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Lists
CREATE TABLE IF NOT EXISTS public.lists (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    board_id UUID NOT NULL
        REFERENCES public.boards(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Cards
CREATE TABLE IF NOT EXISTS public.cards (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    list_id UUID NOT NULL
        REFERENCES public.lists(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    priority TEXT NOT NULL DEFAULT 'medium'
        CHECK (priority IN ('low', 'medium', 'high')),
    due_date DATE,
    position INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Database indexes
CREATE INDEX IF NOT EXISTS idx_boards_user_id
ON public.boards(user_id);

CREATE INDEX IF NOT EXISTS idx_lists_board_id
ON public.lists(board_id);

CREATE INDEX IF NOT EXISTS idx_cards_list_id
ON public.cards(list_id);

-- 5. Enable Row Level Security
ALTER TABLE public.boards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cards ENABLE ROW LEVEL SECURITY;

-- 6. Board security policy
CREATE POLICY "Users manage own boards"
ON public.boards
FOR ALL
TO authenticated
USING (user_id = (SELECT auth.uid()))
WITH CHECK (user_id = (SELECT auth.uid()));

-- 7. List security policy
CREATE POLICY "Users manage own lists"
ON public.lists
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.boards b
        WHERE b.id = lists.board_id
        AND b.user_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.boards b
        WHERE b.id = lists.board_id
        AND b.user_id = (SELECT auth.uid())
    )
);

-- 8. Card security policy
CREATE POLICY "Users manage own cards"
ON public.cards
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.lists l
        JOIN public.boards b ON b.id = l.board_id
        WHERE l.id = cards.list_id
        AND b.user_id = (SELECT auth.uid())
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.lists l
        JOIN public.boards b ON b.id = l.board_id
        WHERE l.id = cards.list_id
        AND b.user_id = (SELECT auth.uid())
    )
);

-- ==========================================
-- TaskFlow AI: Atomic Card Movement
-- ==========================================

CREATE OR REPLACE FUNCTION public.move_cards(
    p_board_id UUID,
    p_cards JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
    v_card RECORD;
BEGIN

    -- Verify board ownership
    IF NOT EXISTS (
        SELECT 1
        FROM public.boards
        WHERE id = p_board_id
        AND user_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Access denied';
    END IF;

    -- Validate input
    IF p_cards IS NULL
       OR jsonb_typeof(p_cards) <> 'array' THEN
        RAISE EXCEPTION 'Invalid card data';
    END IF;

    -- Update cards and their positions
    FOR v_card IN
        SELECT *
        FROM jsonb_to_recordset(p_cards)
        AS x(
            id UUID,
            list_id UUID,
            position INTEGER
        )
    LOOP

        -- Validate card position
        IF v_card.position IS NULL
           OR v_card.position < 0 THEN
            RAISE EXCEPTION 'Invalid position';
        END IF;

        -- Verify target list belongs to board
        IF NOT EXISTS (
            SELECT 1
            FROM public.lists
            WHERE id = v_card.list_id
            AND board_id = p_board_id
        ) THEN
            RAISE EXCEPTION 'Invalid target list';
        END IF;

        -- Update card only within its own board
        UPDATE public.cards AS c
        SET
            list_id = v_card.list_id,
            position = v_card.position
        WHERE c.id = v_card.id
        AND EXISTS (
            SELECT 1
            FROM public.lists AS l
            WHERE l.id = c.list_id
            AND l.board_id = p_board_id
        );

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Card not found';
        END IF;

    END LOOP;

END;
$$;

-- Restrict function permissions
REVOKE ALL
ON FUNCTION public.move_cards(UUID, JSONB)
FROM PUBLIC, anon;

GRANT EXECUTE
ON FUNCTION public.move_cards(UUID, JSONB)
TO authenticated;

-- Refresh API schema
NOTIFY pgrst, 'reload schema';
