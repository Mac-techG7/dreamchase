// --- 1. CONFIGURATION HUB ---
const FARM_CONFIGS = {
    'cassava': { name: 'Cassava', id: 'cassava', slots: 4, price: 5000, daily: 666 },
    'rice':    { name: 'Rice',    id: 'rice',    slots: 3, price: 20000, daily: 3000 },
    'cocoa':   { name: 'Cocoa',   id: 'cocoa',   slots: 2, price: 30000, daily: 4000 },
    'palmoil': { name: 'Palm Oil', id: 'palmoil', slots: 1, price: 50000, daily: 10000 }
};

document.addEventListener('DOMContentLoaded', async () => {
    // Detect page type based on URL
    const path = window.location.pathname;
    let pageKey = 'cassava';
    if (path.includes('rice')) pageKey = 'rice';
    else if (path.includes('cocoa')) pageKey = 'cocoa';
    else if (path.includes('palmoil')) pageKey = 'palmoil';

    const config = FARM_CONFIGS[pageKey];

    const { data: { user } } = await window.supabaseClient.auth.getUser();
    if (!user) { window.location.href = 'login.html'; return; }

    // Fetch Active Investments
    const { data: investments } = await window.supabaseClient
        .from('investments')
        .select('*')
        .eq('user_id', user.id)
        .eq('plan_type', config.id)
        .eq('status', 'running');

    // NOTE: Daily profits are now handled automatically by the server (Cron Job).
    // No manual claim needed here.

    // Render UI Slots
    renderFarmUI(config, investments || []);
});

// --- 3. PURCHASE LOGIC ---
async function processPurchase() {
    const slotId = document.getElementById('modal-slot-id').innerText;
    const fileName = window.location.pathname.split('/').pop();
    const config = FARM_CONFIGS[fileName];
    const btn = document.getElementById('confirm-purchase-btn');

    btn.innerText = "Processing...";
    btn.disabled = true;

    const { data: { user } } = await window.supabaseClient.auth.getUser();
    const { data: wallet } = await window.supabaseClient.from('wallets').select('balance').eq('user_id', user.id).single();

    if (wallet.balance < config.price) {
        alert("Insufficient Balance! Top up your wallet first.");
        btn.innerText = "Confirm"; btn.disabled = false;
        return;
    }

    // Move Money
    const { error } = await window.supabaseClient.from('investments').insert([{
        user_id: user.id, 
        farm_type: config.name, 
        slot_number: parseInt(slotId),
        amount: config.price, 
        daily_profit: config.daily, 
        total_return: config.price * 2,
        last_claimed_at: new Date().toISOString() // Start the 24h clock
    }]);

    if (!error) {
        await window.supabaseClient.from('wallets').update({ balance: wallet.balance - config.price }).eq('user_id', user.id);
        alert("Investment Successful!");
        location.reload();
    }
}

// --- 4. UI RENDERING ENGINE ---
function renderFarmUI(config, investments) {
    const container = document.getElementById('slots-container');
    const balanceGrid = document.getElementById('balance-grid');
    let slotsHTML = '';
    let balanceHTML = '';

    for (let i = 1; i <= config.slots; i++) {
        const slotData = investments.find(inv => inv.slot_number === i);
        let status = 'LOCKED';

        if (i === 1) {
            status = slotData ? 'RUNNING' : 'OPEN';
        } else {
            const prevSlot = investments.find(inv => inv.slot_number === i - 1);
            if (prevSlot) {
                const daysPassed = (new Date() - new Date(prevSlot.created_at)) / (1000 * 60 * 60 * 24);
                status = (daysPassed >= 3) ? (slotData ? 'RUNNING' : 'OPEN') : 'WAITING_3_DAYS';
            } else {
                status = 'LOCKED_BY_PREVIOUS';
            }
        }

        const slotBalance = slotData ? slotData.amount : "0.00";
        balanceHTML += `
            <div class="bg-black/40 rounded-xl p-3 border border-fintech-gold/20 text-center">
                <span class="text-[10px] text-gray-400 block mb-1">Slot ${i} Balance</span>
                <span class="text-lg font-bold text-white block">₦${parseFloat(slotBalance).toLocaleString()}</span>
            </div>
        `;

        slotsHTML += generateSlotHTML(i, status, slotData, config);
    }

    balanceGrid.innerHTML = balanceHTML;
    container.innerHTML = slotsHTML;
    if (window.lucide) window.lucide.createIcons();
}

function generateSlotHTML(id, status, data, config) {
    let opacity = id === 4 ? 'opacity-70' : id === 3 ? 'opacity-80' : 'opacity-100';
    
    if (status === 'RUNNING') {
        return `
            <div class="neon-slot-card border-fintech-neon p-2 rounded-3xl relative overflow-hidden transition-all duration-300">
                <div class="p-4 relative z-10">
                    <div class="flex justify-between items-center mb-4">
                        <span class="text-sm font-bold text-shiny-neon flex items-center gap-2">
                            <div class="w-2 h-2 rounded-full bg-fintech-neon animate-pulse"></div> Slot #${id}
                        </span>
                        <span class="text-[10px] bg-fintech-neon/20 text-fintech-neon px-2 py-0.5 rounded-full animate-pulse">RUNNING</span>
                    </div>
                    <div class="bg-black/60 rounded-xl p-6 mb-4 border border-fintech-neon/30 text-center flex flex-col items-center justify-center min-h-[120px]">
                        <div class="text-2xl font-bold text-white mb-1">₦${parseFloat(data.amount).toLocaleString()}</div>
                        <div class="w-full bg-gray-800 h-1 rounded-full mt-2"><div class="bg-fintech-neon h-full w-2/3 animate-pulse"></div></div>
                        <p class="text-[10px] text-gray-400 mt-2">Auto-Compounding Active</p>
                    </div>
                </div>
            </div>`;
    }

    if (status === 'OPEN') {
        return `
            <div class="neon-slot-card group p-2 rounded-3xl relative overflow-hidden transition-all duration-300">
                <div class="p-4 relative z-10">
                    <div class="flex justify-between items-center mb-4">
                        <span class="text-sm font-bold text-shiny-gold flex items-center gap-2">
                            <div class="w-2 h-2 rounded-full bg-fintech-neon"></div> Slot #${id}
                        </span>
                        <span class="text-[10px] bg-fintech-neon/10 text-fintech-neon border border-fintech-neon/50 px-2 py-0.5 rounded-full font-bold">OPEN</span>
                    </div>
                    <div class="bg-black/60 rounded-xl p-6 mb-4 border border-fintech-neon/30 text-center flex flex-col items-center justify-center min-h-[120px]">
                        <i class="fa-solid fa-unlock text-shiny-gold text-2xl mb-2"></i>
                        <p class="text-xs text-shiny-gold font-medium">Ready for Investment</p>
                        <button onclick="openInvestModal(${id})" class="mt-4 w-full py-2.5 rounded-lg bg-fintech-neon text-black font-bold text-xs hover:bg-white hover:scale-105 transition-all shadow-neon">
                            INVEST NOW
                        </button>
                    </div>
                </div>
            </div>`;
    }

    let message = status === 'WAITING_3_DAYS' ? "Unlocks in 3 Days" : (status === 'LOCKED_BY_PREVIOUS' ? `Wait for Slot ${id-1}` : "Locked");
    return `
        <div class="neon-slot-card ${opacity} slot-locked p-2 rounded-3xl relative overflow-hidden">
            <div class="p-4 relative z-10">
                <div class="flex justify-between items-center mb-4">
                    <span class="text-sm font-bold text-gray-500 flex items-center gap-2">Slot #${id}</span>
                    <span class="text-[10px] bg-white/5 text-gray-500 px-2 py-0.5 rounded-full">LOCKED</span>
                </div>
                <div class="bg-black/60 rounded-xl p-6 mb-4 border border-dashed border-white/10 text-center flex flex-col items-center justify-center min-h-[120px]">
                    <i class="fa-solid fa-lock text-gray-600 text-3xl mb-3"></i>
                    <p class="text-xs text-gray-500 font-medium">${message}</p>
                </div>
            </div>
        </div>`;
}