-- 1. SAFELY ADD 'role' COLUMN
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text DEFAULT 'user';

-- 2. REFRESH THE AUTOMATION LOGIC (The "Brain")
-- We use CREATE OR REPLACE to safely update the function without errors.
create or replace function public.handle_new_user()
returns trigger as $$
declare
  ref_code text;
  referrer_id uuid;
  referrer_invites int;
  new_tier text;
  user_role text := 'user'; -- Default role
begin
  -- Generate a random 8-character referral code
  ref_code := upper(substring(md5(random()::text), 1, 8));
  
  -- ⭐️ AUTO-ADMIN LOGIC: 
  -- If the email is 'admin@dreamchase.com', automatically make them an admin.
  if new.email = 'admin@dreamchase.com' then
    user_role := 'admin';
  end if;
  
  -- Create the user profile with the determined role
  insert into public.profiles (id, full_name, email, phone, referral_code, referred_by, role)
  values (new.id, new.raw_user_meta_data->>'full_name', new.email, new.raw_user_meta_data->>'phone', ref_code, new.raw_user_meta_data->>'referred_by', user_role);

  -- CHECK REFERRAL LOGIC (Standard logic)
  if new.raw_user_meta_data->>'referred_by' is not null then
    select id, invites_count into referrer_id, referrer_invites 
    from public.profiles 
    where referral_code = (new.raw_user_meta_data->>'referred_by');
    
    if referrer_id is not null then
      update public.profiles 
      set invites_count = invites_count + 1,
          earn_balance = earn_balance + 100
      where id = referrer_id;

      referrer_invites := referrer_invites + 1;
      if referrer_invites >= 20 then new_tier := 'Diamond';
      elsif referrer_invites >= 10 then new_tier := 'Gold';
      elsif referrer_invites >= 5 then new_tier := 'Silver';
      else new_tier := 'Bronze';
      end if;

      update public.profiles set tier = new_tier where id = referrer_id;

      insert into public.transactions (user_id, type, amount, description, status)
      values (referrer_id, 'referral_bonus', 100, 'Bonus for inviting ' || (new.raw_user_meta_data->>'full_name'), 'completed');
    end if;
  end if;

  return new;
end;
$$ language plpgsql security definer;

-- 3. SAFETY NET: UPDATE EXISTING USER
-- If you already created the account before running this, this command fixes it.
UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@dreamchase.com';