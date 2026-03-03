-- 1. DROP EXISTING RESTRICTIVE POLICIES (To replace them with Admin-aware ones)
drop policy if exists "Users can view own profile" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can view own transactions" on public.transactions;
drop policy if exists "Users can insert transactions" on public.transactions;
drop policy if exists "Users can view own investments" on public.investments;
drop policy if exists "Users can insert investments" on public.investments;

-- 2. PROFILES POLICIES
-- Users see themselves, Admins see everyone
create policy "Profiles View Policy" on public.profiles for select 
using (auth.uid() = id or (select role from public.profiles where id = auth.uid()) = 'admin');

-- Users update themselves, Admins update everyone (for bans/balance)
create policy "Profiles Update Policy" on public.profiles for update 
using (auth.uid() = id or (select role from public.profiles where id = auth.uid()) = 'admin');

-- 3. TRANSACTIONS POLICIES
-- Users see own, Admins see all
create policy "Transactions View Policy" on public.transactions for select 
using (auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin');

-- Users insert own (deposits/withdrawals), Admins insert bonuses
create policy "Transactions Insert Policy" on public.transactions for insert 
with check (auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin');

-- Admins can update status (Approve/Reject)
create policy "Transactions Update Policy" on public.transactions for update 
using ((select role from public.profiles where id = auth.uid()) = 'admin');

-- 4. INVESTMENTS POLICIES
create policy "Investments View Policy" on public.investments for select 
using (auth.uid() = user_id or (select role from public.profiles where id = auth.uid()) = 'admin');

create policy "Investments Insert Policy" on public.investments for insert 
with check (auth.uid() = user_id);

-- 5. STORAGE POLICIES (For Deposit Proofs)
-- Ensure you have a bucket named 'deposits' created in Supabase Storage
-- Policy: "Give users access to upload, Admins access to view"
-- (You usually set this in the Storage UI, but ensure 'public' is false and RLS is on)