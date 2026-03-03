document.addEventListener('DOMContentLoaded', async () => {
    // 1. Admin Check
    const { data: { user } } = await window.supabaseClient.auth.getUser();
    if (!user) { window.location.href = 'login.html'; return; }

    // Verify Role
    const { data: profile } = await window.supabaseClient
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();

    if (!profile || profile.role !== 'admin') {
        alert("Access Denied: Admins Only");
        window.location.href = 'dashboard.html';
        return;
    }

    // 2. Load Data
    loadStats();
    loadDeposits();
    loadWithdrawals();
    loadUsers();

    // Logout
    document.getElementById('logoutBtn').addEventListener('click', async () => {
        await window.supabaseClient.auth.signOut();
        window.location.href = 'login.html';
    });
});

// --- LOADERS ---

async function loadStats() {
    const { count: userCount } = await window.supabaseClient.from('profiles').select('*', { count: 'exact', head: true });
    const { data: deposits } = await window.supabaseClient.from('transactions').select('amount').eq('type', 'deposit').eq('status', 'completed');
    const { count: pendingWith } = await window.supabaseClient.from('transactions').select('*', { count: 'exact', head: true }).eq('type', 'withdraw').eq('status', 'pending');

    const totalDep = deposits ? deposits.reduce((sum, t) => sum + t.amount, 0) : 0;

    document.getElementById('stat-users').innerText = userCount || 0;
    document.getElementById('stat-deposits').innerText = `₦${totalDep.toLocaleString()}`;
    document.getElementById('stat-withdrawals').innerText = pendingWith || 0;
}

async function loadDeposits() {
    const { data } = await window.supabaseClient
        .from('transactions')
        .select('*, profiles(full_name)')
        .eq('type', 'deposit')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

    const tbody = document.getElementById('deposit-list');
    tbody.innerHTML = '';

    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-500">No pending deposits</td></tr>';
        return;
    }

    data.forEach(t => {
        // Construct Image URL (Assuming bucket is 'deposits')
        // Note: Adjust the URL base if your Supabase project URL is different
        const proofUrl = t.proof_image 
            ? `https://kqizpoebicziqnlxxwno.supabase.co/storage/v1/object/public/deposits/${t.proof_image}`
            : null;

        const row = `
            <tr class="hover:bg-white/5 transition-colors">
                <td class="p-4 font-bold text-white">${t.profiles?.full_name || 'Unknown'}</td>
                <td class="p-4 text-green-400 font-bold">₦${t.amount.toLocaleString()}</td>
                <td class="p-4 text-gray-500">${new Date(t.created_at).toLocaleDateString()}</td>
                <td class="p-4">
                    ${proofUrl ? `<button onclick="viewImage('${proofUrl}')" class="text-xs bg-blue-500/20 text-blue-400 px-2 py-1 rounded border border-blue-500/30 hover:bg-blue-500/30">View</button>` : '<span class="text-gray-600 text-xs">No Proof</span>'}
                </td>
                <td class="p-4 flex gap-2">
                    <button onclick="approveDeposit(${t.id}, '${t.user_id}', ${t.amount})" class="btn-action bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded text-xs font-bold">Approve</button>
                    <button onclick="rejectTxn(${t.id})" class="btn-action bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-xs font-bold">Reject</button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

async function loadWithdrawals() {
    const { data } = await window.supabaseClient
        .from('transactions')
        .select('*, profiles(full_name)')
        .eq('type', 'withdraw')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

    const tbody = document.getElementById('withdrawal-list');
    tbody.innerHTML = '';

    if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-center text-gray-500">No pending withdrawals</td></tr>';
        return;
    }

    data.forEach(t => {
        const row = `
            <tr class="hover:bg-white/5 transition-colors">
                <td class="p-4 font-bold text-white">${t.profiles?.full_name || 'Unknown'}</td>
                <td class="p-4 text-red-400 font-bold">₦${t.amount.toLocaleString()}</td>
                <td class="p-4 text-gray-400 text-xs">${t.description}</td>
                <td class="p-4 text-gray-500">${new Date(t.created_at).toLocaleDateString()}</td>
                <td class="p-4 flex gap-2">
                    <button onclick="markPaid(${t.id})" class="btn-action bg-green-600 hover:bg-green-500 text-white px-3 py-1 rounded text-xs font-bold">Mark Paid</button>
                    <button onclick="rejectTxn(${t.id})" class="btn-action bg-red-600 hover:bg-red-500 text-white px-3 py-1 rounded text-xs font-bold">Reject</button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

async function loadUsers() {
    const { data } = await window.supabaseClient
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

    const tbody = document.getElementById('user-list');
    tbody.innerHTML = '';

    data.forEach(u => {
        const isBanned = u.status === 'banned';
        const row = `
            <tr class="hover:bg-white/5 transition-colors">
                <td class="p-4 font-bold text-white">${u.full_name}</td>
                <td class="p-4 text-gray-400 text-xs">${u.email}</td>
                <td class="p-4 text-green-400">₦${u.balance.toLocaleString()}</td>
                <td class="p-4 text-white">${u.invites_count}</td>
                <td class="p-4">
                    <span class="px-2 py-0.5 rounded text-xs font-bold ${isBanned ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}">
                        ${u.status}
                    </span>
                </td>
                <td class="p-4">
                    <button onclick="toggleBan('${u.id}', '${isBanned ? 'active' : 'banned'}')" class="btn-action px-2 py-1 rounded text-xs font-bold text-white ${isBanned ? 'bg-green-600' : 'bg-red-600'}">
                        ${isBanned ? 'Unban' : 'Ban'}
                    </button>
                </td>
            </tr>
        `;
        tbody.innerHTML += row;
    });
}

// --- ACTIONS ---

window.viewImage = (url) => {
    document.getElementById('modalImage').src = url;
    document.getElementById('imgModal').classList.remove('hidden');
};

window.approveDeposit = async (txnId, userId, amount) => {
    if(!confirm("Confirm approval? This will add funds to user.")) return;
    
    // 1. Update Transaction
    const { error: txnError } = await window.supabaseClient
        .from('transactions')
        .update({ status: 'completed' })
        .eq('id', txnId);

    if (txnError) return alert("Error updating transaction: " + txnError.message);

    // 2. Fetch current balance to increment
    const { data: profile } = await window.supabaseClient.from('profiles').select('balance').eq('id', userId).single();
    const newBalance = (profile.balance || 0) + amount;

    // 3. Update Profile
    const { error: profError } = await window.supabaseClient
        .from('profiles')
        .update({ balance: newBalance })
        .eq('id', userId);

    if (profError) alert("Error updating balance: " + profError.message);
    else {
        alert("Deposit Approved!");
        loadDeposits();
        loadStats();
    }
};

window.rejectTxn = async (txnId) => {
    if(!confirm("Reject this transaction?")) return;
    const { error } = await window.supabaseClient.from('transactions').update({ status: 'rejected' }).eq('id', txnId);
    if (error) alert("Error: " + error.message); else { loadDeposits(); loadWithdrawals(); }
};

window.markPaid = async (txnId) => {
    if(!confirm("Mark this withdrawal as PAID? Ensure you have sent the money.")) return;
    const { error } = await window.supabaseClient.from('transactions').update({ status: 'completed' }).eq('id', txnId);
    if (error) alert("Error: " + error.message); else loadWithdrawals();
};

window.toggleBan = async (userId, newStatus) => {
    if(!confirm(`Change user status to ${newStatus}?`)) return;
    const { error } = await window.supabaseClient.from('profiles').update({ status: newStatus }).eq('id', userId);
    if (error) alert("Error: " + error.message); else loadUsers();
};