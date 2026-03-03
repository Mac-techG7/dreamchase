document.addEventListener('DOMContentLoaded', async () => {
    // 1. Initialize User Data
    const { data: { user } } = await window.supabaseClient.auth.getUser();
    
    if (!user) {
        window.location.href = 'login.html';
        return;
    }

    // 2. Load Wallet Balance
    loadWalletData(user.id);

    // 3. Attach Paystack Event Listener
    const paystackBtn = document.getElementById('paystackBtn');
    if (paystackBtn) {
        paystackBtn.addEventListener('click', () => initiatePayment(user));
    }
});

async function loadWalletData(userId) {
    const { data, error } = await window.supabaseClient
        .from('profiles')
        .select('balance')
        .eq('id', userId)
        .single();

    if (data) {
        document.getElementById('main-balance').innerText = data.balance.toLocaleString('en-NG', { minimumFractionDigits: 2 });
    }
}

function initiatePayment(user) {
    const amountInput = document.getElementById('depositAmount');
    const amount = parseFloat(amountInput.value);

    if (!amount || amount < 100) {
        alert("Please enter a valid amount (Minimum ₦100)");
        return;
    }

    const paystackBtn = document.getElementById('paystackBtn');
    paystackBtn.innerHTML = 'Processing... <i data-lucide="loader" class="animate-spin"></i>';
    paystackBtn.disabled = true;
    if(window.lucide) window.lucide.createIcons();

    // PAYSTACK POPUP INITIALIZATION
    const handler = PaystackPop.setup({
        key: 'pk_test_cc50868b1fdbac132a01f6dd57006091e1965569', // YOUR PUBLIC KEY
        email: user.email,
        amount: amount * 100, // Paystack expects amount in kobo
        currency: 'NGN',
        ref: '' + Math.floor((Math.random() * 1000000000) + 1), // Unique ref
        metadata: {
            custom_fields: [
                { display_name: "User ID", variable_name: "user_id", value: user.id }
            ]
        },
        callback: function(response) {
            // Payment Successful!
            verifyAndCredit(response.reference, amount, user.id);
        },
        onClose: function() {
            alert('Transaction cancelled.');
            paystackBtn.innerHTML = 'Pay Now <i data-lucide="credit-card"></i>';
            paystackBtn.disabled = false;
            if(window.lucide) window.lucide.createIcons();
        }
    });

    handler.openIframe();
}

async function verifyAndCredit(reference, amount, userId) {
    const paystackBtn = document.getElementById('paystackBtn');
    paystackBtn.innerHTML = 'Verifying...';

    try {
        // CALL THE SECURE EDGE FUNCTION
        const { data, error } = await window.supabaseClient.functions.invoke('paystack-verify', {
            body: { reference, amount, user_id: userId }
        });

        if (error || (data && !data.success)) {
            throw new Error(error?.message || data?.error || 'Verification failed');
        }

        alert(`Success! ₦${amount.toLocaleString()} has been added to your wallet.`);
        window.location.reload(); // Reload to show new balance

    } catch (err) {
        console.error('Deposit Error:', err);
        alert('Payment successful, but verification failed: ' + err.message + '\n\nPlease contact support with Ref: ' + reference);
        paystackBtn.innerHTML = 'Pay Now';
        paystackBtn.disabled = false;
    }
}

// Modal Logic Helpers
window.openModal = function(modalId) {
    const modal = document.getElementById(modalId);
    const backdrop = document.getElementById('modalBackdrop');
    if(modal && backdrop) {
        backdrop.classList.remove('hidden');
        modal.classList.remove('hidden');
    }
}

window.closeModals = function() {
    const backdrop = document.getElementById('modalBackdrop');
    const modals = document.querySelectorAll('.modal-content');
    backdrop.classList.add('hidden');
    modals.forEach(m => m.classList.add('hidden'));
}