/* cloud.js - add-on for index.html
   Adds Export/Import JSON, Reset Demo, and optional SQL (Supabase Postgres)
   storage with email sign-in. Without config, localStorage only. */

// ---- PASTE YOUR SUPABASE VALUES (Project Settings -> API) ----
const SUPABASE_URL = '';       // e.g. https://abcdxyz.supabase.co
const SUPABASE_ANON_KEY = '';  // the public "anon" key
// ---------------------------------------------------------------

(function () {
  const cloudEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY && window.supabase);
  let sb = null, user = null, pushTimer = null, cloudRefreshTimer = null;
  let realtimeChannel = null, pushInFlight = false, pushAgain = false;
  const btnCls = 'inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition';

  function reloadFromLocal() {
    pets = loadState();
    selectedPetId = pets[0] ? pets[0].petId : selectedPetId;
    renderAll();
  }

  const originalSave = saveState;
  saveState = function () {
    originalSave();
    if (user && sb) {
      clearTimeout(pushTimer);
      pushTimer = setTimeout(() => { pushTimer = null; cloudPush(); }, 600);
    }
  };

  function scheduleCloudPull() {
    clearTimeout(cloudRefreshTimer);
    cloudRefreshTimer = setTimeout(() => {
      if (!user || !sb) return;
      if (pushTimer || pushInFlight) { scheduleCloudPull(); return; }
      cloudPull();
    }, 400);
  }

  function watchCloudChanges() {
    if (realtimeChannel) sb.removeChannel(realtimeChannel);
    realtimeChannel = sb.channel(`pet-sync-${user.id}`)
      .on('postgres_changes', {
        event: '*', schema: 'public', table: 'user_sync_state', filter: `user_id=eq.${user.id}`
      }, scheduleCloudPull)
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') console.error('Cloud live updates unavailable:', status);
      });
  }

  // ---- Local JSON -> SQL tables ----
  async function cloudPush() {
    if (!user || !sb) return;
    if (pushInFlight) { pushAgain = true; return; }
    pushInFlight = true;
    try {
      const arr = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      const petRows = arr.map(p => ({
        user_id: user.id, pet_id: p.petId, species: p.species, name: p.name, dob: p.dob,
        weight_kg: p.weightKg, owner_name: p.ownerName, owner_phone: p.ownerPhone,
        breed: p.breed ?? null, outdoor_active: p.outdoorActive ?? null,
        coat_type: p.coatType ?? null, indoor_only: p.indoorOnly ?? null,
        avian_species: p.avianSpecies ?? null, wings_clipped: p.wingsClipped ?? null
      }));
      const recRows = arr.flatMap(p => (p.schedule || []).map(r => ({
        user_id: user.id, pet_id: p.petId, rec_id: r.id, vaccine_name: r.vaccineName,
        core: !!r.core, due_date: r.dueDate, administered_date: r.administeredDate, vet_remarks: r.vetRemarks
      })));
      const { error } = await sb.rpc('replace_my_pet_data', {
        pets_payload: petRows, records_payload: recRows
      });
      if (error) throw error;
    } catch (e) { showToast('Cloud save failed'); console.error(e); }
    finally {
      pushInFlight = false;
      if (pushAgain) { pushAgain = false; cloudPush(); }
    }
  }

  // ---- SQL tables -> local JSON ----
  async function cloudPull() {
    try {
      const [p, r] = await Promise.all([sb.from('pets').select('*'), sb.from('vaccine_records').select('*')]);
      if (p.error) throw p.error; if (r.error) throw r.error;
      if (!p.data.length) { saveState(); showToast('Cloud storage ready'); return; }
      const arr = p.data.map(x => ({
        species: x.species, petId: x.pet_id, name: x.name, dob: x.dob, weightKg: Number(x.weight_kg),
        ownerName: x.owner_name, ownerPhone: x.owner_phone || 'N/A',
        breed: x.breed, outdoorActive: x.outdoor_active, coatType: x.coat_type,
        indoorOnly: x.indoor_only, avianSpecies: x.avian_species, wingsClipped: x.wings_clipped,
        schedule: r.data.filter(v => v.pet_id === x.pet_id).map(v => ({
          id: v.rec_id, vaccineName: v.vaccine_name, core: v.core, dueDate: v.due_date,
          administeredDate: v.administered_date, vetRemarks: v.vet_remarks || ''
        }))
      }));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
      reloadFromLocal();
      showToast('Your saved data loaded');
    } catch (e) { showToast('Cloud load failed'); console.error(e); }
  }

  function updateAuthButton() {
    const b = document.getElementById('btn-auth');
    if (b) b.textContent = user ? `Sign out (${user.email})` : 'Sign in to save online';
  }

  async function toggleAuth() {
    if (user) { await sb.auth.signOut(); return; }
    const email = prompt('Enter your email. We will send a sign-in link:');
    if (!email) return;
    const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: location.href.split('#')[0] } });
    showToast(error ? 'Could not send link' : 'Check your email for the sign-in link');
  }

  // ---- Export / Import / Reset ----
  function exportJSON() {
    originalSave();
    const blob = new Blob([localStorage.getItem(STORAGE_KEY) || '[]'], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pet-clinic-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }
  function importJSON(file) {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const arr = JSON.parse(reader.result);
        const validDate = value => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
        const validPet = p => p && ['Dog', 'Cat', 'Bird'].includes(p.species) &&
          typeof p.petId === 'string' && p.petId.trim() && typeof p.name === 'string' && p.name.trim() &&
          validDate(p.dob) && Number.isFinite(Number(p.weightKg)) && Number(p.weightKg) > 0 &&
          typeof p.ownerName === 'string' && Array.isArray(p.schedule) && p.schedule.every(r =>
            r && typeof r.id === 'string' && typeof r.vaccineName === 'string' &&
            typeof r.core === 'boolean' && validDate(r.dueDate) &&
            (r.administeredDate == null || validDate(r.administeredDate)));
        if (!Array.isArray(arr) || !arr.every(validPet) || new Set(arr.map(p => p.petId.toUpperCase())).size !== arr.length) throw new Error('bad format');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
        reloadFromLocal(); saveState(); showToast('Data imported');
      } catch (e) { alert('Invalid backup file. Select a JSON exported from this app.'); }
    };
    reader.readAsText(file);
  }
  function resetDemo() {
    if (!confirm('Reset to demo data? Your current pets will be removed.')) return;
    pets = createSeedPets(); selectedPetId = 'PET-101'; saveState(); renderAll(); showToast('Demo data restored');
  }

  document.addEventListener('DOMContentLoaded', () => {
    const host = document.getElementById('btn-open-register').parentElement;
    const mk = (id, text, fn) => {
      const b = document.createElement('button');
      b.id = id; b.type = 'button'; b.className = btnCls; b.textContent = text;
      b.addEventListener('click', fn); return b;
    };
    const file = document.createElement('input');
    file.type = 'file'; file.accept = 'application/json'; file.className = 'hidden';
    file.addEventListener('change', e => { if (e.target.files[0]) importJSON(e.target.files[0]); file.value = ''; });
    host.prepend(mk('btn-reset', 'Reset Demo', resetDemo), mk('btn-import', 'Import', () => file.click()), mk('btn-export', 'Export', exportJSON), file);

    if (cloudEnabled) {
      host.prepend(mk('btn-auth', 'Sign in to save online', toggleAuth));
      sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
      sb.auth.onAuthStateChange((evt, session) => {
        const was = user; user = session ? session.user : null;
        updateAuthButton();
        if (user) {
          watchCloudChanges();
          if (!was || was.id !== user.id) cloudPull();
        } else if (realtimeChannel) {
          sb.removeChannel(realtimeChannel); realtimeChannel = null;
        }
      });
    }
  });
})();
