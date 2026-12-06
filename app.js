// ===== Date utilities (ISO YYYY-MM-DD) =====
function todayISO(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function addDaysISO(iso,n){const[y,m,d]=iso.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+n)).toISOString().slice(0,10)}
function addWeeksISO(iso,w){return addDaysISO(iso,w*7)}
function addMonthsISO(iso,n){const[y,m,d]=iso.split('-').map(Number),target=new Date(Date.UTC(y,m-1+n,1));const lastDay=new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate();target.setUTCDate(Math.min(d,lastDay));return target.toISOString().slice(0,10)}
function fmtDate(iso){if(!iso)return '—';const[y,m,d]=iso.split('-').map(Number);return `${String(d).padStart(2,'0')}-${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1]}-${y}`}
function esc(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}

// ===== OOP domain model =====
class Pet{
  constructor(petId,name,dob,weightKg,ownerName,ownerPhone){
    if(!petId||!petId.trim())throw new Error('Pet ID cannot be empty.');
    if(!name||!name.trim())throw new Error('Pet name cannot be empty.');
    if(!dob||dob>todayISO())throw new Error('Date of birth cannot be in the future.');
    if(!weightKg||Number(weightKg)<=0)throw new Error('Weight must be greater than zero.');
    if(!ownerName||!ownerName.trim())throw new Error('Owner name cannot be empty.');
    this.petId=petId.trim().toUpperCase();this.name=name.trim();this.dob=dob;
    this.weightKg=Number(weightKg);this.ownerName=ownerName.trim();
    this.ownerPhone=(ownerPhone&&ownerPhone.trim())||'N/A';this.schedule=[];
  }
  getSpecies(){throw new Error('Abstract method')}
  getVaccineProtocol(){throw new Error('Abstract method')}
  calculateCheckupFee(){throw new Error('Abstract method')}
  getExtraSummary(){return ''}
  initializeSchedule(ref){
    this.schedule=[];
    for(const r of this.getVaccineProtocol()){
      const firstDue=addWeeksISO(this.dob,r.firstDoseAgeWeeks);
      this.schedule.push({id:`${this.petId}_${r.vaccineName}_0`,vaccineName:r.vaccineName,core:r.coreVaccine,dueDate:firstDue,administeredDate:null,vetRemarks:'Pending'});
      if(r.boosterIntervalMonths>0&&firstDue<addMonthsISO(ref,-r.boosterIntervalMonths)){
        let next=firstDue;while(next<ref)next=addMonthsISO(next,r.boosterIntervalMonths);
        this.schedule.push({id:`${this.petId}_${r.vaccineName}_B1`,vaccineName:`${r.vaccineName} (Booster)`,core:r.coreVaccine,dueDate:next,administeredDate:null,vetRemarks:'Pending'});
      }
    }
  }
  markVaccineAdministered(recId,date,remarks){
    const rec=this.schedule.find(r=>r.id===recId&&!r.administeredDate);
    if(!rec)return false;
    rec.administeredDate=date;
    rec.vetRemarks=(remarks&&remarks.trim())||'Administered normally';
    for(const r of this.getVaccineProtocol()){
      if(rec.vaccineName.toLowerCase().includes(r.vaccineName.toLowerCase())&&r.boosterIntervalMonths>0){
        this.schedule.push({id:`${this.petId}_${r.vaccineName}_${Date.now()}`,vaccineName:`${r.vaccineName} (Booster)`,core:r.coreVaccine,dueDate:addMonthsISO(date,r.boosterIntervalMonths),administeredDate:null,vetRemarks:'Scheduled next booster'});
        break;
      }
    }
    return true;
  }
  static getRecordStatus(rec,ref){
    if(rec.administeredDate)return 'COMPLETED';
    if(rec.dueDate<ref)return 'OVERDUE';
    if(rec.dueDate<=addDaysISO(ref,14))return 'DUE_SOON';
    return 'UPCOMING';
  }
}
class Dog extends Pet{
  constructor(id,n,dob,w,o,ph,breed,outdoor){super(id,n,dob,w,o,ph);this.breed=(breed&&breed.trim())||'Mixed Breed';this.outdoorActive=Boolean(outdoor)}
  getSpecies(){return 'Dog'}
  calculateCheckupFee(){return this.weightKg>25?650:500}
  getExtraSummary(){return `${this.breed} (${this.outdoorActive?'Outdoor':'Indoor'})`}
  getVaccineProtocol(){return[
    {vaccineName:'DHPPiL (7-in-1)',firstDoseAgeWeeks:6,boosterIntervalMonths:12,coreVaccine:true},
    {vaccineName:'Anti-Rabies',firstDoseAgeWeeks:12,boosterIntervalMonths:12,coreVaccine:true},
    {vaccineName:'Bordetella (Kennel Cough)',firstDoseAgeWeeks:8,boosterIntervalMonths:6,coreVaccine:this.outdoorActive},
    {vaccineName:'Canine Coronavirus',firstDoseAgeWeeks:8,boosterIntervalMonths:12,coreVaccine:false}]}
}
class Cat extends Pet{
  constructor(id,n,dob,w,o,ph,coat,indoor){super(id,n,dob,w,o,ph);this.coatType=(coat&&coat.trim())||'Short Hair';this.indoorOnly=Boolean(indoor)}
  getSpecies(){return 'Cat'}
  calculateCheckupFee(){return this.indoorOnly?400:480}
  getExtraSummary(){return `${this.coatType} (${this.indoorOnly?'Indoor-Only':'Indoor/Outdoor'})`}
  getVaccineProtocol(){return[
    {vaccineName:'FVRCP (Tricat)',firstDoseAgeWeeks:8,boosterIntervalMonths:12,coreVaccine:true},
    {vaccineName:'Anti-Rabies (Feline)',firstDoseAgeWeeks:12,boosterIntervalMonths:12,coreVaccine:true},
    {vaccineName:'FeLV (Feline Leukemia)',firstDoseAgeWeeks:10,boosterIntervalMonths:12,coreVaccine:!this.indoorOnly}]}
}
class Bird extends Pet{
  constructor(id,n,dob,w,o,ph,avian,clipped){super(id,n,dob,w,o,ph);this.avianSpecies=(avian&&avian.trim())||'Parakeet';this.wingsClipped=Boolean(clipped)}
  getSpecies(){return 'Bird'}
  calculateCheckupFee(){return 350}
  getExtraSummary(){return `${this.avianSpecies} (Clipped: ${this.wingsClipped?'Yes':'No'})`}
  getVaccineProtocol(){return[
    {vaccineName:'Avian Polyomavirus',firstDoseAgeWeeks:5,boosterIntervalMonths:12,coreVaccine:true},
    {vaccineName:"Pacheco's Disease",firstDoseAgeWeeks:8,boosterIntervalMonths:12,coreVaccine:false},
    {vaccineName:'Avian Pox',firstDoseAgeWeeks:6,boosterIntervalMonths:0,coreVaccine:false}]}
}

// ===== State =====
const STORAGE_KEY='pet_clinic_reg80_v1';
const REF_DATE=todayISO();
let pets=[];
let selectedPetId='PET-101';
let activeVaccine=null;
let statusChart=null;

function createSeedPets(){
  const dog=new Dog('PET-101','Bruno',addMonthsISO(REF_DATE,-5),14.5,'Karthik R','9876543210','Labrador',true);
  const cat=new Cat('PET-102','Misty',addMonthsISO(REF_DATE,-3),2.8,'Ananya S','9876501234','Persian',true);
  const bird=new Bird('PET-103','Kiwi',addWeeksISO(REF_DATE,-7),0.12,'Vikram M','9123456780','Budgerigar',false);
  [dog,cat,bird].forEach(p=>p.initializeSchedule(REF_DATE));
  const r=dog.schedule.find(x=>x.vaccineName==='DHPPiL (7-in-1)');
  if(r)dog.markVaccineAdministered(r.id,addMonthsISO(REF_DATE,-3),'First dose completed');
  return [dog,cat,bird];
}
function saveState(){
  try{
    localStorage.setItem(STORAGE_KEY,JSON.stringify(pets.map(p=>({
      species:p.getSpecies(),petId:p.petId,name:p.name,dob:p.dob,weightKg:p.weightKg,ownerName:p.ownerName,ownerPhone:p.ownerPhone,
      breed:p.breed,outdoorActive:p.outdoorActive,coatType:p.coatType,indoorOnly:p.indoorOnly,avianSpecies:p.avianSpecies,wingsClipped:p.wingsClipped,schedule:p.schedule}))));
  }catch(e){}
}
function loadState(){
  try{
    const raw=localStorage.getItem(STORAGE_KEY);
    if(!raw)return createSeedPets();
    const arr=JSON.parse(raw);
    if(!Array.isArray(arr)||!arr.length)return createSeedPets();
    return arr.map(i=>{
      const p=i.species==='Dog'?new Dog(i.petId,i.name,i.dob,i.weightKg,i.ownerName,i.ownerPhone,i.breed,i.outdoorActive)
        :i.species==='Cat'?new Cat(i.petId,i.name,i.dob,i.weightKg,i.ownerName,i.ownerPhone,i.coatType,i.indoorOnly)
        :new Bird(i.petId,i.name,i.dob,i.weightKg,i.ownerName,i.ownerPhone,i.avianSpecies,i.wingsClipped);
      p.schedule=Array.isArray(i.schedule)?i.schedule:[];
      return p;
    });
  }catch(e){return createSeedPets()}
}

// ===== Rendering =====
function showToast(msg){
  const t=document.getElementById('toast');t.textContent=msg;t.classList.remove('hidden');
  clearTimeout(showToast.t);showToast.t=setTimeout(()=>t.classList.add('hidden'),2800);
}
const SPECIES_BADGE={Dog:'bg-blue-50 text-blue-700 border-blue-200',Cat:'bg-purple-50 text-purple-700 border-purple-200',Bird:'bg-amber-50 text-amber-800 border-amber-200'};
const STATUS_BADGE={COMPLETED:'bg-emerald-50 text-emerald-700 border-emerald-200',OVERDUE:'bg-rose-50 text-rose-700 border-rose-200',DUE_SOON:'bg-amber-50 text-amber-700 border-amber-200',UPCOMING:'bg-slate-100 text-slate-700 border-slate-200'};
const $=id=>document.getElementById(id);

function renderAll(){
  $('ref-date').textContent=fmtDate(REF_DATE);
  renderKPIs();renderPetCards();renderSchedule();renderAlerts();
}
function renderKPIs(){
  const c={Dog:0,Cat:0,Bird:0};const s={COMPLETED:0,DUE_SOON:0,OVERDUE:0,UPCOMING:0};let revenue=0;
  for(const p of pets){c[p.getSpecies()]++;revenue+=p.calculateCheckupFee();for(const r of p.schedule)s[Pet.getRecordStatus(r,REF_DATE)]++}
  $('kpi-total-pets').textContent=pets.length;
  $('kpi-species-mix').textContent=`${c.Dog} Dogs • ${c.Cat} Cats • ${c.Bird} Birds`;
  $('kpi-completed').textContent=s.COMPLETED;$('kpi-due-soon').textContent=s.DUE_SOON;$('kpi-overdue').textContent=s.OVERDUE;
  $('kpi-revenue').textContent=`Rs. ${revenue.toLocaleString('en-IN')}`;
  $('nav-alert-badge').textContent=s.OVERDUE+s.DUE_SOON;
  const data=[s.COMPLETED,s.DUE_SOON,s.OVERDUE,s.UPCOMING];
  if(statusChart){statusChart.data.datasets[0].data=data;statusChart.update()}
  else if(window.Chart){
    statusChart=new Chart($('status-chart').getContext('2d'),{type:'doughnut',
      data:{labels:['Completed','Due Soon','Overdue','Upcoming'],datasets:[{data,backgroundColor:['#059669','#d97706','#e11d48','#64748b'],borderWidth:2,borderColor:'#fff'}]},
      options:{responsive:true,maintainAspectRatio:false,cutout:'64%',plugins:{legend:{position:'bottom',labels:{boxWidth:12,padding:14}}}}});
  }
}
function renderPetCards(){
  const q=$('search-pets').value.trim().toLowerCase(),sp=$('filter-species').value;
  const list=pets.filter(p=>(sp==='ALL'||p.getSpecies()===sp)&&(!q||p.petId.toLowerCase().includes(q)||p.name.toLowerCase().includes(q)||p.ownerName.toLowerCase().includes(q)));
  const box=$('pet-cards');
  if(!list.length){box.innerHTML='<div class="col-span-full py-10 text-center text-sm text-slate-500">No pets match your filter.</div>';return}
  box.innerHTML=list.map(p=>{
    const od=p.schedule.filter(r=>Pet.getRecordStatus(r,REF_DATE)==='OVERDUE').length;
    const ds=p.schedule.filter(r=>Pet.getRecordStatus(r,REF_DATE)==='DUE_SOON').length;
    return `<div class="rounded-xl border border-slate-200 p-4 hover:border-teal-300 flex flex-col justify-between gap-3 bg-white">
      <div class="space-y-2">
        <div class="flex justify-between gap-2"><div><span class="text-[11px] font-bold text-slate-400">${esc(p.petId)}</span><h3 class="font-bold">${esc(p.name)}</h3></div>
          <span class="h-fit px-2.5 py-0.5 rounded-full text-xs font-semibold border ${SPECIES_BADGE[p.getSpecies()]}">${p.getSpecies()}</span></div>
        <p class="text-xs text-slate-600">${esc(p.getExtraSummary())}</p>
        <div class="grid grid-cols-2 gap-1.5 text-xs text-slate-500">
          <span><b>Owner:</b> ${esc(p.ownerName)}</span><span><b>Weight:</b> ${p.weightKg} kg</span>
          <span><b>DOB:</b> ${fmtDate(p.dob)}</span><span><b>Fee:</b> Rs. ${p.calculateCheckupFee()}</span></div>
      </div>
      <div class="pt-2 border-t flex items-center justify-between gap-2">
        <div class="flex gap-1.5 text-[11px] font-semibold">
          ${od?`<span class="px-2 py-0.5 rounded bg-rose-50 text-rose-700">${od} Overdue</span>`:''}
          ${ds?`<span class="px-2 py-0.5 rounded bg-amber-50 text-amber-700">${ds} Due Soon</span>`:''}
          ${!od&&!ds?'<span class="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">Up to Date</span>':''}</div>
        <button data-view-pet="${esc(p.petId)}" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-50 text-teal-800 hover:bg-teal-100">View Schedule →</button>
      </div></div>`;
  }).join('');
}
function renderSchedule(){
  $('select-pet').innerHTML=pets.map(p=>`<option value="${esc(p.petId)}" ${p.petId===selectedPetId?'selected':''}>${esc(p.petId)} — ${esc(p.name)} (${p.getSpecies()})</option>`).join('');
  const pet=pets.find(p=>p.petId===selectedPetId)||pets[0];
  if(!pet){$('pet-banner').textContent='No pets registered.';$('schedule-body').innerHTML='';return}
  selectedPetId=pet.petId;
  $('pet-banner').innerHTML=`<div class="flex flex-wrap justify-between gap-3"><div>
    <b class="text-teal-700">${esc(pet.petId)}</b> <b>${esc(pet.name)}</b>
    <span class="px-2 py-0.5 rounded-full text-xs font-semibold border ${SPECIES_BADGE[pet.getSpecies()]}">${pet.getSpecies()}</span>
    <p class="text-xs text-slate-600 mt-1">${esc(pet.getExtraSummary())} • ${pet.weightKg} kg • DOB ${fmtDate(pet.dob)}</p></div>
    <div class="text-xs text-slate-600 sm:text-right"><p><b>Owner:</b> ${esc(pet.ownerName)} (${esc(pet.ownerPhone)})</p><p><b>Checkup Fee:</b> Rs. ${pet.calculateCheckupFee()}</p></div></div>`;
  $('schedule-body').innerHTML=pet.schedule.map(r=>{
    const st=Pet.getRecordStatus(r,REF_DATE);
    return `<tr class="hover:bg-slate-50">
      <td class="p-2 font-semibold">${esc(r.vaccineName)}</td><td class="p-2 text-slate-600">${r.core?'Core':'Non-Core'}</td>
      <td class="p-2">${fmtDate(r.dueDate)}</td><td class="p-2">${fmtDate(r.administeredDate)}</td>
      <td class="p-2"><span class="px-2 py-0.5 rounded-full text-[11px] font-semibold border ${STATUS_BADGE[st]}">${st.replace('_',' ')}</span></td>
      <td class="p-2 text-slate-600">${esc(r.vetRemarks)}</td>
      <td class="p-2 text-right">${r.administeredDate?'<span class="text-xs text-emerald-700 font-medium">Done</span>'
        :`<button data-give-pet="${esc(pet.petId)}" data-give-rec="${esc(r.id)}" class="px-2.5 py-1 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800">Mark Given</button>`}</td></tr>`;
  }).join('');
}
function renderAlerts(){
  const items=[];
  for(const p of pets)for(const r of p.schedule){const st=Pet.getRecordStatus(r,REF_DATE);if(st==='OVERDUE'||st==='DUE_SOON')items.push({p,r,st})}
  $('alerts').innerHTML=items.length?items.map(({p,r,st})=>`
    <div class="p-4 rounded-xl border ${st==='OVERDUE'?'border-rose-200 bg-rose-50/50':'border-amber-200 bg-amber-50/50'} flex flex-wrap items-center justify-between gap-3">
      <div><span class="px-2 py-0.5 rounded-full text-[11px] font-bold border ${STATUS_BADGE[st]}">${st.replace('_',' ')}</span>
        <b class="text-sm ml-1">${esc(p.petId)} (${esc(p.name)} — ${p.getSpecies()})</b>
        <p class="text-xs text-slate-700 mt-1"><b>${esc(r.vaccineName)}</b> • Due ${fmtDate(r.dueDate)} • Owner: ${esc(p.ownerName)} (${esc(p.ownerPhone)})</p></div>
      <button data-give-pet="${esc(p.petId)}" data-give-rec="${esc(r.id)}" class="px-3 py-1.5 text-xs font-semibold rounded-lg bg-teal-700 text-white hover:bg-teal-800">Record Dose</button></div>`).join('')
    :'<div class="p-6 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 font-medium text-center">All pets are up to date on vaccinations!</div>';
}

// ===== Navigation & modals =====
function switchTab(name){
  document.querySelectorAll('.tab-btn').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));
  ['dashboard','schedule','alerts','oop'].forEach(id=>$('tab-'+id).classList.toggle('hidden',id!==name));
  if(name==='schedule')renderSchedule();
}
function openModal(id){const m=$(id);m.classList.remove('hidden');m.classList.add('flex')}
function closeModal(id){const m=$(id);m.classList.add('hidden');m.classList.remove('flex')}
function openVaccineModal(petId,recId){
  const pet=pets.find(p=>p.petId===petId),rec=pet&&pet.schedule.find(r=>r.id===recId);
  if(!rec)return;
  activeVaccine={petId,recId};
  $('vac-pet').textContent=`${pet.petId} — ${pet.name} (${pet.getSpecies()})`;
  $('vac-name').textContent=`Vaccine: ${rec.vaccineName} (Due: ${fmtDate(rec.dueDate)})`;
  $('vac-date').value=REF_DATE;$('vac-remarks').value='';
  openModal('modal-vaccine');
}
function updateSpeciesFields(){
  const sp=$('reg-species').value;
  const L={Dog:['Breed','Outdoor Active (Bordetella core)',true],Cat:['Coat Type','Indoor-Only Cat',true],Bird:['Avian Species','Wings Clipped',false]}[sp];
  $('reg-extra-label').textContent=L[0];$('reg-flag-label').textContent=L[1];$('reg-flag').checked=L[2];
}

// ===== Init =====
document.addEventListener('DOMContentLoaded',()=>{
  pets=loadState();
  renderAll();

  document.querySelectorAll('.tab-btn').forEach(b=>b.addEventListener('click',()=>switchTab(b.dataset.tab)));
  $('search-pets').addEventListener('input',renderPetCards);
  $('filter-species').addEventListener('change',renderPetCards);
  $('select-pet').addEventListener('change',e=>{selectedPetId=e.target.value;renderSchedule()});

  // Event delegation (works after re-renders)
  document.addEventListener('click',e=>{
    const v=e.target.closest('[data-view-pet]');
    if(v){selectedPetId=v.dataset.viewPet;switchTab('schedule');return}
    const g=e.target.closest('[data-give-rec]');
    if(g)openVaccineModal(g.dataset.givePet,g.dataset.giveRec);
  });

  $('btn-open-register').addEventListener('click',()=>{
    $('reg-error').classList.add('hidden');$('form-register').reset();
    $('reg-dob').max=REF_DATE;updateSpeciesFields();openModal('modal-register');
  });
  $('btn-cancel-register').addEventListener('click',()=>closeModal('modal-register'));
  $('reg-species').addEventListener('change',updateSpeciesFields);

  $('form-register').addEventListener('submit',e=>{
    e.preventDefault();
    const err=$('reg-error');err.classList.add('hidden');
    try{
      const sp=$('reg-species').value,id=$('reg-id').value.trim().toUpperCase();
      if(pets.some(p=>p.petId===id))throw new Error(`Duplicate Pet ID: ${id}`);
      const a=[id,$('reg-name').value,$('reg-dob').value,$('reg-weight').value,$('reg-owner').value,$('reg-phone').value,$('reg-extra').value,$('reg-flag').checked];
      const pet=sp==='Dog'?new Dog(...a):sp==='Cat'?new Cat(...a):new Bird(...a);
      pet.initializeSchedule(REF_DATE);
      pets.push(pet);selectedPetId=pet.petId;
      saveState();closeModal('modal-register');renderAll();showToast(`${pet.name} (${pet.petId}) registered!`);
    }catch(ex){err.textContent=ex.message;err.classList.remove('hidden')}
  });

  $('btn-cancel-vaccine').addEventListener('click',()=>{closeModal('modal-vaccine');activeVaccine=null});
  $('form-vaccine').addEventListener('submit',e=>{
    e.preventDefault();
    if(!activeVaccine)return;
    const pet=pets.find(p=>p.petId===activeVaccine.petId);
    if(pet){
      pet.markVaccineAdministered(activeVaccine.recId,$('vac-date').value||REF_DATE,$('vac-remarks').value);
      saveState();renderAll();showToast('Vaccination recorded & booster scheduled!');
    }
    closeModal('modal-vaccine');activeVaccine=null;
  });
});