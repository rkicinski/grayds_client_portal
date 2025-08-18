-- Fix the function search path security warning
DROP FUNCTION IF EXISTS set_config(text, text, boolean);

CREATE OR REPLACE FUNCTION set_config(setting_name text, setting_value text, is_local boolean DEFAULT false)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config(setting_name, setting_value, is_local);
END;
$$;