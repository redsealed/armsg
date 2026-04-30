import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://kgmpefacsttgpzoqxjxi.supabase.co";
const supabaseKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtnbXBlZmFjc3R0Z3B6b3F4anhpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzc1NjQwNjMsImV4cCI6MjA5MzE0MDA2M30.PIyWKmfsQcXXqqtf49ShVoGCN4QqqpOMWDbao94TsIs";

export const supabase = createClient(supabaseUrl, supabaseKey);