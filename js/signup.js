document.addEventListener('DOMContentLoaded', () => {
  // Elements matching your HTML IDs
  const form = document.getElementById('signupForm');
  const passwordInput = document.getElementById('password');
  const confirmInput = document.getElementById('confirmPassword');
  const referralInput = document.getElementById('referredBy');
  const alertBox = document.getElementById('formAlert');
  const googleBtn = document.getElementById('googleBtn');
  const signupBtn = document.getElementById('signupBtn');
  const toggles = document.querySelectorAll('.toggle-password');

  // --- 1. UI: INDEPENDENT PASSWORD TOGGLES ---
  toggles.forEach(toggle => {
    toggle.addEventListener('click', () => {
      const targetId = toggle.getAttribute('data-target');
      const input = document.getElementById(targetId);
      const isPassword = input.type === 'password';
      
      input.type = isPassword ? 'text' : 'password';
      toggle.classList.toggle('fa-eye-slash', !isPassword);
      toggle.classList.toggle('fa-eye', isPassword);
      toggle.style.color = isPassword ? 'var(--neon-green)' : '#fff';
    });
  });

  // --- 2. UI: REAL-TIME STRENGTH HINTS ---
  passwordInput.addEventListener('input', () => {
    const val = passwordInput.value;
    document.getElementById('hint-len').classList.toggle('valid', val.length >= 8);
    document.getElementById('hint-cap').classList.toggle('valid', /[A-Z]/.test(val));
    document.getElementById('hint-num').classList.toggle('valid', /[0-9]/.test(val));
  });

  // --- 3. UI: 8-DIGIT REFERRAL CHECK ---
  referralInput.addEventListener('blur', async () => {
    const code = referralInput.value.trim().toUpperCase();
    
    // If empty, reset styles and return (it is optional)
    if (!code) {
      referralInput.style.borderColor = '';
      return;
    }

    if (code.length === 8) { 
      const { data } = await window.supabaseClient
        .from('profiles')
        .select('full_name')
        .eq('referral_code', code)
        .maybeSingle();

      if (data) {
        referralInput.style.borderColor = 'var(--neon-green)';
        showAlert(`Referral found: ${data.full_name}`, 'success');
      } else {
        referralInput.style.borderColor = '#ff4d4d';
        showAlert('Invalid referral code.', 'error');
      }
    }
  });

  // --- 4. ENGINE: THE SIGNUP CALL ---
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.style.display = 'none';

    const name = document.getElementById('name').value.trim();
    const contact = document.getElementById('contact').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const pass = passwordInput.value;
    const confirm = confirmInput.value;
    const referredBy = referralInput.value.trim().toUpperCase();

    // Validations
    if (!name) return showAlert('Please enter your Full Name.', 'error');
    if (!contact) return showAlert('Please enter your Email Address.', 'error');
    if (!phone) return showAlert('Please enter your Phone Number.', 'error');
    if (!pass) return showAlert('Please enter a Password.', 'error');
    if (!confirm) return showAlert('Please confirm your Password.', 'error');

    if (pass !== confirm) return showAlert('Passwords do not match.', 'error');
    if (pass.length < 8) return showAlert('Password must be 8+ characters.', 'error');

    signupBtn.innerText = "Securing Account...";
    signupBtn.disabled = true;

    // This data goes straight to the "Brain" function in Supabase
    const { error } = await window.supabaseClient.auth.signUp({
      email: contact,
      password: pass,
      options: {
        data: {
          full_name: name,
          phone: phone,
          referred_by: referredBy || null // This triggers the SQL function
        }
      }
    });

    if (error) {
      showAlert(error.message, 'error');
      signupBtn.innerText = "Create Account";
      signupBtn.disabled = false;
    } else {
      form.reset();
      showAlert('Success! Please verify your email to activate your wallet.', 'success');
      setTimeout(() => { window.location.href = 'login.html'; }, 4000);
    }
  });

  function showAlert(msg, type) {
    alertBox.textContent = msg;
    alertBox.className = `form-alert ${type}`;
    alertBox.style.display = 'block';
  }
});