import { createClient } from "@supabase/supabase-js";

const supabaseUrl = "https://kpsnoqebjorpruprwwjz.supabase.co";
const supabaseAnonKey = "sb_publishable_STW3R8b7Y-tOxusUC1w9Hw_5duaMuKY";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
