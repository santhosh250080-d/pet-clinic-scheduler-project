/* cloud.js - add-on for index.html
   Adds: Export JSON, Import JSON, Reset Demo Data, and optional Google sign-in
   with per-user cloud storage (Firebase Firestore). Without Firebase config,
   the app keeps working with browser localStorage only. */

// ---- 1. PASTE YOUR FIREBASE WEB CONFIG HERE (Project settings -> Your apps) ----
const FIREBASE_CONFIG = {
  // apiKey: "...", authDomain: "...", projectId: "...", appId: "..."
};
// -------------------------------------------------------------------------------

(function () {
  const FB_VER = '10.12.2';
  const cloudEnabled = Boolean(FIREBASE_CONFIG.projectId);
  let fb = null, user = null, pushTimer = null;

  const btnCls = 'inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 transition';

  function reloadFromLocal() {
    pets = loadState();
    selectedPetId = pets[0] ? pets[0].petId : selectedPetId;
    renderAll();
  }

  // ---- Wrap saveState so every change also syncs to the cloud ----
  const originalSave = saveState;
  saveState = function () {
    originalSave();
    if (user && fb) {
      clearTimeout(pushTimer);
      pushTimer = setTimeout(cloudPush, 600);
    }
  };

  async function cloudPush() {
    try {
      await fb.setDoc(fb.doc(fb.db, 'users', user.uid), {
        data: localStorage.getItem(STORAGE_KEY) || '[]',
        updatedAt: Date.now()
      });
    } catch (e) { showToast('Cloud save failed'); console.error(e); }
  }

  async function cloudPull() {
    try {
      const snap = await fb.getDoc(fb.doc(fb.db, 'users', user.uid));
      if (snap.exists() && snap.data().data) {
        localStorage.setItem(STORAGE_KEY, snap.data().data);
        reloadFromLocal();
        showToast('Your saved data loaded');
      } else {
        saveState(); // first login: upload current data
        showToast('Cloud storage ready');
      }
    } catch (e) { showToast('Cloud load failed'); console.error(e); }
  }

  async function initFirebase() {
    const base = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
    const [app, auth, store] = await Promise.all([
      import(base + 'firebase-app.js'),
      import(base + 'firebase-auth.js'),
      import(base + 'firebase-firestore.js')
    ]);
    const a = app.initializeApp(FIREBASE_CONFIG);
    fb = {
      auth: auth.getAuth(a), db: store.getFirestore(a),
      doc: store.doc, getDoc: store.getDoc, setDoc: store.setDoc,
      provider: new auth.GoogleAuthProvider(),
      signInWithPopup: auth.signInWithPopup, signOut: auth.signOut
    };
    auth.onAuthStateChanged(fb.auth, u => {
      user = u;
      updateAuthButton();
      if (u) cloudPull();
    });
  }

  function updateAuthButton() {
    const b = document.getElementById('btn-auth');
    if (!b) return;
    b.textContent = user ? `Sign out (${(user.displayName || user.email || 'user').split(' ')[0]})` : 'Sign in to save online';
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
        if (!Array.isArray(arr) || !arr.every(p => p.petId && p.species)) throw new Error('bad format');
        localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
        reloadFromLocal();
        saveState();
        showToast('Data imported');
      } catch (e) { alert('Invalid backup file. Please select a JSON exported from this app.'); }
    };
    reader.readAsText(file);
  }

  function resetDemo() {
    if (!confirm('Reset to demo data? Your current pets will be removed.')) return;
    pets = createSeedPets();
    selectedPetId = 'PET-101';
    saveState();
    renderAll();
    showToast('Demo data restored');
  }

  // ---- Inject buttons into header ----
  document.addEventListener('DOMContentLoaded', () => {
    const host = document.getElementById('btn-open-register').parentElement;
    const mk = (id, text, fn) => {
      const b = document.createElement('button');
      b.id = id; b.type = 'button'; b.className = btnCls; b.textContent = text;
      b.addEventListener('click', fn);
      return b;
    };
    const file = document.createElement('input');
    file.type = 'file'; file.accept = 'application/json'; file.className = 'hidden';
    file.addEventListener('change', e => { if (e.target.files[0]) importJSON(e.target.files[0]); file.value = ''; });

    host.prepend(
      mk('btn-reset', 'Reset Demo', resetDemo),
      mk('btn-import', 'Import', () => file.click()),
      mk('btn-export', 'Export', exportJSON), file
    );

    if (cloudEnabled) {
      host.prepend(mk('btn-auth', 'Sign in to save online', async () => {
        if (!fb) return;
        try { user ? await fb.signOut(fb.auth) : await fb.signInWithPopup(fb.auth, fb.provider); }
        catch (e) { showToast('Sign-in cancelled'); }
      }));
      initFirebase().catch(e => { console.error(e); showToast('Cloud unavailable, using local storage'); });
    }
  });
})();
