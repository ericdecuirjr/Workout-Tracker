const exercises=['Bench Press','Dumbbell Press','Squat','Deadlift','Dumbbell Row','Lat Pulldown','Pull-up','Overhead Press','Biceps Curl','Triceps Pushdown','Lunge','Kettlebell Swing','Push-up','Cable Row','Goblet Squat','Dumbbell Romanian Deadlift','Bulgarian Split Squat','Cable Chest Fly','Incline Dumbbell Press','Dumbbell Lateral Raise','Face Pull','Cable Lateral Raise','Cable Curl','Hammer Curl','Overhead Triceps Extension','Triceps Dip','Hanging Knee Raise','Plank','Kettlebell Goblet Squat','Kettlebell Clean and Press','Single-leg Romanian Deadlift','Calf Raise','Reverse Fly','Cable Wood Chop','Jump Squat','Dumbbell Push Press','Explosive Incline Push-up','Lateral Bound','Dumbbell Step-up','Cable Rotational Punch','Hip Flexor Stretch','Thoracic Rotation','Shoulder Mobility','Bodyweight Squat','Fast Calf Raise','Dumbbell Squat','Dumbbell Bench Press'];const $=id=>document.getElementById(id);const key='workout-tracker-v1';let sets=[];try{sets=JSON.parse(localStorage.getItem(key)||'[]')}catch{};if(!Array.isArray(sets))sets=[];const save=()=>localStorage.setItem(key,JSON.stringify(sets));function choices(){const all=[...new Set([...exercises,...sets.map(s=>s.exercise)])].sort();for(const id of ['exercise','chartExercise']){const old=$(id).value;$(id).innerHTML=all.map(x=>`<option value="${escapeHtml(x)}">${escapeHtml(x)}</option>`).join('');if(all.includes(old))$(id).value=old}}function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}function formLink(){const ex=$('custom').value.trim()||$('exercise').value;$('formlink').href='https://www.youtube.com/results?search_query='+encodeURIComponent(ex+' exercise proper form')}// Phase 7 quick logging keeps workout-tracker-v1 and the existing set record schema intact.
let lastSavedId=null;
const methodsKey='district-flatwater-exercise-tracking';
let methods=new Map();
try{methods=new Map(JSON.parse(localStorage.getItem(methodsKey)||'[]'))}catch{}
function exerciseMethod(name,prescription=''){
  return methods.get(name) || FitnessInsights.trackingMode(name,prescription,lastSetFor(name));
}
function comparableSet(name,mode,index,purpose){
  const today=localDay(new Date());
  const history=sets.filter(s=>s.exercise===name && setPurpose(s)===purpose && localDay(s.date)<today &&
    (s.tracking?s.tracking===mode:mode==='time'?s.unit==='seconds':s.unit!=='seconds' && mode!=='band'))
    .sort((a,b)=>new Date(a.date)-new Date(b.date));
  const last=history.at(-1);
  return last && history.filter(s=>localDay(s.date)===localDay(last.date))[index];
}
function setPurpose(record){return record?.purpose==='warmup'?'warmup':'working'}
function purposeLabel(record){return setPurpose(record)==='warmup'?'Warm-up':'Working set'}
function setSummary(record){
  return (record.band?record.band+' × ':'')+(Number(record.weight) ? record.weight+' lb × ' : '')+record.reps+(record.unit==='seconds'?' sec':' reps');
}
function entryUnit(){return $('amountLabel').textContent==='Seconds'?'seconds':'reps'}

let refreshPlannedLog=()=>{};
function selectedExercise(){return $('custom').value.trim()||$('exercise').value}
function lastSetFor(name){
  for(let i=sets.length-1;i>=0;i--){if(sets[i].exercise===name)return sets[i]}
  return null;
}
function lastSetFields(s){
  const note=String(s.notes||'');
  const match=/^\[(Superset|Drop set)\]\s*/.exec(note);
  return {weight:Number(s.weight),reps:Number(s.reps),type:match?match[1]:'Standard',notes:match?note.slice(match[0].length):note};
}
function updateLastSetHint(){
  formLink();
  refreshPlannedLog();
}
function renderRecentExercises(){
  const target=$('recentExercises');target.replaceChildren();
  const seen=new Set();const recent=[];
  for(let i=sets.length-1;i>=0&&recent.length<5;i--){
    const name=sets[i].exercise;
    if(typeof name!=='string'||seen.has(name))continue;
    seen.add(name);recent.push(name);
  }
  if(!recent.length){const p=document.createElement('p');p.className='help';p.textContent='Your recent exercises will appear here.';target.append(p);return}
  recent.forEach(name=>{
    const button=document.createElement('button');button.type='button';button.className='recent-chip';
    button.textContent=name;
    button.onclick=()=>{
      const found=[...$('exercise').options].some(option=>option.value===name);
      $('custom').value=found?'':name;
      if(found)$('exercise').value=name;
      updateLastSetHint();
    };
    target.append(button);
  });
}
function renderTodaySets(){
  const today=localDay(new Date());
  const todayRecords=sets.filter(s=>localDay(s.date)===today);
  $('todayCount').textContent=todayRecords.length+' set'+(todayRecords.length===1?'':'s')+' today';
  const target=$('todaySets');target.replaceChildren();
  if(!todayRecords.length){const p=document.createElement('p');p.className='help';p.textContent='No sets logged today.';target.append(p);return}
  todayRecords.reverse().forEach(s=>{
    const entry=document.createElement('div');entry.className='today-entry';
    const title=document.createElement('strong');title.textContent='✓ '+s.exercise;
    const detail=document.createElement('span');detail.textContent=Number(s.weight)+' lb × '+Number(s.reps)+' reps';
    detail.textContent=purposeLabel(s)+' · '+setSummary(s);
    entry.append(title,detail,editButton(s));target.append(entry);
  });
}
function editButton(record){
  const button=document.createElement('button');
  button.type='button';button.textContent='Edit';
  button.setAttribute('aria-label','Edit '+record.exercise+' set');
  button.onclick=()=>{
    const editor=$('setEditor');
    $('editTitle').textContent='Edit '+record.exercise;
    $('editPurpose').value=setPurpose(record);
    $('editWeight').value=record.weight;$('editAmount').value=record.reps;
    $('editAmountLabel').textContent=record.unit==='seconds'?'Seconds':'Reps';
    $('editNotes').value=lastSetFields(record).notes;$('editError').textContent='';
    $('cancelEdit').onclick=()=>editor.close();
    $('editSetForm').onsubmit=e=>{
      e.preventDefault();
      const fields=lastSetFields(record);
      const notes=(fields.type==='Standard'?'':'['+fields.type+'] ')+$('editNotes').value.trim();
      const updated=sets.map(s=>s.id===record.id?{...s,purpose:$('editPurpose').value,weight:Number($('editWeight').value),reps:Number($('editAmount').value),notes}:s);
      try{localStorage.setItem(key,JSON.stringify(updated))}
      catch{$('editError').textContent='Changes could not be saved.';return}
      sets=updated;editor.close();refreshQuickLog();renderHistory();
    };
    editor.showModal();
  };
  return button;
}
function refreshQuickLog(){
  choices();renderTodaySets();renderRecentExercises();updateLastSetHint();renderDashboard();window.refreshPhase8Analytics?.();
}
function setLogFeedback(message,isError=false){
  $('logFeedback').textContent=message;
  $('logFeedback').classList.toggle('error',isError);
}
function saveQuickSet(exercise,weight,reps,type,notes){
  if(!exercise||!Number.isFinite(weight)||weight<0||!Number.isInteger(reps)||reps<1){
    setLogFeedback('Enter a valid exercise, weight, and whole-number reps.',true);return false;
  }
  const record={id:Date.now()+Math.random(),date:new Date().toISOString(),exercise,weight,reps,notes:(type==='Standard'?'':'['+type+'] ')+notes};
  record.purpose=activePurpose();
  record.session=logSession||'';
  record.workoutTitle=loggerSessions().find(w=>w.key===logSession)?.title||'Free workout';
  record.tracking=$('trackMode').value;
  if(record.tracking!=='load')record.weight=0;
  if(record.tracking==='band')record.band=$('bandName').value.trim();
  if(entryUnit()==='seconds')record.unit='seconds';
  // Do not alter in-memory history unless the persistent write succeeds.
  const updated=sets.concat(record);
  try{localStorage.setItem(key,JSON.stringify(updated));}
  catch(err){setLogFeedback('Set not saved. Check your device storage or export a backup.',true);return false}
  sets=updated;lastSavedId=record.id;
  $('undoSet').hidden=false;
  if(record.purpose==='warmup' && plannedRampForSelection().length)purposeOverride=null;
  refreshQuickLog();
  setLogFeedback('Saved '+setSummary(record)+'. Ready for your next set.');
  const next=record.purpose==='warmup'?{rest:warmupRestSeconds()}:nextLoggedMove(exercise);
  if(next.move && next.move.name!==exercise)selectLogMove(next.move.name);
  $('logPrescription').scrollIntoView({block:'nearest'});
  if($('autoRest').checked && (next.between || next.complete))skipRest();
  else if($('autoRest').checked){
    pause();remaining=next.rest || duration;clock();startRest();
  }
  return true;
}
choices();formLink();
$('exercise').onchange=()=>{updateLastSetHint()};
$('custom').oninput=updateLastSetHint;
$('custom').addEventListener('change',()=>{updateLastSetHint()});
$('useLastSet').onclick=()=>{
  $('weight').value=$('useLastSet').dataset.weight;
  $('reps').focus();
};
$('trackMode').onchange=()=>{
  methods.set(selectedExercise(),$('trackMode').value);
  localStorage.setItem(methodsKey,JSON.stringify([...methods]));
  renderPlannedLog();

};
$('form').onsubmit=e=>{
  e.preventDefault();
  const ok=saveQuickSet(selectedExercise(),Number($('weight').value),Number($('reps').value),$('setType').value,$('notes').value.trim());
  if(ok){
    $('notes').value='';
    $('reps').value='';
  }
};
document.querySelectorAll('[data-adjust]').forEach(b=>b.onclick=()=>{
  const field=$(b.dataset.adjust),delta=Number(b.dataset.delta),current=Number(field.value);
  const lower=field.id==='reps'?1:0;
  field.value=String(Math.max(lower,(Number.isFinite(current)?current:lower)+delta));
});
$('undoSet').onclick=()=>{
  if(lastSavedId===null)return;
  const removed=sets.find(s=>s.id===lastSavedId);
  const updated=sets.filter(s=>s.id!==lastSavedId);
  if(updated.length===sets.length){lastSavedId=null;$('undoSet').hidden=true;return}
  try{localStorage.setItem(key,JSON.stringify(updated))}
  catch(err){setLogFeedback('Could not undo; storage is unavailable.',true);return}
  sets=updated;lastSavedId=null;$('undoSet').hidden=true;
  skipRest();refreshQuickLog();selectLogMove(removed.exercise);setLogFeedback('Last saved set removed.');
};
renderTodaySets();renderRecentExercises();updateLastSetHint();document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-tab]').forEach(x=>x.classList.toggle('active',x===b));['dashboard','plan','power','log','history','progress'].forEach(id=>$(id).hidden=id!==b.dataset.tab);if(b.dataset.tab==='dashboard'){renderDashboard();renderWeeklySchedule()};if(b.dataset.tab==='power')renderPowerCycle();if(b.dataset.tab==='history')renderHistory();if(b.dataset.tab==='progress'){draw();window.refreshPhase8Analytics?.()}});
const finishKey='district-flatwater-finished-workouts-v1';
let finishedWorkouts=[];
try {
  const stored=JSON.parse(localStorage.getItem(finishKey)||'[]');
  if(validFinished(stored))finishedWorkouts=stored;
}catch{}
function validFinished(value){
  return Array.isArray(value) && value.every(w=>w && typeof w.day==='string' &&
    typeof w.session==='string' && typeof w.title==='string' && Array.isArray(w.moves) &&
    w.moves.every(m=>m && typeof m.name==='string' && typeof m.prescription==='string'));
}
function workoutKey(day,session){return JSON.stringify([day,session??null])}
function recordsForWorkout(day,session){
  return sets.filter(s=>localDay(s.date)===day && s.session===session);
}
function historyNode(tag,text){
  const el=document.createElement(tag);el.textContent=text;return el;
}
function openWorkoutSummary(day,session){
  document.querySelector('[data-tab="history"]').click();
  const key=workoutKey(day,session);
  const card=[...$('entries').children].find(el=>el.dataset.workout===key);
  if(card){card.open=true;card.scrollIntoView({block:'start'})}
}
function finishWorkout(){
  const day=localDay(new Date()),session=logSession||'';
  if(!recordsForWorkout(day,session).length)return;
  const existing=finishedWorkouts.find(w=>w.day===day && w.session===session);
  if(!existing){
    const plan=loggerSessions().find(s=>s.key===session);
    const snapshot={day,session,title:plan?.title||'Free workout',moves:(plan?.moves||[]).map(m=>({name:m.name,prescription:m.prescription||''}))};
    const updated=[...finishedWorkouts,snapshot];
    try{localStorage.setItem(finishKey,JSON.stringify(updated))}
    catch{setLogFeedback('Could not save workout completion. Your logged sets are saved.',true);return}
    finishedWorkouts=updated;
  }
  skipRest();renderHomeWorkout();openWorkoutSummary(day,session);
}
function exerciseLine(name,records){
  const first=records[0];
  const same=records.every(s=>Number(s.weight)===Number(first.weight) && s.band===first.band && s.unit===first.unit && s.tracking===first.tracking);
  if(!same)return name+' · '+records.map(setSummary).join(' / ');
  const load=first.band || (Number(first.weight)?first.weight+' lb':'');
  return [name,load,records.map(s=>s.reps).join(', ')+(first.unit==='seconds'?' sec':' reps')].filter(Boolean).join(' · ');
}
function renderHistory(){
  const target=$('entries');
  const expanded=new Set([...target.querySelectorAll('details[open]')].map(el=>el.dataset.key));
  target.replaceChildren();
  const groups=new Map();
  function group(day,session){
    const key=workoutKey(day,session);
    if(!groups.has(key))groups.set(key,{day,session,key,records:[]});
    return groups.get(key);
  }
  for(const s of sets)group(localDay(s.date),s.session).records.push(s);
  for(const w of finishedWorkouts)group(w.day,w.session).finished=w;
  if(!groups.size){target.append(historyNode('p','No workouts logged yet.'));return}
  const plans=loggerSessions();
  for(const g of [...groups.values()].reverse().sort((a,b)=>b.day.localeCompare(a.day))){
    const card=document.createElement('details');card.className='card workout-summary';
    card.dataset.workout=card.dataset.key=g.key;card.open=expanded.has(g.key);
    const title=g.finished?.title||g.records.find(s=>s.workoutTitle)?.workoutTitle||plans.find(s=>s.key===g.session)?.title||
      (g.session===''?'Free workout':'Logged workout');
    const label=historyNode('summary',g.day+' · '+title);
    const exercises=new Map();
    for(const s of g.records){
      if(!exercises.has(s.exercise))exercises.set(s.exercise,[]);
      exercises.get(s.exercise).push(s);
    }
    card.append(label,historyNode('p',(g.finished?'Finished · ':'')+g.records.length+(g.records.length===1?' set logged · ':' sets logged · ')+exercises.size+(exercises.size===1?' exercise logged':' exercises logged')));
    if(g.finished?.moves.length){
      const remaining=[];
      for(const m of g.finished.moves){
        const done=exercises.get(m.name)?.filter(s=>setPurpose(s)==='working').length||0,goal=setTarget(m);
        if(Number.isFinite(goal)?done<goal:!done)remaining.push(m.name+(Number.isFinite(goal)?' ('+done+' of '+goal+')':''));
      }
      card.append(historyNode('p',(g.finished.moves.length-remaining.length)+' of '+g.finished.moves.length+' planned exercises complete'));
      if(remaining.length)card.append(historyNode('p','Unfinished · '+remaining.join(', ')));
    }
    for(const [name,records] of exercises){
      const row=document.createElement('details');row.className='summary-exercise';
      row.dataset.key=JSON.stringify([g.key,name]);row.open=expanded.has(row.dataset.key);
      row.append(historyNode('summary',exerciseLine(name,records)));
      for(const s of records){
        const line=document.createElement('div');line.className='summary-set';
        const del=historyNode('button','Delete');del.type='button';
        del.onclick=()=>{
          if(!confirm('Delete this set?'))return;
          const updated=sets.filter(x=>x!==s);
          try{localStorage.setItem(key,JSON.stringify(updated))}catch{alert('Could not delete this set.');return}
          sets=updated;refreshQuickLog();renderHistory();
        };
        line.append(historyNode('span',purposeLabel(s)+' · '+setSummary(s)+' · '+new Date(s.date).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})+(s.notes?' · '+s.notes:'')),editButton(s),del);
        row.append(line);
      }
      card.append(row);
    }
    target.append(card);
  }
}
function draw(){const c=$('chart'),ctx=c.getContext('2d'),days=Number($('chartPeriod').value),cutoff=new Date();cutoff.setHours(0,0,0,0);cutoff.setDate(cutoff.getDate()-days+1);const data=sets.filter(s=>(!days || new Date(s.date)>=cutoff) && s.exercise===$('chartExercise').value && ($('metric').value==='volume'||setPurpose(s)==='working')).sort((a,b)=>a.date.localeCompare(b.date));$('trendValue').textContent='';ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle='#526174';ctx.font='17px sans-serif';if(!data.length){ctx.fillText('Log sets to see your progress.',30,65);$('summary').textContent='';return}const metric=$('metric').value;const values=data.map(x=>metric==='volume'?x.weight*x.reps:metric==='estimated'?x.weight*(1+x.reps/30):x.weight);$('trendValue').textContent=Number(values.at(-1).toFixed(1))+' '+(metric==='volume'?'lb · reps':'lb');const weights=values,min=Math.min(...weights),max=Math.max(...weights),lo=Math.max(0,min-5),hi=max+5;ctx.strokeStyle='#dce3ed';for(let i=0;i<=4;i++){let y=260-i*50;ctx.beginPath();ctx.moveTo(55,y);ctx.lineTo(610,y);ctx.stroke();ctx.fillText((lo+(hi-lo)*i/4).toFixed(0),12,y+5)}ctx.strokeStyle='#2563eb';ctx.lineWidth=3;ctx.beginPath();data.forEach((s,i)=>{const x=65+(data.length===1?0:i*530/(data.length-1)),y=260-(values[i]-lo)/(hi-lo)*200;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();ctx.fillStyle='#2563eb';data.forEach((s,i)=>{const x=65+(data.length===1?0:i*530/(data.length-1)),y=260-(values[i]-lo)/(hi-lo)*200;ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill()});$('summary').textContent=data.length+' sets · Best '+metric+': '+max.toFixed(1)+' · Latest: '+values[values.length-1].toFixed(1)}$('chartExercise').onchange=draw;$('metric').onchange=draw;$('chartPeriod').onchange=draw;$('export').onclick=()=>{const rows=[['Date','Exercise','Weight (lb)','Reps','Notes','Seconds','Band resistance','Tracking method','Set purpose'],...sets.map(s=>[s.date,s.exercise,s.weight,s.unit==='seconds'?'':s.reps,s.notes,s.unit==='seconds'?s.reps:'',s.band||'',s.tracking||'',purposeLabel(s)])];const csv=rows.map(r=>r.map(v=>'"'+String(v).replace(/"/g,'""')+'"').join(',')).join('\r\n');saveExportFile('workout-history.csv',csv,'text/csv')};
let duration=90,remaining=90,interval=null,restDeadline=null;
// Timer options live under their own key; workout-tracker-v1 history is unchanged.
const restSettingsKey='district-flatwater-rest-timer-settings-v1';
const restSettings={sound:true,keepAwake:true};
try{
  const saved=JSON.parse(localStorage.getItem(restSettingsKey)||'{}');
  if(typeof saved.sound==='boolean')restSettings.sound=saved.sound;
  if(typeof saved.keepAwake==='boolean')restSettings.keepAwake=saved.keepAwake;
}catch{}
$('restSound').checked=restSettings.sound;
$('keepScreenOn').checked=restSettings.keepAwake;
function saveRestSettings(){try{localStorage.setItem(restSettingsKey,JSON.stringify(restSettings))}catch{}}
let restAudioContext=null;
function prepareRestAudio(){
  if(!restSettings.sound)return;
  const AudioCtor=window.AudioContext||window.webkitAudioContext;
  if(!AudioCtor)return;
  try{
    if(!restAudioContext)restAudioContext=new AudioCtor();
    if(restAudioContext.state==='suspended')restAudioContext.resume().catch(()=>{});
  }catch{}
}
function playRestSound(){
  if(!restSettings.sound)return false;
  prepareRestAudio();
  if(!restAudioContext||restAudioContext.state!=='running')return false;
  try{
    const t=restAudioContext.currentTime+0.03;
    [0,0.22,0.44].forEach((offset,index)=>{
      const oscillator=restAudioContext.createOscillator();
      const gain=restAudioContext.createGain();
      oscillator.type='sine';
      oscillator.frequency.value=index===2?950:760;
      gain.gain.setValueAtTime(0.0001,t+offset);
      gain.gain.exponentialRampToValueAtTime(0.28,t+offset+0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001,t+offset+0.18);
      oscillator.connect(gain);
      gain.connect(restAudioContext.destination);
      oscillator.start(t+offset);
      oscillator.stop(t+offset+0.19);
    });
    return true;
  }catch{return false}
}
let screenWakeLock=null,wakeRequest=Promise.resolve();
function syncRestScreenAwake(){
  const shouldStayAwake=Boolean(interval&&restSettings.keepAwake&&!document.hidden);
  // Serialize requests so a late wake request cannot override a pause/reset.
  wakeRequest=wakeRequest.catch(()=>{}).then(async()=>{
    if(window.WorkoutNative?.isNative&&typeof window.WorkoutNative.setScreenAwake==='function'){
      try{await window.WorkoutNative.setScreenAwake(shouldStayAwake);return}catch{}
    }
    if(shouldStayAwake){
      if(screenWakeLock||!navigator.wakeLock?.request)return;
      try{
        const lock=await navigator.wakeLock.request('screen');
        screenWakeLock=lock;
        lock.addEventListener?.('release',()=>{if(screenWakeLock===lock)screenWakeLock=null});
      }catch{}
    }else if(screenWakeLock){
      const lock=screenWakeLock;
      screenWakeLock=null;
      try{await lock.release()}catch{}
    }
  });
}
function clock(){
  const m=Math.floor(remaining/60),s=remaining%60;
  $('dockRest').hidden=!interval;
  $('clock').textContent=String(m).padStart(2,'0')+':'+String(s).padStart(2,'0');
  $('dockClock').textContent=$('clock').textContent;
}
function pause(){
  if(interval){
    remaining=Math.max(0,Math.ceil((restDeadline-Date.now())/1000));
    clearInterval(interval);interval=null;restDeadline=null;
  }
  syncRestScreenAwake();
}
function finishRest(){
  pause();remaining=0;clock();
  $('start').textContent='Start rest';
  $('restStatus').textContent='Rest complete. Ready for your next set!';
  playRestSound();
  try{navigator.vibrate?.([250,150,250])}catch{}
}
function tickRest(){
  if(!interval)return;
  remaining=Math.max(0,Math.ceil((restDeadline-Date.now())/1000));
  clock();
  if(remaining===0)finishRest();
}
document.querySelectorAll('[data-seconds]').forEach(b=>b.onclick=()=>{
  pause();duration=remaining=Number(b.dataset.seconds);clock();
  $('start').textContent='Start rest';
  $('restStatus').textContent='Rest timer set to '+duration+' seconds.';
});
function skipRest(){
  pause();remaining=0;clock();
  $('start').textContent='Start rest';
  $('restStatus').textContent='Ready for your next set.';
}
$('dockSkip').onclick=skipRest;
$('dockExtend').onclick=()=>$('extendRest').click();
$('skipRest').onclick=skipRest;
$('extendRest').onclick=()=>{
  if(interval){restDeadline+=30000;tickRest()}
  else{remaining+=30;clock()}
};
function startRest(){
  if(interval)return;
  if(remaining<=0)remaining=duration;
  prepareRestAudio();
  restDeadline=Date.now()+remaining*1000;
  $('restStatus').textContent='Rest period in progress.';
  $('start').textContent='Pause rest';
  interval=setInterval(tickRest,250);clock();
  syncRestScreenAwake();
}
$('start').onclick=()=>{
  if(interval){pause();$('start').textContent='Resume rest';$('restStatus').textContent='Rest paused.';return}
  startRest();
};
$('reset').onclick=()=>{
  pause();remaining=duration;clock();
  $('start').textContent='Start rest';$('restStatus').textContent='Rest timer is ready.';
};
$('restSound').onchange=()=>{
  restSettings.sound=$('restSound').checked;
  saveRestSettings();
  if(restSettings.sound)prepareRestAudio();
};
$('keepScreenOn').onchange=()=>{
  restSettings.keepAwake=$('keepScreenOn').checked;
  saveRestSettings();syncRestScreenAwake();
};
$('testRestSound').onclick=()=>{
  prepareRestAudio();
  const played=playRestSound();
  $('restStatus').textContent=played?'Sound preview played. Check your media volume if quiet.':'Sound is off or unavailable. Enable the sound option and check your media volume.';
};
document.addEventListener('visibilitychange',()=>{
  if(interval)tickRest();
  syncRestScreenAwake();
});
window.addEventListener('pagehide',()=>{
  if(interval){clearInterval(interval);interval=null;restDeadline=null}
  syncRestScreenAwake();
});
clock();if('serviceWorker'in navigator&&location.protocol==='https:'&&location.hostname!=='localhost')navigator.serviceWorker.register('./sw.js').catch(()=>{});
function localDay(date){const d=new Date(date);return Number.isNaN(d.getTime())?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function startOfWeek(d){const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-(x.getDay()+6)%7);return x}
function renderDashboard(){
 const now=new Date(),start=startOfWeek(now),weekSets=sets.filter(s=>new Date(s.date)>=start&&new Date(s.date)<=now);
 const days=new Set(weekSets.map(s=>localDay(s.date)));
 const volume=a=>a.reduce((n,s)=>n+Number(s.weight)*Number(s.reps),0);
 const stats=[['Workouts this week',days.size],['Sets this week',weekSets.length],['Volume this week',Math.round(volume(weekSets)).toLocaleString()+' lb'],['Total logged sets',sets.length]];
 $('stats').innerHTML=stats.map(([label,value])=>`<div class="stat"><strong>${value}</strong><span>${label}</span></div>`).join('');
 const records=new Map();
 sets.forEach(s=>{const old=records.get(s.exercise);if(!old||s.weight>old.weight||(s.weight===old.weight&&s.reps>old.reps))records.set(s.exercise,s)});
 $('records').replaceChildren();
 if(!records.size)$('records').textContent='Your personal records will appear after you log sets.';
 [...records].sort((a,b)=>a[0].localeCompare(b[0])).forEach(([name,s])=>{const row=document.createElement('div');row.className='record';const title=document.createElement('strong');title.textContent=name;const detail=document.createElement('small');detail.textContent=`${s.weight} lb × ${s.reps} reps`;row.append(title,detail);$('records').append(row)});
 const c=$('volumeChart'),ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);
 const weeks=Array.from({length:8},(_,i)=>{const d=new Date(start);d.setDate(d.getDate()-(7-i)*7);return d});
 const vals=weeks.map((d,i)=>{const end=new Date(d);end.setDate(end.getDate()+7);return volume(sets.filter(s=>{const t=new Date(s.date);return t>=d&&t<end}))});
 const max=Math.max(1,...vals);ctx.font='14px sans-serif';ctx.fillStyle='#526174';
 weeks.forEach((d,i)=>{const x=42+i*73,h=vals[i]/max*205;ctx.fillStyle='#2563eb';ctx.fillRect(x,245-h,42,h);ctx.fillStyle='#526174';ctx.fillText(`${d.getMonth()+1}/${d.getDate()}`,x,270)});
 if(!sets.length){ctx.fillStyle='#526174';ctx.fillText('Log sets to start tracking weekly volume.',30,35)}
}
renderDashboard();


// Phase 3: configurable weekly plan. Workout history keeps the original key.
const planKey = 'workout-tracker-plan-v3';
const weekDays = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
const workoutTypes = ['Push','Pull','Legs','Upper','Lower','Full Body','Conditioning','Mobility','Custom'];
const templateMoves = {
  'Push': [['Incline Dumbbell Press','4 × 6–10'],['Dumbbell Press','3 × 8–12'],['Cable Chest Fly','3 × 12–15'],['Dumbbell Lateral Raise','3 × 12–20'],['Triceps Pushdown','3 × 10–15'],['Overhead Triceps Extension','2 × 12–15 · drop set last']],
  'Pull': [['Pull-up','4 × 6–10'],['Dumbbell Row','4 × 8–12'],['Cable Row','3 × 10–12'],['Face Pull','3 × 12–20'],['Biceps Curl','3 × 8–12'],['Hammer Curl','2 × 10–15 · superset']],
  'Legs': [['Goblet Squat','4 × 8–12'],['Dumbbell Romanian Deadlift','4 × 8–12'],['Bulgarian Split Squat','3 × 8–12 / leg'],['Kettlebell Swing','3 × 15–20'],['Calf Raise','4 × 12–20'],['Plank','3 × 30–60 sec']],
  'Upper': [['Dumbbell Press','3 × 6–10'],['Pull-up','3 × 6–10'],['Overhead Press','3 × 8–12'],['Cable Row','3 × 10–12'],['Cable Lateral Raise','3 × 12–15'],['Face Pull','3 × 12–15'],['Triceps Dip','2 × 8–15']],
  'Lower': [['Goblet Squat','4 × 8–12'],['Dumbbell Romanian Deadlift','3 × 8–12'],['Lunge','3 × 10 / leg'],['Calf Raise','3 × 12–20'],['Plank','3 × 30–60 sec']],
  'Full Body': [['Kettlebell Goblet Squat','3 × 10–12'],['Dumbbell Romanian Deadlift','3 × 8–12'],['Incline Dumbbell Press','3 × 8–12'],['Lat Pulldown','3 × 10–12'],['Lunge','3 × 10 / leg'],['Cable Curl','2 × 12–15 · drop set last'],['Cable Wood Chop','3 × 12 / side']],
  'Conditioning': [['Kettlebell Swing','3 × 15–20'],['Push-up','3 × 10–20'],['Lunge','3 × 10 / leg'],['Plank','3 × 30–60 sec']],
  'Mobility': [['Bodyweight Squat','2 × 10 easy'],['Hip Flexor Stretch','2 × 30 sec / side'],['Thoracic Rotation','2 × 10 / side'],['Shoulder Mobility','2 × 10 easy']],
  'Custom': []
};
const moveClone = type => templateMoves[type].map(([name,prescription]) => ({name,prescription}));
const makeDay = (weekday,type) => ({weekday,type,title:'',moves:moveClone(type)});
const defaultPlan = () => [
  makeDay(1,'Push'),makeDay(2,'Pull'),makeDay(3,'Legs'),makeDay(4,'Upper'),makeDay(5,'Full Body')
];
function parsePlan(data){
  if(!Array.isArray(data) || data.length < 1 || data.length > 7)return null;
  const weekdays=new Set(), clean=[];
  for(const day of data){
    const weekday=Number(day?.weekday);
    const type=day?.type;
    if(!Number.isInteger(weekday)||weekday<1||weekday>7||weekdays.has(weekday)||!workoutTypes.includes(type))return null;
    weekdays.add(weekday);
    const rawMoves=day.moves;
    if(!Array.isArray(rawMoves)||rawMoves.length>40)return null;
    const moves=rawMoves.map(m=>Array.isArray(m)?{name:m[0],prescription:m[1]}:m).map(m=>({
      name:String(m?.name ?? '').trim().slice(0,100),
      prescription:String(m?.prescription ?? '').trim().slice(0,120)
    })).filter(m=>m.name);
    clean.push({weekday,type,title:String(day.title ?? '').trim().slice(0,80),moves});
  }
  return clean.sort((a,b)=>a.weekday-b.weekday);
}
function readPlans(data){
  if(!Array.isArray(data?.items)||!data.items.length||data.items.length>5)throw Error('Invalid saved plans');
  const ids=new Set();
  const items=data.items.map(({id,name,days})=>{
    const clean=parsePlan(days);
    if(typeof id!=='string'||!/^[a-zA-Z0-9-]{1,64}$/.test(id)||ids.has(id)||typeof name!=='string'||!name.trim()||name.length>60||!clean)throw Error('Invalid saved plan');
    ids.add(id);
    return {id,name,days:clean};
  });
  if(!ids.has(data.active))throw Error('Missing selected plan');
  return {active:data.active,items};
}
function singlePlan(days){return {active:'original',items:[{id:'original',name:'My weekly plan',days}]}}
let savedPlans=singlePlan(defaultPlan());
try{
  const data=JSON.parse(localStorage.getItem(planKey));
  if(data)savedPlans=Array.isArray(data)?singlePlan(parsePlan(data)||defaultPlan()):readPlans(data);
}catch{alert('Could not read saved plans. Restore a backup before saving changes.')}
function selectedPlan(){return savedPlans.items.find(p=>p.id===savedPlans.active)}
function weeklyKey(day){return 'weekly:'+(savedPlans.active==='original'?'':savedPlans.active+':')+day.weekday}
let planState=selectedPlan().days;
function withDays(days){
  return {...savedPlans,items:savedPlans.items.map(p=>p===selectedPlan()?{...p,days}:p)};
}
function storePlans(next){
  const clean=readPlans(next);
  localStorage.setItem(planKey,JSON.stringify(clean));
  savedPlans=clean;
  planState=selectedPlan().days;
}
function showPlans(){
  const list=$('savedWeekly');
  list.replaceChildren(...savedPlans.items.map(p=>new Option(p.name,p.id)));
  list.value=savedPlans.active;
  $('planCount').textContent=savedPlans.items.length+' of 5 saved'+(powerState.active?' · Power cycle active':'');
  $('copyWeekly').disabled=savedPlans.items.length>=5;
  $('removeWeekly').disabled=savedPlans.items.length===1;
}
function refreshSelection(){
  position=null;logSession=null;restoreMove=null;keepLogSession=false;
  try{localStorage.removeItem(resumeKey)}catch{}
  draftPlan=structuredClone(planState);
  $('trainingDay').value='0';
  renderEditor();renderPlan();renderWeeklySchedule();renderHomeWorkout();
  setFeedback('');
}
function changeSelection(next){
  collectDraftEdits();
  if(JSON.stringify(parsePlan(draftPlan))!==JSON.stringify(planState)&&!confirm('Discard unsaved schedule edits?'))return false;
  try{storePlans(next)}catch{alert('Unable to save plans. Check device storage.');return false}
  refreshSelection();
  return true;
}
function askPlanName(initial){
  const name=prompt('Workout plan name (up to 60 characters)',initial)?.trim();
  if(!name)return;
  if(name.length>60||savedPlans.items.some(p=>p.name.toLowerCase()===name.toLowerCase())){
    alert('Choose a unique name up to 60 characters.');return;
  }
  return name;
}
function addWeekly(days){
  if(savedPlans.items.length>=5){alert('All five slots are full. Delete a plan first.');return false}
  const name=askPlanName('');
  if(!name)return false;
  const id=crypto.randomUUID();
  return changeSelection({active:id,items:[...savedPlans.items,{id,name,days}]});
}
$('savedWeekly').onchange=e=>{
  const active=e.target.value;
  if(!changeSelection({...savedPlans,active}))showPlans();
};
$('copyWeekly').onclick=()=>{if(addWeekly(planState))$('planEditorCard').open=true};
$('renameWeekly').onclick=()=>{
  const name=askPlanName(selectedPlan().name);
  if(!name)return;
  try{storePlans({...savedPlans,items:savedPlans.items.map(p=>p===selectedPlan()?{...p,name}:p)});showPlans()}
  catch{alert('Could not rename plan.')}
};
$('removeWeekly').onclick=()=>{
  const items=savedPlans.items.filter(p=>p!==selectedPlan());
  if(items.length&&confirm('Delete “'+selectedPlan().name+'” and switch to “'+items[0].name+'”? Workout history will be kept.'))changeSelection({active:items[0].id,items});
};
let draftPlan=JSON.parse(JSON.stringify(planState));
const dayTitle = day => day.type==='Custom' ? (day.title || 'Custom') : day.type;
const weekdayName = day => weekDays[day.weekday-1];
$('daysPerWeek').innerHTML=Array.from({length:7},(_,i)=>`<option value="${i+1}">${i+1} day${i?'s':''}</option>`).join('');
function setFeedback(message,isError=false){
  $('planFeedback').textContent=message;
  $('planFeedback').classList.toggle('error',isError);
}
function textAreaToMoves(value) {
  return String(value).split(/\r?\n/).map(line=>line.trim()).filter(Boolean).slice(0,40).map(line=>{
    const sep=line.indexOf('|');
    return sep===-1
      ? {name:line.slice(0,100).trim(),prescription:''}
      : {name:line.slice(0,sep).trim().slice(0,100),prescription:line.slice(sep+1).trim().slice(0,120)};
  }).filter(m=>m.name);
}
function movesToText(moves){return moves.map(m=>m.name+(m.prescription?' | '+m.prescription:'')).join('\n');}
function collectDraftEdits(){
  $('scheduleEditor').querySelectorAll('[data-day-index]').forEach(card=>{
    const i=Number(card.dataset.dayIndex), day=draftPlan[i];
    if(!day)return;
    day.weekday=Number(card.querySelector('[data-field="weekday"]').value);
    day.type=card.querySelector('[data-field="type"]').value;
    day.title=card.querySelector('[data-field="title"]').value.trim().slice(0,80);
    day.moves=textAreaToMoves(card.querySelector('[data-field="moves"]').value);
  });
}
function renderEditor(){
  $('daysPerWeek').value=String(draftPlan.length);
  const container=$('scheduleEditor');
  container.replaceChildren();
  draftPlan.forEach((day,i)=>{
    const card=document.createElement('div');card.className='schedule-day';card.dataset.dayIndex=String(i);
    const heading=document.createElement('strong');heading.textContent=`Training day ${i+1}`;
    const grid=document.createElement('div');grid.className='grid';
    const weekdayLabel=document.createElement('label');weekdayLabel.textContent='Day of week';
    const weekdaySelect=document.createElement('select');weekdaySelect.dataset.field='weekday';
    weekDays.forEach((name,j)=>weekdaySelect.add(new Option(name,String(j+1),false,day.weekday===j+1)));
    weekdayLabel.append(weekdaySelect);
    const typeLabel=document.createElement('label');typeLabel.textContent='Workout type';
    const typeSelect=document.createElement('select');typeSelect.dataset.field='type';
    workoutTypes.forEach(type=>typeSelect.add(new Option(type,type,false,day.type===type)));
    typeLabel.append(typeSelect);grid.append(weekdayLabel,typeLabel);
    const details=document.createElement('details');
    const summary=document.createElement('summary');summary.textContent='Edit workout exercises';
    const hint=document.createElement('p');hint.className='help';hint.textContent='One exercise per line. Add sets/reps after a | symbol. To pair two exercises, add “superset A” to both prescriptions. Add “rest 90 sec” to the second exercise for a timed rest.';
    const titleLabel=document.createElement('label');titleLabel.textContent='Custom workout name (optional)';
    const titleInput=document.createElement('input');titleInput.dataset.field='title';titleInput.value=day.title;
    titleInput.placeholder='e.g., Strength circuit';titleInput.maxLength=80;
    titleLabel.append(titleInput);
    titleLabel.hidden=day.type!=='Custom';
    const exercisesLabel=document.createElement('label');exercisesLabel.textContent='Exercises and sets/reps';
    const movesInput=document.createElement('textarea');movesInput.dataset.field='moves';movesInput.rows=6; movesInput.value=movesToText(day.moves);
    exercisesLabel.append(movesInput);
    details.append(summary,hint,titleLabel,exercisesLabel);
    card.append(heading,grid,details);container.append(card);
  });
}
function resizeDraftPlan(n){
  collectDraftEdits();
  const used=new Set(draftPlan.map(d=>d.weekday));
  while(draftPlan.length<n){
    const free=Array.from({length:7},(_,i)=>i+1).find(d=>!used.has(d));
    const type=workoutTypes[(draftPlan.length)%7];
    draftPlan.push(makeDay(free,type));used.add(free);
  }
  if(draftPlan.length>n)draftPlan.length=n;
  renderEditor();setFeedback('Review your schedule, then tap Save weekly plan.');
}
$('daysPerWeek').addEventListener('change',()=>resizeDraftPlan(Number($('daysPerWeek').value)));
$('scheduleEditor').addEventListener('change',e=>{
  const field=e.target.dataset.field;
  if(field!=='type')return;
  const card=e.target.closest('[data-day-index]'),i=Number(card.dataset.dayIndex);
  collectDraftEdits();
  const day=draftPlan[i];
  day.type=e.target.value;
  day.title='';
  day.moves=moveClone(day.type); // Switching workout types intentionally applies that template.
  const detailsWasOpen=card.querySelector('details').open;
  renderEditor();
  $('scheduleEditor').querySelector(`[data-day-index="${i}"] details`).open=detailsWasOpen;
  setFeedback('The selected workout template has been loaded. Tap Save weekly plan to keep it.');
});
function renderWeeklySchedule(){
  showPlans();
  const target=$('weeklySchedule');target.replaceChildren();
  const today=((new Date().getDay()+6)%7)+1;
  const cycleActive=!!powerState?.active;
  const activeWeek=cycleActive?cycleStatus().week:0;
  $('scheduleHeading').textContent=cycleActive?'This week’s power workouts':'This week’s schedule';
  $('activeProgram').textContent=cycleActive?`8-week power cycle · Week ${activeWeek} of 8 · ${phaseFor(activeWeek).title}`:'Using your custom weekly plan';
  $('programShortcut').textContent=cycleActive?'Open power cycle':'Explore 8-week power cycle';
  $('homeDate').textContent=new Date().toLocaleDateString(undefined,{weekday:'long'});
  $('weekStrip').replaceChildren();
  weekDays.forEach((name,i)=>{
    const day=cycleActive?powerDays.find(d=>d.weekday===i+1):planState.find(x=>x.weekday===i+1);
    const label=cycleActive?(day?day.label+(day.optional?' · optional':''):'Rest day'):(day?dayTitle(day):'Rest day');
    const marker=document.createElement('span');
    marker.textContent=name.slice(0,3);
    marker.classList.toggle('scheduled',Boolean(day));
    marker.title=name+' · '+label;
    marker.setAttribute('aria-label',marker.title);
    if(today===i+1)marker.setAttribute('aria-current','date');
    $('weekStrip').append(marker);
    const row=document.createElement('div');row.className='weekrow'+(today===i+1?' today':'');
    const left=document.createElement('strong');left.textContent=name+(today===i+1?' · Today':'');
    const right=document.createElement('span');right.textContent=label;
    row.append(left,right);target.append(row);
  });
  $('customProgramStatus').textContent=cycleActive?'Your saved custom plan is on hold while the 8-week cycle is active.':'Your custom weekly plan is active.';
  $('activateCustom').hidden=!cycleActive;
}
function renderPlan(){
  const old=Number($('trainingDay').value);
  $('trainingDay').replaceChildren();
  planState.forEach((day,i)=>$('trainingDay').add(new Option(`${weekdayName(day)} · ${dayTitle(day)}`,String(i))));
  $('trainingDay').value=String(old>=0&&old<planState.length?old:0);
  const day=planState[Number($('trainingDay').value)]||planState[0];
  $('planItems').replaceChildren();
  if(!day.moves.length){const p=document.createElement('p');p.className='help';p.textContent='No exercises yet. Use “Edit workout exercises” above to add them.';$('planItems').append(p);}
  day.moves.forEach(({name,prescription})=>{
    const card=document.createElement('article');card.className='planmove';
    const heading=document.createElement('strong');heading.textContent=name;
    const reps=document.createElement('p');reps.textContent=prescription||'Log sets and reps as you go';
    const buttons=document.createElement('div');buttons.className='row';
    const log=document.createElement('button');log.type='button';log.textContent='Log this';
    log.onclick=()=>{
      logSession=weeklyKey(day);
      restoreMove=null;keepLogSession=true;
      const inList=[...$('exercise').options].some(x=>x.value===name);
      $('custom').value=inList?'':name;
      if(inList)$('exercise').value=name;
      updateLastSetHint();document.querySelector('[data-tab="log"]').click();
    };
    const demo=document.createElement('a');demo.textContent='Form video ↗';demo.href='https://www.youtube.com/results?search_query='+encodeURIComponent(name+' exercise proper form');
    demo.target='_blank';demo.rel='noopener noreferrer';
    buttons.append(log,demo);card.append(heading,reps,buttons);$('planItems').append(card);
  });
}
$('trainingDay').addEventListener('change',renderPlan);
$('savePlan').addEventListener('click',()=>{
  collectDraftEdits();
  const cleaned=parsePlan(draftPlan);
  if(!cleaned){setFeedback('Choose a different weekday for each training day. The same weekday cannot be used twice.',true);return;}
  try{
    storePlans(withDays(cleaned));
    planState=cleaned;
    draftPlan=JSON.parse(JSON.stringify(cleaned));
    renderEditor();renderPlan();renderWeeklySchedule();
    setFeedback(`Saved! You have ${planState.length} training day${planState.length===1?'':'s'} per week.`);
  }catch(err){setFeedback('Could not save your schedule. Check available browser storage.',true);}
});
$('backup').onclick=()=>{
  const data=JSON.stringify({version:8,savedPlans,finishedWorkouts,trackingMethods:[...methods],sets,plan:planState,powerCycle:powerState},null,2);
  saveExportFile('workout-backup.json',data,'application/json');
};
$('restore').onchange=async e=>{
  const f=e.target.files?.[0];if(!f)return;
  try{
    if(f.size>5e6)throw Error('Backup is too large');
    const obj=JSON.parse(await f.text());
    if(!Array.isArray(obj.sets)||!obj.sets.every(s=>typeof s.exercise==='string'&&Number.isFinite(Number(s.weight))&&Number.isFinite(Number(s.reps))&&typeof s.date==='string'))throw Error('Invalid workout history');
    const restoredFinished=obj.finishedWorkouts??[];
    if(!validFinished(restoredFinished))throw Error('Invalid finished workouts');
    const restoredMethods=obj.trackingMethods;
    if(restoredMethods!==undefined && !(Array.isArray(restoredMethods) && restoredMethods.every(pair=>Array.isArray(pair) && typeof pair[0]==='string' && ['load','band','body','time','quality'].includes(pair[1]))))throw Error('Invalid tracking methods');
    const restoredPlan=obj.plan===undefined?null:parsePlan(obj.plan);
    const restoredLibrary=obj.savedPlans!==undefined?readPlans(obj.savedPlans):restoredPlan?withDays(restoredPlan):null;
    const restoredPower=obj.powerCycle===undefined?null:parsePowerState(obj.powerCycle);
    if(obj.powerCycle!==undefined&&!restoredPower)throw Error('Invalid power cycle settings');
    if(obj.plan!==undefined&&!restoredPlan)throw Error('Invalid weekly plan');
    const label=obj.savedPlans?"workout history and ALL saved plans":(restoredPlan||restoredPower)?'workout history and plan settings':'workout history';
    if(!confirm(`Replace current ${label} with this backup?`))return;
    localStorage.setItem(key,JSON.stringify(obj.sets));
    if(restoredLibrary)storePlans(restoredLibrary);
    if(restoredPower)localStorage.setItem(powerKey,JSON.stringify(restoredPower));
    if(restoredMethods){localStorage.setItem(methodsKey,JSON.stringify(restoredMethods));methods=new Map(restoredMethods)}
    localStorage.setItem(finishKey,JSON.stringify(restoredFinished));
    finishedWorkouts=restoredFinished;
    sets=obj.sets;
    if(restoredLibrary)refreshSelection();
    if(restoredPower)powerState=restoredPower;
    renderPowerCycle();renderWeeklySchedule();
    lastSavedId=null;$('undoSet').hidden=true;refreshQuickLog();renderHistory();
    alert('Backup restored.');
  }catch(err){alert('Could not restore backup: '+err.message);}
  finally{e.target.value='';}
};

// Phase 4: standalone 8-week strength/power cycle; leaves the custom weekly plan intact.
const powerKey='workout-tracker-power-v4';
const powerDays=[
  {id:'lower',weekday:1,label:'Lower-body power',optional:false},
  {id:'recoveryTue',weekday:2,label:'Mobility + recovery',optional:true},
  {id:'upper',weekday:3,label:'Upper-body power',optional:false},
  {id:'recoveryThu',weekday:4,label:'Easy movement + core',optional:true},
  {id:'total',weekday:5,label:'Total-body explosive strength',optional:false}
];
// Every main-session exercise has a concrete prescription for each training block.
const powerTemplates={
  foundation:{
    lower:[['Jump Squat','3 × 3 · soft landing; or fast calf raises'],['Dumbbell Squat','3 × 8 · drive up fast'],['Dumbbell Romanian Deadlift','3 × 8'],['Bulgarian Split Squat','2 × 6 / leg'],['Plank','3 × 30–45 sec']],
    upper:[['Dumbbell Push Press','3 × 3 · light and crisp'],['Explosive Incline Push-up','3 × 4 · controlled return'],['Dumbbell Bench Press','3 × 8'],['Pull-up','3 × 5–8 (assist if needed)'],['Cable Rotational Punch','2 × 6 / side']],
    total:[['Kettlebell Swing','4 × 6 · fast hip snap'],['Lateral Bound','2 × 3 / side · stick landing'],['Dumbbell Step-up','3 × 6 / leg'],['Dumbbell Row','3 × 8'],['Cable Wood Chop','2 × 6 / side']]
  },
  strength:{
    lower:[['Jump Squat','3 × 3 · quality over height'],['Dumbbell Squat','4 × 5 · heavy but controlled'],['Dumbbell Romanian Deadlift','3 × 6'],['Bulgarian Split Squat','3 × 6 / leg'],['Plank','3 × 45 sec']],
    upper:[['Dumbbell Push Press','4 × 3 · explosive'],['Explosive Incline Push-up','3 × 4'],['Dumbbell Bench Press','4 × 5 · heavy but controlled'],['Pull-up','3 × 5–8'],['Cable Rotational Punch','3 × 6 / side']],
    total:[['Kettlebell Swing','5 × 6'],['Lateral Bound','3 × 3 / side'],['Dumbbell Step-up','3 × 6 / leg'],['Dumbbell Row','3 × 6 · heavier'],['Cable Wood Chop','3 × 6 / side']]
  },
  deload:{
    lower:[['Jump Squat','2 × 3 · easy and sharp'],['Dumbbell Squat','2 × 5 · lighter'],['Dumbbell Romanian Deadlift','2 × 6 · lighter'],['Bulgarian Split Squat','1 × 6 / leg'],['Plank','2 × 30 sec']],
    upper:[['Dumbbell Push Press','2 × 3 · easy'],['Explosive Incline Push-up','2 × 3'],['Dumbbell Bench Press','2 × 5 · lighter'],['Pull-up','2 × 5 easy'],['Cable Rotational Punch','2 × 5 / side']],
    total:[['Kettlebell Swing','3 × 5 · crisp'],['Lateral Bound','2 × 2 / side'],['Dumbbell Step-up','2 × 5 / leg'],['Dumbbell Row','2 × 6 · lighter'],['Cable Wood Chop','2 × 5 / side']]
  },
  power:{
    lower:[['Jump Squat','4 × 3 · maximum safe speed'],['Dumbbell Squat','3 × 4 · fast up, controlled down'],['Dumbbell Romanian Deadlift','3 × 5'],['Bulgarian Split Squat','2 × 5 / leg'],['Plank','2 × 45 sec']],
    upper:[['Dumbbell Push Press','5 × 3 · explosive'],['Explosive Incline Push-up','4 × 3'],['Dumbbell Bench Press','3 × 4 · maintain strength'],['Pull-up','3 × 5'],['Cable Rotational Punch','3 × 5 / side · fast']],
    total:[['Kettlebell Swing','5 × 5 · powerful'],['Lateral Bound','4 × 3 / side'],['Dumbbell Step-up','3 × 5 / leg · brisk drive'],['Dumbbell Row','3 × 5'],['Cable Wood Chop','3 × 5 / side · fast']]
  }
};
const recoveryTemplates={
  recoveryTue:[['Bodyweight Squat','2 × 10 easy'],['Hip Flexor Stretch','2 × 30 sec / side'],['Thoracic Rotation','2 × 8 / side'],['Shoulder Mobility','2 × 10 easy']],
  recoveryThu:[['Plank','2 × 30–45 sec'],['Cable Wood Chop','2 × 8 / side · easy'],['Thoracic Rotation','2 × 8 / side'],['Easy walk','20–30 min · conversational pace']]
};
const weeklyCues={
  1:'Learn the movements. Start conservatively and favor quiet landings and clean technique.',
  2:'Repeat clean form. Add a little load only when every repetition stays smooth.',
  3:'Use moderately heavy weights, leaving about 2 reps in reserve; do not grind.',
  4:'If Week 3 felt strong, add a small amount of resistance without slowing reps.',
  5:'Deload: roughly halve hard sets, reduce load, and finish feeling refreshed.',
  6:'Prioritize speed. Keep explosive sets short and stop before velocity drops.',
  7:'Keep strength work steady; aim for sharper, quicker explosive reps.',
  8:'Finish with quality over fatigue. Review performance and plan your next block.'
};
function phaseFor(week){
  if(week<=2)return {key:'foundation',title:'Foundation and technique'};
  if(week<=4)return {key:'strength',title:'Maximum strength'};
  if(week===5)return {key:'deload',title:'Deload and recovery'};
  return {key:'power',title:'Explosive power emphasis'};
}
function localISO(d){return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`}
function dateFromISO(s){if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null;const d=new Date(s+'T12:00:00');return Number.isFinite(d.getTime())&&localISO(d)===s?d:null}
function defaultPowerStart(){const now=new Date(),d=startOfWeek(now);if(now.getDay()===0)d.setDate(d.getDate()+7);return localISO(d)}
function parsePowerState(value){
  if(!value||typeof value!=='object'||typeof value.active!=='boolean')return null;
  const d=dateFromISO(value.startDate);if(!d||d.getDay()!==1)return null;
  if(value.completed!==undefined&&(typeof value.completed!=='object'||Array.isArray(value.completed)||value.completed===null))return null;
  const completed={};
  for(const [k,v] of Object.entries(value.completed||{})){
    if(/^(?:[1-8]):(?:lower|upper|total)$/.test(k)&&v===true)completed[k]=true;
  }
  return {active:value.active,startDate:value.startDate,completed};
}
let powerState={active:false,startDate:defaultPowerStart(),completed:{}};
try{powerState=parsePowerState(JSON.parse(localStorage.getItem(powerKey)))||powerState}catch{}
function savePower(){localStorage.setItem(powerKey,JSON.stringify(powerState))}
function cycleStatus(){
  const st=Date.parse(powerState.startDate+'T00:00:00Z');
  const today=Date.parse(localISO(new Date())+'T00:00:00Z');
  const offset=Math.floor((today-st)/86400000);
  return {week:Math.max(1,Math.min(8,Math.floor(offset/7)+1)),notStarted:offset<0,finished:offset>=56};
}
let powerViewWeek=cycleStatus().week,powerViewDay='lower';
const isoDayAdd=(s,days)=>{const d=dateFromISO(s);d.setDate(d.getDate()+days);return d};
const shortDate=d=>d.toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const getPowerMoves=(week,id)=>recoveryTemplates[id]||powerTemplates[phaseFor(week).key][id]||[];
$('powerWeek').replaceChildren();for(let i=1;i<=8;i++)$('powerWeek').add(new Option(`Week ${i} · ${phaseFor(i).title}`,String(i)));
function goTab(id){document.querySelector(`[data-tab="${id}"]`)?.click()}
function renderPowerCycle(){
  const status=cycleStatus();
  $('powerStart').value=powerState.startDate;
  $('powerDates').textContent=`Week 1: ${shortDate(dateFromISO(powerState.startDate))} · Week 8 ends: ${shortDate(isoDayAdd(powerState.startDate,55))}.`;
  const stateLabel=powerState.active?'This cycle is your active program.':'Your custom weekly plan is currently active.';
  $('powerFeedback').textContent=stateLabel+(status.notStarted?' · Cycle has not started.':status.finished?' · Eight weeks have elapsed.':'');
  $('activatePower').disabled=powerState.active;
  $('deactivatePower').disabled=!powerState.active;
  $('powerCurrentWeek').textContent=status.notStarted?'Starts soon':status.finished?'8 of 8':`${status.week} of 8`;
  const done=Object.keys(powerState.completed).filter(k=>powerState.completed[k]).length;
  $('powerCompleted').textContent=`${done} / 24`;
  $('powerProgressBar').style.width=(done/24*100)+'%';
  powerViewWeek=Math.max(1,Math.min(8,powerViewWeek));$('powerWeek').value=String(powerViewWeek);
  $('powerPhase').textContent=`Week ${powerViewWeek} · ${phaseFor(powerViewWeek).title}`;
  $('powerGuidance').textContent=weeklyCues[powerViewWeek]+' Rest 2–3 minutes between demanding sets; use loads you can move with control.';
  const chips=$('powerWeekDays');chips.replaceChildren();
  powerDays.forEach(day=>{
    const b=document.createElement('button');b.type='button';b.className='day-chip'+(powerViewDay===day.id?' selected':'');
    b.textContent=`${weekDays[day.weekday-1].slice(0,3)}${day.optional?' · easy':''}`;
    b.setAttribute('aria-pressed',String(powerViewDay===day.id));
    b.onclick=()=>{powerViewDay=day.id;renderPowerCycle()};chips.append(b);
  });
  const day=powerDays.find(d=>d.id===powerViewDay)||powerDays[0];
  $('powerSessionTitle').textContent=`${weekDays[day.weekday-1]} — ${day.label}`;
  const date=isoDayAdd(powerState.startDate,(powerViewWeek-1)*7+day.weekday-1);
  $('powerSessionHelp').textContent=`${shortDate(date)} · ${day.optional?'Optional recovery, not a hard workout.':'Primary session; warm up before starting.'}`;
  const target=$('powerExercises');target.replaceChildren();
  getPowerMoves(powerViewWeek,day.id).forEach(([name,prescription])=>{
    const card=document.createElement('article');card.className='planmove';
    const title=document.createElement('strong');title.textContent=name;
    const detail=document.createElement('p');detail.textContent=prescription;
    const actions=document.createElement('div');actions.className='row';
    const log=document.createElement('button');log.type='button';log.textContent='Log this';
    log.onclick=()=>{
      logSession='power:'+powerViewWeek+':'+day.id;
      restoreMove=null;keepLogSession=true;
      const inList=[...$('exercise').options].some(o=>o.value===name);
      $('custom').value=inList?'':name;
      if(inList)$('exercise').value=name;
      const count=/(?:×|x)\s*(\d+)/.exec(prescription);
      if(count)$('reps').value=count[1];
      $('notes').value=`Power cycle · Week ${powerViewWeek} · ${day.label}`;
      updateLastSetHint();goTab('log');
    };
    const video=document.createElement('a');video.textContent='Form video ↗';
    video.href='https://www.youtube.com/results?search_query='+encodeURIComponent(name+' exercise proper form');video.target='_blank';video.rel='noopener noreferrer';
    actions.append(log,video);card.append(title,detail,actions);target.append(card);
  });
  if(!day.optional){
    const key=`${powerViewWeek}:${day.id}`,checked=!!powerState.completed[key];
    const finish=document.createElement('button');finish.type='button';finish.className=checked?'completion completed':'completion';
    finish.setAttribute('aria-pressed',String(checked));finish.textContent=checked?'✓ Completed · tap to undo':'Mark this session complete';
    finish.onclick=()=>{if(powerState.completed[key])delete powerState.completed[key];else powerState.completed[key]=true;try{savePower();renderPowerCycle()}catch(err){$('powerFeedback').textContent='Unable to save completion on this device.'}};
    target.append(finish);
  }
}
$('powerWeek').onchange=()=>{powerViewWeek=Number($('powerWeek').value);renderPowerCycle()};
$('powerStart').onchange=()=>{
  const chosen=dateFromISO($('powerStart').value);
  if(!chosen){renderPowerCycle();return}
  const monday=startOfWeek(chosen);
  powerState.startDate=localISO(monday);powerViewWeek=cycleStatus().week;
  try{savePower();renderPowerCycle()}catch(err){$('powerFeedback').textContent='Unable to save start date on this device.'}
};
$('activatePower').onclick=()=>{powerState.active=true;powerViewWeek=cycleStatus().week;try{savePower();renderPowerCycle();renderWeeklySchedule()}catch(err){$('powerFeedback').textContent='Unable to save selected program.'}};
function activateCustomPlan(){powerState.active=false;try{savePower();renderPowerCycle();renderWeeklySchedule()}catch(err){$('powerFeedback').textContent='Unable to save selected program.'}}
$('deactivatePower').onclick=()=>{activateCustomPlan();goTab('plan')};
$('activateCustom').onclick=activateCustomPlan;
$('programShortcut').onclick=()=>goTab('power');
renderEditor();renderPlan();renderPowerCycle();renderWeeklySchedule();


// Uses Android's share sheet inside the APK and ordinary downloads in the browser.
// Backup files contain personal workout history; choose a private location.
async function saveExportFile(filename,contents,mime){
  if(window.WorkoutNative?.isNative){
    try{
      await window.WorkoutNative.shareFile(filename,contents,mime);
    }catch(err){
      const message=String(err?.message||err||'Share failed');
      if(!/cancel/i.test(message)) alert('Could not export file: '+message);
    }
    return;
  }
  const url=URL.createObjectURL(new Blob([contents],{type:mime}));
  const a=document.createElement('a');a.href=url;a.download=filename;
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1500);
}

// The logger resolves prescriptions from the live plan, including off-schedule sessions.
const resumeKey='workout-log-position-v1';
let position;
try{position=JSON.parse(localStorage.getItem(resumeKey))}catch{}
function currentPosition(){
  return position?.day===localDay(new Date()) && position.power===powerState.active;
}
let logSession=currentPosition()?position.session:null;
let restoreMove=currentPosition()?position.exercise:null;
function renderHomeWorkout(){
  const sessions=loggerSessions().filter(s=>s.active);
  const weekday=new Date().getDay()||7;
  const scheduled=sessions.find(s=>s.weekday===weekday);
  const recent=currentPosition() && sessions.find(s=>s.key===position.session);
  const recentCounts=recent && todayMoveCounts(recent.key);
  const underway=recent && (recent.moves.some(m=>recentCounts.has(m.name)) || todayMoveCounts(recent.key,'warmup').size>0);
  const session=underway?recent:scheduled;
  const counts=todayMoveCounts(session?.key);
  const moves=session?.moves||[];
  const pending=moves.filter(m=>(counts.get(m.name)||0)<setTarget(m));
  const current=(underway && pending.find(m=>m.name===position.exercise)) || pending[0];
  const completed=moves.length-pending.length;
  const started=moves.some(m=>counts.has(m.name)) || Boolean(session && todayMoveCounts(session.key,'warmup').size);
  const next=sessions.filter(s=>s.weekday!==weekday).sort((a,b)=>
    (a.weekday-weekday+7)%7-(b.weekday-weekday+7)%7)[0] || scheduled;
  $('homeSession').textContent=session?.title||'Rest day';
  $('homeProgress').textContent=moves.length?completed+' of '+moves.length+' exercises complete':'';
  $('homeBar').hidden=!moves.length;
  $('homeBar').max=moves.length||1;$('homeBar').value=completed;
  const target=current && setTarget(current);
  $('homeCue').textContent=current?(started?'Resume at':'First exercise'):'';
  $('homeExercise').textContent=current?current.name+(Number.isFinite(target)?' · Set '+((counts.get(current.name)||0)+1)+' of '+target:''):
    moves.length?'Workout complete':session?'No exercises planned':'';
  $('homeNext').textContent=next?.label||'';
  $('nextWorkoutCard').hidden=!next;
  const action=$('homeWorkoutAction');
  const finished=finishedWorkouts.find(w=>w.day===localDay(new Date()) && w.session===(currentPosition()?position.session:session?.key));
  if(finished){
    $('homeSession').textContent=finished.title;
    $('homeCue').textContent='';$('homeProgress').textContent='Workout finished';$('homeExercise').textContent='';
    $('homeBar').hidden=true;action.textContent='View summary';
    action.onclick=()=>openWorkoutSummary(finished.day,finished.session);return;
  }
  action.textContent=current?(started?'Resume workout':'Start workout'):moves.length?'Review workout':'Log a free workout';
  action.onclick=()=>{
    logSession=moves.length?session.key:'';restoreMove=null;keepLogSession=true;
    document.querySelector('[data-tab="log"]').click();
    if(moves.length)selectLogMove((current||moves[0]).name);
    window.scrollTo(0,0);
  };
}
let logContext='';
function loggerSessions(){
  const week=cycleStatus().week;
  const sessions=planState.map(day=>({
    key:weeklyKey(day), weekday:day.weekday, active:!powerState.active,
    title:dayTitle(day), label:weekdayName(day)+' · '+dayTitle(day), moves:day.moves
  }));
  const viewedWeek=Number(logSession?.split(':')[1]);
  const weeks=new Set([week]);
  if(logSession?.startsWith('power:') && viewedWeek>=1 && viewedWeek<=8)weeks.add(viewedWeek);
  for(const w of weeks){
    for(const day of powerDays){
      if(!powerState.active && logSession!=='power:'+w+':'+day.id)continue;
      sessions.push({key:'power:'+w+':'+day.id, weekday:day.weekday, active:powerState.active && w===week,
        title:day.label, label:'Week '+w+' · '+weekDays[day.weekday-1]+' · '+day.label,
        moves:getPowerMoves(w,day.id).map(([name,prescription])=>({name,prescription}))});
    }
  }
  return sessions;
}
function selectLogMove(name){
  const listed=[...$('exercise').options].some(option=>option.value===name);
  $('custom').value=listed?'':name;
  if(listed)$('exercise').value=name;
  updateLastSetHint();
  $('exercise').dispatchEvent(new Event('change',{bubbles:true}));
}
function rampReps(move){
  const match=/^\s*(\d+)\s+(?:light|with strong assist|upright),\s*(\d+)\s+(?:moderate|with medium assist|slightly steeper),?\s+then\s+\d+\s*[×x]/i.exec(move?.prescription||'');
  return match?[match[1],match[2]]:[];
}
function plannedRampForSelection(){
  const move=loggerSessions().find(s=>s.key===logSession)?.moves.find(m=>m.name===selectedExercise());
  return rampReps(move);
}
function warmupRestSeconds(){
  const prescription=loggerSessions().find(s=>s.key===logSession)?.moves.find(m=>m.name===selectedExercise())?.prescription||'';
  const match=/\brest\s+(\d+)\s*sec(?:onds?)?\s+(?:on\s+)?warm-ups?/i.exec(prescription);
  return match?Number(match[1]):null;
}
function setTarget(move){
  const match=/(?:^\s*|\bthen\s+|\bsuperset\s+[a-z0-9]+[.:]\s*)(\d+)\s*[×x]/i.exec(move.prescription);
  return match?Number(match[1]):Infinity;
}
function activePurpose(){return document.querySelector('input[name="purpose"]:checked').value}
let purposeOverride=null;
document.querySelectorAll('input[name="purpose"]').forEach(input=>input.onchange=()=>{
  purposeOverride=input.value;
  renderPlannedLog();
});
function todayMoveCounts(session=logSession,purpose='working'){
  const counts=new Map(),today=localDay(new Date());
  for(const set of sets){
    if(setPurpose(set)===purpose && localDay(set.date)===today && (session===null || (set.session===undefined && savedPlans.active==='original') || set.session===session))counts.set(set.exercise,(counts.get(set.exercise)||0)+1);
  }
  return counts;
}
// A shared label identifies a pair. A bare "superset" does not identify a partner.
function supersetLabel(move){
  return /\bsuperset\s+([a-z]|\d+)\b/i.exec(move.prescription)?.[1].toLowerCase();
}
function nextLoggedMove(name){
  const moves=loggerSessions().find(session=>session.key===logSession)?.moves||[];
  const index=moves.findIndex(move=>move.name===name);
  if(index<0)return {};
  const current=moves[index],counts=todayMoveCounts();
  const done=move=>counts.get(move.name)||0;
  const pending=move=>done(move)<setTarget(move);
  const label=supersetLabel(current);
  const group=label?moves.filter(move=>supersetLabel(move)===label):[];
  const pair=group.length===2?group:[];
  const next=pair.filter(pending).sort((a,b)=>done(a)-done(b))[0];
  const move=next || (pending(current)?current:moves.slice(index+1).find(pending)||moves.find(pending));
  const workRest=/(\d+)\s*(sec(?:onds?)?|min(?:utes?)?)\s+(?:on\s+)?work(?:ing)?\s+sets?/i.exec(current.prescription);
  const restMatch=workRest || /\brest\s+(\d+)(?:\s*[-–]\s*\d+)?\s*(sec(?:onds?)?|s|min(?:utes?)?)\b/i.exec(current.prescription);
  return {move,complete:!move,between:next===pair[1] && Boolean(next) && done(pair[0])>done(next),
    rest:restMatch?Number(restMatch[1])*(/^m/i.test(restMatch[2])?60:1):null};
}
let entryContext;
function renderPlannedLog(selectFirst=false){
  const sessions=loggerSessions();
  const weekday=new Date().getDay()||7;
  if(logSession===null || (logSession && !sessions.some(s=>s.key===logSession))){
    logSession=sessions.find(s=>s.active && s.weekday===weekday)?.key||'';
    selectFirst=true;
  }
  const select=$('logWorkout');
  select.replaceChildren(new Option('Free workout',''));
  sessions.forEach(s=>select.add(new Option(s.label,s.key)));
  select.value=logSession;
  const session=sessions.find(s=>s.key===logSession);
  const moves=session?.moves||[];
  const finished=finishedWorkouts.some(w=>w.day===localDay(new Date()) && w.session===(logSession||''));
  $('finishWorkout').disabled=!recordsForWorkout(localDay(new Date()),logSession||'').length && !finished;
  $('finishWorkout').textContent=finished?'View summary':'Finish workout';
  $('finishWorkout').onclick=finished?()=>openWorkoutSummary(localDay(new Date()),logSession||''):finishWorkout;
  $('logTitle').textContent=session?.title||'Log a set';
  $('logRoutine').hidden=!moves.length;
  if(restoreMove){
    const name=restoreMove;restoreMove=null;
    if(!selectFirst){selectLogMove(name);return}
  }
  if(selectFirst && moves.length){selectLogMove(moves[0].name);return}
  const today=localDay(new Date());
  const counts=todayMoveCounts();
  const target=$('plannedMoves');target.replaceChildren();
  moves.forEach(move=>{
    const button=document.createElement('button');button.type='button';button.className='day-chip';
    const selected=move.name===selectedExercise();
    button.setAttribute('aria-pressed',String(selected));
    button.classList.toggle('selected',selected);
    const done=counts.get(move.name)||0,goal=setTarget(move);
    const mark=document.createElement('span');
    mark.className='move-mark';
    const complete=done>=goal;
    mark.textContent=complete?'✓':'';
    mark.setAttribute('aria-hidden','true');
    button.classList.toggle('complete',complete);
    const title=document.createElement('strong');title.textContent=move.name;
    const amount=document.createElement('span');amount.className='move-count';
    amount.textContent=Number.isFinite(goal)?done+' of '+goal:done+' logged';
    button.append(mark,title,amount);
    button.onclick=()=>selectLogMove(move.name);
    target.append(button);
  });
  const move=moves.find(m=>m.name===selectedExercise());
  const previous=lastSetFor(selectedExercise());
  const name=selectedExercise(),mode=exerciseMethod(name,move?.prescription);
  const context=JSON.stringify([name,mode,logSession]);
  if(context!==entryContext){
    $('weight').value=0;$('reps').value='';$('notes').value='';$('setType').value='Standard';
    $('bandName').value=previous?.band||'';
    entryContext=context;purposeOverride=null;
  }
  const ramp=rampReps(move), warm=todayMoveCounts(logSession,'warmup').get(name)||0, work=counts.get(name)||0;
  const purpose=purposeOverride||(!work && warm<ramp.length?'warmup':'working');
  document.querySelector('input[name="purpose"][value="'+purpose+'"]').checked=true;
  $('saveSet').textContent=purpose==='warmup'?'Log warm-up':'Log working set';
  const queue=$('setQueue');
  queue.replaceChildren();
  const goal=move?setTarget(move):Infinity;
  function queueItem(label,complete,current){
    const chip=document.createElement('span');
    chip.textContent=(complete?'✓ ':'')+label;
    if(current)chip.setAttribute('aria-current','step');
    queue.append(chip);
  }
  ramp.forEach((rep,i)=>queueItem('Warm-up '+(i+1)+' · '+rep+' reps',i<warm,purpose==='warmup' && i===warm));
  if(Number.isFinite(goal) && goal<=12){
    for(let i=0;i<goal;i++)queueItem('Work '+(i+1),i<work,purpose==='working' && i===work);
  }
  const repeatRecord=sets.findLast(s=>s.exercise===name && setPurpose(s)===purpose);
  $('trackMode').value=mode;
  const repeat=$('repeatLastSet');
  repeat.disabled=!repeatRecord || (repeatRecord.tracking?repeatRecord.tracking!==mode:
    mode!==(repeatRecord.unit==='seconds'?'time':'load'));
  repeat.onclick=()=>{
    const fields=lastSetFields(repeatRecord);
    if(mode==='band')$('bandName').value=repeatRecord.band||'';
    saveQuickSet(name,fields.weight,fields.reps,fields.type,fields.notes);
    $('reps').value='';
  };
  $('weightField').hidden=mode!=='load';
  $('bandField').hidden=mode!=='band';
  $('bandName').required=mode==='band';
  $('amountLabel').textContent=mode==='time'?'Seconds':mode==='quality'?'Quality reps':'Reps';
  const reference=comparableSet(name,mode,todayMoveCounts(null,purpose).get(name)||0,purpose);
  $('lastSetHint').textContent=reference?'Last time · '+setSummary(reference)+' · '+new Date(reference.date).toLocaleDateString():'No matching set from a previous day.';
  $('useLastSet').hidden=mode!=='load'||!reference;
  $('useLastSet').dataset.weight=reference?.weight??'';
  const following=move && nextLoggedMove(name).move;
  const upcoming=following?.name===move?.name && move?moves.slice(moves.indexOf(move)+1).find(m=>(counts.get(m.name)||0)<setTarget(m)):following;
  $('nextExercise').textContent=upcoming?'Next exercise · '+upcoming.name:'';
  $('focusExercise').textContent=name;
  const warmRecords=recordsForWorkout(today,logSession||'').filter(s=>s.exercise===name && setPurpose(s)==='warmup');
  $('warmReview').hidden=!warmRecords.length;
  $('warmSummary').textContent=warmRecords.length+' warm-up'+(warmRecords.length===1?'':'s')+' logged';
  $('warmRecords').replaceChildren();
  for(const record of warmRecords){
    const row=historyNode('div',setSummary(record));
    row.className='summary-set';
    row.append(editButton(record));
    $('warmRecords').append(row);
  }
  const hint=$('logPrescription');
  hint.hidden=false;
  if(move){
    const done=counts.get(move.name)||0;
    const total=setTarget(move);
    const progress=Number.isFinite(total) && done<total?'Working set '+(done+1)+' of '+total:done+' working sets logged';
    const paired=supersetLabel(move) && moves.filter(m=>supersetLabel(m)===supersetLabel(move)).length===2;
    hint.textContent=moves.every(m=>(counts.get(m.name)||0)>=setTarget(m))?'Planned sets complete':(paired?'Round '+(done+1)+' · ':'')+(purpose==='warmup'?'Warm-up '+(warm+1):progress);
  }else hint.textContent=session && !moves.length?'No exercises planned for this session.':purpose==='warmup'?'Warm-up':'Working set';
  $('planDirections').textContent=move?.prescription||'';
  position={day:today,power:powerState.active,session:logSession,exercise:selectedExercise(),label:move?hint.textContent:selectedExercise()};
  try{localStorage.setItem(resumeKey,JSON.stringify(position))}catch{}
  renderHomeWorkout();
}
refreshPlannedLog=()=>{if(!$('log').hidden)renderPlannedLog()};
$('logWorkout').onchange=()=>{logSession=$('logWorkout').value;renderPlannedLog(true)};
let keepLogSession=false;
document.querySelectorAll('[data-tab="log"]').forEach(button=>button.addEventListener('click',()=>{
  const context=localDay(new Date())+'|'+powerState.active;
  if(!keepLogSession && ((logContext && logContext!==context) || (restoreMove && !currentPosition()))){logSession=null;restoreMove=null}
  logContext=context;keepLogSession=false;renderPlannedLog();
}));

document.querySelector('[data-tab="dashboard"]').addEventListener('click',renderHomeWorkout);
window.addEventListener('pageshow',renderHomeWorkout);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderHomeWorkout()});
renderHomeWorkout();
