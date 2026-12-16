-- ==============================================================================
-- Supabase Schema for Real Estate Admin
-- Run this complete script in the Supabase SQL Editor:
-- Dashboard -> Your Project -> SQL Editor -> New Query -> Run
-- ==============================================================================

-- 1. Create properties table
CREATE TABLE IF NOT EXISTS public.properties (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT NOT NULL,
    location TEXT NOT NULL,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    purpose TEXT NOT NULL CHECK (purpose IN ('buy', 'rent')),
    type TEXT NOT NULL CHECK (type IN ('estate', 'villa', 'penthouse', 'townhouse', 'apartment', 'commercial')),
    bhk INTEGER NOT NULL DEFAULT 3,
    bedrooms INTEGER NOT NULL DEFAULT 3,
    bathrooms INTEGER NOT NULL DEFAULT 2,
    garage INTEGER NOT NULL DEFAULT 1,
    price NUMERIC NOT NULL,
    formatted_price TEXT NOT NULL,
    is_luxury BOOLEAN NOT NULL DEFAULT false,
    home_area_sqm NUMERIC NOT NULL DEFAULT 200,
    land_area_sqm NUMERIC NOT NULL DEFAULT 300,
    size TEXT NOT NULL,
    image TEXT NOT NULL,
    images TEXT[] DEFAULT ARRAY[]::TEXT[],
    description TEXT,
    features TEXT[] DEFAULT ARRAY[]::TEXT[],
    featured BOOLEAN DEFAULT false,
    specs JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ensure coordinate columns exist on pre-existing deployments
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION;
ALTER TABLE public.properties ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- 2. Grant Least-Privilege Table & Schema Privileges
-- Public/anon clients can read listings; mutations go through server-side service_role routes.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
REVOKE ALL ON TABLE public.properties FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.properties TO anon, authenticated;
GRANT ALL ON TABLE public.properties TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- 3. Enable Row Level Security (RLS) & Least-Privilege Policies
ALTER TABLE public.properties ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any to allow safe re-runs
DROP POLICY IF EXISTS "Allow public read access to properties" ON public.properties;
DROP POLICY IF EXISTS "Allow admin full access to properties" ON public.properties;
DROP POLICY IF EXISTS "Allow all for anon and authenticated" ON public.properties;
DROP POLICY IF EXISTS "Public read access to properties" ON public.properties;
DROP POLICY IF EXISTS "Service role full access to properties" ON public.properties;

-- Public & authenticated clients may only read property listings
CREATE POLICY "Public read access to properties"
ON public.properties FOR SELECT
TO anon, authenticated
USING (true);

-- Server-side admin operations use service_role
CREATE POLICY "Service role full access to properties"
ON public.properties FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 4. Create updated_at trigger
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_properties_updated ON public.properties;
CREATE TRIGGER on_properties_updated
    BEFORE UPDATE ON public.properties
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 5. Storage Bucket & Policies for realestate-bucket
INSERT INTO storage.buckets (id, name, public)
VALUES ('realestate-bucket', 'realestate-bucket', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Storage Policies for realestate-bucket (read-only for public; writes restricted to service_role)
DROP POLICY IF EXISTS "Allow public to view realestate-bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin to upload realestate-bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin to update realestate-bucket" ON storage.objects;
DROP POLICY IF EXISTS "Allow admin to delete realestate-bucket" ON storage.objects;
DROP POLICY IF EXISTS "Public read realestate-bucket" ON storage.objects;
DROP POLICY IF EXISTS "Service role manage realestate-bucket" ON storage.objects;

CREATE POLICY "Public read realestate-bucket"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'realestate-bucket');

CREATE POLICY "Service role manage realestate-bucket"
ON storage.objects FOR ALL
TO service_role
USING (bucket_id = 'realestate-bucket')
WITH CHECK (bucket_id = 'realestate-bucket');

-- 5B. Inquiries & Viewing Appointments Table (Private to service_role)
CREATE TABLE IF NOT EXISTS public.inquiries (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT DEFAULT '',
    message TEXT DEFAULT '',
    property_id TEXT,
    property_title TEXT,
    property_location TEXT,
    property_price TEXT,
    preferred_date TEXT DEFAULT '',
    preferred_time_slot TEXT DEFAULT '',
    viewing_mode TEXT DEFAULT 'in-person',
    source TEXT DEFAULT 'contact-page',
    status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'scheduled', 'closed')),
    assigned_to TEXT NOT NULL DEFAULT 'Unassigned',
    notes TEXT NOT NULL DEFAULT '',
    follow_up_date TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

REVOKE ALL ON TABLE public.inquiries FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.inquiries TO service_role;

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access to inquiries" ON public.inquiries;
CREATE POLICY "Service role full access to inquiries"
ON public.inquiries FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

DROP TRIGGER IF EXISTS on_inquiries_updated ON public.inquiries;
CREATE TRIGGER on_inquiries_updated
    BEFORE UPDATE ON public.inquiries
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- 5C. Listing Alert Subscriptions Table (Private to service_role)
CREATE TABLE IF NOT EXISTS public.listing_alerts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL DEFAULT '',
    email TEXT NOT NULL,
    purpose TEXT NOT NULL DEFAULT 'all' CHECK (purpose IN ('all', 'buy', 'rent')),
    property_type TEXT NOT NULL DEFAULT 'all' CHECK (property_type IN ('all', 'estate', 'villa', 'penthouse', 'townhouse', 'apartment', 'commercial')),
    location TEXT NOT NULL DEFAULT '',
    max_price NUMERIC,
    min_bedrooms INTEGER,
    frequency TEXT NOT NULL DEFAULT 'instant' CHECK (frequency IN ('instant', 'daily', 'weekly')),
    last_dispatched_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

REVOKE ALL ON TABLE public.listing_alerts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.listing_alerts TO service_role;

ALTER TABLE public.listing_alerts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access to listing_alerts" ON public.listing_alerts;
CREATE POLICY "Service role full access to listing_alerts"
ON public.listing_alerts FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- 5D. Visitor Listing & Photo Issue Reports (Private to service_role)
CREATE TABLE IF NOT EXISTS public.property_issue_reports (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    property_id TEXT NOT NULL,
    property_title TEXT NOT NULL,
    issue_type TEXT NOT NULL CHECK (issue_type IN ('incorrect-details', 'broken-photo', 'outdated-availability', 'map-pin')),
    description TEXT NOT NULL,
    reporter_email TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

REVOKE ALL ON TABLE public.property_issue_reports FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.property_issue_reports TO service_role;

ALTER TABLE public.property_issue_reports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Service role full access to property_issue_reports" ON public.property_issue_reports;
CREATE POLICY "Service role full access to property_issue_reports"
ON public.property_issue_reports FOR ALL
TO service_role
USING (true)
WITH CHECK (true);
