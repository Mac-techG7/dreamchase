// DREAMCHASE DASHBOARD ENGINE
document.addEventListener('DOMContentLoaded', async () => {
    
    // 1. Fetch the active user session
    const { data: { user }, error: authError } = await window.supabaseClient.auth.getUser();
    
    // If no user is logged in, the HTML 'protect' script handles the redirect
    if (authError || !user) return;

    // 2. Fetch User Profile and Wallet Balance in one request
    const { data, error } = await window.supabaseClient
        .from('profiles')
        .select('*') // Fetch everything: balance, earn_balance, full_name, etc.
        .eq('id', user.id)
        .single();

    if (error) {
        console.error("Error fetching dashboard data:", error.message);
        return;
    }

    // 2.1 Fetch Active Investments Count & Daily Profit
    const { data: investments } = await window.supabaseClient
        .from('investments')
        .select('daily_profit')
        .eq('user_id', user.id)
        .eq('status', 'running');

    const activeCount = investments ? investments.length : 0;
    const dailyProfitTotal = investments ? investments.reduce((sum, item) => sum + item.daily_profit, 0) : 0;

    // 3. Update the UI with real data
    
    // Update the Wallet Balance
    if (data) {
        const balance = data.balance || 0;
        const balanceElement = document.getElementById('walletBalance');
        
        // Format the number to look professional (e.g., 100.00)
        balanceElement.innerHTML = `<span class="currency">₦</span>${balance.toLocaleString(undefined, {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;
    }

    // Update the Profile Icon with the user's initial
    if (data.full_name) {
        const profileBtn = document.getElementById('profile-link');
        const initial = data.full_name.charAt(0).toUpperCase();
        profileBtn.innerHTML = `<span style="font-weight: 700; font-size: 1.2rem;">${initial}</span>`;
    }

    // Update Stats
    const dailyProfitEl = document.getElementById('dailyProfits');
    if(dailyProfitEl) dailyProfitEl.innerText = `₦${dailyProfitTotal.toLocaleString(undefined, {minimumFractionDigits: 2})}`;
    
    // Note: You need to add an ID to the "Active Investment" text in dashboard.html to update it dynamically
    // For now, we just calculated it as 'activeCount'

    // Re-initialize Lucide icons to ensure any new HTML looks correct
    if (window.lucide) {
        window.lucide.createIcons();
    }
});