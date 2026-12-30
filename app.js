
// Summit flight finder: sends the selected route and dates to Google Flights.
const flightAirports = {MNL:'Manila',DVO:'Davao',CGY:'Cagayan de Oro',ILO:'Iloilo',CRK:'Clark',ZAM:'Zamboanga'};
function updateFlightSearch(){
  const from=document.getElementById('flightFrom'), depart=document.getElementById('flightDepart'), ret=document.getElementById('flightReturn'), oneWay=document.getElementById('flightOneWay');
  const link=document.getElementById('flightSearch'); if(!from||!depart||!ret||!oneWay||!link)return;
  const origin=from.value, outbound=depart.value, inbound=ret.value;
  document.getElementById('flightOriginLabel').textContent=flightAirports[origin]||origin;
  document.getElementById('flightReturnWrap').classList.toggle('hidden',oneWay.checked);
  ret.required=!oneWay.checked;
  ret.min=outbound;
  if(!oneWay.checked && inbound && inbound<outbound){ret.value=outbound;}
  const trip=oneWay.checked?'one-way':`round trip returning ${ret.value}`;
  const query=`Flights from ${origin} to CEB on ${outbound}${oneWay.checked?'':` returning ${ret.value}`}`;
  link.href=`https://www.google.com/travel/flights?q=${encodeURIComponent(query)}`;
  link.setAttribute('aria-label',`Compare ${trip} flights from ${flightAirports[origin]||origin} to Cebu on Google Flights`);
}
document.addEventListener('DOMContentLoaded',()=>{
  const from=document.getElementById('flightFrom'), oneWay=document.getElementById('flightOneWay'), depart=document.getElementById('flightDepart'), ret=document.getElementById('flightReturn');
  if(!from)return;
  document.querySelectorAll('[data-airport]').forEach(button=>button.addEventListener('click',()=>{
    from.value=button.dataset.airport;
    document.querySelectorAll('[data-airport]').forEach(x=>x.classList.toggle('active',x===button));
    updateFlightSearch();
  }));
  from.addEventListener('change',()=>{
    document.querySelectorAll('[data-airport]').forEach(x=>x.classList.toggle('active',x.dataset.airport===from.value));
    updateFlightSearch();
  });
  [oneWay,depart,ret].forEach(el=>el.addEventListener('change',updateFlightSearch));
  updateFlightSearch();
});

/* Jesus Reigns application. Navigation and local controls are wired before backend initialization. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let db = null, session = null, authMode = 'login', isAdmin = false, adminRows = [], map = null, mapMarkers = [];
let toastTimer, towns = [];
function toast(message){ const el=$('toast'); if(!el)return; el.textContent=message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer=setTimeout(()=>el.classList.remove('show'),3200); }
function setConnection(ok,message){ $('connectionDot')?.classList.toggle('online',!!ok); if($('connectionText'))$('connectionText').textContent=message; }
function syncHomeVideo(page){
 const video=$('homeWelcomeVideo');
 if(!video)return;
 if(page==='home'){
   if(video.ended){try{video.currentTime=0;}catch(_){}}
   video.play().catch(()=>{ /* Browser autoplay policy may require a user tap. */ });
 }else{
   video.pause();
 }
}
function go(page){ const target=$(page); if(!target)return; document.querySelectorAll('.page').forEach(x=>x.classList.toggle('active',x.id===page)); document.querySelectorAll('[data-page]').forEach(x=>x.classList.toggle('active',x.dataset.page===page)); $('sidebar')?.classList.remove('open'); window.scrollTo({top:0,behavior:'smooth'}); if(page==='stories')loadStories(); if(page==='devotion')loadDevotion(); if(page==='journal'&&session)loadEntries(); if(page==='prayer'){loadPrayerStats();loadPrayerMap()} if(page==='admin'&&isAdmin){loadAdmin();loadSupportAdmin();} syncHomeVideo(page); }
document.addEventListener('DOMContentLoaded',()=>syncHomeVideo('home'));
// Always bind navigation before loading Supabase. A backend failure must never disable the UI.
document.addEventListener('click',e=>{const nav=e.target.closest('[data-page]'); if(nav){e.preventDefault();go(nav.dataset.page);return;} const jump=e.target.closest('[data-go]'); if(jump){e.preventDefault();go(jump.dataset.go);}});
$('menuToggle')?.addEventListener('click',()=>$('sidebar')?.classList.toggle('open'));
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{
 const value=button.dataset.copy;
 try{
  if(navigator.clipboard&&window.isSecureContext) await navigator.clipboard.writeText(value);
  else {const field=document.createElement('textarea');field.value=value;field.style.position='fixed';field.style.opacity='0';document.body.appendChild(field);field.select();document.execCommand('copy');field.remove();}
  toast('Copied to clipboard.');
 }catch(err){toast('Copy unavailable. Please select and copy the text manually.');}
}));

$('year').textContent=new Date().getFullYear();
initNotificationSettings();
startLiveClock();
$('announcementForm')?.addEventListener('submit',publishAnnouncement);
$('notificationToggle')?.addEventListener('click',()=>{if(!getNotificationsEnabled()){toast('In-app notifications are turned off. Open Settings to turn them on.');return;}$('notificationPanel').classList.toggle('hidden');loadNotifications();});
$('notificationClose')?.addEventListener('click',()=>$('notificationPanel').classList.add('hidden'));
$('settingsToggle')?.addEventListener('click',()=>{$('settingsPanel').classList.toggle('hidden');$('notificationPanel').classList.add('hidden');});
$('settingsClose')?.addEventListener('click',()=>$('settingsPanel').classList.add('hidden'));
$('notificationsEnabled')?.addEventListener('change',e=>setNotificationsEnabled(e.target.checked));$('showBookmarks')?.addEventListener('click',showBookmarks);$('bibleVersion')?.addEventListener('change',searchBible);$('bibleResults')?.addEventListener('click',e=>{const b=e.target.closest('[data-bookmark-verse]');if(b){toggleBookmark(b.dataset.bookmarkVerse);return;}const j=e.target.closest('[data-journal-verse]');if(j)addVerseToJournal(j.dataset.reference,j.dataset.verseText);});
$('authOpen')?.addEventListener('click',()=>openAuth('login')); $('journalSignIn')?.addEventListener('click',()=>openAuth('login')); $('authClose')?.addEventListener('click',()=>$('authModal').classList.add('hidden'));
$('authSwitch')?.addEventListener('click',()=>openAuth(authMode==='login'?'signup':'login'));
$('logoutBtn')?.addEventListener('click',logout); $('searchBible')?.addEventListener('click',searchBible); $('bibleSearch')?.addEventListener('keydown',e=>{if(e.key==='Enter')searchBible()});
$('saveEntry')?.addEventListener('click',saveEntry); $('refreshEntries')?.addEventListener('click',loadEntries); $('intercessorForm')?.addEventListener('submit',submitIntercessor);
$('refreshMap')?.addEventListener('click',()=>{loadPrayerStats();loadPrayerMap()}); $('adminRefresh')?.addEventListener('click',loadAdmin); $('adminExport')?.addEventListener('click',exportAdmin); $('adminSearch')?.addEventListener('input',renderAdmin); $('adminStatus')?.addEventListener('change',renderAdmin);
$('authForm')?.addEventListener('submit',handleAuth); $('forgotPassword')?.addEventListener('click',forgotPassword);
window.addEventListener('error',e=>{console.error('Jesus Reigns error:',e.message); if(e.message)toast('A page feature encountered an error. Navigation remains available.');});
window.addEventListener('unhandledrejection',e=>{console.error('Jesus Reigns async error:',e.reason);});
function openAuth(mode='login'){authMode=mode; $('authModal').classList.remove('hidden'); $('authTitle').textContent=mode==='signup'?'Create your account':'Sign in'; $('authSubmit').textContent=mode==='signup'?'Create account':'Sign in'; $('authSwitch').textContent=mode==='signup'?'Already have an account? Sign in':'Create an account'; $('authHint').textContent=mode==='signup'?'Create an account to keep your journal private.':'Continue your journey in faith.'; $('authPassword').autocomplete=mode==='signup'?'new-password':'current-password'; $('authError').textContent=''; }
function openRecovery(){$('recoveryModal').classList.remove('hidden');}
async function saveNewPassword(e){e.preventDefault();const {error}=await db.auth.updateUser({password:$('newPassword').value});if(error){$('recoveryError').textContent=error.message;return;}$('recoveryModal').classList.add('hidden');toast('Password updated.');}
function requireDb(){if(!db){toast('The online service is unavailable. Please try again shortly.');return false;}return true;}
function loadScript(url){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.async=true;s.onload=resolve;s.onerror=()=>reject(new Error('Could not load '+url));document.head.appendChild(s);});}
async function initBackend(){try{if(!window.supabase?.createClient){for(const url of ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2','https://unpkg.com/@supabase/supabase-js@2']){try{await loadScript(url);if(window.supabase?.createClient)break;}catch(err){console.warn(err.message);}}} const cfg=window.JESUS_REIGNS_SUPABASE||{}; if(!window.supabase?.createClient)throw new Error('Supabase client library did not load'); if(!cfg.url||!cfg.publishableKey)throw new Error('Supabase project configuration is missing'); db=window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}}); await refreshAuth(); setConnection(true,'Online services connected'); await Promise.allSettled([loadBooks(),loadDevotion(),loadPrayerStats(),loadPrayerMap(),loadNotifications()]);}catch(err){console.error('Backend initialization:',err);setConnection(false,'Offline mode');toast('App opened, but online services could not connect.');}}
async function refreshAuth(){if(!db)return;const {data,error}=await db.auth.getSession();if(error)throw error;session=data.session;updateAuthUI();db.auth.onAuthStateChange((_event,newSession)=>{session=newSession;updateAuthUI();if(_event==='PASSWORD_RECOVERY')openRecovery();});}
function updateAuthUI(){const user=session?.user; $('userLabel').textContent=user?(user.email||'Signed in'):'Welcome'; $('authOpen').classList.toggle('hidden',!!user); $('logoutBtn').classList.toggle('hidden',!user); $('journalGate').classList.toggle('hidden',!!user); $('journalApp').classList.toggle('hidden',!user); if(user)setTimeout(loadEntries,0); setTimeout(checkAdmin,0);if(user&&$('supportPanel')&&!$('supportPanel').classList.contains('hidden'))supportStart(); }
async function checkAdmin(){if(!db||!session){isAdmin=false;$('adminNav').classList.add('hidden');return;}try{const {data,error}=await db.rpc('is_jesus_reigns_admin');isAdmin=!error&&data===true;$('adminNav').classList.toggle('hidden',!isAdmin);if(!isAdmin&&$('admin').classList.contains('active'))go('home');}catch(e){isAdmin=false;$('adminNav').classList.add('hidden');}}
async function handleAuth(e){e.preventDefault();if(!requireDb())return;const button=$('authSubmit');button.disabled=true;$('authError').textContent='';try{const email=$('authEmail').value.trim(),password=$('authPassword').value;let result;if(authMode==='signup')result=await db.auth.signUp({email,password,options:{data:{display_name:email.split('@')[0]}}});else result=await db.auth.signInWithPassword({email,password});if(result.error)throw result.error;if(authMode==='signup'&&!result.data.session){$('authError').textContent='Your account was created. If email confirmation is enabled in Supabase, please confirm your email before signing in.';return;}session=result.data.session;$('authModal').classList.add('hidden');updateAuthUI();toast(authMode==='signup'?'Account created successfully':'Welcome back');}catch(err){$('authError').textContent=err.message||'Authentication failed';}finally{button.disabled=false;}}
async function logout(){if(!requireDb())return;const {error}=await db.auth.signOut();if(error){toast(error.message);return;}session=null;isAdmin=false;updateAuthUI();toast('Signed out');}
async function forgotPassword(){if(!requireDb())return;const email=$('authEmail').value.trim();if(!email){$('authError').textContent='Enter your email address first.';return;}const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:location.origin});$('authError').textContent=error?error.message:'Password reset email requested. Check your inbox.';}
async function loadBooks(){if(!db)return;const {data,error}=await db.from('bible_books').select('id,name').order('id');if(error)throw error;$('bookFilter').innerHTML='<option value="">All books</option>'+(data||[]).map(b=>`<option value="${b.id}">${esc(b.name)}</option>`).join('');const versions=await db.from('bible_verses').select('translation').limit(10000);if(!versions.error){const items=[...new Set((versions.data||[]).map(v=>v.translation).filter(Boolean))].sort();$('bibleVersion').innerHTML=items.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join('')||'<option value="KJV">KJV</option>';if(items.includes('KJV'))$('bibleVersion').value='KJV';}}
async function searchBible(){if(!requireDb())return;const out=$('bibleResults');out.innerHTML='<div class="empty">Searching Scripture…</div>';try{let q=db.from('bible_verses').select('id,chapter,verse,text,translation,bible_books(name)').eq('translation',$('bibleVersion').value||'KJV').limit(100);if($('bookFilter').value)q=q.eq('book_id',Number($('bookFilter').value));const term=$('bibleSearch').value.trim();if(term)q=q.ilike('text',`%${term}%`);const {data,error}=await q;if(error)throw error;out.innerHTML=(data||[]).map(v=>`<article class="result"><b>${esc(v.bible_books?.name)} ${v.chapter}:${v.verse}</b><p>${esc(v.text)}</p><div class="bible-result-actions"><button class="bible-action" data-bookmark-verse="${v.id}">☆ Bookmark</button><button class="bible-action" data-journal-verse="${v.id}" data-reference="${esc(v.bible_books?.name)} ${v.chapter}:${v.verse}" data-verse-text="${esc(v.text)}">✎ Add to journal</button></div></article>`).join('')||'<div class="empty">No verses found. Try another word or phrase.</div>';}catch(err){out.innerHTML=`<div class="notice">${esc(err.message)}</div>`;}}
async function toggleBookmark(id){if(!session){openAuth();toast('Sign in to save Bible bookmarks.');return;}const {data:existing,error:readError}=await db.from('bible_bookmarks').select('id').eq('verse_id',Number(id)).maybeSingle();if(readError){toast(readError.message);return;}if(existing){const {error}=await db.from('bible_bookmarks').delete().eq('id',existing.id);if(error){toast(error.message);return;}toast('Bookmark removed.');}else{const {error}=await db.from('bible_bookmarks').insert({user_id:session.user.id,verse_id:Number(id)});if(error){toast(error.message);return;}toast('Verse bookmarked.');}}
async function showBookmarks(){if(!session){openAuth();return;}const out=$('bibleResults');out.innerHTML='<div class="empty">Loading your bookmarks…</div>';const {data,error}=await db.from('bible_bookmarks').select('id,verse_id,created_at,bible_verses(id,chapter,verse,text,translation,bible_books(name))').order('created_at',{ascending:false});if(error){out.innerHTML=`<div class="notice">${esc(error.message)}</div>`;return;}out.innerHTML=(data||[]).map(b=>{const v=b.bible_verses||{};return `<article class="result"><b>${esc(v.bible_books?.name)} ${v.chapter}:${v.verse} · ${esc(v.translation)}</b><p>${esc(v.text)}</p><div class="bible-result-actions"><button class="bible-action is-saved" data-bookmark-verse="${v.id}">★ Remove bookmark</button><button class="bible-action" data-journal-verse="${v.id}" data-reference="${esc(v.bible_books?.name)} ${v.chapter}:${v.verse}" data-verse-text="${esc(v.text)}">✎ Add to journal</button></div></article>`;}).join('')||'<div class="empty">You have not bookmarked any verses yet.</div>';}
function addVerseToJournal(reference,verse){if(!session){openAuth();return;}go('journal');$('entryTitle').value=`Reflection on ${reference}`;$('entryBody').value=`${reference}\n“${verse}”\n\nMy reflection:\n\nMy prayer:\n`;toast('Verse added to your journal draft. Save it when ready.');}
async function publishAnnouncement(e){e.preventDefault();if(!session||!isAdmin){toast('Administrator access is required.');return;}const title=$('announcementTitle').value.trim(),message=$('announcementMessage').value.trim();if(!title||!message)return;const button=$('announcementForm').querySelector('button[type="submit"]');button.disabled=true;$('announcementStatus').textContent='Publishing…';try{const {error}=await db.from('announcements').insert({title,message,category:$('announcementCategory').value,published:true,published_at:new Date().toISOString()});if(error)throw error;$('announcementForm').reset();$('announcementStatus').textContent='Published successfully.';toast('App notification published.');loadNotifications();}catch(err){$('announcementStatus').textContent=err.message||'Could not publish.';}finally{button.disabled=false;}}
async function loadNotifications(){const list=$('notificationList');if(!list||!db)return;try{const {data,error}=await db.from('announcements').select('id,title,message,category,published_at').eq('published',true).order('published_at',{ascending:false}).limit(15);if(error)throw error;list.innerHTML=(data||[]).map(n=>`<article class="notification-item"><h4>${esc(n.title)}</h4><p>${esc(n.message)}</p><small>${esc(n.category)} · ${n.published_at?new Date(n.published_at).toLocaleDateString():'Latest update'}</small></article>`).join('')||'<p class="smallmuted">No new announcements yet. Check back for church updates.</p>';}catch(e){list.innerHTML='<p class="smallmuted">Updates are temporarily unavailable.</p>';}}
function getNotificationsEnabled(){try{return localStorage.getItem('jr_in_app_notifications')!=='off';}catch(_){return true;}}
function setNotificationsEnabled(enabled){
 try{localStorage.setItem('jr_in_app_notifications',enabled?'on':'off');}catch(_){}
 const toggle=$('notificationsEnabled');if(toggle)toggle.checked=!!enabled;
 $('notificationToggle')?.classList.toggle('notifications-muted',!enabled);
 $('notificationDot')?.classList.toggle('hidden',!enabled);
 if(!enabled){$('notificationPanel')?.classList.add('hidden');toast('In-app notifications turned off.');}
 else{toast('In-app notifications turned on.');}
}
function initNotificationSettings(){
 const enabled=getNotificationsEnabled();
 const toggle=$('notificationsEnabled');if(toggle)toggle.checked=enabled;
 $('notificationToggle')?.classList.toggle('notifications-muted',!enabled);
 $('notificationDot')?.classList.toggle('hidden',!enabled);
}
function startLiveClock(){const render=()=>{const el=$('liveClock');if(el)el.textContent=new Intl.DateTimeFormat('en-PH',{timeZone:'Asia/Manila',hour:'2-digit',minute:'2-digit',hour12:true}).format(new Date());};render();setInterval(render,30000);}

const fallbackStories=[['🌅','Creation','Genesis 1–2','God creates the heavens, the earth, and all living things.','God’s creation has purpose.'],['🌈','Noah and the Ark','Genesis 6–9','Noah trusts God’s instruction and builds an ark.','Trust and obedience matter.'],['⭐','Abraham’s Promise','Genesis 12, 15, 21','God calls Abraham and promises a great nation.','Faith trusts God’s promises.'],['🪨','David and Goliath','1 Samuel 17','David faces Goliath, relying on the Lord.','Courage grows when our confidence is in God.']];
const genesisMessages={
6:'God sees the corruption of the earth, yet gives Noah instructions and a covenant. The account invites readers to consider faithfulness, obedience, and God’s justice and mercy.',
7:'Noah and his family enter the ark as the flood comes. The story emphasizes trusting God and taking His warning seriously.',
8:'The waters recede, Noah leaves the ark, and worship follows. The chapter points to patience, new beginnings, and gratitude.',
9:'God establishes a covenant with Noah and gives the rainbow as its sign. The passage reminds readers of God’s promise and the value of life.',
10:'The descendants of Noah become families and nations. This genealogy highlights humanity’s shared beginnings and spread across the earth.',
11:'At Babel, people seek to make a name for themselves; their language is confused and they are scattered. The story warns against pride and celebrates dependence on God.',
12:'God calls Abram to leave his country and go to the land God will show him. Faith begins with trusting God’s direction, even when the whole journey is not yet visible.',
13:'Abram and Lot separate peacefully, and Abram trusts God’s promise about the land. The chapter models humility, generosity, and confidence in God.',
14:'Abram rescues Lot and meets Melchizedek. The account highlights courage, gratitude, and giving honor to God rather than claiming glory for oneself.',
15:'God reassures Abram and confirms His covenant. Abram believes God, showing that faith rests on God’s trustworthy promise.',
16:'Hagar’s story reveals pain, conflict, and God’s attention to someone who feels unseen. The chapter invites compassion and reminds readers that God sees and hears.',
17:'God renews His covenant with Abram, gives him the name Abraham, and promises Isaac. The story points to God’s faithfulness across generations.',
18:'Abraham welcomes visitors and pleads for Sodom. Hospitality, reverence, and intercession are central themes.',
19:'The account of Sodom and Lot is a serious warning about evil and judgment, while also showing God’s rescue and the importance of responding to His direction.',
20:'Abraham and Abimelech face a difficult conflict. The chapter calls readers to honesty, accountability, and God’s protection.',
21:'Isaac is born as God promised. The chapter celebrates God’s faithfulness and also records difficult family circumstances with Hagar and Ishmael.',
22:'God tests Abraham, and a ram is provided. The passage points to trust, obedience, and God’s provision.',
23:'Sarah dies, and Abraham secures a burial place. The chapter reflects grief, dignity, and hope grounded in God’s promises.',
24:'Abraham’s servant prays for guidance, and Rebekah is brought to Isaac. The story highlights prayer, discernment, hospitality, and providence.',
25:'The next generation is introduced through Isaac’s family and the birth of Esau and Jacob. The chapter prepares readers for the family story ahead.',
26:'God reaffirms His promise to Isaac. Through conflict over wells and a renewed word at Beersheba, the chapter encourages perseverance and peace.',
27:'Jacob receives Isaac’s blessing through deception, bringing painful consequences. The story warns that manipulation damages trust and relationships.',
28:'Jacob leaves home and encounters God in a dream. The passage offers a picture of God’s presence and promise even in uncertain journeys.',
29:'Jacob meets Rachel and enters a new season of family life. The chapter begins a story of love, work, and complicated relationships.'
};
function storyMarkup(s){return `<article class="card story-card"><div class="storyicon">${esc(s.icon||'✧')}</div><small class="eyebrow">${esc(s.scripture_reference||s.ref||'')}</small><h3>${esc(s.title)}</h3><p>${esc(s.summary||'')}</p><p><b>Lesson:</b> ${esc(s.lesson||'')}</p></article>`;}
function renderGenesisCatalog(catalog){
 const grid=$('storyGrid'), entries=Array.isArray(catalog.entries)?catalog.entries:[];
 const main=entries.filter(x=>x.section==='main').sort((a,b)=>(a.chapter||0)-(b.chapter||0)||(a.page||0)-(b.page||0)||a.source_path.localeCompare(b.source_path));
 const alternate=entries.filter(x=>x.section==='alternate');
 const chapters=[...new Set(main.map(x=>x.chapter).filter(Number.isFinite))].sort((a,b)=>a-b);
 const chapterNames={6:'Noah and the Ark',7:'The Flood',8:'A New Beginning',9:'God’s Covenant',10:'Families and Nations',11:'The Tower of Babel',27:'Jacob and Esau',28:'Jacob’s Journey',29:'Jacob’s New Life'};
 const chapterLabel=ch=>chapterNames[ch]||(ch<=17?'The Journey of Abraham':ch<=21?'Abraham and His Family':ch<=24?'God’s Promise Continues':'Isaac and the Next Generation');
 const messages=chapters.map(ch=>`<section class="genesis-chapter-note"><span class="eyebrow">GENESIS ${ch}</span><h3>${chapterLabel(ch)}</h3><p>${esc(genesisMessages[ch]||'Read the passage carefully and reflect on what it reveals about God, people, faith, and daily life.')}</p></section>`).join('');
 grid.innerHTML=`<div class="genesis-intro card"><span class="eyebrow">ILLUSTRATED SCRIPTURE JOURNEY</span><h2>Genesis: Beginnings, Faith, and God’s Promises</h2><p>Read one illustrated page at a time. Use the Previous and Next buttons to move through the supplied pages in chapter and page order.</p><div class="genesis-stats"><span><b>${main.length}</b> main pages</span><span><b>${alternate.length}</b> alternate versions</span><span><b>${chapters.length}</b> chapters represented</span></div></div>
 <section class="genesis-reader" aria-label="Genesis illustrated page reader">
  <div class="genesis-reader-heading"><div><span class="eyebrow" id="genesisChapterLabel">GENESIS</span><h2 id="genesisPageTitle">Loading illustrated page…</h2><p id="genesisPageReference"></p></div><span id="genesisPageCounter" class="genesis-page-count"></span></div>
  <div class="genesis-image-stage"><img id="genesisReaderImage" alt="" fetchpriority="high" decoding="async"></div>
  <div class="genesis-reader-controls"><button type="button" id="genesisPrev" class="genesis-reader-btn">← Previous</button><span id="genesisProgress" aria-live="polite"></span><button type="button" id="genesisNext" class="genesis-reader-btn primary">Next page →</button></div>
 </section>
 <div class="genesis-chapter-notes"><h2>Chapter reflections</h2>${messages}</div>
 ${alternate.length?`<details class="genesis-alternates"><summary>View ${alternate.length} alternate illustrations</summary><p>Alternate versions remain separate from the main page-by-page reading sequence.</p><div class="genesis-alternate-grid">${alternate.map(p=>`<figure><img src="${esc(p.path)}" alt="${esc(p.title)}" loading="lazy" decoding="async"><figcaption>${esc(p.title)} · ${esc(p.reference)}</figcaption></figure>`).join('')}</div></details>`:''}
 <p class="smallmuted">The archive index and missing-page notes are retained. Only supplied pages are shown; missing pages are not represented as completed.</p>`;
 let index=0;
 const image=$('genesisReaderImage'), prev=$('genesisPrev'), next=$('genesisNext');
 function showPage(n){
  index=Math.max(0,Math.min(main.length-1,n));const p=main[index];
  $('genesisChapterLabel').textContent='GENESIS CHAPTER '+(p.chapter??'');
  $('genesisPageTitle').textContent=p.title||'Illustrated Bible page';
  $('genesisPageReference').textContent=p.reference||'Genesis';
  $('genesisPageCounter').textContent='Page '+(index+1)+' of '+main.length;
  $('genesisProgress').textContent=(index+1)+' / '+main.length;
  image.src=p.path;image.alt=(p.title||'Genesis illustrated page')+' — '+(p.reference||'Genesis');
  prev.disabled=index===0;next.disabled=index===main.length-1;
 }
 prev.addEventListener('click',()=>{showPage(index-1);$('genesisReader').scrollIntoView({behavior:'smooth',block:'start'});});
 next.addEventListener('click',()=>{showPage(index+1);$('genesisReader').scrollIntoView({behavior:'smooth',block:'start'});});
 showPage(0);
}
async function loadStories(){
 const grid=$('storyGrid');
 try{
  const response=await fetch('assets/bible-stories/genesis/catalog.json',{cache:'no-cache'});
  if(!response.ok)throw new Error('Genesis story catalogue is not available yet');
  const catalog=await response.json();
  if(!Array.isArray(catalog.entries)||!catalog.entries.length)throw new Error('No Genesis illustrations found');
  renderGenesisCatalog(catalog);
 }catch(err){
  console.warn('Genesis story catalogue:',err);
  if(!db){grid.innerHTML=fallbackStories.map(s=>storyMarkup({icon:s[0],title:s[1],scripture_reference:s[2],summary:s[3],lesson:s[4]})).join('')+'<p class="smallmuted">Genesis illustrations are being prepared for publication.</p>';return;}
  try{const {data,error}=await db.from('bible_stories').select('title,scripture_reference,summary,lesson,icon').eq('published',true).order('created_at',{ascending:true});if(error)throw error;grid.innerHTML=(data?.length?data:fallbackStories.map(s=>({icon:s[0],title:s[1],scripture_reference:s[2],summary:s[3],lesson:s[4]}))).map(storyMarkup).join('');}catch(e){grid.innerHTML=fallbackStories.map(s=>storyMarkup({icon:s[0],title:s[1],scripture_reference:s[2],summary:s[3],lesson:s[4]})).join('');}
 }
}
async function loadDevotion(){const box=$('devotionContent');if(!db){box.innerHTML='<h2>Strength for Today</h2><p>Trust God one day at a time. Matthew 6:34.</p>';return;}try{const {data,error}=await db.from('devotions').select('title,scripture_reference,scripture_text,reflection,prayer').eq('published',true).order('devotion_date',{ascending:false}).limit(1).maybeSingle();if(error)throw error;if(!data)throw new Error('No published devotion yet');box.innerHTML=`<div class="eyebrow">TODAY’S REFLECTION</div><h2>${esc(data.title)}</h2><p class="scripture">${esc(data.scripture_reference)}</p><blockquote>${esc(data.scripture_text)}</blockquote><h3>Reflection</h3><p>${esc(data.reflection)}</p><h3>Prayer</h3><p>${esc(data.prayer)}</p>`;}catch(err){box.innerHTML='<div class="eyebrow">TODAY’S REFLECTION</div><h2>Strength for Today</h2><p class="scripture">Matthew 6:34</p><p>Trust God one day at a time. Bring today’s worries to Him and take the next faithful step.</p><h3>Prayer</h3><p>Lord, guide my thoughts and actions today. Give me strength to trust You and grace to love others. Amen.</p>';}}
async function loadEntries(){if(!db||!session)return;const out=$('entries');out.innerHTML='<div class="empty">Loading your entries…</div>';try{const {data,error}=await db.from('journal_entries').select('id,title,body,created_at').order('created_at',{ascending:false}).limit(100);if(error)throw error;out.innerHTML=(data||[]).map(e=>`<article class="entry"><div class="row-between"><h3>${esc(e.title)}</h3><button class="delete-entry" data-delete-entry="${esc(e.id)}" aria-label="Delete entry">Delete</button></div><p>${esc(e.body).replace(/\n/g,'<br>')}</p><small>${new Date(e.created_at).toLocaleString()}</small></article>`).join('')||'<div class="empty">No entries yet. Write your first reflection.</div>';out.querySelectorAll('[data-delete-entry]').forEach(b=>b.addEventListener('click',()=>deleteEntry(b.dataset.deleteEntry)));}catch(err){out.innerHTML=`<div class="notice">${esc(err.message)}</div>`;}}
async function saveEntry(){if(!session){openAuth();return;}if(!requireDb())return;const body=$('entryBody').value.trim();if(!body){toast('Write a reflection first.');return;}const {error}=await db.from('journal_entries').insert({user_id:session.user.id,title:$('entryTitle').value.trim()||'My reflection',body});if(error){toast(error.message);return;}$('entryTitle').value='';$('entryBody').value='';await loadEntries();toast('Journal entry saved privately.');}
async function deleteEntry(id){if(!confirm('Delete this journal entry? This cannot be undone.'))return;const {error}=await db.from('journal_entries').delete().eq('id',id);if(error){toast(error.message);return;}loadEntries();toast('Entry deleted.');}
async function submitIntercessor(e){e.preventDefault();if(!requireDb())return;const days=[...document.querySelectorAll('input[name="prayerDay"]:checked')].map(x=>x.value);if(!days.length){$('intercessorError').textContent='Choose at least one prayer commitment day.';return;}const payload={full_name:$('intercessorName').value.trim(),mobile_number:$('intercessorPhone').value.trim(),email:$('intercessorEmail').value.trim(),province:$('intercessorProvince').value.trim(),city_municipality:$('intercessorCity').value.trim(),commitment_days:days};const button=$('intercessorSubmit');button.disabled=true;$('intercessorError').textContent='';try{const {error}=await db.from('intercessor_commitments').insert(payload);if(error)throw error;$('intercessorForm').reset();toast('Thank you. Your prayer commitment has been received.');loadPrayerStats();loadPrayerMap();}catch(err){$('intercessorError').textContent=err.message||'Could not submit your registration.';}finally{button.disabled=false;}}
async function loadPrayerStats(){if(!db)return;try{const {data,error}=await db.rpc('intercessor_public_stats');if(error)throw error;const s=Array.isArray(data)?data[0]:data;if(!s)return;const nums=[s.intercessors,s.towns_burning,s.still_waiting];$('prayerStats').innerHTML=nums.map((n,i)=>`<div><b>${Number(n||0).toLocaleString()}</b><span>${['Intercessors','Communities represented','Still waiting'][i]}</span></div>`).join('');}catch(err){console.warn('Prayer stats unavailable',err);}}
async function loadPrayerMap(){if(!db)return;try{const {data,error}=await db.rpc('intercessor_public_locations');if(error)throw error;towns=data||[];renderMap(towns);}catch(err){console.warn('Prayer map unavailable',err);$('mapLegend').textContent='Map data is temporarily unavailable. Your registration form remains available.';}}
function renderMap(locations){const el=$('prayerMap');if(!window.L){el.innerHTML='<div class="map-fallback">Map tiles are unavailable right now. Public community counts are listed below.</div>'+locations.map(x=>`<div class="map-row">${esc(x.city_municipality)}, ${esc(x.province)} <b>${Number(x.intercessors).toLocaleString()} intercessors</b></div>`).join('');return;}if(!map){map=window.L.map(el,{scrollWheelZoom:false}).setView([12.5,122.5],5);window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{attribution:'&copy; OpenStreetMap contributors',maxZoom:18}).addTo(map);}mapMarkers.forEach(m=>map.removeLayer(m));mapMarkers=[];locations.forEach(x=>{if(x.latitude==null||x.longitude==null)return;const marker=window.L.circleMarker([x.latitude,x.longitude],{radius:Math.min(18,7+Math.log2(Math.max(1,x.intercessors))),color:'#ff7a18',fillColor:'#ffc23d',fillOpacity:.85,weight:2}).addTo(map);marker.bindPopup(`<b>${esc(x.city_municipality)}, ${esc(x.province)}</b><br>${Number(x.intercessors)} intercessors`);mapMarkers.push(marker);});if(mapMarkers.length){const group=window.L.featureGroup(mapMarkers);map.fitBounds(group.getBounds().pad(.25));}else map.setView([12.5,122.5],5);$('mapLegend').textContent=locations.length?`${locations.length} communities represented. Only aggregate locations are displayed.`:'No public map locations yet. A community appears after reaching the privacy threshold.';setTimeout(()=>map.invalidateSize(),150);}
async function loadAdmin(){if(!db||!isAdmin){$('adminRows').innerHTML='<tr><td colspan="7">Administrator access required.</td></tr>';return;}$('adminMessage').textContent='Loading registrations…';try{const {data,error}=await db.from('intercessor_commitments').select('id,full_name,mobile_number,email,province,city_municipality,commitment_days,created_at,status,admin_note').order('created_at',{ascending:false}).limit(1000);if(error)throw error;adminRows=data||[];const counts=[adminRows.length,adminRows.filter(x=>x.status==='new').length,adminRows.filter(x=>x.status==='reviewed').length];$('adminStats').innerHTML=counts.map((n,i)=>`<div class="stat"><b>${n.toLocaleString()}</b><span>${['Total registrations','New','Reviewed'][i]}</span></div>`).join('');renderAdmin();$('adminMessage').textContent=`Showing ${adminRows.length} most recent registrations.`;}catch(err){$('adminMessage').textContent=err.message;$('adminRows').innerHTML=`<tr><td colspan="7">${esc(err.message)}</td></tr>`;}}
function renderAdmin(){const term=($('adminSearch')?.value||'').toLowerCase(),status=$('adminStatus')?.value||'';const rows=adminRows.filter(x=>(!status||x.status===status)&&(!term||[x.full_name,x.email,x.mobile_number,x.province,x.city_municipality].join(' ').toLowerCase().includes(term)));$('adminRows').innerHTML=rows.map(x=>`<tr data-row="${esc(x.id)}"><td><b>${esc(x.full_name)}</b><small>${esc(x.email)}<br>${esc(x.mobile_number)}</small></td><td>${esc(x.city_municipality)}, ${esc(x.province)}</td><td>${(x.commitment_days||[]).map(esc).join(', ')}</td><td>${new Date(x.created_at).toLocaleDateString()}</td><td><select class="field status-edit" data-status="${esc(x.id)}"><option value="new" ${x.status==='new'?'selected':''}>New</option><option value="reviewed" ${x.status==='reviewed'?'selected':''}>Reviewed</option><option value="contacted" ${x.status==='contacted'?'selected':''}>Contacted</option></select></td><td><input class="field note-edit" data-note="${esc(x.id)}" maxlength="1000" value="${esc(x.admin_note||'')}" placeholder="Add note"></td><td><button class="softbtn save-admin" data-save-admin="${esc(x.id)}">Save</button></td></tr>`).join('')||'<tr><td colspan="7">No registrations match your filters.</td></tr>';document.querySelectorAll('[data-save-admin]').forEach(b=>b.addEventListener('click',()=>saveAdminRow(b.dataset.saveAdmin,b)));}
async function saveAdminRow(id,button){const row=button.closest('tr'),status=row.querySelector('[data-status]').value,note=row.querySelector('[data-note]').value;button.disabled=true;try{const {error}=await db.from('intercessor_commitments').update({status,admin_note:note,reviewed_at:new Date().toISOString()}).eq('id',id);if(error)throw error;toast('Registration updated.');await loadAdmin();}catch(err){toast(err.message);}finally{button.disabled=false;}}
function safeCell(v){const t=String(v);return /^\s*[=+\-@]/.test(t)?"'"+t:t;}
function exportAdmin(){if(!isAdmin||!adminRows.length){toast('No registrations available to export.');return;}const cols=['full_name','mobile_number','email','province','city_municipality','commitment_days','created_at','status','admin_note'];const csv=[cols.join(','),...adminRows.map(r=>cols.map(k=>'"'+safeCell(Array.isArray(r[k])?r[k].join('; '):(r[k]??'')).replace(/"/g,'""')+'"').join(','))].join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='jesus-reigns-intercessors.csv';a.click();URL.revokeObjectURL(url);}
$('dawnJoin').addEventListener('click',()=>{$('intercessorForm').scrollIntoView({behavior:'smooth'});$('intercessorName').focus({preventScroll:true});});
$('everyDay').addEventListener('click',()=>document.querySelectorAll('input[name="prayerDay"]').forEach(x=>x.checked=true));
$('townSearch').addEventListener('input',e=>{const q=e.target.value.trim().toLowerCase(),t=q&&towns.find(x=>x.city_municipality.toLowerCase().startsWith(q));$('townResult').textContent=!q?'':t?`${t.city_municipality}, ${t.province}: ${t.intercessors} intercessors`:'Not on the public map yet. You can still register for this town.';if(t&&map&&t.latitude!=null)map.setView([t.latitude,t.longitude],9);});
$('recoveryForm').addEventListener('submit',saveNewPassword);

/* Floating CSR support */
let supportConversation=null,supportPoll=null,supportAdminConversation=null,supportAdminPoll=null,supportCsrAvailable=false;
const supportMimes=['image/jpeg','image/png','image/webp','image/gif','application/pdf','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','text/plain'];
async function supportPresence(){if(!db)return;const r=await db.from('support_settings').select('csr_available').eq('id',true).maybeSingle();if(!r.error){supportCsrAvailable=!!r.data?.csr_available;$('supportPresence').textContent=supportCsrAvailable?'● Authorized Facilitator available':'● Facilitator unavailable · AI assistant';}}
async function supportStart(){if(!db||!session)return;try{let r=await db.from('support_conversations').select('id,status').eq('user_id',session.user.id).neq('status','closed').order('updated_at',{ascending:false}).limit(1).maybeSingle();if(r.error)throw r.error;if(!r.data){r=await db.from('support_conversations').insert({user_id:session.user.id}).select('id,status').single();if(r.error)throw r.error;}supportConversation=r.data;await supportLoad();if(supportPoll)clearInterval(supportPoll);supportPoll=setInterval(supportLoad,6000);}catch(e){$('supportMessages').textContent='Unable to start chat: '+e.message;}}
async function supportLoad(){if(!db||!supportConversation)return;const r=await db.from('support_messages').select('*').eq('conversation_id',supportConversation.id).order('created_at').limit(100);if(r.error)return;const box=$('supportMessages');box.innerHTML='';for(const m of r.data||[]){const el=document.createElement('div');el.className='support-bubble '+(m.sender_role==='customer'?'mine':m.sender_role==='csr'?'csr':'ai');el.innerHTML='<small>'+({customer:'You',csr:'Authorized Facilitator',ai:'AI Assistant'}[m.sender_role])+'</small><p>'+esc(m.body||'')+'</p>';if(m.attachment_path){const f=await db.storage.from('support-attachments').createSignedUrl(m.attachment_path,300);if(f.data?.signedUrl){const a=document.createElement('a');a.href=f.data.signedUrl;a.target='_blank';a.rel='noopener';a.textContent='📎 '+(m.attachment_name||'Attachment');el.appendChild(a);}}box.appendChild(el);}if(!r.data?.length)box.innerHTML='<div class="support-empty">Hello! How can we help you?</div>';box.scrollTop=box.scrollHeight;}
$('supportLauncher')?.addEventListener('click',async()=>{$('supportPanel').classList.toggle('hidden');if(!$('supportPanel').classList.contains('hidden')){await supportPresence();if(session)await supportStart();else $('supportMessages').innerHTML='<div class="support-empty">Please sign in to send a private support message.</div>';}});
$('supportClose')?.addEventListener('click',()=>$('supportPanel').classList.add('hidden'));
$('supportFiles')?.addEventListener('change',()=>{$('supportSelectedFiles').textContent=[...$('supportFiles').files].map(f=>f.name).join(' · ');});
$('supportForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!session){$('authOpen').click();toast('Please sign in to contact support.');return;}if(!supportConversation)await supportStart();if(!supportConversation)return;const body=$('supportInput').value.trim(),files=[...$('supportFiles').files];if(!body&&!files.length)return;const b=$('supportSend');b.disabled=true;try{if(body){const x=await db.from('support_messages').insert({conversation_id:supportConversation.id,sender_role:'customer',sender_id:session.user.id,body});if(x.error)throw x.error;}for(const f of files){if(f.size>10485760)throw new Error(f.name+' exceeds 10 MB.');if(!supportMimes.includes(f.type))throw new Error('Only photos and documents are allowed.');const path=session.user.id+'/'+supportConversation.id+'/'+crypto.randomUUID()+'-'+f.name.replace(/[^\w.-]/g,'_');const u=await db.storage.from('support-attachments').upload(path,f,{contentType:f.type});if(u.error)throw u.error;const x=await db.from('support_messages').insert({conversation_id:supportConversation.id,sender_role:'customer',sender_id:session.user.id,body:'',attachment_path:path,attachment_name:f.name,attachment_mime:f.type});if(x.error)throw x.error;}$('supportInput').value='';$('supportFiles').value='';$('supportSelectedFiles').textContent='';await db.from('support_conversations').update({updated_at:new Date().toISOString()}).eq('id',supportConversation.id);await supportPresence();if(!supportCsrAvailable){$('supportNotice').textContent='No Authorized Facilitator is available. Connecting to the AI assistant…';const ai=await db.functions.invoke('support-ai',{body:{conversation_id:supportConversation.id}});$('supportNotice').textContent=ai.error?'Your message is saved. AI is not configured yet; an Authorized Facilitator can follow up.':'AI assistant replied. An Authorized Facilitator can join when available.';}await supportLoad();}catch(err){toast(err.message||'Could not send message.');}finally{b.disabled=false;}});
async function loadSupportAdmin(){if(!db||!isAdmin)return;try{const s=await db.from('support_settings').select('csr_available').eq('id',true).single();if(s.error)throw s.error;$('csrAvailability').checked=!!s.data.csr_available;const r=await db.from('support_conversations').select('id,user_id,status,updated_at').neq('status','closed').order('updated_at',{ascending:false}).limit(60);if(r.error)throw r.error;$('supportAdminList').innerHTML=(r.data||[]).map(c=>'<button type="button" class="support-admin-thread" data-support-thread="'+c.id+'"><b>Support request</b><small>'+c.user_id.slice(0,8)+'… · '+new Date(c.updated_at).toLocaleString()+'</small></button>').join('')||'No open support conversations.';document.querySelectorAll('[data-support-thread]').forEach(b=>b.addEventListener('click',()=>selectSupportAdmin(b.dataset.supportThread)));if(!supportAdminConversation&&r.data?.length)selectSupportAdmin(r.data[0].id);}catch(e){$('supportAdminStatus').textContent=e.message;}}
async function selectSupportAdmin(id){supportAdminConversation=id;$('supportAdminReply').disabled=false;$('supportAdminSend').disabled=false;await loadSupportAdminMessages();if(supportAdminPoll)clearInterval(supportAdminPoll);supportAdminPoll=setInterval(()=>{loadSupportAdmin();loadSupportAdminMessages();},5000);}
async function loadSupportAdminMessages(){if(!db||!isAdmin||!supportAdminConversation)return;const r=await db.from('support_messages').select('*').eq('conversation_id',supportAdminConversation).order('created_at').limit(150);if(r.error){$('supportAdminStatus').textContent=r.error.message;return;}const box=$('supportAdminMessages');box.innerHTML='';for(const m of r.data||[]){const el=document.createElement('div');el.className='support-bubble '+(m.sender_role==='customer'?'mine':m.sender_role==='csr'?'csr':'ai');el.innerHTML='<small>'+({customer:'Customer',csr:'Authorized Facilitator',ai:'AI Assistant'}[m.sender_role]||'Support')+'</small><p>'+esc(m.body||'')+'</p>';if(m.attachment_path){const f=await db.storage.from('support-attachments').createSignedUrl(m.attachment_path,300);if(f.data?.signedUrl){const a=document.createElement('a');a.href=f.data.signedUrl;a.target='_blank';a.textContent='📎 '+(m.attachment_name||'Attachment');el.appendChild(a);}}box.appendChild(el);}box.scrollTop=box.scrollHeight;}
$('csrAvailability')?.addEventListener('change',async e=>{const r=await db.from('support_settings').update({csr_available:e.target.checked,updated_at:new Date().toISOString()}).eq('id',true);if(r.error){toast(r.error.message);e.target.checked=!e.target.checked;}else{toast('Facilitator availability updated.');supportPresence();}});
$('supportAdminForm')?.addEventListener('submit',async e=>{e.preventDefault();if(!supportAdminConversation||!isAdmin)return;const body=$('supportAdminReply').value.trim();if(!body)return;const b=$('supportAdminSend');b.disabled=true;try{const r=await db.from('support_messages').insert({conversation_id:supportAdminConversation,sender_role:'csr',sender_id:session.user.id,body});if(r.error)throw r.error;await db.from('support_conversations').update({updated_at:new Date().toISOString(),status:'waiting'}).eq('id',supportAdminConversation);$('supportAdminReply').value='';await loadSupportAdminMessages();await loadSupportAdmin();}catch(e){toast(e.message);}finally{b.disabled=false;}});

// Local stories render even when the online service is offline.
loadStories();setConnection(false,'Connecting…');initBackend();
})();


/* Home photo gallery: all curated images in assets/photos, autoplay with manual controls. */
(()=>{
 const root=document.getElementById('homePhotoGallery');
 if(!root)return;
 const slides=[...root.querySelectorAll('.home-gallery-slide')];
 const count=root.querySelector('#homeGalleryCount');
 const progress=root.querySelector('#homeGalleryProgress');
 const pause=root.querySelector('#homeGalleryPause');
 if(!slides.length)return;
 let current=0,paused=window.matchMedia('(prefers-reduced-motion: reduce)').matches,started=Date.now(),timer=null,raf=null;
 const duration=6000;
 const render=(next)=>{
   current=(next+slides.length)%slides.length;
   slides.forEach((slide,i)=>{const active=i===current;slide.classList.toggle('is-active',active);slide.setAttribute('aria-hidden',active?'false':'true');});
   count.textContent=String(current+1).padStart(2,'0')+' / '+String(slides.length).padStart(2,'0');
   started=Date.now();if(progress)progress.style.width='0%';
 };
 const stop=()=>{if(timer)clearInterval(timer);if(raf)cancelAnimationFrame(raf);timer=null;raf=null;};
 const tick=()=>{if(paused||document.hidden){return;}const pct=Math.min(100,(Date.now()-started)/duration*100);if(progress)progress.style.width=pct+'%';if(pct>=100)render(current+1);raf=requestAnimationFrame(tick);};
 const play=()=>{stop();paused=false;pause.textContent='Ⅱ';pause.setAttribute('aria-label','Pause slideshow');started=Date.now();raf=requestAnimationFrame(tick);};
 const hold=()=>{paused=true;stop();pause.textContent='▶';pause.setAttribute('aria-label','Resume slideshow');};
 root.querySelector('#homeGalleryPrev').addEventListener('click',()=>{render(current-1);if(!paused)play();});
 root.querySelector('#homeGalleryNext').addEventListener('click',()=>{render(current+1);if(!paused)play();});
 pause.addEventListener('click',()=>paused?play():hold());
 root.addEventListener('mouseenter',()=>{if(!paused){stop();}});
 root.addEventListener('mouseleave',()=>{if(!paused){started=Date.now();raf=requestAnimationFrame(tick);}});
 root.addEventListener('focusin',()=>{if(!paused)stop();});
 root.addEventListener('focusout',()=>{if(!paused){started=Date.now();raf=requestAnimationFrame(tick);}});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else if(!paused){started=Date.now();raf=requestAnimationFrame(tick);}});
 render(0);if(!paused)play();else{pause.textContent='▶';pause.setAttribute('aria-label','Resume slideshow');}
})();

