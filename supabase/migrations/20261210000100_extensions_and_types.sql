-- Lovenza · Migración 0100: extensiones y tipos enumerados.
create extension if not exists postgis with schema extensions;
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;  -- funciones internas: no expuestas por la API
revoke all on schema private from public;
grant usage on schema private to service_role;

create type public.user_gender as enum ('woman', 'man');
create type public.app_role as enum ('moderator', 'admin', 'superadmin');
create type public.profile_status as enum ('draft', 'pending_review', 'approved', 'rejected', 'suspended', 'banned');
create type public.verification_kind as enum ('email', 'phone', 'age');
create type public.verification_status as enum ('pending', 'approved', 'rejected', 'expired');
create type public.moderation_status as enum ('pending', 'approved', 'rejected');
create type public.availability_status as enum ('available_now', 'available_soon', 'unavailable', 'hidden');
create type public.request_policy as enum ('everyone', 'verified_only', 'nobody');
create type public.request_status as enum ('pending', 'accepted', 'rejected', 'cancelled', 'blocked');
create type public.report_status as enum ('open', 'reviewing', 'resolved', 'dismissed');
create type public.report_reason as enum ('spam', 'harassment', 'threat', 'fake_profile', 'underage', 'inappropriate_content', 'scam', 'other');
create type public.referral_status as enum ('pending', 'verified', 'rejected');
create type public.credit_tx_kind as enum ('welcome_bonus', 'referral_reward', 'referral_milestone', 'spend_boost', 'spend_feature', 'admin_adjustment', 'reversal');
create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded', 'cancelled');
