-- Fix the function search path security warning
CREATE OR REPLACE FUNCTION public.set_project_context(project_id text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Use a simple approach: store in a custom setting
  PERFORM set_config('app.current_project_id', project_id, true);
END;
$$;