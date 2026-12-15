import { createClient } from '@supabase/supabase-js'

export const supabaseUrl = 'https://uvtodzovoreqcqgxxdgr.supabase.co'
export const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV2dG9kem92b3JlcWNxZ3h4ZGdyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg2MzM0MzYsImV4cCI6MjA4NDIwOTQzNn0.xLkfoO6iMGS-00wgoVaxlkbG1fmmytZ_OXd7Ja3ifqM'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
