(function(){
const app=document.getElementById('app'),baseData=window.PB40_DATA;
let data=baseData;
const APP_VERSION='v59.210-dev';
const exerciseLifecycle=window.MOOVKA_EXERCISE_LIFECYCLE;
if(!exerciseLifecycle||!Array.isArray(exerciseLifecycle.draft)||!Array.isArray(exerciseLifecycle.inactive))throw new Error('Chybí platný exercise lifecycle');
const nonRuntimeExerciseIds=new Set([...(exerciseLifecycle.draft||[]),...(exerciseLifecycle.inactive||[])]);
const activeExerciseIds=Object.freeze(Object.keys(data.exercises).filter(id=>!nonRuntimeExerciseIds.has(id)));
const activeExerciseIdSet=new Set(activeExerciseIds);
const DEPLOYMENT_ID=document.querySelector('meta[name="moovka-deployment"]')?.content||'local-dev';
function deploymentImageUrl(src){
  if(!src)return '';
  const path=String(src).split('?')[0];
  return `${path}?v=${encodeURIComponent(DEPLOYMENT_ID)}`;
}
const versionEl=document.getElementById('app-version');
const brandBadge=document.querySelector('.brandBadge');
const brandHome=document.getElementById('brand-home');
const primaryNav=document.querySelector('body > nav');
if(versionEl)versionEl.textContent='';
document.title='Moovka';
let currentDay=0,currentExercise=0,timer=null,lastMode='home';
let workoutCurrentSet=1, workoutTotalSets=3;
let workoutContext=null;
let workoutRunning=false, workoutPaused=false, workoutLeft=0, workoutPhase='work', workoutAuto=false, workoutPausedByDetail=false;
let activeWorkoutExerciseVideo=null;
let workoutTransitionLock=false;
let workoutFinalStretch=false;
let workoutExitDialogOpen=false, workoutExitWasPaused=false, workoutHistoryArmed=false;
let programCycleDialogOpen=false;
let programWasCompleteAtWorkoutStart=false, programCompletedByCurrentWorkout=false;
let pendingSpecialCompletion=null;
let workoutHistoryGuardSequence=0, workoutHistoryGuardId=null;
let pendingWorkoutExitDay=null;
let appHistoryRendering=false, rootExitDialogOpen=false, rootExitAllowed=false;
let screenWakeLock=null;
let wakeLockRequestPending=false;
let sideNoticeUntil=0;
let sideNoticeDone='', sideNoticeNext='';
const WORKOUT_RESUME_KEY='pb40-workout-resume-v1';
const SPECIAL_HISTORY_KEY='pb40-special-history-v1';
const SPECIAL_RESUME_KEY='pb40-special-resume-v1';
const EXERCISE_TIME_PREFIX='moovka-exercise-time-v1:';
const PROGRAM_30='program30';
const PROGRAM_56='program56-v3';
const ACTIVE_PROGRAM_KEY='moovka-active-program';
let activeProgramId=PROGRAM_30,program56Request,programLoadFailed=false;
const programKey=(key,programId=activeProgramId)=>programId===PROGRAM_56?`${PROGRAM_56}:${key}`:key;
const programLabel=()=>`${data.days.length}denní program`;
const SPECIAL_VARIANT_ORDER=Object.freeze(['A','B','C']);
const restKey=(d,programId)=>programKey(`pb40-rest-d${d}`,programId);
const autoLogMetaKey=d=>`pb40-log-auto-${d}`;
const manualLogMetaKey=d=>`pb40-log-manual-${d}`;
const WORKOUT_PREP_SECONDS=10;
const WORKOUT_SWITCH_SECONDS=5;
const WORKOUT_SERIES_REST_SECONDS=30;
const PROGRAM_DIFFICULTY_KEY='pb40-program-difficulty-v1';
const DIFFICULTY_MIGRATION_NOTICE_KEY='pb40-difficulty-migration-notice-v1';
const PROGRAM_LAYOUT_KEY='pb40-program-layout-v2';
const PROGRAM_LAYOUT_VERSION='3';
const ONBOARDING_COMPLETED_KEY='moovka-onboarding-completed-v1';
const DIFFICULTY_VALUES=['easy','medium','hard'];
const PROGRAM_WEEK_HINTS=[
  {from:0,to:6,text:'První týden se zaměřujeme na techniku, klidné tempo a kontrolovaný pohyb.'},
  {from:7,to:13,text:'Druhý týden přidáváme pomalejší tempo, krátké výdrže a lepší kontrolu.'},
  {from:14,to:20,text:'Třetí týden zpevni střed a pracuj přesněji.'},
  {from:21,to:29,text:'Čtvrtý týden je finální — poctivě, ale ne přes bolest.'}
];
let detailReturnDay=null, detailReturnExercise=null, detailReturnScroll=0;
let onboardingSession=null;
if(!data||!data.days||!data.exercises){
  app.innerHTML='<section class="card"><h2>Chyba načtení dat</h2><p class="muted">Nepodařilo se načíst data aplikace.</p></section>';return;
}
const $=id=>document.getElementById(id);
function scrollTop(){
  requestAnimationFrame(()=>window.scrollTo({top:0,behavior:'auto'}));
}
function appRouteUrl(view,params={}){
  return view==='exercise-detail' ? detailHash(params.exerciseId,params.day,params.exercise) : location.pathname+location.search;
}
function appRouteKey(view,params={}){
  if(view==='day')return `day:${params.day}`;
  if(view==='exercise-detail')return `exercise-detail:${params.exerciseId}:${params.day}:${params.exercise}`;
  if(view==='exercise-library-category')return `exercise-library-category:${params.category}`;
  if(view==='workout')return `workout:${params.day}`;
  if(view==='special-category')return `special-category:${params.category}`;
  if(view==='special-workout')return `special-workout:${params.category}:${params.variant}`;
  return view;
}
function setAppView(view,params={},opts={}){
  if(appHistoryRendering)return;
  const state={pb40App:true,appView:view,programId:activeProgramId,...params};
  state.pb40RouteKey=appRouteKey(view,state);
  const current=history.state;
  const same=current?.pb40App&&(current.programId||PROGRAM_30)===activeProgramId&&current.pb40RouteKey===state.pb40RouteKey;
  const method=opts.replace||same?'replaceState':'pushState';
  history[method](state,'',appRouteUrl(view,state));
}
function showRootExitDialog(){
  if(rootExitDialogOpen)return;
  rootExitDialogOpen=true;
  app.insertAdjacentHTML('beforeend',`<div class="workoutExitOverlay rootExitOverlay" role="dialog" aria-modal="true" aria-labelledby="rootExitTitle">
    <div class="workoutExitDialog">
      <h2 id="rootExitTitle">Ukončit aplikaci?</h2>
      <p>Opravdu chceš opustit Moovku?</p>
      <button class="primary" data-action="stay-in-app">Zůstat</button>
      <button class="workoutExitConfirm" data-action="confirm-exit-app">Ukončit</button>
    </div>
  </div>`);
}
function closeRootExitDialog(){
  document.querySelector('.rootExitOverlay')?.remove();
  rootExitDialogOpen=false;
}
function confirmRootExit(){
  closeRootExitDialog();
  rootExitAllowed=true;
  history.back();
}
function showProgramCycleDialog(){
  if(programCycleDialogOpen)return;
  programCycleDialogOpen=true;
  app.insertAdjacentHTML('beforeend',`<div class="workoutExitOverlay programCycleOverlay" role="dialog" aria-modal="true" aria-labelledby="programCycleTitle">
    <div class="workoutExitDialog">
      <h2 id="programCycleTitle">Začít znovu od Dne 1?</h2>
      <p>Průběh aktuálního plánu se vynuluje a začneš znovu Dnem 1. Historie, kalendář, poznámky, měření, oblíbené cviky i zvolená obtížnost zůstanou zachované.</p>
      <button class="primary" data-action="confirm-new-program-cycle">Ano, začít nový cyklus</button>
      <button data-action="cancel-new-program-cycle">Zrušit</button>
    </div>
  </div>`);
}
function closeProgramCycleDialog(){
  document.querySelector('.programCycleOverlay')?.remove();
  programCycleDialogOpen=false;
}
function setWorkoutHeaderPosition(active=false){
  if(!brandBadge)return;
  brandBadge.textContent='';
  brandBadge.classList.remove('workoutPositionBadge','programCompletionBadge');
}
function setWorkoutNavigationLocked(locked){
  if(!primaryNav)return;
  primaryNav.hidden=Boolean(locked);
  primaryNav.style.display=locked?'none':'';
  primaryNav.inert=Boolean(locked);
  if(locked)primaryNav.setAttribute('aria-hidden','true');
  else primaryNav.removeAttribute('aria-hidden');
  primaryNav.querySelectorAll('button').forEach(button=>{button.disabled=Boolean(locked);});
}
function renderTrainingScreen(html){
  releaseWorkoutExerciseVideo();
  setWorkoutNavigationLocked(true);
  app.replaceChildren();
  app.insertAdjacentHTML('afterbegin',html);
  setWorkoutHeaderPosition(true);
  armWorkoutHistoryGuard();
}
function armWorkoutHistoryGuard(){
  if(!workoutRunning)return;
  if(workoutHistoryGuardId===null)workoutHistoryGuardId=++workoutHistoryGuardSequence;
  if(history.state?.pb40WorkoutGuard===workoutHistoryGuardId){
    workoutHistoryArmed=true;
    return;
  }
  const nextState=history.state&&typeof history.state==='object'?{...history.state}:{};
  history.pushState({...nextState,pb40WorkoutGuard:workoutHistoryGuardId},'',location.href);
  workoutHistoryArmed=true;
}
function clearWorkoutHistoryGuard(url=location.href){
  const currentState=history.state&&typeof history.state==='object'?{...history.state}:{};
  if(currentState.pb40WorkoutGuard===workoutHistoryGuardId)delete currentState.pb40WorkoutGuard;
  history.replaceState(Object.keys(currentState).length?currentState:null,'',url);
  workoutHistoryArmed=false;
  workoutHistoryGuardId=null;
}
function resumeWorkoutTimer(){
  if(workoutPaused || !shouldRunWorkoutTimer())return;
  clearInterval(timer);
  timer=setInterval(tickAuto,1000);
}
function showWorkoutExitDialog(){
  if(!workoutRunning || workoutExitDialogOpen)return;
  workoutExitDialogOpen=true;
  workoutExitWasPaused=workoutPaused;
  if(!workoutPaused){
    pauseActiveWorkoutTime();
    workoutPaused=true;
    clearInterval(timer);
  }
  app.insertAdjacentHTML('beforeend',`<div class="workoutExitOverlay" role="dialog" aria-modal="true" aria-labelledby="workoutExitTitle">
    <div class="workoutExitDialog">
      <h2 id="workoutExitTitle">Ukončit trénink?</h2>
      <p>Průběh zůstane uložený a můžeš se vrátit přesně tam, kde končíš.</p>
      <button class="primary" data-action="continue-workout">Pokračovat v tréninku</button>
      <button class="workoutExitConfirm" data-action="confirm-stop-auto">Ukončit trénink</button>
    </div>
  </div>`);
}
function continueWorkoutFromDialog(){
  document.querySelector('.workoutExitOverlay')?.remove();
  workoutExitDialogOpen=false;
  armWorkoutHistoryGuard();
  resumeActiveWorkoutTime();
  resumeWorkoutTimer();
}
function exitWorkoutToDay(){
  document.querySelector('.workoutExitOverlay')?.remove();
  workoutExitDialogOpen=false;
  workoutPaused=workoutExitWasPaused;
  const specialCategory=workoutContext?.specialCategory||'';
  saveWorkoutResumeState();
  clearInterval(timer);
  releaseWorkoutExerciseVideo();
  workoutRunning=false;
  setWorkoutNavigationLocked(false);
  workoutPaused=false;
  workoutAuto=false;
  workoutContext=null;
  workoutHistoryArmed=false;
  workoutHistoryGuardId=null;
  void releaseWorkoutWakeLock();
  if(specialCategory){
    clearWorkoutHistoryGuard();
    return showSpecialCategory(specialCategory,{replaceRoute:true});
  }
  pendingWorkoutExitDay=currentDay;
  history.go(-2);
}
function isWorkoutScreenActive(){
  return workoutRunning && Boolean(app.querySelector('.autoTrain'));
}
async function requestWorkoutWakeLock(){
  if(!('wakeLock' in navigator) || screenWakeLock || wakeLockRequestPending || document.visibilityState!=='visible' || !isWorkoutScreenActive())return;
  wakeLockRequestPending=true;
  try{
    const lock=await navigator.wakeLock.request('screen');
    if(!isWorkoutScreenActive() || document.visibilityState!=='visible'){
      await lock.release();
      return;
    }
    screenWakeLock=lock;
    lock.addEventListener('release',()=>{
      if(screenWakeLock===lock)screenWakeLock=null;
    });
  }catch(e){}
  finally{wakeLockRequestPending=false;}
}
async function releaseWorkoutWakeLock(){
  const lock=screenWakeLock;
  screenWakeLock=null;
  if(!lock || lock.released)return;
  try{await lock.release();}catch(e){}
}
function syncWorkoutWakeLock(){
  if(isWorkoutScreenActive())void requestWorkoutWakeLock();
  else void releaseWorkoutWakeLock();
}
new MutationObserver(()=>{
  syncWorkoutWakeLock();
}).observe(app,{childList:true});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='visible' && isWorkoutScreenActive())void requestWorkoutWakeLock();
});
function detailHash(k,d=currentDay,i=currentExercise){
  const params=new URLSearchParams({ex:k});
  if(Number.isFinite(Number(d)))params.set('day',String(Number(d)));
  if(Number.isFinite(Number(i)))params.set('i',String(Number(i)));
  return `#detail?${params.toString()}`;
}
function detailStateFromHash(){
  if(!location.hash.startsWith('#detail'))return false;
  const params=new URLSearchParams(location.hash.replace(/^#detail\??/,''));
  const k=params.get('ex');
  if(!k||!data.exercises[k])return false;
  const d=Number(params.get('day'));
  const i=Number(params.get('i'));
  const dayIndex=Number.isInteger(d)&&data.days[d]?d:0;
  const exerciseIndex=Number.isInteger(i)?i:0;
  return {pb40App:true,appView:'exercise-detail',exerciseId:k,day:dayIndex,exercise:exerciseIndex,pb40RouteKey:appRouteKey('exercise-detail',{exerciseId:k,day:dayIndex,exercise:exerciseIndex})};
}
const legacyProgramItemIds={
  0:['rdl','hydrant','clam','sideleg','inner_thigh','hip'],
  3:['rollup','clam','swan','toetap','standing_side_bend'],
  10:['rollup','hundred','scissors','swan','standing_side_bend'],
  19:['glute_bridge_march','raise','standing_side_bend','chest_press','sideplank_reach','swan'],
  24:['rollup','clam','swimming','hundred','swan','standing_side_bend']
};
const previousProgramItemIdsV2={
  2:['row','press','raise','triceps_kickback','bird','plank','chest_fly'],
  5:['row','rdl','chest_press','hip','tap','plank','press'],
  9:['row','press','triceps_kickback','chest_press','bird','swimming','knee_pushup'],
  12:['rdl','press','raise','tap','hip_march','deadbug','chest_press'],
  16:['row','press','raise','triceps_kickback','bird','plank','chest_fly'],
  19:['standing_side_bend','raise','glute_bridge_march','chest_press','sideplank_reach','swan','row'],
  23:['row','press','raise','triceps_kickback','chest_press','bird','knee_pushup'],
  26:['row','press','sideplank_reach','tap','hip','hollow','chest_press']
};
function validDifficulty(value){return DIFFICULTY_VALUES.includes(value)?value:null;}
function programDifficulties(){return Object.keys(data.program.difficulties);}
function getProgramDifficulty(){
  const value=localStorage.getItem(programKey(PROGRAM_DIFFICULTY_KEY));
  return programDifficulties().includes(value)?value:null;
}
function specialDifficultyPreference(){
  return validDifficulty(localStorage.getItem(PROGRAM_DIFFICULTY_KEY))||baseData.program.defaultDifficulty;
}
function effectiveProgramDifficulty(){return getProgramDifficulty()||data.program?.defaultDifficulty||'medium';}
function difficultyConfig(value=effectiveProgramDifficulty()){
  return baseData.program.difficulties[validDifficulty(value)||'medium'];
}
function difficultyLabel(value=effectiveProgramDifficulty()){return difficultyConfig(value).label;}
function difficultySets(value=effectiveProgramDifficulty()){return Number(difficultyConfig(value).sets)||3;}
function setProgramDifficulty(value){
  if(!programDifficulties().includes(value))return false;
  localStorage.setItem(programKey(PROGRAM_DIFFICULTY_KEY),value);
  if(activeProgramId===PROGRAM_30)localStorage.removeItem(DIFFICULTY_MIGRATION_NOTICE_KEY);
  return true;
}
function resolveDose(rawDose,difficulty=effectiveProgramDifficulty()){
  if(typeof rawDose==='string')return rawDose;
  if(!rawDose||typeof rawDose!=='object')return '';
  return String(rawDose[validDifficulty(difficulty)||'medium']??rawDose.medium??'');
}
function resolvedDayHold(day,id,difficulty){
  const hold=day?.holds?.[id];
  const seconds=hold?.[difficulty];
  return seconds>0?{seconds,cue:hold.cue}:null;
}
function resolvedDayItems(di,difficulty=effectiveProgramDifficulty(),source=data){
  const day=source.days[di];
  return (day?.items||[]).map(([id,dose])=>{
    const hold=resolvedDayHold(day,id,difficulty);
    const entry=[id,resolveDose(dose,difficulty)];
    return hold?[...entry,hold]:entry;
  });
}
function resolvedDayStretch(di,difficulty=effectiveProgramDifficulty(),source=data){
  const stretch=source.days[di]?.stretch;
  return Array.isArray(stretch)&&stretch[0]&&data.exercises[stretch[0]]?[stretch[0],resolveDose(stretch[1],difficulty)]:null;
}
function hasLegacyProgramData(){
  if(activeWorkoutResumeState())return true;
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(!k)continue;
    if(/^pb40-d\d+-e\d+$/.test(k)||/^pb40-rest-d\d+$/.test(k)||/^pb40-log-/.test(k)||/^pb40-fav-/.test(k)||k==='pb40-measurements'||k==='pb40-workout-notes')return true;
  }
  return false;
}
function onboardingCompleted(){return localStorage.getItem(ONBOARDING_COMPLETED_KEY)==='1';}
function migrateExistingProfileOnboarding(){
  if(!onboardingCompleted()&&hasLegacyProgramData())localStorage.setItem(ONBOARDING_COMPLETED_KEY,'1');
}
function shouldStartRequiredOnboarding(){return !onboardingCompleted()&&!hasLegacyProgramData();}
function migrateLegacyDifficulty(){
  if(activeProgramId!==PROGRAM_30)return;
  if(getProgramDifficulty())return;
  if(localStorage.getItem(PROGRAM_DIFFICULTY_KEY)!==null)localStorage.removeItem(PROGRAM_DIFFICULTY_KEY);
  if(!hasLegacyProgramData())return;
  localStorage.setItem(PROGRAM_DIFFICULTY_KEY,'medium');
  localStorage.setItem(DIFFICULTY_MIGRATION_NOTICE_KEY,'1');
}
function migrateProgramLayout(){
  const storedVersion=localStorage.getItem(PROGRAM_LAYOUT_KEY);
  if(storedVersion===PROGRAM_LAYOUT_VERSION)return;
  const sourceItemIds=storedVersion==='2'?previousProgramItemIdsV2:legacyProgramItemIds;
  Object.entries(sourceItemIds).forEach(([dayIndex,oldIds])=>{
    const di=Number(dayIndex);
    const completedIds=new Set(oldIds.filter((_,i)=>localStorage.getItem(`pb40-d${di}-e${i}`)==='1'));
    oldIds.forEach((_,i)=>localStorage.removeItem(`pb40-d${di}-e${i}`));
    (data.days?.[di]?.items||[]).forEach(([id],i)=>{
      if(completedIds.has(id))localStorage.setItem(`pb40-d${di}-e${i}`,'1');
    });
  });
  localStorage.setItem(PROGRAM_LAYOUT_KEY,PROGRAM_LAYOUT_VERSION);
}
function importedProgressKey(k,layoutVersion){
  if(layoutVersion===PROGRAM_LAYOUT_VERSION)return k;
  const match=String(k).match(/^pb40-d(\d+)-e(\d+)$/);
  if(!match)return k;
  const di=Number(match[1]),oldIndex=Number(match[2]);
  const sourceItemIds=String(layoutVersion||'')==='2'?previousProgramItemIdsV2:legacyProgramItemIds;
  const oldIds=sourceItemIds[di];
  if(!oldIds||!oldIds[oldIndex])return k;
  const nextIndex=(baseData.days?.[di]?.items||[]).findIndex(([id])=>id===oldIds[oldIndex]);
  return nextIndex<0?k:`pb40-d${di}-e${nextIndex}`;
}
function createWorkoutContext(di,source=data,difficulty=effectiveProgramDifficulty()){
  return {
    dayIndex:di,
    difficulty,
    startedAt:Date.now(),
    activeElapsedMs:0,
    activeSince:null,
    totalSets:source.program.difficulties[difficulty].sets,
    items:resolvedDayItems(di,difficulty,source),
    stretch:resolvedDayStretch(di,difficulty,source)
  };
}
function isSpecialWorkout(){return workoutContext?.kind==='special';}
function currentWorkoutItems(){return workoutContext?.items||resolvedDayItems(currentDay,workoutContext?.difficulty);}
function currentWorkoutStretch(){
  if(workoutContext?.stretch)return workoutContext.stretch;
  return isSpecialWorkout()
    ? resolvedSpecialStretch(workoutContext.specialCategory,workoutContext.specialVariant,workoutContext.difficulty)
    : resolvedDayStretch(currentDay,workoutContext?.difficulty);
}
function currentWorkoutDay(){return isSpecialWorkout()?{title:workoutContext.title,items:currentWorkoutItems(),stretch:currentWorkoutStretch()}:data.days[currentDay];}
function specialWorkout(categoryId,variantId){
  const category=data.specialWorkouts?.[categoryId];
  const variant=category?.variants?.[variantId];
  return category&&variant?{category,variant}:null;
}
function resolvedSpecialItems(categoryId,variantId,difficulty=specialDifficultyPreference()){
  const selected=specialWorkout(categoryId,variantId);
  return selected?selected.variant.items.map(([id,dose])=>[id,resolveDose(dose,difficulty)]):[];
}
function resolvedSpecialStretch(categoryId,variantId,difficulty=specialDifficultyPreference()){
  const selected=specialWorkout(categoryId,variantId);
  const stretch=selected?.variant?.stretch||selected?.category?.stretch;
  return Array.isArray(stretch)&&stretch[0]&&activeExerciseIdSet.has(stretch[0])
    ? [stretch[0],resolveDose(stretch[1],difficulty)]
    : null;
}
function unavailableSpecialExerciseIds(items){
  return [...new Set((items||[]).map(([id])=>id).filter(id=>!activeExerciseIdSet.has(id)))];
}
function specialWorkoutHistory(){
  try{
    const history=JSON.parse(localStorage.getItem(SPECIAL_HISTORY_KEY)||'[]');
    return Array.isArray(history)?history.filter(record=>record&&typeof record==='object').slice(-100):[];
  }catch(e){return []}
}
function saveSpecialWorkoutHistory(history){localStorage.setItem(SPECIAL_HISTORY_KEY,JSON.stringify(history.slice(-100)));}
function nextSpecialVariant(categoryId){
  const history=specialWorkoutHistory().filter(record=>record.category===categoryId&&SPECIAL_VARIANT_ORDER.includes(record.variant));
  const last=history.length?history[history.length-1].variant:'';
  const index=SPECIAL_VARIANT_ORDER.indexOf(last);
  return SPECIAL_VARIANT_ORDER[(index+1+SPECIAL_VARIANT_ORDER.length)%SPECIAL_VARIANT_ORDER.length];
}
function normalizeSpecialResumeState(state){
  if(!state||typeof state!=='object')return null;
  const categoryId=cleanText(state.category,40);
  const variantId=cleanText(state.variant,4);
  const selected=specialWorkout(categoryId,variantId);
  if(!selected||!SPECIAL_VARIANT_ORDER.includes(variantId))return null;
  const difficulty=validDifficulty(state.difficulty)||specialDifficultyPreference();
  const items=resolvedSpecialItems(categoryId,variantId,difficulty);
  const stretch=resolvedSpecialStretch(categoryId,variantId,difficulty);
  if(!items.length||unavailableSpecialExerciseIds(items).length)return null;
  const itemCount=items.length;
  const totalSets=Math.max(1,Number(state.workoutTotalSets)||difficultySets(difficulty));
  const currentExercise=Math.max(0,Math.min(itemCount-1,Number(state.currentExercise)||0));
  const currentSet=Math.max(1,Math.min(totalSets,Number(state.workoutCurrentSet)||1));
  return {
    version:1,category:categoryId,variant:variantId,currentExercise,workoutCurrentSet:currentSet,
    workoutTotalSets:totalSets,workoutPhase:cleanText(state.workoutPhase||'prep',24)||'prep',
    workoutLeft:Math.max(0,Number(state.workoutLeft)||0),workoutFinalStretch:Boolean(state.workoutFinalStretch&&stretch),
    workoutAuto:state.workoutAuto!==false,workoutPaused:Boolean(state.workoutPaused),
    sideNoticeDone:cleanText(state.sideNoticeDone,40),sideNoticeNext:cleanText(state.sideNoticeNext,40),
    workoutContext:{kind:'special',specialCategory:categoryId,specialVariant:variantId,
      title:selected.category.title,difficulty,startedAt:Number(state.workoutContext?.startedAt)||Date.now(),
      activeElapsedMs:Math.max(0,Number(state.activeElapsedMs??state.workoutContext?.activeElapsedMs)||0),activeSince:null,
      totalSets,items,stretch,exerciseTiming:normalizeExerciseTiming(state.workoutContext?.exerciseTiming)},
    savedAt:cleanText(state.savedAt,40)||new Date().toISOString()
  };
}
function loadSpecialWorkoutResumeState(){
  try{return normalizeSpecialResumeState(JSON.parse(localStorage.getItem(SPECIAL_RESUME_KEY)||'null'))}
  catch(e){return null}
}
function saveSpecialWorkoutResumeState(){
  if(!isSpecialWorkout()||!workoutRunning||!workoutContext)return;
  const state=normalizeSpecialResumeState({
    category:workoutContext.specialCategory,variant:workoutContext.specialVariant,
    currentExercise,workoutCurrentSet,workoutTotalSets,workoutPhase,workoutLeft,workoutFinalStretch,workoutAuto,
    workoutPaused,sideNoticeDone,sideNoticeNext,difficulty:workoutContext.difficulty,
    activeElapsedMs:activeWorkoutElapsedMs(),
    workoutContext:{...workoutContext,exerciseTiming:exerciseTimingSnapshot()},
    savedAt:new Date().toISOString()
  });
  if(state)localStorage.setItem(SPECIAL_RESUME_KEY,JSON.stringify(state));
}
function clearSpecialWorkoutResumeState(){localStorage.removeItem(SPECIAL_RESUME_KEY);}
function activeWorkoutElapsedMs(at=Date.now()){
  if(!workoutContext)return 0;
  const accumulated=Math.max(0,Number(workoutContext.activeElapsedMs)||0);
  const activeSince=Number(workoutContext.activeSince);
  return Number.isFinite(activeSince)&&activeSince>0
    ? accumulated+Math.max(0,at-activeSince)
    : accumulated;
}
function pauseActiveWorkoutTime(at=Date.now()){
  pauseExerciseTiming();
  if(!workoutContext)return 0;
  workoutContext.activeElapsedMs=activeWorkoutElapsedMs(at);
  workoutContext.activeSince=null;
  return workoutContext.activeElapsedMs;
}
function resumeActiveWorkoutTime(at=Date.now()){
  if(!workoutContext||!workoutRunning||workoutPaused||document.visibilityState!=='visible')return;
  if(!(Number(workoutContext.activeSince)>0))workoutContext.activeSince=at;
  syncExerciseTiming();
}
function exerciseTimingSlot(){
  if(!workoutContext||!workoutRunning||!['work','left','right','confirm'].includes(workoutPhase))return null;
  const [exerciseId,dose,hold]=currentWorkoutEntry();
  if(!exerciseId)return null;
  // The runtime's first side ("left") is displayed as the right side.
  const side=workoutPhase==='left'?'right':workoutPhase==='right'?'left':null;
  const special=isSpecialWorkout();
  const programId=special?'special':activeProgramId;
  const day=special?null:currentDay+1;
  const scope=special?`${workoutContext.specialCategory}:${workoutContext.specialVariant}`
    :activeProgramId===PROGRAM_56?`${PROGRAM_56}:day:${day}`:`day:${day}`;
  const position=workoutFinalStretch?'stretch':currentExercise;
  const key=`${EXERCISE_TIME_PREFIX}${scope}:${workoutContext.startedAt}:${workoutCurrentSet}:${position}:${exerciseId}:${side||'both'}`;
  return {key,programId,exerciseId,day,difficulty:workoutContext.difficulty,set:workoutCurrentSet,side,dose,
    ...(hold?{hold}:{}),
    ...(special?{category:workoutContext.specialCategory,variant:workoutContext.specialVariant}:{})};
}
function exerciseTimingSnapshot(){
  const timing=workoutContext?.exerciseTiming;
  if(!timing)return null;
  const elapsedMs=timing.elapsedMs+(timing.since===null?0:Math.max(0,performance.now()-timing.since));
  return {key:timing.key,elapsedMs,since:null};
}
function normalizeExerciseTiming(timing){
  if(typeof timing?.key!=='string'||!Number.isFinite(timing.elapsedMs)||timing.elapsedMs<0)return null;
  return {key:timing.key,elapsedMs:timing.elapsedMs,since:null};
}
function pauseExerciseTiming(){
  if(workoutContext?.exerciseTiming?.since!=null)workoutContext.exerciseTiming=exerciseTimingSnapshot();
}
function syncExerciseTiming(){
  if(!workoutContext)return;
  const slot=exerciseTimingSlot();
  if(!slot){
    workoutContext.exerciseTiming=null;
    return;
  }
  if(!isWorkoutScreenActive()||workoutPaused||workoutExitDialogOpen||document.visibilityState!=='visible')return;
  const timing=workoutContext.exerciseTiming;
  if(timing?.key!==slot.key)workoutContext.exerciseTiming={key:slot.key,elapsedMs:0,since:performance.now()};
  else if(timing.since===null)timing.since=performance.now();
}
function recordExerciseTiming(){
  const slot=exerciseTimingSlot();
  const timing=exerciseTimingSnapshot();
  if(!slot||timing?.key!==slot.key||timing.elapsedMs<=0)return;
  workoutContext.exerciseTiming=null;
  const {key,...fields}=slot;
  try{
    if(localStorage.getItem(key)===null){
      localStorage.setItem(key,JSON.stringify({...fields,date:todayKey(),seconds:Math.round(timing.elapsedMs/10)/100}));
    }
  }catch(e){console.warn('Čas cviku se nepodařilo uložit.',e);}
}
const key=(d,i,programId)=>programKey(`pb40-d${d}-e${i}`,programId);
const done=(d,i,programId)=>localStorage.getItem(key(d,i,programId))==='1';
const setDone=(d,i)=>{localStorage.setItem(key(d,i),'1');};
const favKey=k=>`pb40-fav-${k}`;
const isFav=k=>localStorage.getItem(favKey(k))==='1';
const toggleFav=k=>localStorage.setItem(favKey(k),isFav(k)?'0':'1');
const dateKey=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const logKey=d=>`pb40-log-${d}`;
const todayKey=()=>dateKey(new Date());
function calendarMeta(dayKey){
  try{return JSON.parse(localStorage.getItem(autoLogMetaKey(dayKey))||'null')}
  catch(e){return null}
}
function calendarWorkoutRecordsFromMeta(meta){
  if(!meta||typeof meta!=='object')return [];
  if(Array.isArray(meta.workouts))return meta.workouts.filter(record=>record&&typeof record==='object');
  return [meta];
}
function calendarWorkoutRecords(dayKey){return calendarWorkoutRecordsFromMeta(calendarMeta(dayKey));}
function storeAutoCalendarRecords(dayKey,records){
  const clean=records.filter(record=>record&&typeof record==='object');
  if(!clean.length){
    localStorage.removeItem(autoLogMetaKey(dayKey));
    if(!localStorage.getItem(manualLogMetaKey(dayKey)))localStorage.removeItem(logKey(dayKey));
    return;
  }
  const latest=clean[clean.length-1];
  const elapsedMinutes=clean.reduce((total,record)=>{
    const minutes=Number(record.elapsedMinutes);
    return total+(Number.isFinite(minutes)&&minutes>0?minutes:0);
  },0);
  const meta={...latest,source:'auto',workouts:clean};
  if(elapsedMinutes>0)meta.elapsedMinutes=Math.round(elapsedMinutes);
  else delete meta.elapsedMinutes;
  localStorage.setItem(logKey(dayKey),'1');
  localStorage.setItem(autoLogMetaKey(dayKey),JSON.stringify(meta));
}
function markCalendarDate(dayKey,programDay=currentDay,completion={}){
  localStorage.setItem(logKey(dayKey),'1');
  const elapsedMinutes=Number(completion?.elapsedMinutes);
  const record={source:'auto',day:programDay,markedAt:new Date().toISOString()};
  if(activeProgramId===PROGRAM_56)record.programId=activeProgramId;
  if(Number.isFinite(elapsedMinutes)&&elapsedMinutes>0)record.elapsedMinutes=Math.round(elapsedMinutes);
  if(Number.isInteger(Number(completion?.programDayNumber)))record.programDayNumber=Number(completion.programDayNumber);
  if(typeof completion?.programDayTitle==='string'&&completion.programDayTitle.trim())record.programDayTitle=completion.programDayTitle.trim();
  if(Array.isArray(completion?.exercises)){
    record.exercises=completion.exercises.map(exercise=>({
      id:String(exercise?.id||''),
      name:String(exercise?.name||'')
    })).filter(exercise=>exercise.id&&exercise.name);
  }
  storeAutoCalendarRecords(dayKey,[...calendarWorkoutRecords(dayKey),record]);
}
function markProgramDayComplete(di=currentDay,completion={}){
  const day=data.days[di];
  if(!day?.items?.length||!day.items.every((_,i)=>done(di,i)))return;
  markCalendarDate(todayKey(),di,completion);
}
function hasLog(d){return localStorage.getItem(logKey(d))==='1';}
function loggedDates(){
  const out=[];
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k&&k.startsWith('pb40-log-')&&localStorage.getItem(k)==='1')out.push(k.replace('pb40-log-',''));
  }
  return out.sort();
}
function completedWorkoutElapsedMinutes(){
  let total=0;
  for(let i=0;i<localStorage.length;i++){
    const storageKey=localStorage.key(i);
    if(!storageKey?.startsWith('pb40-log-auto-'))continue;
    calendarWorkoutRecords(storageKey.replace('pb40-log-auto-','')).forEach(record=>{
      if((record.programId||PROGRAM_30)!==activeProgramId)return;
      const elapsedMinutes=Number(record.elapsedMinutes);
      if(Number.isFinite(elapsedMinutes)&&elapsedMinutes>0)total+=elapsedMinutes;
    });
  }
  return Math.round(total);
}
function formatElapsedMinutes(totalMinutes){
  const minutes=Math.max(0,Math.round(Number(totalMinutes)||0));
  if(minutes<60)return `${minutes} min`;
  const hours=Math.floor(minutes/60),remainder=minutes%60;
  return remainder?`${hours} h ${remainder} min`:`${hours} h`;
}
function streak(){
  const set=new Set(loggedDates());
  let n=0,d=new Date();
  if(!set.has(dateKey(d)))d.setDate(d.getDate()-1);
  while(set.has(dateKey(d))){n++;d.setDate(d.getDate()-1);} 
  return n;
}
function monthName(d){return d.toLocaleDateString('cs-CZ',{month:'long',year:'numeric'});}
function planDayTitle(title){return String(title||'').replace(/^Den\s+\d+\s*(?:[•·-]\s*)?/i,'');}
function monthOffsetDate(year,month,offset){return new Date(year,month+offset,1);}
function isFutureMonth(year,month){
  const now=new Date();
  return year>now.getFullYear() || (year===now.getFullYear()&&month>now.getMonth());
}
function calendarTodayState(){return hasLog(todayKey())?'✓':'—';}
const measureKey='pb40-measurements';
function esc(v){
  return String(v??'').replace(/[&<>\"']/g,ch=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',"'":'&#39;'
  }[ch]));
}
function cleanText(v,max=240){return String(v??'').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,max);}
function cleanDate(v){
  const s=String(v??'').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:todayKey();
}
function cleanNumberText(v){
  const s=String(v??'').replace(',','.').trim();
  if(s==='')return '';
  const n=Number(s);
  return Number.isFinite(n)?String(Math.round(n*10)/10):'';
}
function normalizeMeasurement(m){
  if(!m||typeof m!=='object')return null;
  return {
    date:cleanDate(m.date),
    weight:cleanNumberText(m.weight),
    waist:cleanNumberText(m.waist),
    hips:cleanNumberText(m.hips),
    thigh:cleanNumberText(m.thigh),
    note:cleanText(m.note,240)
  };
}
function normalizeMeasurements(arr){
  if(!Array.isArray(arr))return [];
  return arr.map(normalizeMeasurement).filter(Boolean).slice(-120).sort((a,b)=>a.date.localeCompare(b.date));
}
function measurements(){
  try{return normalizeMeasurements(JSON.parse(localStorage.getItem(measureKey)||'[]'))}
  catch(e){return []}
}
function saveMeasurements(arr){localStorage.setItem(measureKey,JSON.stringify(normalizeMeasurements(arr)));}
function fmtNum(v){return (v===undefined||v===null||v==='')?'—':String(v).replace('.',',')}
function safeFmtNum(v){return esc(fmtNum(v));}
function latestMeasurement(){const arr=measurements();return arr.length?arr[arr.length-1]:null}
function firstMeasurement(){const arr=measurements();return arr.length?arr[0]:null}
function deltaText(a,b,unit='cm'){if(!a||!b)return '—';const d=(Number(b)-Number(a));if(!Number.isFinite(d))return '—';return (d>0?'+':'')+d.toFixed(1).replace('.',',')+' '+unit;}

function num(v){const n=Number(String(v??'').replace(',','.'));return Number.isFinite(n)?n:null;}
function trendClass(start,end,lowerBetter=true){const a=num(start),b=num(end);if(a===null||b===null||a===b)return 'trendNeutral';const good=lowerBetter?b<a:b>a;return good?'trendGood':'trendBad';}
function sparkChart(arr,field,label,unit=''){
  const pts=arr.map(m=>({date:m.date,value:num(m[field])})).filter(x=>x.value!==null);
  if(pts.length<2)return `<div class="chartBox"><div class="chartTitle"><span>${label}</span><span>aspoň 2 záznamy</span></div><p class="muted">Graf se zobrazí, jakmile uložíš minimálně dvě měření.</p></div>`;
  const w=320,h=150,pad=28;
  const vals=pts.map(p=>p.value),min=Math.min(...vals),max=Math.max(...vals),range=(max-min)||1;
  const xy=pts.map((p,i)=>{
    const x=pad+(i/(pts.length-1))*(w-pad*2);
    const y=pad+(1-(p.value-min)/range)*(h-pad*2);
    return {...p,x,y};
  });
  const path=xy.map((p,i)=>`${i?'L':'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  const first=pts[0].value,last=pts[pts.length-1].value,d=last-first;
  const delta=(d>0?'+':'')+d.toFixed(1).replace('.',',')+(unit?' '+unit:'');
  const cls=trendClass(first,last,true);
  return `<div class="chartBox"><div class="chartTitle"><span>${label}</span><span class="${cls}">${delta}</span></div>
    <svg class="chartSvg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Graf ${label}">
      <line class="chartGrid" x1="${pad}" y1="${pad}" x2="${w-pad}" y2="${pad}"></line>
      <line class="chartGrid" x1="${pad}" y1="${h-pad}" x2="${w-pad}" y2="${h-pad}"></line>
      <text class="chartLabel" x="4" y="${pad+4}">${fmtNum(max.toFixed(1))}</text>
      <text class="chartLabel" x="4" y="${h-pad+4}">${fmtNum(min.toFixed(1))}</text>
      <path class="chartLine" d="${path}"></path>
      ${xy.map(p=>`<circle class="chartPoint" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"><title>${p.date}: ${fmtNum(p.value)} ${unit}</title></circle>`).join('')}
    </svg>
    <p class="muted">${pts[0].date} → ${pts[pts.length-1].date}</p>
  </div>`;
}

const noteKey='pb40-workout-notes';
function normalizeWorkoutNote(n){
  if(!n||typeof n!=='object')return null;
  const moods=new Set(['good','tough','pain','']);
  const mood=cleanText(n.mood,20);
  return {
    date:cleanDate(n.date),
    day:Number.isFinite(Number(n.day))?Number(n.day):0,
    title:cleanText(n.title,120),
    mood:moods.has(mood)?mood:'',
    text:cleanText(n.text,500)
  };
}
function normalizeWorkoutNotes(arr){
  if(!Array.isArray(arr))return [];
  return arr.map(normalizeWorkoutNote).filter(Boolean).slice(-60);
}
function workoutNotes(){try{return normalizeWorkoutNotes(JSON.parse(localStorage.getItem(programKey(noteKey))||'[]'))}catch(e){return []}}
function saveWorkoutNotes(arr){localStorage.setItem(programKey(noteKey),JSON.stringify(normalizeWorkoutNotes(arr)));}
function latestNote(){const arr=workoutNotes();return arr.length?arr[arr.length-1]:null}
function formatDisplayDate(date){
  const m=String(date||'').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if(!m)return esc(date||'');
  return `${Number(m[3])}. ${Number(m[2])}. ${m[1]}`;
}
function moodLabel(mood){
  return mood==='good'?'Dobře':mood==='tough'?'Náročnější':mood==='pain'?'Příliš náročné':'Bez hodnocení';
}
function workoutNotesHistory(){
  const arr=workoutNotes().filter(n=>n.text||n.mood).slice(-5).reverse();
  if(!arr.length)return '<section class="card workoutNotesHistory"><h2>Poslední poznámky</h2><p class="muted compactEmpty">Zatím tu nejsou žádné poznámky po tréninku.</p></section>';
  return `<section class="card workoutNotesHistory"><h2>Poslední poznámky</h2><div class="workoutNoteList">${arr.map(n=>`<article><b class="workoutNoteDate">${formatDisplayDate(n.date)}</b><div class="workoutNoteMeta"><span class="workoutNoteDay">Den ${Number(n.day)+1}</span><span class="workoutNoteMood">${esc(moodLabel(n.mood))}</span></div>${n.text?`<p>${esc(n.text)}</p>`:''}</article>`).join('')}</div></section>`;
}
function saveWorkoutNote(){
  const mood=document.querySelector('.moodRow button.selected')?.dataset.mood||'';
  const text=document.getElementById('finish-note')?.value?.trim()||'';
  if(pendingSpecialCompletion){
    const history=specialWorkoutHistory();
    const index=history.findIndex(record=>record.id===pendingSpecialCompletion.id);
    const record={...pendingSpecialCompletion,mood,text};
    if(index>=0)history[index]=record;
    else history.push(record);
    saveSpecialWorkoutHistory(history);
    pendingSpecialCompletion=null;
    return home();
  }
  const arr=workoutNotes();
  arr.push({date:todayKey(),day:currentDay,title:data.days[currentDay].title,mood,text});
  saveWorkoutNotes(arr.slice(-60));
  const offerNewCycle=programCompletedByCurrentWorkout&&isProgramComplete();
  programCompletedByCurrentWorkout=false;
  if(offerNewCycle)return showProgramCompletion();
  home();
}
function czechCountLabel(value,one,few,many){
  const n=Math.abs(Number(value));
  if(n===1)return one;
  if(n>=2&&n<=4)return few;
  return many;
}
function coachHint(){
  const n=latestNote();
  if(n&&n.mood==='pain')return 'Minule to bylo příliš náročné. Zkus dnes lehčí úroveň, menší rozsah nebo pomalejší tempo.';
  if(n&&n.mood==='tough')return 'Včera to bylo těžší. Dnes zmenši rozsah, ale nevynechávej úplně.';
  if(n&&n.mood==='good')return 'Minule ses cítila dobře. Drž techniku a klidně přidej o trochu větší soustředění.';
  if(streak()>=3)return 'Máš pěknou sérii. Teď hlavně nepřepálit tempo.';
  return 'Dnes stačí odcvičit poctivě. Nemusí to být dokonalé.';
}

function weeklyHint(arr){
  if(arr.length<2)return 'Ulož první dvě měření a aplikace začne ukazovat trend.';
  const f=arr[0],l=arr[arr.length-1];
  const w1=num(f.weight),w2=num(l.weight),p1=num(f.waist),p2=num(l.waist);
  if(p1!==null&&p2!==null&&p2<p1)return 'Pas jde dolů. To je u zpevnění často lepší ukazatel než samotná váha.';
  if(w1!==null&&w2!==null&&Math.abs(w2-w1)<=0.5)return 'Váha je stabilní. Sleduj hlavně pas, fotky a pocit v oblečení.';
  return 'Trend sleduj týdně, ne denně. Jedno měření samo o sobě nic nerozhoduje.';
}


function setNav(a){
  if(!workoutRunning)setWorkoutNavigationLocked(false);
  if(a!=='train')setWorkoutHeaderPosition(false);
  ['home','days','calendar','library','stats','progress'].forEach(n=>{
    const el=$(`nav-${n}`); if(el) el.classList.toggle('active',n===a);
  });
}
function pct(di,source=data,programId=activeProgramId){
  const items=source.days[di].items;
  if(!items.length)return restDone(di,programId)?100:0;
  let n=0;items.forEach((_,i)=>{if(done(di,i,programId))n++});
  return Math.round(n/items.length*100);
}
function countDone(di){let n=0;data.days[di].items.forEach((_,i)=>{if(done(di,i))n++});return n}
function planDisplayProgress(di){
  const items=data.days?.[di]?.items||[];
  const itemCount=items.length;
  const stored=countDone(di);
  if(!itemCount)return {done:restDone(di)?0:stored,total:itemCount,percent:restDone(di)?100:0};
  const resume=resumeForDay(di);
  const totalSets=resume
    ? Math.max(1,Number(resume.workoutTotalSets)||Number(resume.workoutContext?.totalSets)||1)
    : difficultySets();
  const workoutItemCount=resume?Math.max(1,Number(resume.workoutContext?.items?.length)||itemCount):itemCount;
  const total=workoutItemCount*totalSets;
  if(!resume){
    const doneCount=stored===itemCount?total:stored;
    return {done:doneCount,total,percent:Math.round(doneCount/total*100)};
  }
  const currentSet=Math.max(1,Math.min(totalSets,Number(resume.workoutCurrentSet)||1));
  const currentItem=Math.max(0,Math.min(workoutItemCount-1,Number(resume.currentExercise)||0));
  const doneCount=resume.workoutFinalStretch?total:(currentSet-1)*workoutItemCount+currentItem;
  return {done:doneCount,total,percent:Math.round(doneCount/total*100)};
}
function restDone(di,programId){return localStorage.getItem(restKey(di,programId))==='1';}
function setRestDone(di){localStorage.setItem(restKey(di),'1');}
function hasLaterProgramProgress(di,source,programId){
  return source.days.some((day,index)=>index>di&&(day.items.length?day.items.some((_,i)=>done(index,i,programId)):restDone(index,programId)));
}
function isProgramDayComplete(di,source=data,programId=activeProgramId){
  const day=source.days[di];
  if(!day)return false;
  if(!day.items.length)return restDone(di,programId)||hasLaterProgramProgress(di,source,programId);
  return pct(di,source,programId)===100;
}
function resetDayProgress(di){
  (data.days[di]?.items||[]).forEach((_,i)=>localStorage.removeItem(key(di,i)));
  localStorage.removeItem(restKey(di));
  const resume=loadWorkoutResumeState();
  if(resume&&Number(resume.dayIndex)===di)clearWorkoutResumeState();
}
function clearWorkoutDayProgress(di){
  (data.days[di]?.items||[]).forEach((_,i)=>localStorage.removeItem(key(di,i)));
}
function completeWorkoutDayProgress(di=currentDay,completion={}){
  (data.days[di]?.items||[]).forEach((_,i)=>setDone(di,i));
  markProgramDayComplete(di,completion);
  clearWorkoutResumeState();
}
function statsData(source=data,programId=activeProgramId){
  let total=0,complete=0,daysComplete=0;
  source.days.forEach((d,di)=>{
    if(d.items.length&&pct(di,source,programId)===100)daysComplete++;
    d.items.forEach((_,i)=>{total++;if(done(di,i,programId))complete++});
  });
  return{total,complete,daysComplete,percent:total?Math.round(complete/total*100):0};
}
function isProgramComplete(source=data,programId=activeProgramId){
  return source.days.length>0&&source.days.every((_,di)=>isProgramDayComplete(di,source,programId));
}
function resetProgramCycleProgress(){
  const progressKeys=[];
  const prefix=programKey('');
  for(let i=0;i<localStorage.length;i++){
    const storageKey=localStorage.key(i);
    if(!storageKey?.startsWith(prefix))continue;
    const unscopedKey=storageKey.slice(prefix.length);
    if(/^pb40-(?:d\d+-e\d+|rest-d\d+)$/.test(unscopedKey)||unscopedKey===WORKOUT_RESUME_KEY)progressKeys.push(storageKey);
  }
  progressKeys.forEach(storageKey=>localStorage.removeItem(storageKey));
  currentDay=0;
  currentExercise=0;
  workoutCurrentSet=1;
  workoutContext=null;
}
function startNewProgramCycle(){
  programCompletedByCurrentWorkout=false;
  resetProgramCycleProgress();
  closeProgramCycleDialog();
  day(0);
}
function showProgramCompletion(){
  setWorkoutHeaderPosition(false);
  lastMode='home';
  setNav('home');
  const summary=statsData();
  const programDays=data.days.length;
  const completedWorkouts=summary.daysComplete;
  app.innerHTML=`<section class="programCompletionExperience" aria-labelledby="programCompletionTitle">
    <div class="programCompletionProgress" role="progressbar" aria-label="Dokončený program" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i></i></div>
    <div class="programCompletionHero">
      <img src="Pilates%20Assets/04_Home/Program_Completion/program_completion_hero.png" alt="Modelka Moovka po dokončení programu">
      <div class="programCompletionHeroCopy">
        <div class="programCompletionStats" aria-label="Souhrn dokončeného programu">
          <div><b>${programDays}</b><strong>DNÍ</strong></div>
          <i aria-hidden="true"></i>
          <div><b>${completedWorkouts}</b><strong>TRÉNINKŮ</strong></div>
        </div>
        <h1 id="programCompletionTitle">Máš to<span>.</span></h1>
      </div>
    </div>
    <div class="programCompletionContent">
      <div class="programCompletionContinue">
        <h2>Chceš začít znovu?</h2>
        <p>Začni nový cyklus od 1. dne.<br>Tvoje dokončené tréninky zůstávají v kalendáři.</p>
      </div>
      <button class="primary programCompletionPrimary" data-action="new-program-cycle">Začít nový cyklus</button>
      <button class="programCompletionDismiss" data-action="dismiss-program-completion">Teď ne</button>
    </div>
  </section>`;
  scrollTop();
}
function nextDayIndex(){
  let n=data.days.findIndex((_,i)=>!isProgramDayComplete(i));
  return n<0?Math.max(0,data.days.length-1):n;
}
function programWeekHint(dayIndex){
  return PROGRAM_WEEK_HINTS.find(phase=>dayIndex>=phase.from&&dayIndex<=phase.to)?.text||'';
}
function restSeconds(k,dose){
  const ex=data.exercises[k];
  if((ex.icon||'')==='🧘') return 8;
  if((dose||'').includes('/')) return 10;
  if((dose||'').includes('s')) return 15;
  return 15;
}
function isTimedDose(dose){
  return /\d+\s*s/.test(String(dose||''));
}
function workSeconds(dose){
  const txt=String(dose||'');
  const m=txt.match(/(\d+)\s*s/);
  if(m)return Number(m[1]);
  return 0;
}
function doseLabel(dose){
  const txt=String(dose||'');
  if(isTimedDose(txt))return txt;
  return `${workoutTotalSets} kola × ${txt}`;
}
function setPill(dose){
  if(isTimedDose(dose))return '';
  return `<div class="setPill roundPill">Kolo ${workoutCurrentSet} z ${workoutTotalSets}</div>`;
}
let audioCtx=null,audioMasterGain=null,audioUnlockPromise=null;
const AUDIO_MASTER_GAIN=.18;
function ensureAudio(){
  try{
    const C=window.AudioContext||window.webkitAudioContext; if(!C)return null;
    if(audioCtx?.state==='closed'){
      audioCtx=null;
      audioMasterGain=null;
    }
    if(!audioCtx){
      audioCtx=new C();
      audioMasterGain=audioCtx.createGain();
      audioMasterGain.gain.value=AUDIO_MASTER_GAIN;
      audioMasterGain.connect(audioCtx.destination);
    }
    return audioCtx;
  }catch(e){return null;}
}
async function unlockAudio(){
  const ctx=ensureAudio();
  if(!ctx)return null;
  try{
    if(ctx.state!=='running'){
      if(!audioUnlockPromise){
        audioUnlockPromise=ctx.resume().catch(()=>{}).finally(()=>{audioUnlockPromise=null;});
      }
      await audioUnlockPromise;
    }
    return ctx;
  }catch(e){return null;}
}
function playBeep(ctx,freq,dur,delay){
  try{
    if(!ctx||ctx.state!=='running'||!audioMasterGain)return;
    const o=ctx.createOscillator(), g=ctx.createGain();
    const start=ctx.currentTime+(delay/1000);
    const end=start+(dur/1000);
    o.frequency.value=freq;o.type='sine';o.connect(g);g.connect(audioMasterGain);
    g.gain.setValueAtTime(.0001,start);
    g.gain.exponentialRampToValueAtTime(1,start+.012);
    g.gain.setValueAtTime(1,Math.max(start+.012,end-.035));
    g.gain.exponentialRampToValueAtTime(.0001,end);
    o.start(start);
    o.stop(end+.02);
    if(!delay&&navigator.vibrate)navigator.vibrate(dur>140?70:35);
  }catch(e){}
}
function beep(freq=700,dur=140,delay=0){
  const ctx=ensureAudio();
  if(!ctx)return;
  if(ctx.state==='running'){
    playBeep(ctx,freq,dur,delay);
    return;
  }
  void unlockAudio().then(activeCtx=>playBeep(activeCtx,freq,dur,delay));
}
function cue(kind){
  if(kind==='go'){beep(720,140);beep(900,140,200);return;}
  if(kind==='done'){beep(600,150);beep(800,150,210);return;}
  if(kind==='switch'){beep(680,140);beep(680,140,200);return;}
  if(kind==='complete'){beep(620,140);beep(780,140,190);beep(940,160,380);return;}
  beep(700,140);
}
// v50: vypnuté staré ruční přesměrování obrázků.
// Dříve prvních 6 cviků používalo *_main.jpg a karta se proto lišila od data.js.
const day1RealImages={};

const masterCards={
};
const exerciseDetailExhale=Object.freeze({
  hip:'při zvednutí / zatlačení',
  deadbug:'při záběru břicha',
  toetap:'při záběru břicha'
});
const gluteBridgeMarchFlow=Object.freeze(['start','mid','hero','mid','start']);
const sharedMuscleCards=Object.freeze({
  back:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/back_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Záda',label:'Záda'}),
  backArms:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/back_arms_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Záda a paže',label:'Záda • paže'}),
  chestBack:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/chest_back_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Prsa a záda',label:'Prsa • záda'}),
  chestShouldersArms:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/chest_shoulders_arms_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Prsa, ramena a paže',label:'Prsa • ramena • paže'}),
  core:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/core_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Břicho',label:'Břicho'}),
  coreBack:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/core_back_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Břicho a záda',label:'Břicho • záda'}),
  coreObliques:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/core_obliques_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Břicho a šikmé břišní svaly',label:'Břicho • šikmé'}),
  tabletopCore:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/core_primary_obliques_secondary_muscles_v01.png',alt:'Přímé a šikmé břišní svaly',label:'Břicho • šikmé'}),
  straightLegRaise:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/muscle_straight_leg_raise.png',alt:'Kvadriceps, ohybače kyčle a stabilizace středu těla',label:'Stehno • kyčel • břicho'}),
  coreShoulders:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/core_primary_shoulders_secondary_muscles_v01.png?v=59216musclemappingfinal',alt:'Břicho a ramena',label:'Břicho • ramena'}),
  glutes:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/glutes_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Zadek',label:'Zadek'}),
  glutesCore:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/glutes_primary_core_secondary_muscles_v01.png?v=59216musclemappingfinal',alt:'Zadek a břicho',label:'Zadek • břicho'}),
  glutesThighs:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/glutes_thighs_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Zadek a stehna',label:'Zadek • stehna'}),
  shouldersArms:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/shoulders_arms_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Ramena a paže',label:'Ramena • paže'}),
  thighs:Object.freeze({src:'Pilates%20Assets/02_Exercise_Cards/_Muscle_Cards/thighs_primary_muscles_v01.png?v=59216musclemappingfinal',alt:'Stehna',label:'Stehna'}),
});
const referenceExerciseAssets={
  hip:{
    start:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge/glute_bridge_start.png?v=59170todayauditfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge/glute_bridge_hero.png?v=59170todayauditfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge/glute_bridge_start.png?v=59170todayauditfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge/glute_bridge_guide_card_v3.png?v=59170todayauditfix',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge/glute_bridge_step_by_step_v2.png?v=59170todayauditfix',
    guide:{
      breath:['Výdech při zvedání.','Nádech při návratu.'],
      focus:['Aktivuj hýždě a střed těla.','Neprohýbej bedra.'],
      reps:['12 opakování','2–3 série']
    },
    steps:[
      {title:'START',caption:'Výchozí',text:'Lehni si na záda, pokrč kolena a chodidla polož na šířku boků.',photo:'start'},
      {title:'HLAVNÍ POHYB',caption:'Zvedni',text:'S výdechem zvedni pánev. Aktivuj hýždě a drž střed těla pevný.',photo:'hero'},
      {title:'NÁVRAT',caption:'Pomalu zpět',text:'Pomalu a kontrolovaně polož pánev zpět do výchozí polohy.',photo:'start'}
    ],
    breath:{exhale:exerciseDetailExhale.hip}
  },
  rdl:{
    start:'Pilates%20Assets/02_Exercise_Cards/Romanian%20Deadlift/romanian_deadlift_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Romanian%20Deadlift/romanian_deadlift_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Romanian%20Deadlift/romanian_deadlift_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Romanian%20Deadlift/romanian_deadlift_guide_card_v01.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Romanian%20Deadlift/romanian_deadlift_step_by_step_v01.png?v=59206sourcebatch',
    miniSteps:[
      {n:1,title:'START',caption:'Činky drž u stehen.',photo:'start'},
      {n:2,title:'PŘEDKLON V KYČLÍCH',caption:'Pánev dozadu.',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět do stoje.',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Postav se na šířku boků. Činky drž u stehen, ramena stáhni dolů a páteř drž dlouhou.',photo:'start'},
      {title:'PŘEDKLON V KYČLÍCH',text:'Posuň pánev dozadu. Holeně zůstávají téměř svislé, záda neutrální a krk v prodloužení páteře.',photo:'hero'},
      {title:'NÁVRAT',text:'Zatlač chodidla do podložky, aktivuj hýždě a vrať se zpět do stoje bez zaklánění.',photo:'start'}
    ]
  },
  hydrant:{
    start:'Pilates%20Assets/02_Exercise_Cards/Fire%20Hydrant/fire_hydrant_start.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Fire%20Hydrant/fire_hydrant_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Fire%20Hydrant/fire_hydrant_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Fire%20Hydrant/fire_hydrant_guide_card_v01.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Fire%20Hydrant/fire_hydrant_step_by_step_v01.png?v=59198sourcebatch9',
    miniSteps:[
      {n:1,title:'START',caption:'Na všech čtyřech',photo:'start'},
      {n:2,title:'HLAVNÍ POHYB',caption:'Zvedni koleno',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Začni na všech čtyřech. Dlaně jsou pod rameny, kolena pod kyčlemi a páteř je neutrální.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem zvedni pokrčené koleno do strany. Pánev zůstává stabilní a pohyb vychází z kyčle.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem vrať koleno zpět pod kyčel. Neprohýbej bedra a neotáčej trup.',photo:'start'}
    ]
  },
  donkey:{
    start:'Pilates%20Assets/02_Exercise_Cards/Donkey%20Kick/donkey_kick_start.png?v=59193visual5',
    hero:'Pilates%20Assets/02_Exercise_Cards/Donkey%20Kick/donkey_kick_hero.png?v=59193visual5',
    end:'Pilates%20Assets/02_Exercise_Cards/Donkey%20Kick/donkey_kick_start.png?v=59193visual5',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Donkey%20Kick/donkey_kick_guide_card_v01.png?v=59193visual5',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Donkey%20Kick/donkey_kick_step_by_step_v01.png?v=59193visual5',
    subtitle:'Hýždě • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Na všech čtyřech',photo:'start'},
      {n:2,title:'ZANOŽENÍ',caption:'Pokrčená noha vzhůru',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Koleno pod kyčel',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Začni na všech čtyřech. Dlaně dej pod ramena, kolena pod kyčle a záda drž neutrálně.',photo:'start'},
      {title:'ZANOŽENÍ',text:'S výdechem zvedni jednu pokrčenou nohu dozadu a nahoru. Koleno drž přibližně v úhlu 90° a pánev vodorovně.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem vrať koleno kontrolovaně pod kyčel. Opakuj podle programu a potom vystřídej strany.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Hýždě / pánev',knees:'Na všech čtyřech'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí nohy',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci v hýždích, aktivní střed těla a stabilní pánev bez tlaku v bedrech.',
      watch:['Pánev drž stabilní a vodorovnou.','Břicho nech aktivní a ramena daleko od uší.','Pohyb veď z kyčle bez švihu.'],
      mistakes:['Prohýbání beder.','Vytáčení pánve.','Zvedání nohy příliš vysoko.','Švihání nohou místo kontrolovaného pohybu.']
    }
  },
  kneeling_hip_extension:{
    start:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Hip%20Extension/kneeling_hip_extension_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Hip%20Extension/kneeling_hip_extension_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Hip%20Extension/kneeling_hip_extension_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Hip%20Extension/kneeling_hip_extension_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Hip%20Extension/kneeling_hip_extension_step_by_step_v01.png',
    subtitle:'Hýždě • extenze kyčlí',
    miniSteps:[
      {n:1,title:'START',caption:'Sed na patách',photo:'start'},
      {n:2,title:'VYSOKÝ KLEK',caption:'Pánev vpřed a vzhůru',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně na paty',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Sedni si na paty, trup drž vzpřímeně a ruce polož na stehna. Zpevni střed těla.',photo:'start'},
      {title:'VYSOKÝ KLEK',text:'S výdechem aktivuj hýždě a veď pánev dopředu a vzhůru. Pohyb dokonči s pánví přibližně nad koleny.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať pánev pomalu na paty. Žebra drž dole, bedra neutrální a pohyb veď bez švihu.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hýždě / kyčle',knees:'Klek na podložce'},
    breath:{inhale:'Při návratu na paty',exhale:'Při zdvihu do vysokého kleku',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci v hýždích při plynulé extenzi kyčlí a stabilním středu těla.',
      watch:['Pohyb veď z kyčlí a pánev vynášej dopředu a vzhůru.','Žebra drž dole, core aktivní a bedra neutrální.','Nevytahuj hrudník, nezakláněj se a nepoužívej švih.'],
      mistakes:['Prohýbání beder.','Vytahování žeber.','Zaklánění trupu.','Švih místo práce hýždí.']
    }
  },
  frog:{
    start:'Pilates%20Assets/02_Exercise_Cards/Frog%20Pumps/frog_pumps_start.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Frog%20Pumps/frog_pumps_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Frog%20Pumps/frog_pumps_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Frog%20Pumps/frog_pumps_guide_card_v01.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Frog%20Pumps/frog_pumps_step_by_step_v01.png?v=59198sourcebatch9',
    subtitle:'Hýždě • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Pánev dole',photo:'start'},
      {n:2,title:'ZVEDNUTÍ',caption:'Nízký zdvih pánve',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, spoj plosky chodidel a nech kolena otevřená do stran.',photo:'start'},
      {title:'ZVEDNUTÍ PÁNVE',text:'Zpevni střed těla a s výdechem zvedni pánev pouze nízko a kontrolovaně. Žebra nech stažená.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať pánev pomalu a kontrolovaně na podložku. Chodidla nech spojená a kolena otevřená.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hýždě / pánev',knees:'Kolena otevřená'},
    breath:{inhale:'Při návratu dolů',exhale:'Při zvednutí pánve',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci v hýždích a stabilní pánev při krátkém kontrolovaném zdvihu.',
      watch:['Plosky chodidel nech po celý pohyb spojené.','Kolena zůstávají otevřená do stran.','Břicho drž aktivní a žebra nevytlačuj vzhůru.'],
      mistakes:['Příliš vysoký zdvih pánve.','Prohýbání beder.','Zavírání kolen nebo rozdělení chodidel.','Odraz a švih místo práce hýždí.']
    }
  },
  clam:{
    start:'Pilates%20Assets/02_Exercise_Cards/Clamshell/clamshell_start.png?v=59184sidebundle',
    hero:'Pilates%20Assets/02_Exercise_Cards/Clamshell/clamshell_hero.png?v=59184sidebundle',
    end:'Pilates%20Assets/02_Exercise_Cards/Clamshell/clamshell_start.png?v=59184sidebundle',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Clamshell/clamshell_guide_card_v01.png?v=59184sidebundle',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Clamshell/clamshell_step_by_step_v01.png?v=59184sidebundle',
    miniSteps:[
      {n:1,title:'START',caption:'Leh na boku',photo:'start'},
      {n:2,title:'HLAVNÍ POHYB',caption:'Otevři koleno',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Lehni si na bok. Pokrč kolena přibližně do 90°. Chodidla zůstávají u sebe.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem otevři horní koleno. Pohyb vychází z kyčle a pánev zůstává stabilní.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem vrať koleno zpět. Chodidla zůstávají u sebe a trup se neotáčí dozadu.',photo:'start'}
    ]
  },
  sideleg:{
    start:'Pilates%20Assets/02_Exercise_Cards/Side%20Leg%20Lift/side_leg_start.png?v=59184sidebundle',
    hero:'Pilates%20Assets/02_Exercise_Cards/Side%20Leg%20Lift/side_leg_lift_hero.png?v=59184sidebundle',
    end:'Pilates%20Assets/02_Exercise_Cards/Side%20Leg%20Lift/side_leg_start.png?v=59184sidebundle',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Side%20Leg%20Lift/side_leg_lift_guide_card_v01.png?v=59184sidebundle',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Side%20Leg%20Lift/side_leg_lift_step_by_step_v01.png?v=59184sidebundle',
    miniSteps:[
      {n:1,title:'START',caption:'Leh na boku',photo:'start'},
      {n:2,title:'HLAVNÍ POHYB',caption:'Zvedni nohu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Lehni si na bok. Spodní nohu nech lehce pokrčenou nebo nataženou podle varianty. Horní noha je natažená.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem zvedni horní nohu přibližně do 35–45°. Pánev zůstává stabilní.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem pomalu spusť nohu zpět. Pohyb prováděj kontrolovaně a bez švihu.',photo:'start'}
    ]
  },
  sideplank:{
    start:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank/side_plank_start.png?v=59200rollupsideplank',
    hero:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank/side_plank_hero.png?v=59200rollupsideplank',
    end:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank/side_plank_start.png?v=59200rollupsideplank',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank/side_plank_guide_card_v01.png?v=59200rollupsideplank',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank/side_plank_step_by_step_v01.png?v=59200rollupsideplank',
    subtitle:'Střed těla • pas • ramena',
    miniSteps:[
      {n:1,title:'START',caption:'Pánev na podložce',photo:'start'},
      {n:2,title:'BOČNÍ PRKNO',caption:'Zvedni pánev',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na bok. Spodní loket dej přímo pod rameno, předloktí opři o podložku a nohy natáhni. Pánev zůstává dole.',photo:'start'},
      {title:'BOČNÍ PRKNO',text:'S výdechem zpevni břicho a zvedni pánev z podložky. Tělo drž v dlouhé linii a spodní rameno aktivní.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem spusť pánev pomalu zpět na podložku. Zachovej oporu předloktí a pohyb dokonči bez propadnutí v rameni.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / pas',knees:'Nohy natažené'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při zvednutí pánve',tempo:'Plynule a kontrolovaně'},
    recommendations:{
      feel:'Práci středu těla, boční strany trupu a stabilní oporu spodního ramene.',
      watch:['Loket drž přímo pod ramenem.','Rameno nech daleko od ucha a aktivně se odtlačuj od podložky.','Pánev drž stabilní a tělo v dlouhé linii.'],
      mistakes:['Propadnutí ve spodním rameni.','Klesající pánev.','Prohnutí v bedrech.','Rychlý nebo nekontrolovaný návrat.']
    }
  },
  kneeling_side_plank_leg_lift:{
    start:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Side%20Plank%20%2B%20Leg%20Lift/kneeling_side_plank_leg_lift_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Side%20Plank%20%2B%20Leg%20Lift/kneeling_side_plank_leg_lift_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Side%20Plank%20%2B%20Leg%20Lift/kneeling_side_plank_leg_lift_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Side%20Plank%20%2B%20Leg%20Lift/kneeling_side_plank_leg_lift_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Kneeling%20Side%20Plank%20%2B%20Leg%20Lift/kneeling_side_plank_leg_lift_step_by_step_v01.png',
    subtitle:'Střed těla • rameno • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Boční opora',photo:'start'},
      {n:2,title:'ZDVIH',caption:'Noha do výšky kyčle',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'start'}
    ],
    steps:[
      {title:'BOČNÍ OPORA',text:'Nastav dlaň pod rameno a opři se o spodní koleno. Druhou nohu natáhni šikmo dolů, chodidlo polož na podložku a volnou ruku dej na bok.',photo:'start'},
      {title:'ZDVIH NOHY',text:'S výdechem zpevni břicho a zvedni nataženou nohu přibližně do výšky kyčle. Trup a pánev drž bez rotace.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem spusť nohu pomalu zpět na podložku. Opěrné rameno drž pevné a pohyb veď bez švihu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / rameno',knees:'Opora o spodní koleno'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při zvednutí nohy',tempo:'Pomalu a bez švihu'},
    recommendations:{
      feel:'Aktivní střed těla, bok a pevné opěrné rameno při stabilní pánvi.',
      watch:['Dlaň drž pod ramenem a v opěrném rameni se nepropadej.','Pánev a trup drž bez rotace.','Nohu zvedej nejvýše do výšky kyčle a bez švihu.'],
      mistakes:['Propadnutí v opěrném rameni.','Rotace pánve nebo trupu.','Zvednutí nohy nad výšku kyčle.','Švihání nohou.']
    }
  },
  side_plank_knee_drive:{
    start:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Knee%20Drive/side_plank_knee_drive_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Knee%20Drive/side_plank_knee_drive_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Knee%20Drive/side_plank_knee_drive_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Knee%20Drive/side_plank_knee_drive_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Knee%20Drive/side_plank_knee_drive_step_by_step_v01.png',
    subtitle:'Břicho • pas • stabilita ramene',
    miniSteps:[
      {n:1,title:'START',caption:'Pevné boční prkno',photo:'start'},
      {n:2,title:'PŘITAŽENÍ',caption:'Koleno směrem k trupu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Nohu znovu natáhni',photo:'start'}
    ],
    steps:[
      {title:'BOČNÍ PRKNO',text:'Opři se o předloktí, loket nastav pod rameno a nohy natáhni. Zvedni boky a volnou ruku polož na bok.',photo:'start'},
      {title:'PŘITAŽENÍ KOLENA',text:'S výdechem přitáhni horní koleno směrem k trupu. Hrudník, pánev a opěrné rameno drž stabilní.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem natáhni nohu zpět do výchozí polohy. Boky drž nahoře a pohyb dokonči bez švihu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Břicho / pas',knees:'Boční opora'},
    breath:{inhale:'Při natažení nohy zpět',exhale:'Při přitažení kolena',tempo:'Plynule a bez švihu'},
    recommendations:{
      feel:'Práci břicha a pasu při stabilní pánvi a aktivním opěrném rameni.',
      watch:['Loket drž přímo pod ramenem.','Boky nech zvednuté a pánev bez rotace.','Koleno přitahuj kontrolovaně bez švihu.'],
      mistakes:['Propadnutí v opěrném rameni.','Klesající boky.','Rotace pánve nebo hrudníku.','Švihové přitažení kolena.']
    }
  },
  sideplank_reach:{
    start:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Reach/side_plank_reach_start.png?v=59208sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Reach/side_plank_reach_hero.png?v=59208sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Reach/side_plank_reach_end.png?v=59208sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Reach/side_plank_reach_guide_card_v01.png?v=59208sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Side%20Plank%20Reach/side_plank_reach_step_by_step_v01.png?v=59208sourcebatch',
    subtitle:'Střed těla • pas • stabilita ramene',
    miniSteps:[
      {n:1,title:'START',caption:'Stabilní boční prkno',photo:'start'},
      {n:2,title:'PROVLEČENÍ PAŽE POD TRUPEM',caption:'Kontrolovaná rotace',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Otevři hrudník',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Nastav boční prkno na předloktí. Loket dej přímo pod rameno, nohy natáhni a pánev drž vysoko. Horní paže je podél těla.',photo:'start'},
      {title:'PROVLEČENÍ PAŽE POD TRUPEM',text:'S výdechem veď horní paži pod trup a současně kontrolovaně rotuj hrudník k podložce. Opěrné rameno zůstává aktivní.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem otevři hrudník a vrať horní paži vzhůru podle koncové polohy. Pánev drž stabilní a tělo v dlouhé linii.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / pas',knees:'Nohy natažené'},
    breath:{inhale:'Při otevření a návratu',exhale:'Při reach pod trup',tempo:'Plynule bez švihu'},
    recommendations:{
      feel:'Práci šikmých břišních svalů, stabilní pánev a aktivní oporu spodního ramene.',
      watch:['Loket drž přímo pod ramenem.','Pánev drž stabilní a nenechávej ji klesat.','Rotuj společně paží a hrudníkem bez švihu.'],
      mistakes:['Propadnutí v opěrném rameni.','Klesající nebo vytáčená pánev.','Švih horní paží bez kontroly trupu.','Nadměrné prohnutí v bedrech.']
    }
  },
  deadbug:{
    start:'Pilates%20Assets/02_Exercise_Cards/Dead%20Bug/dead_bug_start.png?v=59193visual5',
    hero:'Pilates%20Assets/02_Exercise_Cards/Dead%20Bug/dead_bug_hero.png?v=59193visual5',
    end:'Pilates%20Assets/02_Exercise_Cards/Dead%20Bug/dead_bug_start.png?v=59193visual5',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Dead%20Bug/dead_bug_guide_card_v01.png?v=59193visual5',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Dead%20Bug/dead_bug_step_by_step_v01.png?v=59193visual5',
    miniSteps:[
      {n:1,title:'START',caption:'Připrav střed',photo:'start'},
      {n:2,title:'HLAVNÍ POHYB',caption:'Natáhni ruku a nohu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Lehni si na záda. Ruce směřují vzhůru, kyčle a kolena jsou přibližně v 90° a střed těla je aktivní.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem natahuj současně protilehlou ruku a nohu. Bedra zůstávají přitisknutá k podložce.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem vrať ruku i nohu zpět do startu a střídej strany.',photo:'start'}
    ],
    breath:{exhale:exerciseDetailExhale.deadbug}
  },
  toetap:{
    start:'Pilates%20Assets/02_Exercise_Cards/Toe%20Tap/toe_tap_start.png?v=59170todayauditfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Toe%20Tap/toe_taps_hero.png?v=59170todayauditfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Toe%20Tap/toe_tap_start.png?v=59170todayauditfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Toe%20Tap/toe_tap_guide_card_v1.png?v=59170todayauditfix',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Toe%20Tap/toe_tap_step_by_step_v1.png?v=59170todayauditfix',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy v 90/90',photo:'start'},
      {n:2,title:'HLAVNÍ POHYB',caption:'Špička k podložce',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Lehni si na záda. Pánev je stabilní, bedra neutrální a obě nohy jsou v pozici 90/90.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem pomalu pokládej špičku jedné nohy směrem k podložce. Pánev zůstává stabilní.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem vrať nohu zpět do výchozí pozice a střídej strany.',photo:'start'}
    ],
    breath:{exhale:exerciseDetailExhale.toetap}
  },
  revcrunch:{
    start:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Crunch/reverse_crunch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Crunch/reverse_crunch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Crunch/reverse_crunch_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Crunch/reverse_crunch_guide_card_v01.png?v=59176sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Crunch/reverse_crunch_step_by_step_v01.png?v=59176sourcebatch',
    subtitle:'Spodní břicho • kontrola pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy v tabletop',photo:'start'},
      {n:2,title:'PODSADIT PÁNEV',caption:'Kolena jemně k hrudníku',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět do startu',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na záda, paže nech podél těla a nohy zvedni do tabletop. Hlava a ramena zůstávají na podložce.',photo:'start'},
      {title:'PODSADIT PÁNEV',text:'S výdechem veď pohyb z břicha, jemně podsaď pánev a přitáhni kolena směrem k hrudníku.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať pánev dolů bez švihu a nastav nohy zpět do tabletop.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Spodní břicho',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při návratu',exhale:'Při podsazení pánve',tempo:'Pomalu bez švihu'},
    recommendations:{
      feel:'Práci ve spodní části břicha a jemné kontrolované podsazení pánve bez švihu nohou.',
      watch:['Pohyb veď z břicha, ne švihem nohou.','Ramena a krk nech uvolněné na podložce.','Bedra pokládej zpět kontrolovaně.'],
      mistakes:['Švihání nohama.','Zvedání ramen k uším.','Přenášení pohybu do krku.','Nekontrolované položení beder.']
    }
  },
  bicycle:{
    start:'Pilates%20Assets/02_Exercise_Cards/Bicycle%20Crunch/bicycle_crunch_start.png?v=59170todayauditfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Bicycle%20Crunch/bicycle_crunch_hero.png?v=59170todayauditfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Bicycle%20Crunch/bicycle_crunch_end.png?v=59170todayauditfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Bicycle%20Crunch/bicycle_crunch_guide_card_v01.png?v=59170todayauditfix',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Bicycle%20Crunch/bicycle_crunch_step_by_step_v01.png?v=59170todayauditfix',
    subtitle:'Břicho • pas • střídání stran',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy v tabletop',photo:'start'},
      {n:2,title:'ROTACE',caption:'Loket ke kolenu',photo:'hero'},
      {n:3,title:'VÝMĚNA',caption:'Vystřídej strany',photo:'end'}
    ],
    steps:[
      {title:'START',text:'Lehni si na záda. Ruce polož lehce za hlavu a nohy zvedni do tabletop. Pánev drž stabilní.',photo:'start'},
      {title:'ROTACE',text:'S výdechem přibliž levý loket k pravému kolenu. Levou nohu natáhni jen tak nízko, jak udržíš bedra.',photo:'hero'},
      {title:'VÝMĚNA STRAN',text:'Plynule vystřídej strany. Pravý loket směřuje k levému kolenu a pravá noha se natahuje.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Břicho / pas',knees:'Bez zátěže kolen'},
    breath:{inhale:'Při výměně stran',exhale:'Při rotaci',tempo:'Plynule a kontrolovaně'},
    recommendations:{
      feel:'Práci šikmých břišních svalů, stabilní pánev a kontrolovanou rotaci hrudníku bez tahu za krk.',
      watch:['Ruce nech lehce za hlavou a netahej za krk.','Lokty nezavírej silou, pohyb veď hrudníkem.','Bedra drž klidná a druhou nohu natahuj jen do bezpečného rozsahu.'],
      mistakes:['Tahání rukama za krk.','Zavírání loktů místo rotace hrudníku.','Prohýbání beder.','Příliš rychlé střídání stran bez kontroly.']
    }
  },

  catcow:{
    start:'Pilates%20Assets/02_Exercise_Cards/Cat-Cow/cat_cow_start.png?v=59196sourcebatch4',
    hero:'Pilates%20Assets/02_Exercise_Cards/Cat-Cow/cat_cow_hero.png?v=59196sourcebatch4',
    end:'Pilates%20Assets/02_Exercise_Cards/Cat-Cow/cat_cow_end.png?v=59196sourcebatch4',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Cat-Cow/cat_cow_guide_card_v01.png?v=59196sourcebatch4',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Cat-Cow/cat_cow_step_by_step_v01.png?v=59196sourcebatch4',
    subtitle:'Mobilita páteře • uvolnění zad',
    miniSteps:[
      {n:1,title:'START',caption:'Neutrální záda',photo:'start'},
      {n:2,title:'KRÁVA',caption:'Otevři hrudník',photo:'hero'},
      {n:3,title:'KOČKA',caption:'Vyhrb záda',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Začni na všech čtyřech. Dlaně dej pod ramena, kolena pod kyčle a záda drž neutrálně.',photo:'start'},
      {title:'KRÁVA',text:'S nádechem jemně otevři hrudník, prodluž páteř a pohyb veď bez propadnutí do beder.',photo:'hero'},
      {title:'KOČKA',text:'S výdechem podsadíš pánev, vyhrbíš záda a necháš hlavu přirozeně klesnout.',photo:'end'}
    ],
    info:{difficulty:'Lehké',focus:'Páteř / záda',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Do krávy',exhale:'Do kočky',tempo:'Plynule s dechem'},
    recommendations:{
      feel:'Uvolnění páteře, ramen a kyčlí a plynulý pohyb obratel po obratli bez tlaku do beder.',
      watch:['Začni na všech čtyřech s rukama pod rameny a koleny pod kyčlemi.','Výdech veď do kočky, nádech do krávy.','Pohyb veď plynule a bez propadání mezi lopatkami.'],
      mistakes:['Propadání mezi lopatkami.','Zvedání ramen k uším.','Silové prohýbání beder.','Rychlý pohyb bez dechu.']
    }
  },
  childs_pose:{
    start:'Pilates%20Assets/02_Exercise_Cards/Child\'s%20Pose/childs_pose_start.png?v=59193visual5',
    hero:'Pilates%20Assets/02_Exercise_Cards/Child\'s%20Pose/childs_pose_hero.png?v=59193visual5',
    end:'Pilates%20Assets/02_Exercise_Cards/Child\'s%20Pose/childs_pose_start.png?v=59193visual5',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Child\'s%20Pose/childs_pose_guide_card_v01.png?v=59193visual5',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Child\'s%20Pose/childs_pose_step_by_step_v01.png?v=59193visual5',
    subtitle:'Uvolnění zad • mobilita kyčlí',
    miniSteps:[
      {n:1,title:'START',caption:'Na všech čtyřech',photo:'start'},
      {n:2,title:'POZICE DÍTĚTE',caption:'Boky k patám',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět na všechny čtyři',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Začni na všech čtyřech. Dlaně dej pod ramena a kolena pod kyčle.',photo:'start'},
      {title:'POZICE DÍTĚTE',text:'Pomalu posuň boky dozadu k patám, natáhni paže před sebe a uvolni hlavu k podložce.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem se vrať zpět na všechny čtyři a drž ramena daleko od uší.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Záda / kyčle',knees:'Zkrať rozsah při tlaku'},
    breath:{inhale:'Do zad a žeber',exhale:'Plynule uvolni tělo',tempo:'Klidně bez tlaku'},
    recommendations:{
      feel:'Uvolnění zad, ramen a kyčlí a klidný dech do zad a žeber.',
      watch:['Boky nech klesat směrem k patám jen do příjemného rozsahu.','Ramena nech daleko od uší.','Dýchej klidně do zad a žeber.'],
      mistakes:['Tlačení kolen nebo kyčlí přes bolest.','Zvedání ramen k uším.','Zadržování dechu.','Příliš velký rozsah při tlaku v kolenou.']
    }
  },
  chest_opener:{
    start:'Pilates%20Assets/02_Exercise_Cards/Chest%20Opener/chest_opener_start.png?v=59202chestopenerfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Chest%20Opener/chest_opener_hero.png?v=59202chestopenerfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Chest%20Opener/chest_opener_start.png?v=59202chestopenerfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Chest%20Opener/chest_opener_guide_card_v04.png?v=59202chestopenerfix',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Chest%20Opener/chest_opener_step_by_step_v04.png?v=59202chestopenerfix',
    subtitle:'Hrudník • ramena • držení těla',
    miniSteps:[
      {n:1,title:'START',caption:'Paže podél těla',photo:'start'},
      {n:2,title:'OTEVŘENÍ',caption:'Ruce spoj za tělem',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu uvolni',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Postav se vzpřímeně, chodidla dej přibližně na šířku kyčlí a paže nech volně podél těla.',photo:'start'},
      {title:'OTEVŘENÍ HRUDNÍKU',text:'S nádechem spoj ruce za tělem, stáhni ramena dolů a dozadu a jemně otevři hrudník.',photo:'hero'},
      {title:'NÁVRAT',text:'S výdechem pomalu uvolni ruce a vrať paže do výchozí polohy.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hrudník / ramena',knees:'Bez zátěže kolen'},
    breath:{inhale:'Při otevření hrudníku',exhale:'Při návratu',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Jemné otevření hrudníku a ramen při vzpřímeném držení těla bez tlaku v bedrech.',
      watch:['Žebra nevytlačuj dopředu.','Ramena stáhni dolů a dozadu.','Hlavu drž v neutrální poloze.'],
      mistakes:['Zvedání ramen k uším.','Zaklánění hlavy.','Prohýbání beder.','Vytlačování žeber dopředu.']
    }
  },
  bird:{
    start:'Pilates%20Assets/02_Exercise_Cards/Bird%20Dog/bird_dog_start.png?v=59196sourcebatch4',
    hero:'Pilates%20Assets/02_Exercise_Cards/Bird%20Dog/bird_dog_hero.png?v=59196sourcebatch4',
    end:'Pilates%20Assets/02_Exercise_Cards/Bird%20Dog/bird_dog_start.png?v=59196sourcebatch4',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Bird%20Dog/bird_dog_guide_card_v01.png?v=59196sourcebatch4',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Bird%20Dog/bird_dog_step_by_step_v01.png?v=59196sourcebatch4',
    miniSteps:[
      {n:1,title:'START',caption:'Na všech čtyřech',photo:'start'},
      {n:2,title:'HLAVNÍ POHYB',caption:'Natáhni ruku a nohu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Začni na všech čtyřech. Dlaně jsou pod rameny, kolena pod kyčlemi a páteř je neutrální.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem natáhni protilehlou ruku a nohu. Pánev drž stabilní a krk dlouhý.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem vrať ruku i koleno zpět pod tělo a vystřídej stranu.',photo:'start'}
    ]
  },
  thread:{
    start:'Pilates%20Assets/02_Exercise_Cards/Thread%20the%20Needle/thread_the_needle_start.png?v=59208sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Thread%20the%20Needle/thread_the_needle_hero.png?v=59208sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Thread%20the%20Needle/thread_the_needle_start.png?v=59208sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Thread%20the%20Needle/thread_the_needle_guide_card_v01.png?v=59208sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Thread%20the%20Needle/thread_the_needle_step_by_step_v01.png?v=59208sourcebatch',
    subtitle:'Horní záda • rotace páteře',
    miniSteps:[
      {n:1,title:'START',caption:'Na všech čtyřech',photo:'start'},
      {n:2,title:'ROTACE',caption:'Provleč paži',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět na všechny čtyři',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Začni na všech čtyřech. Dlaně dej pod ramena, kolena pod kyčle a páteř drž neutrálně.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem provleč jednu paži pod tělem. Rameno a hlavu nech jemně klesnout k podložce.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem se kontrolovaně vrať zpět na všechny čtyři a potom vystřídej stranu.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Horní záda / páteř',knees:'Na všech čtyřech'},
    breath:{inhale:'Při návratu',exhale:'Při rotaci pod trup',tempo:'Pomalu a plynule'},
    recommendations:{
      feel:'Jemné protažení horní části zad, oblasti mezi lopatkami a uvolnění hrudní páteře.',
      watch:['Pánev drž nad koleny.','Ramena nech uvolněná a pohyb veď bez tlaku.','Dýchej klidně do zad a zůstaň jen v příjemném rozsahu.'],
      mistakes:['Vytáčení pánve do strany.','Tlačení hlavy nebo ramene silou do podložky.','Zadržování dechu.','Rychlý švih místo kontrolované rotace.']
    }
  },
  swimming:{
    start:'Pilates%20Assets/02_Exercise_Cards/Swimming/swimming_start.png?v=59208sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Swimming/swimming_hero.png?v=59208sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Swimming/swimming_start.png?v=59208sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Swimming/swimming_guide_card_v01.png?v=59208sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Swimming/swimming_step_by_step_v01.png?v=59208sourcebatch',
    subtitle:'Záda • hýždě • střed těla',
    miniSteps:[
      {n:1,title:'START',caption:'Leh na břiše',photo:'start'},
      {n:2,title:'ZVEDNUTÍ',caption:'Protilehlé končetiny',photo:'hero'},
      {n:3,title:'STŘÍDÁNÍ',caption:'Plynule střídej',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Lehni si na břicho. Paže natáhni před sebe, nohy dozadu a drž krk v prodloužení páteře.',photo:'start'},
      {title:'ZVEDNUTÍ',text:'Zvedni jednu paži a protilehlou nohu jen několik centimetrů nad podložku.',photo:'hero'},
      {title:'STŘÍDÁNÍ',text:'Plynule vystřídej opačnou paži a nohu. Trup a pánev drž co nejstabilnější.',photo:'hero'},
      {title:'KONTROLA',text:'Pokračuj v klidném střídání a po dokončení kontrolovaně polož ruce i nohy zpět.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Záda / střed těla',knees:'Bez zátěže kolen'},
    breath:{inhale:'Plynule po celou dobu',exhale:'Plynule po celou dobu',tempo:'Střídavě bez švihu'},
    recommendations:{
      feel:'Záda, hýždě a střed těla při klidném střídání protilehlé paže a nohy.',
      watch:['Drž střed těla aktivní.','Nevytahuj ramena k uším.','Pánev a trup drž co nejstabilnější.'],
      mistakes:['Zaklánění hlavy.','Zvedání končetin příliš vysoko.','Houpání trupu nebo pánve.','Zadržování dechu.']
    }
  },
  hip_march:{
    start:'Pilates%20Assets/02_Exercise_Cards/Hip%20March/hip_march_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Hip%20March/hip_march_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Hip%20March/hip_march_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Hip%20March/hip_march_guide_card_v01.png?v=59176sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Hip%20March/hip_march_step_by_step_v01.png?v=59176sourcebatch',
    subtitle:'Střed těla • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Výchozí',photo:'start'},
      {n:2,title:'HLAVNÍ POHYB',caption:'Zvedni nohu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Pánev zůstává dole.',photo:'start'},
      {title:'HLAVNÍ POHYB',text:'S výdechem zvedni jednu nohu do tabletop. Pánev, bedra, ramena a hlava zůstávají na podložce.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem vrať chodidlo kontrolovaně zpět a opakuj na druhou stranu.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Core / pánev',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí nohy',tempo:'Pomalu bez švihu'},
    recommendations:{
      feel:'Aktivní střed těla, klidnou pánev a kontrolované zvednutí nohy bez pohybu v bedrech.',
      watch:['Pánev zůstává na podložce.','Bedra, ramena a hlava zůstávají klidné.','Koleno zvedej do tabletop bez švihu.'],
      mistakes:['Zvedání pánve do mostu.','Prohýbání beder.','Přitahování kolene příliš k hrudníku.','Odraz opěrnou nohou.']
    }
  },
  glute_bridge_march:{
    start:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge%20March/glute_bridge_march_start.png?v=59172todaypackfix',
    mid:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge%20March/glute_bridge_march_mid.png?v=59172todaypackfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge%20March/glute_bridge_march_hero.png?v=59172todaypackfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge%20March/glute_bridge_march_start.png?v=59172todaypackfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge%20March/glute_bridge_march_guide_card_v02.png?v=59176sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge%20March/glute_bridge_march_step_by_step_v02.png?v=59172todaypackfix',
    subtitle:'Hýždě • zadní stehna • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Pánev na podložce',photo:gluteBridgeMarchFlow[0]},
      {n:2,title:'MOST',caption:'Zvedni pánev',photo:gluteBridgeMarchFlow[1]},
      {n:3,title:'POCHOD V MOSTU',caption:'Střídej pravou a levou nohu',photo:gluteBridgeMarchFlow[2]}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Paže nech podél těla.',photo:gluteBridgeMarchFlow[0]},
      {title:'ZVEDNUTÍ DO MOSTU',text:'Zvedni pánev do stabilního mostu. Chodidla nech pevně na podložce a pánev drž vodorovnou.',photo:gluteBridgeMarchFlow[1]},
      {title:'POCHOD V MOSTU',text:'S výdechem zvedni jednu nohu do tabletop. Pánev drž stabilní a nenechávej ji klesat.',photo:gluteBridgeMarchFlow[2]},
      {title:'STABILNÍ NÁVRAT',text:'Vrať chodidlo na podložku a znovu stabilizuj most. Potom vystřídej nohy.',photo:gluteBridgeMarchFlow[3]},
      {title:'NÁVRAT NA PODLOŽKU',text:'Po dokončení polož pánev pomalu a kontrolovaně zpět na podložku.',photo:gluteBridgeMarchFlow[4]}
    ],
    info:{difficulty:'Lehké',focus:'Hýždě / pánev',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí',tempo:'Pomalu a stabilně'},
    recommendations:{
      feel:'Práci v hýždích a zadní straně stehen, stabilní pánev a klidný pochod v mostu.',
      watch:['Nejprve zvedni pánev do stabilního mostu.','Pánev drž vodorovnou a nenechávej ji klesat.','Opři se o chodidlo, ne o krk.'],
      mistakes:['Současné zvednutí pánve a nohy.','Vytáčení nebo klesání pánve.','Prohýbání beder.','Odraz opěrnou nohou.']
    }
  },
  hamstring_walkouts:{
    start:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Walkouts/hamstring_walkouts_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Walkouts/hamstring_walkouts_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Walkouts/hamstring_walkouts_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Walkouts/hamstring_walkouts_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Walkouts/hamstring_walkouts_step_by_step_v01.png',
    subtitle:'Hýždě • zadní stehna • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Pánev v mostu',photo:'start'},
      {n:2,title:'ODKRAČOVÁNÍ',caption:'Paty malými kroky vpřed',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Paty zpět k hýždím',photo:'start'}
    ],
    steps:[
      {title:'ZVEDNI PÁNEV',text:'Lehni si na záda, pokrč kolena a zvedni pánev do stabilního mostu.',photo:'start'},
      {title:'ODKRAČUJ PATAMI',text:'Střídavě posouvej paty malými kroky dopředu. Pánev drž nad podložkou a břicho aktivní.',photo:'hero'},
      {title:'VRAŤ SE ZPĚT',text:'Malými kroky přisuň paty zpět k hýždím a vrať se do výchozího mostu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Hýždě / zadní stehna',knees:'Kontrolovaný rozsah'},
    breath:{inhale:'Plynule během pohybu',exhale:'Při udržení mostu',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci hýždí a zadní strany stehen při stabilní pánvi.',
      watch:['Pánev drž nad podložkou.','Bedra nech neutrální.','Paty posouvej malými kontrolovanými kroky.'],
      mistakes:['Položení pánve na zem.','Prohýbání beder.','Rychlé odklouznutí chodidel.','Napětí v krku a ramenou.']
    }
  },
  abduction:{
    start:'Pilates%20Assets/02_Exercise_Cards/Bridge%20Abduction/bridge_abduction_start.png?v=59170todayauditfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Bridge%20Abduction/bridge_abduction_hero.png?v=59170todayauditfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Bridge%20Abduction/bridge_abduction_start.png?v=59170todayauditfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Bridge%20Abduction/bridge_abduction_guide_card_v01.png?v=59170todayauditfix',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Bridge%20Abduction/bridge_abduction_step_by_step_v01.png?v=59170todayauditfix',
    subtitle:'Hýždě • boky • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Stabilní most',photo:'start'},
      {n:2,title:'OTEVŘENÍ',caption:'Kolena do stran',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kolena zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ MOST',text:'Lehni si na záda, chodidla polož na podložku a zvedni pánev. Kolena směřují vpřed.',photo:'start'},
      {title:'OTEVŘENÍ KOLEN',text:'S výdechem otevři obě kolena do stran. Pánev drž stabilní, vodorovnou a stále nahoře.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať kolena do výchozí polohy. Chodidla se neposouvají a pánev neklesá.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hýždě / boky',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při návratu kolen',exhale:'Při otevření kolen',tempo:'Pomalu bez švihu'},
    recommendations:{
      feel:'Práci v hýždích a bocích při stabilní, vodorovné pánvi v mostu.',
      watch:['Pánev drž vodorovnou a stále nahoře.','Chodidla nech pevně na podložce.','Kolena otevírej plynule z kyčlí.'],
      mistakes:['Klesání nebo vytáčení pánve.','Prohýbání beder.','Vytáčení chodidel.','Otevírání kolen švihem.']
    }
  },
  rainbow:{
    start:'Pilates%20Assets/02_Exercise_Cards/Rainbow%20Leg%20Raise/rainbow_leg_raise_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Rainbow%20Leg%20Raise/rainbow_leg_raise_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Rainbow%20Leg%20Raise/rainbow_leg_raise_end.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Rainbow%20Leg%20Raise/rainbow_leg_raise_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Rainbow%20Leg%20Raise/rainbow_leg_raise_step_by_step_v01.png',
    subtitle:'Hýždě • boky • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Noha nízko vpravo',photo:'start'},
      {n:2,title:'OBLOUK',caption:'Zvedni přes střed',photo:'hero'},
      {n:3,title:'END',caption:'Překřiž doleva',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Začni na všech čtyřech. Pracovní nohu nech téměř nataženou nízko na pravé straně.',photo:'start'},
      {title:'OBLOUK NAHORU',text:'S výdechem zvedni stejnou pracovní nohu plynulým obloukem přes střed. Pánev směřuje k podložce.',photo:'hero'},
      {title:'DOKONČENÍ OBLOUKU',text:'Kontrolovaně spusť stejnou pracovní nohu za opěrnou nohu na levou stranu a vrať se stejným obloukem zpět.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Hýždě / boky',knees:'Na všech čtyřech'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí přes střed',tempo:'Plynule bez švihu'},
    recommendations:{
      feel:'Práci v hýždích a boku stehna, stabilní střed těla a kontrolovaný oblouk pracovní nohy.',
      watch:['Pánev drž stabilní a směřující k podložce.','Pohyb veď z kyčle bez švihu.','Ramena nech daleko od uší a pracovní koleno téměř natažené.'],
      mistakes:['Švihání nohou místo kontrolovaného oblouku.','Překlápění pánve do strany.','Prohýbání beder.','Krčení ramen k uším.']
    }
  },
  hamstring_supine:{
    start:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Stretch/hamstring_stretch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Stretch/hamstring_stretch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Stretch/hamstring_stretch_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Stretch/hamstring_stretch_guide_card_v01.png?v=59176sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Hamstring%20Stretch/hamstring_stretch_step_by_step_v01.png?v=59176sourcebatch',
    subtitle:'Zadní strana stehna • jemné protažení',
    miniSteps:[
      {n:1,title:'START',caption:'Koleno pokrčené',photo:'start'},
      {n:2,title:'PROPNUTÍ',caption:'Pata vzhůru',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na záda. Jedno koleno pokrč a chodidlo polož celé na podložku. Druhé stehno přitáhni k trupu a oběma rukama ho podepři zezadu nad kolenem.',photo:'start'},
      {title:'PROPNUTÍ NOHY',text:'S výdechem pomalu propínej pracovní koleno a směruj patu vzhůru. Propni pouze do příjemného tahu.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem koleno kontrolovaně znovu pokrč. Pracovní stehno i pánev drž ve stejné poloze.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Zadní strana stehna',knees:'Rozsah bez bolesti'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při propnutí nohy',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Příjemné protažení zadní strany pracovního stehna bez bolesti v koleni nebo kyčli.',
      watch:['Hlavu, ramena a pánev nech na podložce.','Rukama podpírej stehno zezadu nad kolenem, ne přímo v kloubu.','Pracovní koleno propínej pouze do příjemného tahu.'],
      mistakes:['Zvedání pánve nebo ramen.','Tlak rukama do kolenního kloubu.','Násilné zamykání kolena.','Propínání nohy přes bolest.']
    }
  },
  figure_four:{
    start:'Pilates%20Assets/02_Exercise_Cards/Figure%20Four%20Stretch/figure_four_stretch_start.png?v=59198sourcebatch9',
    mid:'Pilates%20Assets/02_Exercise_Cards/Figure%20Four%20Stretch/figure_four_stretch_mid.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Figure%20Four%20Stretch/figure_four_stretch_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Figure%20Four%20Stretch/figure_four_stretch_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Figure%20Four%20Stretch/figure_four_stretch_guide_card_v02.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Figure%20Four%20Stretch/figure_four_stretch_step_by_step_v02.png?v=59198sourcebatch9',
    subtitle:'Hýždě • kyčle • protažení',
    miniSteps:[
      {n:1,title:'START',caption:'Chodidla na podložce',photo:'start'},
      {n:2,title:'NASTAVENÍ',caption:'Kotník přes stehno',photo:'mid'},
      {n:3,title:'PROTAŽENÍ',caption:'Přitáhni nohy k trupu',photo:'hero'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na záda, pokrč kolena a nech obě chodidla na podložce. Hlava, ramena a pánev zůstávají položené.',photo:'start'},
      {title:'NASTAVENÍ',text:'Polož kotník pracovní nohy přes opačné stehno těsně nad kolenem a pracovní koleno otevři do strany.',photo:'mid'},
      {title:'PROTAŽENÍ',text:'Sepni ruce za stehnem opěrné nohy a jemně přitáhni nohy směrem k trupu. Dýchej klidně a potom se vrať do startu.',photo:'hero'}
    ],
    info:{difficulty:'Lehké',focus:'Hýždě / kyčle',knees:'Rozsah bez bolesti'},
    breath:{inhale:'Plynule do žeber',exhale:'Jemně uvolni napětí',tempo:'Klidná výdrž'},
    recommendations:{
      feel:'Příjemné protažení hýždě a vnější strany kyčle bez tlaku v koleni nebo třísle.',
      watch:['Kotník polož přes stehno těsně nad kolenem, ne přímo na kloub.','Hlavu, ramena a pánev nech na podložce.','Rozsah zmenši při nepříjemném tlaku v koleni nebo kyčli.'],
      mistakes:['Tlačení rukou do pracovního kolena.','Kotník položený přímo na kolenním kloubu.','Zvedání hlavy nebo ramen z podložky.','Přitahování nohou přes bolest.']
    }
  },
  row:{
    start:'Pilates%20Assets/02_Exercise_Cards/Bent%20Over%20Row/bent_over_row_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Bent%20Over%20Row/bent_over_row_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Bent%20Over%20Row/bent_over_row_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Bent%20Over%20Row/bent_over_row_guide_card_v02.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Bent%20Over%20Row/bent_over_row_step_by_step_v02.png?v=59206sourcebatch',
    subtitle:'Záda • lopatky • zadní ramena',
    miniSteps:[
      {n:1,title:'START',caption:'Činky pod rameny',photo:'start'},
      {n:2,title:'PŘÍTAH',caption:'Lokty dozadu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Postav se na šířku kyčlí. Kolena lehce pokrč, boky posuň dozadu a předkloň se z kyčlí. Paže nech natažené, činky pod rameny.',photo:'start'},
      {title:'PŘÍTAH',text:'S výdechem veď lokty dozadu těsně kolem trupu. Přitáhni činky k dolním žebrům a lopatky jemně stáhni k sobě a dolů.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem spouštěj činky kontrolovaně dolů. Natáhni paže zpět pod ramena a udrž stabilní pánev i neutrální záda.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Záda / lopatky',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při návratu',exhale:'Při přítahu',tempo:'Kontrolovaně bez švihu'},
    recommendations:{
      feel:'Práci v horní části zad, lopatkách a zadních ramenech při stabilním předklonu.',
      watch:['Záda a krk drž neutrálně.','Lokty veď dozadu těsně kolem trupu.','Zápěstí drž rovná a ramena daleko od uší.'],
      mistakes:['Kulatá nebo nadměrně prohnutá záda.','Zvedání ramen k uším.','Švihání trupem.','Bicepsový zdvih místo přítahu lokty.','Zalamování zápěstí.']
    }
  },
  press:{
    start:'Pilates%20Assets/02_Exercise_Cards/Shoulder%20Press/shoulder_press_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Shoulder%20Press/shoulder_press_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Shoulder%20Press/shoulder_press_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Shoulder%20Press/shoulder_press_guide_card_v01.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Shoulder%20Press/shoulder_press_step_by_step_v01.png?v=59206sourcebatch',
    subtitle:'Ramena • paže • stabilita trupu',
    miniSteps:[
      {n:1,title:'START',caption:'Činky u ramen',photo:'start'},
      {n:2,title:'TLAK VZHŮRU',caption:'Činky nad hlavu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Činky zpět k ramenům',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Postav se vzpřímeně. Činky drž u ramen, lokty pokrčené, zápěstí rovná a střed těla zpevněný.',photo:'start'},
      {title:'TLAK NAD HLAVU',text:'S výdechem vytlač činky kontrolovaně vzhůru nad hlavu. Ramena drž daleko od uší a trup stabilní.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať činky pomalu k ramenům. Neprohýbej bedra a pohyb dokonči bez švihu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Ramena / paže',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při návratu k ramenům',exhale:'Při tlaku vzhůru',tempo:'Plynule a kontrolovaně'},
    recommendations:{
      feel:'Práci ramen a paží při stabilním trupu a kontrolovaném tlaku nad hlavu.',
      watch:['Střed těla drž zpevněný.','Ramena drž daleko od uší.','Zápěstí drž rovná a trup vzpřímený.'],
      mistakes:['Prohýbání v bedrech.','Zvedání ramen k uším.','Švihání činkami.','Zalamování zápěstí.']
    }
  },
  raise:{
    start:'Pilates%20Assets/02_Exercise_Cards/Lateral%20Raise/lateral_raise_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Lateral%20Raise/lateral_raise_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Lateral%20Raise/lateral_raise_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Lateral%20Raise/lateral_raise_guide_card_v01.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Lateral%20Raise/lateral_raise_step_by_step_v01.png?v=59206sourcebatch',
    subtitle:'Ramena • stabilita trupu',
    miniSteps:[
      {n:1,title:'START',caption:'Činky podél těla',photo:'start'},
      {n:2,title:'UPAŽENÍ',caption:'Paže do výšky ramen',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Postav se vzpřímeně. Do každé ruky vezmi lehkou činku. Paže jsou podél těla, lokty mírně pokrčené.',photo:'start'},
      {title:'UPAŽENÍ',text:'Se zpevněným středem těla zvedni paže do stran přibližně do výšky ramen. Ramena drž dole a pohyb veď plynule.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'Pomalu spusť paže zpět do výchozí polohy. Pohyb kontroluj po celou dobu.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Ramena / stabilita trupu',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při zvednutí paží',tempo:'Plynule bez švihu'},
    recommendations:{
      feel:'Práci ramen při stabilním trupu a plynulém kontrolovaném pohybu.',
      watch:['Ramena drž daleko od uší.','Lokty nech mírně pokrčené.','Paže zvedej nejvýše do úrovně ramen.'],
      mistakes:['Švihání činkami.','Zvedání ramen k uším.','Prohýbání beder.','Zvedání paží nad úroveň ramen.']
    }
  },
  hammer_curl:{
    start:'Pilates%20Assets/02_Exercise_Cards/Hammer%20Curl/hammer_curl_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Hammer%20Curl/hammer_curl_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Hammer%20Curl/hammer_curl_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Hammer%20Curl/hammer_curl_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Hammer%20Curl/hammer_curl_step_by_step_v01.png',
    subtitle:'Biceps • předloktí • činky',
    miniSteps:[
      {n:1,title:'START',caption:'Činky podél těla',photo:'start'},
      {n:2,title:'ZDVIH',caption:'Činky směrem k ramenům',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Postav se vzpřímeně. Činky drž podél těla s dlaněmi otočenými k sobě.',photo:'start'},
      {title:'KLADIVOVÝ ZDVIH',text:'Pokrč lokty a zvedni činky směrem k ramenům. Lokty drž blízko trupu a ramena dole.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'Pomalu spusť činky zpět do výchozí polohy bez švihu a pohybu nadloktí.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Biceps / předloktí',knees:'Stabilní stoj'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí činek',tempo:'Pomalu bez švihu'},
    recommendations:{
      feel:'Práci bicepsů a předloktí při stabilním trupu a klidných ramenou.',
      watch:['Lokty drž blízko trupu.','Ramena nech daleko od uší.','Zápěstí drž rovná.'],
      mistakes:['Houpání trupem.','Zvedání ramen.','Posouvání loktů dopředu.','Rychlé spuštění činek.']
    }
  },
  heeltaps:{
    start:'Pilates%20Assets/02_Exercise_Cards/Heel%20Taps/heel_taps_start.png?v=59170todayauditfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Heel%20Taps/heel_taps_hero.png?v=59170todayauditfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Heel%20Taps/heel_taps_start.png?v=59170todayauditfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Heel%20Taps/heel_taps_guide_card_v01.png?v=59170todayauditfix',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Heel%20Taps/heel_taps_step_by_step_v01.png?v=59170todayauditfix',
    subtitle:'Břicho • pas • střídavý dosah',
    miniSteps:[
      {n:1,title:'START',caption:'Lopatky zvednuté',photo:'start'},
      {n:2,title:'DOSAH',caption:'Ruka ke stejné patě',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Přes střed',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Lopatky lehce zvedni a paže natáhni podél těla.',photo:'start'},
      {title:'DOSAH K PATĚ',text:'S výdechem se malým kontrolovaným úklonem přibliž pravou rukou k pravé patě.',photo:'hero'},
      {title:'NÁVRAT PŘES STŘED',text:'Vrať se kontrolovaně přes střed. Další opakování proveď k levé patě a strany pravidelně střídej.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Břicho / pas',knees:'Chodidla na podložce'},
    breath:{inhale:'Při návratu přes střed',exhale:'Při dosahu k patě',tempo:'Pomalu a střídavě'},
    recommendations:{
      feel:'Práci šikmých břišních svalů při stabilní pánvi a malém střídavém úklonu.',
      watch:['Pravou rukou dosahuj k pravé patě a levou k levé.','Krk drž dlouhý a lopatky jen lehce zvednuté.','Pánev a chodidla nech klidné.'],
      mistakes:['Dosah oběma rukama k jedné patě.','Příliš vysoké zvedání ramen.','Švihání trupem.','Pohyb pánve nebo chodidel.']
    }
  },
  standing_oblique:{
    start:'Pilates%20Assets/02_Exercise_Cards/Standing%20Oblique%20Crunch/standing_oblique_crunch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Standing%20Oblique%20Crunch/standing_oblique_crunch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Standing%20Oblique%20Crunch/standing_oblique_crunch_end.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Standing%20Oblique%20Crunch/standing_oblique_crunch_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Standing%20Oblique%20Crunch/standing_oblique_crunch_step_by_step_v01.png',
    subtitle:'Střídavý pohyb pro pevnější pas',
    miniSteps:[{n:1,title:'START',caption:'Výchozí poloha',photo:'start'},{n:2,title:'ÚKLON',caption:'Koleno a trup k sobě',photo:'hero'},{n:3,title:'DRUHÁ STRANA',caption:'Pravidelně střídej',photo:'end'}],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Postav se vzpřímeně, chodidla nech přibližně na šířku boků a ruce polož lehce za hlavu. Lokty nech otevřené do stran.',photo:'start'},
      {title:'ÚKLON K JEDNOMU KOLENU',text:'S výdechem zvedni jedno koleno do strany a současně k němu ukloň trup. Pohyb veď z pasu a bez švihu.',photo:'hero'},
      {title:'DRUHÁ STRANA',text:'Vrať se do vzpřímené polohy a pohyb zopakuj na druhou stranu. Pravou a levou stranu pravidelně střídej.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Pas / střed těla',knees:'Stojná noha stabilní'},
    breath:{inhale:'Při návratu do středu',exhale:'Při přitažení kolena',tempo:'Plynule a střídavě'},
    recommendations:{feel:'Práci šikmých břišních svalů a středu těla při stabilním postoji.',watch:['Trup ukláněj ke zvednutému kolenu.','Netahej rukama za hlavu a nezvedej ramena.','Stojnou nohu nech lehce pokrčenou.'],mistakes:['Tahání za hlavu.','Otáčení trupu místo čistého úklonu.','Švihový pohyb.','Ztráta stability stojné nohy.']}
  },
  standing_side_bend:{
    start:'Pilates%20Assets/02_Exercise_Cards/Standing%20Side%20Bend/standing_side_bend_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Standing%20Side%20Bend/standing_side_bend_hero.png',
    opposite:'Pilates%20Assets/02_Exercise_Cards/Standing%20Side%20Bend/standing_side_bend_end.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Standing%20Side%20Bend/standing_side_bend_end.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Standing%20Side%20Bend/standing_side_bend_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Standing%20Side%20Bend/standing_side_bend_step_by_step_v01.png',
    preserveHeroRatio:true,
    anatomyInGuide:true,
    subtitle:'Pas • boční linie těla • mobilita',
    miniSteps:[
      {n:1,title:'VÝCHOZÍ POLOHA',caption:'START',photo:'start'},
      {n:2,title:'ÚKLON NA JEDNU STRANU',caption:'HERO 1',photo:'hero'},
      {n:3,title:'NÁVRAT DO STŘEDU',caption:'START',photo:'start'},
      {n:4,title:'ÚKLON NA DRUHOU STRANU',caption:'HERO 2',photo:'opposite'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Postav se vzpřímeně, chodidla dej přibližně na šířku boků. Ruce polož lehce za hlavu, lokty nech otevřené a ramena spusť od uší.',photo:'start'},
      {title:'ÚKLON NA JEDNU STRANU',text:'S výdechem se kontrolovaně ukloň do strany. Pánev drž stabilní, hrudník směřuje stále dopředu a hlava přirozeně navazuje na páteř.',photo:'hero'},
      {title:'NÁVRAT DO STŘEDU',text:'S nádechem se vrať do vzpřímeného postoje. Neprohýbej bedra a lokty nech otevřené.',photo:'start'},
      {title:'OPAČNÁ STRANA',text:'Stejným kontrolovaným pohybem se ukloň na opačnou stranu. Pohyb veď pouze do strany, bez rotace a předklonu.',photo:'opposite'}
    ],
    info:{difficulty:'Lehké',focus:'Pas / boční linie těla',knees:'Přirozeně měkká'},
    breath:{inhale:'Při návratu do středu',exhale:'Do bočního úklonu',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Protažení boční linie trupu a jemnou práci pasu při stabilní pánvi.',
      watch:['Chodidla drž přibližně na šířku boků a kolena přirozeně měkká.','Hrudník směřuje dopředu a hlava zůstává v prodloužení páteře.','Strany střídej plynule bez švihu.'],
      mistakes:['Rotace hrudníku.','Předklon místo čistého úklonu do strany.','Vystrčení pánve do protisměru.','Přitahování lokte ke koleni.']
    }
  },
  sidekick:{
    start:'Pilates%20Assets/02_Exercise_Cards/Side%20Kick/side_kick_start.png?v=59184sidebundle',
    hero:'Pilates%20Assets/02_Exercise_Cards/Side%20Kick/side_kick_hero.png?v=59184sidebundle',
    end:'Pilates%20Assets/02_Exercise_Cards/Side%20Kick/side_kick_end.png?v=59184sidebundle',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Side%20Kick/side_kick_guide_card_v01.png?v=59184sidebundle',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Side%20Kick/side_kick_step_by_step_v01.png?v=59184sidebundle',
    subtitle:'Hýždě • boky • střed těla',
    miniSteps:[
      {n:1,title:'START',caption:'Výchozí poloha',photo:'start'},
      {n:2,title:'DOPŘEDU',caption:'Horní nohu veď vpřed',photo:'hero'},
      {n:3,title:'DOZADU',caption:'Kontrolovaně vzad',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na bok, hlavu podepři dlaní a spodní loket nech na podložce. Horní dlaň opři před tělem a nohy natáhni.',photo:'start'},
      {title:'POHYB DOPŘEDU',text:'Horní nohu zvedni přibližně do výšky kyčle a kontrolovaně ji veď dopředu. Pánev ani trup neotáčej.',photo:'hero'},
      {title:'POHYB DOZADU',text:'Plynule veď horní nohu zpět a mírně za osu těla. Rozsah ukonči dřív, než začneš prohýbat bedra nebo pohybovat pánví.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Hýždě / boky',knees:'Bez zátěže kolen'},
    breath:{inhale:'Plynule při návratu',exhale:'Při pohybu nohy',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci hýždí, boků a středu těla při stabilní pánvi a klidném trupu.',
      watch:['Pánev drž stabilní a trup klidný.','Spodní nohu nech na podložce.','Rozsah přizpůsob tak, aby ses nezačala prohýbat nebo přetáčet.'],
      mistakes:['Houpání pánví nebo trupem.','Kopání švihem.','Prohýbání v bedrech.','Příliš velký rozsah pohybu dozadu.']
    }
  },
  dumbbell_pullover:{
    start:'Pilates%20Assets/02_Exercise_Cards/Dumbbell%20Pullover/Dumbbell%20Pullover%20start.png?v=59203sourcebundle',
    hero:'Pilates%20Assets/02_Exercise_Cards/Dumbbell%20Pullover/Dumbbell%20Pullover%20hero.png?v=59203sourcebundle',
    end:'Pilates%20Assets/02_Exercise_Cards/Dumbbell%20Pullover/Dumbbell%20Pullover%20start.png?v=59203sourcebundle',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Dumbbell%20Pullover/dumbbell_pullover_guide_card_v01.png?v=59203sourcebundle',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Dumbbell%20Pullover/dumbbell_pullover_step_by_step_v01.png?v=59203sourcebundle',
    subtitle:'Záda • hrudník • stabilita středu těla',
    miniSteps:[
      {n:1,title:'START',caption:'Činka nad hrudníkem',photo:'start'},
      {n:2,title:'ZA HLAVU',caption:'Paže veď kontrolovaně',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět nad hrudník',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Jednu činku drž oběma rukama nad hrudníkem, paže nech téměř natažené.',photo:'start'},
      {title:'POHYB ZA HLAVU',text:'S nádechem veď činku kontrolovaně za hlavu. Bedra a pánev drž stabilní bez výrazného prohnutí.',photo:'hero'},
      {title:'NÁVRAT',text:'S výdechem vrať činku stejnou dráhou nad hrudník.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Záda / hrudník',knees:'Chodidla na podložce'},
    breath:{inhale:'Při pohybu za hlavu',exhale:'Při návratu',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci zad a hrudníku při stabilním středu těla.',
      watch:['Bedra a pánev drž stabilní.','Žebra nezvedej vzhůru.','Činku spouštěj jen do bezpečného rozsahu.'],
      mistakes:['Prohýbání beder.','Zvedání žeber.','Příliš hluboké spuštění činky.','Rychlý pohyb bez kontroly.']
    }
  },
  russian:{
    start:'Pilates%20Assets/02_Exercise_Cards/Russian%20Twist/russian_twist_start.png?v=59203sourcebundle',
    hero:'Pilates%20Assets/02_Exercise_Cards/Russian%20Twist/russian_twist_hero.png?v=59203sourcebundle',
    end:'Pilates%20Assets/02_Exercise_Cards/Russian%20Twist/russian_twist_start.png?v=59203sourcebundle',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Russian%20Twist/russian_twist_guide_card_v01.png?v=59203sourcebundle',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Russian%20Twist/russian_twist_step_by_step_v01.png?v=59203sourcebundle',
    subtitle:'Střed těla • šikmé břišní svaly',
    miniSteps:[
      {n:1,title:'START',caption:'Středová poloha',photo:'start'},
      {n:2,title:'OTOČENÍ',caption:'Trup do strany',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět na střed',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Sedni si, pokrč kolena a chodidla polož na šířku boků. Trup mírně zakloň, páteř drž dlouhou a ruce spoj před hrudníkem.',photo:'start'},
      {title:'OTOČENÍ TRUPU',text:'Zpevni břicho a s výdechem otoč hrudník do jedné strany. Pánev, kolena a chodidla drž klidné.',photo:'hero'},
      {title:'VYSTŘÍDÁNÍ STRAN',text:'Vrať se přes střed a plynule proveď pohyb na druhou stranu. Záklon trupu ani polohu chodidel neměň.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / pas',knees:'Chodidla na podložce'},
    breath:{inhale:'Při návratu na střed',exhale:'Při otočení',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci šikmých břišních svalů při stabilní pánvi a kontrolované rotaci hrudníku.',
      watch:['Chodidla nech po celou dobu na podložce.','Páteř drž dlouhou a ramena daleko od uší.','Otáčej celý hrudník, ne pouze spojené ruce.'],
      mistakes:['Kulatá záda.','Zvedání chodidel z podložky.','Švihání pažemi.','Pohyb pánve nebo kolen.']
    }
  },
  scissors:{
    start:'Pilates%20Assets/02_Exercise_Cards/Scissors/scissors_start.png?v=59196sourcebatch4',
    hero:'Pilates%20Assets/02_Exercise_Cards/Scissors/scissors_hero.png?v=59196sourcebatch4',
    mid:'Pilates%20Assets/02_Exercise_Cards/Scissors/scissors_mid.png?v=59196sourcebatch4',
    end:'Pilates%20Assets/02_Exercise_Cards/Scissors/scissors_start.png?v=59196sourcebatch4',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Scissors/scissors_guide_card_v01.png?v=59196sourcebatch4',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Scissors/scissors_step_by_step_v01.png?v=59196sourcebatch4',
    subtitle:'Spodní břicho • stehna • střídání nohou',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy natažené',photo:'start'},
      {n:2,title:'NŮŽKY',caption:'Jedna noha výš',photo:'hero'},
      {n:3,title:'STŘÍDEJ NOHY',caption:'Plynule vyměň nohy',photo:'mid'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, nohy natáhni a paže polož podél těla. Dlaně opři o podložku, pánev drž neutrálně a bedra pod kontrolou.',photo:'start'},
      {title:'NŮŽKOVÁ POLOHA',text:'Zpevni střed těla. Jednu nataženou nohu zvedni výš a druhou drž níže nad podložkou. Hlavu, ramena a pánev nech klidné.',photo:'hero'},
      {title:'STŘÍDEJ NOHY',text:'Plynule vystřídej nohy – horní spouštěj dolů a spodní současně zvedej vzhůru. Pánev drž stabilní.',photo:'mid'}
    ],
    info:{difficulty:'Střední',focus:'Spodní břicho / stehna',knees:'Bez zátěže kolen'},
    breath:{inhale:'Při kontrolovaném pohybu',exhale:'Při vystřídání nohou',tempo:'Pomalu a plynule'},
    recommendations:{
      feel:'Práci spodního břicha a stehen při stabilní pánvi a kontrolovaných bedrech.',
      watch:['Hlavu a ramena nech na podložce.','Pánev nezvedej ani nenakláněj.','Kolena drž natažená, ale nepřepínej je.','Nohy nepřitahuj rukama.'],
      mistakes:['Prohýbání v bedrech.','Pokrčování kolen.','Zvedání pánve.','Švihání nohama.']
    }
  },
  hollow:{
    start:'Pilates%20Assets/02_Exercise_Cards/Hollow%20Hold/hollow_hold_start.png?v=59170todayauditfix',
    hero:'Pilates%20Assets/02_Exercise_Cards/Hollow%20Hold/hollow_hold_hero.png?v=59170todayauditfix',
    end:'Pilates%20Assets/02_Exercise_Cards/Hollow%20Hold/hollow_hold_start.png?v=59170todayauditfix',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Hollow%20Hold/hollow_hold_guide_card_v01.png?v=59170todayauditfix',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Hollow%20Hold/hollow_hold_step_by_step_v01.png?v=59170todayauditfix',
    subtitle:'Střed těla • kontrolovaná výdrž středu těla',
    miniSteps:[
      {n:1,title:'START',caption:'Chodidla na podložce',photo:'start'},
      {n:2,title:'VÝDRŽ',caption:'Bedra přitisknutá',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Paže nech natažené podél těla.',photo:'start'},
      {title:'HOLLOW HOLD / VÝDRŽ',text:'Zvedni hlavu a lopatky. Obě nohy natáhni šikmo nad podložku a paže drž nízko podél těla.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'Pomalu pokrč kolena, polož chodidla a vrať hlavu i lopatky na podložku. Pohyb ukonči kontrolovaně.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Hluboký střed těla',knees:'Bez zátěže kolen'},
    breath:{inhale:'Plynule během výdrže',exhale:'Při přechodu do výdrže',tempo:'Statická kontrolovaná výdrž'},
    recommendations:{
      feel:'Aktivní hluboký střed těla při bedrech pevně přitisknutých k podložce.',
      watch:['Bedra drž po celou dobu na podložce.','Paže nech klidné a ramena daleko od uší.','Obě natažené nohy drž ve stejné výšce.'],
      mistakes:['Odlepení beder od podložky.','Kmitání pažemi jako u The Hundred.','Příliš nízké nohy za cenu prohnutí beder.','Zadržování dechu nebo švih.']
    }
  },
  hundred:{
    start:'Pilates%20Assets/02_Exercise_Cards/The%20Hundred/hundred_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/The%20Hundred/hundred_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/The%20Hundred/hundred_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/The%20Hundred/the_hundred_guide_card_v01.png?v=59181sourcebatch2',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/The%20Hundred/the_hundred_step_by_step_v01.png?v=59181sourcebatch2',
    subtitle:'Střed těla • dech • malé pulzy paží',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy v 90/90',photo:'start'},
      {n:2,title:'PRACOVNÍ POZICE',caption:'Zvedni lopatky',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Lehni si na záda. Nohy zvedni do 90/90, paže nech dlouhé podél těla a krk drž uvolněný.',photo:'start'},
      {title:'PRACOVNÍ POZICE',text:'Zpevni střed těla a zvedni hlavu s lopatkami. Paže drž nízko nad podložkou.',photo:'hero'},
      {title:'MALÉ PULZY',text:'V pracovní pozici prováděj malé kontrolované pulzy natažených paží. Dýchej plynule a nezadržuj dech.',photo:'hero'},
      {title:'NÁVRAT',text:'Po dokončení polož hlavu a lopatky zpět. Nohy vrať kontrolovaně bez prohnutí v bedrech.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Hluboký střed těla',knees:'Bez zátěže kolen'},
    breath:{inhale:'Plynule během pulzů',exhale:'Plynule během pulzů',tempo:'Malé kontrolované kmity'},
    recommendations:{
      feel:'Hluboké břicho, kontrolu dechu a stabilní bedra při malých pulzech natažených paží.',
      watch:['Krk nech dlouhý a bradu netlač k hrudníku.','Ramena drž daleko od uší.','Bedra udrž stabilní a paže kmitají jen v malém rozsahu.'],
      mistakes:['Zadržování dechu.','Přetěžování krku.','Zvedání ramen k uším.','Příliš velké kmity paží nebo prohýbání beder.']
    }
  },
  inner_thigh:{
    start:'Pilates%20Assets/02_Exercise_Cards/Inner%20Thigh%20Lift/inner_thigh_lift_start.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Inner%20Thigh%20Lift/inner_thigh_lift_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Inner%20Thigh%20Lift/inner_thigh_lift_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Inner%20Thigh%20Lift/inner_thigh_lift_guide_card_v01.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Inner%20Thigh%20Lift/inner_thigh_lift_step_by_step_v01.png?v=59198sourcebatch9',
    subtitle:'Vnitřní stehna • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Spodní noha natažená',photo:'start'},
      {n:2,title:'ZDVIH',caption:'Několik centimetrů',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na bok. Spodní nohu nech nataženou, horní pokrč a chodidlo polož před spodní koleno. Hlava je pohodlně opřená o paži.',photo:'start'},
      {title:'ZVEDNUTÍ SPODNÍ NOHY',text:'Zpevni střed těla a pomalu zvedni spodní nataženou nohu několik centimetrů nad podložku. Pánev zůstává stabilní.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'Pomalu spusť spodní nohu zpět k podložce. Pokračuj plynule bez švihu a potom vystřídej stranu.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Vnitřní stehna',knees:'Bez tlaku na kolena'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při zvednutí spodní nohy',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci vnitřního stehna spodní nohy při stabilní pánvi a malém kontrolovaném pohybu.',
      watch:['Pánev drž stabilní a neotáčej se dozadu.','Spodní nohu zvedej jen několik centimetrů.','Po dokončení dávky vystřídej stranu.'],
      mistakes:['Švihání spodní nohou.','Zvedání nohy příliš vysoko.','Otáčení pánve dozadu.','Napětí v krku a ramenou.']
    }
  },
  legraises:{
    start:'Pilates%20Assets/02_Exercise_Cards/Leg%20Raises/leg_raises_start.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Leg%20Raises/leg_raises_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Leg%20Raises/leg_raises_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Leg%20Raises/leg_raises_guide_card_v01.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Leg%20Raises/leg_raises_step_by_step_v01.png?v=59198sourcebatch9',
    subtitle:'Spodní břicho • stabilita trupu',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy vzhůru',photo:'start'},
      {n:2,title:'SPOUŠTĚNÍ',caption:'Kontrolovaně dolů',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Pomalu vzhůru',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na záda, paže nech podél těla a obě nohy natáhni vzhůru. Bedra drž opřená o podložku.',photo:'start'},
      {title:'SPOUŠTĚNÍ NOHOU',text:'S nádechem spouštěj obě natažené nohy pouze do výšky, ve které udržíš bedra na podložce.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S výdechem vrať nohy pomalu vzhůru. Pohyb veď bez švihu a pánev nech stabilní.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Spodní břicho',knees:'Bez zátěže kolen'},
    breath:{inhale:'Při spouštění nohou',exhale:'Při návratu vzhůru',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci spodní části břicha při stabilní pánvi a bedrech opřených o podložku.',
      watch:['Bedra drž po celou dobu na podložce.','Obě nohy spouštěj stejně vysoko a pomalu.','Rozsah zmenši, pokud se bedra začnou odlepovat.'],
      mistakes:['Odlepení beder od podložky.','Spuštění nohou příliš nízko.','Švihání nohama.','Zvedání ramen nebo napětí v krku.']
    }
  },
  spine:{
    start:'Pilates%20Assets/02_Exercise_Cards/Spine%20Stretch/spine_stretch_start.png?v=59199sourcebatch3',
    hero:'Pilates%20Assets/02_Exercise_Cards/Spine%20Stretch/spine_stretch_hero.png?v=59199sourcebatch3',
    end:'Pilates%20Assets/02_Exercise_Cards/Spine%20Stretch/spine_stretch_start.png?v=59199sourcebatch3',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Spine%20Stretch/spine_stretch_guide_card_v01.png?v=59199sourcebatch3',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Spine%20Stretch/spine_stretch_step_by_step_v01.png?v=59199sourcebatch3',
    subtitle:'Záda • střed těla • mobilita páteře',
    miniSteps:[
      {n:1,title:'START',caption:'Vzpřímený sed',photo:'start'},
      {n:2,title:'PROTAŽENÍ',caption:'Zakulať páteř',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět do vzpřímení',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Sedni si vzpřímeně, nohy natáhni před sebe a chodidla dej do flexe. Paže natáhni vpřed ve výšce ramen.',photo:'start'},
      {title:'ZAKULACENÍ PÁTEŘE',text:'S výdechem skloň hlavu a postupně zakulacuj páteř. Paže veď vpřed a ramena drž daleko od uší.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem se postupně vrať do vzpřímeného sedu. Páteř znovu vytáhni vzhůru a zachovej stabilní pánev.',photo:'end'}
    ],
    info:{difficulty:'Lehké',focus:'Záda / střed těla',knees:'Bez tlaku na kolena'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při zakulacení a pohybu vpřed',tempo:'Pomalu a plynule'},
    recommendations:{
      feel:'Plynulé zakulacení a protažení páteře při stabilní pánvi a uvolněných ramenou.',
      watch:['Pánev drž stabilní.','Ramena nech daleko od uší.','Pohyb veď zakulacením páteře, ne pouze předklonem z kyčlí.'],
      mistakes:['Předklon pouze z kyčlí.','Ramena vytažená k uším.','Přetahování pohybu silou.','Ztráta stabilní polohy pánve.']
    }
  },
  sphinx:{
    start:'Pilates%20Assets/02_Exercise_Cards/Sphinx%20Stretch/sphinx_stretch_start.png?v=59199sourcebatch3',
    hero:'Pilates%20Assets/02_Exercise_Cards/Sphinx%20Stretch/sphinx_stretch_start.png?v=59199sourcebatch3',
    end:'Pilates%20Assets/02_Exercise_Cards/Sphinx%20Stretch/sphinx_stretch_start.png?v=59199sourcebatch3',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Sphinx%20Stretch/sphinx_stretch_guide_card_v01.png?v=59199sourcebatch3',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Sphinx%20Stretch/sphinx_stretch_step_by_step_v01.png?v=59199sourcebatch3',
    subtitle:'Záda • hrudník • mobilita páteře',
    miniSteps:[
      {n:1,title:'NASTAVENÍ',caption:'Leh na břiše',photo:'start'},
      {n:2,title:'SFINGA',caption:'Opři se o předloktí',photo:'hero'},
      {n:3,title:'VÝDRŽ',caption:'Uvolni ramena',photo:'end'}
    ],
    steps:[
      {title:'NASTAVENÍ',text:'Lehni si na břicho a natáhni nohy dozadu. Předloktí polož na podložku a lokty nastav přibližně pod ramena.',photo:'start'},
      {title:'SFINGA',text:'Opři se do předloktí a jemně zvedni hrudník. Pánev a stehna nech na podložce a ramena drž daleko od uší.',photo:'hero'},
      {title:'VÝDRŽ',text:'Prodluž páteř, krk nech přirozeně a v pozici klidně dýchej. Záklon zvětšuj jen do příjemného rozsahu.',photo:'end'}
    ],
    info:{difficulty:'Lehké',focus:'Záda / hrudník',knees:'Bez tlaku na kolena'},
    breath:{inhale:'Prodlužuj páteř a otevírej hrudník',exhale:'Uvolni ramena a drž pozici',tempo:'Statická výdrž'},
    recommendations:{
      feel:'Jemné otevření hrudníku a protažení přední strany těla bez tlaku v bedrech.',
      watch:['Ramena drž daleko od uší.','Pánev a stehna nech na podložce.','Záklon zvětšuj pouze do příjemného rozsahu.'],
      mistakes:['Ramena vytažená k uším.','Zaklánění hlavy.','Násilné prohnutí v bedrech.','Zvedání pánve nebo stehen z podložky.']
    }
  },
  mermaid:{
    start:'Pilates%20Assets/02_Exercise_Cards/Mermaid%20Stretch/mermaid_stretch_start.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Mermaid%20Stretch/mermaid_stretch_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Mermaid%20Stretch/mermaid_stretch_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Mermaid%20Stretch/mermaid_stretch_guide_card_v01.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Mermaid%20Stretch/mermaid_stretch_step_by_step_v01.png?v=59198sourcebatch9',
    subtitle:'Bok trupu • mobilita páteře',
    miniSteps:[
      {n:1,title:'START',caption:'Vzpřímený sed',photo:'start'},
      {n:2,title:'BOČNÍ ÚKLON',caption:'Paže nad hlavou',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Plynule zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Sedni si vzpřímeně, obě kolena pokrč na jednu stranu. Jednu ruku lehce opři o podložku.',photo:'start'},
      {title:'BOČNÍ ÚKLON',text:'S výdechem se ukláněj k opěrné ruce. Opačnou paži protáhni obloukem nad hlavou.',photo:'hero'},
      {title:'NÁVRAT',text:'S nádechem se plynule vrať do vzpřímeného sedu. Pánev zůstává stabilní.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Bok trupu / páteř',knees:'Pohodlný rozsah'},
    breath:{inhale:'Ve vzpřímeném sedu a při návratu',exhale:'Do bočního úklonu',tempo:'Pomalu a plynule'},
    recommendations:{
      feel:'Příjemné protažení boku trupu při vzpřímené a stabilní pánvi.',
      watch:['Sedací kosti drž co nejvíce na podložce.','Ramena nech daleko od uší a hrudník směřuj dopředu.','Protahuj se pouze do příjemného rozsahu.'],
      mistakes:['Otáčení trupu.','Předklánění místo bočního úklonu.','Zvedání ramene k uchu.','Tlačení do bolestivého rozsahu.']
    }
  },
  plie:{
    start:'Pilates%20Assets/02_Exercise_Cards/Plie%20Squat/plie_squat_start.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Plie%20Squat/plie_squat_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Plie%20Squat/plie_squat_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Plie%20Squat/plie_squat_guide_card_v01.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Plie%20Squat/plie_squat_step_by_step_v01.png?v=59198sourcebatch9',
    subtitle:'Hýždě • stehna • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Široký stoj',photo:'start'},
      {n:2,title:'PLIÉ DŘEP',caption:'Kolena ke špičkám',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Vzpřímený stoj',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POSTOJ',text:'Postav se do širokého postoje. Špičky vytoč mírně ven, paty nech na podložce, pánev drž neutrální a trup vzpřímený.',photo:'start'},
      {title:'PLIÉ DŘEP',text:'S nádechem pokrč kolena ve směru špiček. Klesej plynule jen do bezpečné hloubky a paty drž na podložce.',photo:'hero'},
      {title:'NÁVRAT DO STOJE',text:'S výdechem zatlač chodidla do podložky a plynule narovnej kolena. Pánev drž neutrální a trup stále vzpřímený.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hýždě / stehna',knees:'Bezpečný rozsah'},
    breath:{inhale:'Při klesání',exhale:'Při návratu do stoje',tempo:'Plynule a kontrolovaně'},
    recommendations:{
      feel:'Práci hýždí a stehen při stabilní pánvi a vzpřímeném trupu.',
      watch:['Kolena veď ve směru špiček.','Paty nech po celou dobu na podložce.','Klesej pouze do bezpečného rozsahu.'],
      mistakes:['Vtáčení kolen dovnitř.','Zvedání pat.','Příliš hluboký dřep.','Předklánění nebo podsazování pánve.']
    }
  },
  rollup:{
    start:'Pilates%20Assets/02_Exercise_Cards/Roll%20Up/roll_up_start.png?v=59200rollupsideplank',
    hero:'Pilates%20Assets/02_Exercise_Cards/Roll%20Up/roll_up_hero.png?v=59200rollupsideplank',
    end:'Pilates%20Assets/02_Exercise_Cards/Roll%20Up/roll_up_start.png?v=59200rollupsideplank',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Roll%20Up/roll_up_guide_card_v01.png?v=59200rollupsideplank',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Roll%20Up/roll_up_step_by_step_v01.png?v=59200rollupsideplank',
    subtitle:'Střed těla • kontrola páteře',
    miniSteps:[
      {n:1,title:'START',caption:'Leh na zádech',photo:'start'},
      {n:2,title:'ROLOVÁNÍ',caption:'Paže vpřed',photo:'hero'},
      {n:3,title:'SED',caption:'Kontrolované dokončení',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ LEH',text:'Lehni si na záda. Nohy natáhni a drž těsně vedle sebe. Paže veď za hlavu a střed těla jemně zpevni.',photo:'start'},
      {title:'ROLOVÁNÍ VZHŮRU',text:'S výdechem zvedej hlavu, ramena a páteř obratel po obratli. Paže veď plynule vpřed a nohy nech na podložce.',photo:'hero'},
      {title:'SED A NÁVRAT',text:'Dokonči pohyb v kontrolovaném sedu s pažemi vpřed. Poté se pomalu obratel po obratli vrať do výchozí polohy.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / páteř',knees:'Nohy na podložce'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při rolování vzhůru',tempo:'Obratel po obratli'},
    recommendations:{
      feel:'Práci středu těla a plynulé postupné rolování páteře bez švihu.',
      watch:['Nohy drž po celou dobu na podložce.','Páteř roluj postupně obratel po obratli.','Ramena drž daleko od uší.'],
      mistakes:['Použití švihu.','Zvedání nohou z podložky.','Trhavý pohyb páteře.','Ramena vytažená k uším.']
    }
  },
  plank:{
    start:'Pilates%20Assets/02_Exercise_Cards/Forearm%20Plank/forearm_plank_start.png?v=59195visual4',
    hero:'Pilates%20Assets/02_Exercise_Cards/Forearm%20Plank/forearm_plank_start.png?v=59195visual4',
    end:'Pilates%20Assets/02_Exercise_Cards/Forearm%20Plank/forearm_plank_start.png?v=59195visual4',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Forearm%20Plank/forearm_plank_guide_card_v01.png?v=59195visual4',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Forearm%20Plank/forearm_plank_step_by_step_v01.png?v=59195visual4',
    subtitle:'Střed těla • ramena • hýždě',
    miniSteps:[
      {n:1,title:'START',caption:'Lokty pod rameny',photo:'start'},
      {n:2,title:'VÝDRŽ',caption:'Tělo v jedné linii',photo:'hero'},
      {n:3,title:'KONEC VÝDRŽE',caption:'Potom polož kolena',photo:'end'}
    ],
    steps:[
      {title:'START',text:'Opři se o předloktí, lokty dej přímo pod ramena a natáhni nohy dozadu.',photo:'start'},
      {title:'VÝDRŽ',text:'Zapři špičky do podložky, zpevni břicho a hýždě a drž tělo v jedné dlouhé linii.',photo:'hero'},
      {title:'KONEC VÝDRŽE',text:'Plynule dýchej až do konce výdrže. Potom polož kolena kontrolovaně na podložku.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / ramena',knees:'Bez zátěže kolen'},
    breath:{inhale:'Plynule do žeber',exhale:'Plynule bez zadržení',tempo:'Statická výdrž'},
    recommendations:{
      feel:'Aktivní střed těla, ramena a hýždě při stabilní časové výdrži.',
      watch:['Lokty drž přímo pod rameny.','Tělo drž v jedné dlouhé linii.','Hlavu a krk drž neutrálně a ramena daleko od uší.'],
      mistakes:['Propadnutí v bedrech.','Příliš vysoko zvednutá pánev.','Ramena vytažená k uším.','Zadržování dechu.']
    }
  },
  tap:{
    start:'Pilates%20Assets/02_Exercise_Cards/Plank%20Shoulder%20Taps/plank_shoulder_taps_start.png?v=59198sourcebatch9',
    hero:'Pilates%20Assets/02_Exercise_Cards/Plank%20Shoulder%20Taps/plank_shoulder_taps_hero.png?v=59198sourcebatch9',
    end:'Pilates%20Assets/02_Exercise_Cards/Plank%20Shoulder%20Taps/plank_shoulder_taps_start.png?v=59198sourcebatch9',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Plank%20Shoulder%20Taps/plank_shoulder_taps_guide_card_v01.png?v=59198sourcebatch9',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Plank%20Shoulder%20Taps/plank_shoulder_taps_step_by_step_v01.png?v=59198sourcebatch9',
    subtitle:'Střed těla • ramena • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Vysoký plank',photo:'start'},
      {n:2,title:'DOTYK',caption:'Opačné rameno',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Dlaň pod rameno',photo:'start'}
    ],
    steps:[
      {title:'VYSOKÉ PRKNO',text:'Zaujmi vysoký plank. Dlaně polož pod ramena a chodidla dej mírně šíře než boky. Tělo drž v jedné dlouhé linii.',photo:'start'},
      {title:'DOTYK RAMENE',text:'Zpevni břicho a s výdechem zvedni jednu ruku. Kontrolovaně se dotkni opačného ramene a pánev drž klidnou.',photo:'hero'},
      {title:'VYSTŘÍDÁNÍ STRAN',text:'Vrať dlaň pod rameno a proveď pohyb druhou rukou. Boky drž stále co nejvíce bez pohybu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / ramena',knees:'Bez zátěže kolen'},
    breath:{inhale:'Při návratu dlaně',exhale:'Při dotyku ramene',tempo:'Pomalu a střídavě'},
    recommendations:{
      feel:'Aktivní střed těla a ramena při stabilní pánvi a kontrolovaném střídání rukou.',
      watch:['Dlaně drž přímo pod rameny.','Pánev a boky drž co nejvíce bez pohybu.','Hlavu nech v prodloužení páteře.'],
      mistakes:['Otáčení nebo houpání pánve.','Propadnutí v bedrech.','Propadnutí mezi rameny.','Příliš úzký postoj chodidel.']
    }
  },
  supine_twist:{
    start:'Pilates%20Assets/02_Exercise_Cards/Supine%20Twist/supine_twist_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Supine%20Twist/supine_twist_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Supine%20Twist/supine_twist_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Supine%20Twist/supine_twist_guide_card_v01.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Supine%20Twist/supine_twist_step_by_step_v01.png?v=59206sourcebatch',
    subtitle:'Pas • záda • mobilita páteře',
    miniSteps:[
      {n:1,title:'START',caption:'Kolena uprostřed',photo:'start'},
      {n:2,title:'ROTACE',caption:'Kolena do strany',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět do středu',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Paže otevři do stran a ramena uvolni.',photo:'start'},
      {title:'KOLENA DO STRANY',text:'S výdechem spouštěj obě kolena společně do strany. Pánev nech přirozeně následovat pohyb.',photo:'hero'},
      {title:'OTEVŘENÝ HRUDNÍK',text:'Kolena drž u sebe a obě ramena nech na podložce. Hrudník zůstává otevřený vzhůru.',photo:'hero'},
      {title:'NÁVRAT A VYSTŘÍDÁNÍ',text:'S nádechem vrať kolena do středu. Poté stejný pohyb proveď kontrolovaně na opačnou stranu.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Pas / záda',knees:'Kolena drž u sebe'},
    breath:{inhale:'Ve středu a při návratu',exhale:'Při spouštění kolen',tempo:'Pomalu a bez švihu'},
    recommendations:{
      feel:'Jemné uvolnění zad, pasu a páteře při otevřeném hrudníku.',
      watch:['Kolena drž u sebe.','Obě ramena nech na podložce.','Rozsah zmenši při nepříjemném tahu nebo bolesti.'],
      mistakes:['Rozdělování kolen.','Zvedání opačného ramene.','Švihový pohyb.','Tlačení kolen silou k podložce.']
    }
  },
  swan:{
    start:'Pilates%20Assets/02_Exercise_Cards/Swan%20Prep/swan_prep_start_v01.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Swan%20Prep/swan_prep_hero_v01.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Swan%20Prep/swan_prep_start_v01.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Swan%20Prep/swan_prep_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Swan%20Prep/swan_prep_step_by_step_v01.png',
    subtitle:'Záda • držení těla • otevření hrudníku',
    miniSteps:[
      {n:1,title:'START',caption:'Výchozí poloha',photo:'start'},
      {n:2,title:'ZVEDNI HRUDNÍK',caption:'Nízký kontrolovaný zdvih',photo:'hero'},
      {n:3,title:'ZPĚT',caption:'Pomalu polož trup',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na břicho, nohy natáhni a nárty nech na podložce. Dlaně polož vedle ramen a lokty drž u těla.',photo:'start'},
      {title:'PRODLOUŽENÍ PÁTEŘE',text:'Stáhni ramena od uší, prodluž temeno hlavy vpřed a aktivuj střed těla. Pánev a stehna zůstávají opřené.',photo:'hero'},
      {title:'NÍZKÝ ZDVIH HRUDNÍKU',text:'S výdechem zvedni hlavu a hrudník jen nízko nad podložku. Lokty nech pokrčené a pohled směřuj šikmo dolů.',photo:'hero'},
      {title:'NÁVRAT DOLŮ',text:'S nádechem trup pomalu polož zpět. Udržuj dlouhý krk a pohyb stále kontroluj.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Záda / držení těla',knees:'Bez zátěže kolen'},
    breath:{inhale:'V dolní poloze a při návratu',exhale:'Při zvednutí hrudníku',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Posílení zad, otevření hrudníku a lepší držení těla při dlouhé páteři.',
      watch:['Ramena drž daleko od uší.','Pánev a stehna nech na podložce.','Hlavu drž v prodloužení páteře a zvedej se jen nízko.'],
      mistakes:['Zaklánění hlavy.','Zvedání ramen k uším.','Tlačení do vysoké kobry.','Nadměrné prohýbání beder.']
    }
  },
  knee_pushup:{
    start:'Pilates%20Assets/02_Exercise_Cards/Knee%20Push-Up/knee_push_up_start.png?v=59193visual5',
    hero:'Pilates%20Assets/02_Exercise_Cards/Knee%20Push-Up/knee_push_up_hero.png?v=59193visual5',
    end:'Pilates%20Assets/02_Exercise_Cards/Knee%20Push-Up/knee_push_up_start.png?v=59193visual5',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Knee%20Push-Up/knee_push_up_guide_card_v01.png?v=59193visual5',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Knee%20Push-Up/knee_push_up_step_by_step_v01.png?v=59193visual5',
    subtitle:'Paže • hrudník • střed těla',
    miniSteps:[
      {n:1,title:'START',caption:'Výchozí poloha',photo:'start'},
      {n:2,title:'DOLŮ',caption:'Kontrolovaně k podložce',photo:'hero'},
      {n:3,title:'ZPĚT',caption:'Vytlač se vzhůru',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Opři se o dlaně a kolena. Dlaně měj pod rameny, střed těla aktivní a hlavu v prodloužení páteře.',photo:'start'},
      {title:'POHYB DOLŮ',text:'S nádechem pokrč lokty šikmo dozadu a kontrolovaně spouštěj hrudník k podložce.',photo:'hero'},
      {title:'PEVNÁ OSA TĚLA',text:'Pánev drž v jedné ose s trupem. Neprohýbej bedra, nezvedej boky a nepokládej hrudník na podložku.',photo:'hero'},
      {title:'NÁVRAT VZHŮRU',text:'S výdechem zatlač do dlaní, propni paže bez zamykání loktů a vrať se do výchozí polohy.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Horní část těla',knees:'Opora o kolena'},
    breath:{inhale:'Při pohybu dolů',exhale:'Při vytlačení vzhůru',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci paží, hrudníku a středu těla při pevné ose od kolen až k hlavě.',
      watch:['Dlaně drž pod rameny.','Pánev drž v jedné ose s trupem.','Lokty veď šikmo dozadu a ramena nech daleko od uší.'],
      mistakes:['Propadnutí v bedrech.','Zvedání pánve.','Rozevírání loktů do stran.','Padání hlavy dolů.']
    }
  },
  chest_press:{
    start:'Pilates%20Assets/02_Exercise_Cards/Chest%20Press/chest_press_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Chest%20Press/chest_press_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Chest%20Press/chest_press_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Chest%20Press/chest_press_guide_card_v01.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Chest%20Press/chest_press_step_by_step_v01.png?v=59206sourcebatch',
    miniSteps:[
      {n:1,title:'START',caption:'Činky u hrudníku',photo:'start'},
      {n:2,title:'TLAK NAHORU',caption:'Činky nad hrudník',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POZICE',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Činky drž u hrudníku.',photo:'start'},
      {title:'TLAK NAHORU',text:'S výdechem vytlač činky nad hrudník. Zápěstí drž rovně, paže veď kontrolovaně a bedra nech klidně na podložce.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať činky k hrudníku. Lokty veď asi 45° od trupu a pohyb zastav lehkým dotykem paží o podložku.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hrudník / paže',knees:'Šetrné ke kolenům'},
    breath:{inhale:'Při návratu',exhale:'Při vytlačení',tempo:'Kontrolovaně'},
    recommendations:{
      feel:'Práci v hrudníku, ramenou a tricepsech bez napětí v krku.',
      watch:['Zápěstí drž rovně.','Ramena nech daleko od uší.','Bedra neprohýbej a pohyb veď kontrolovaně.'],
      mistakes:['Zvedání ramen k uším.','Prohýbání beder.','Odražení loktů od podložky.']
    }
  },
  triceps_kickback:{
    start:'Pilates%20Assets/02_Exercise_Cards/Triceps%20Kickback/triceps_kickback_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Triceps%20Kickback/triceps_kickback_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Triceps%20Kickback/triceps_kickback_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Triceps%20Kickback/triceps_kickback_guide_card_v01.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Triceps%20Kickback/triceps_kickback_step_by_step_v01.png?v=59206sourcebatch',
    subtitle:'Triceps • zadní strana paží • činky',
    miniSteps:[
      {n:1,title:'START',caption:'Lokty u těla',photo:'start'},
      {n:2,title:'PROPNUTÍ PAŽÍ',caption:'Předloktí dozadu',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'START',text:'Postav se stabilně a lehce se předkloň. Zpevni střed těla, drž záda neutrální a lokty přitáhni k trupu.',photo:'start'},
      {title:'PROPNUTÍ PAŽÍ',text:'Bez pohybu nadloktí propni předloktí dozadu. Lokty zůstávají u těla.',photo:'hero'},
      {title:'KONTROLA POHYBU',text:'Krátce pohyb kontroluj v krajní poloze. Ramena drž dole a trup stabilní.',photo:'hero'},
      {title:'NÁVRAT',text:'Kontrolovaně pokrč lokty a vrať činky do výchozí polohy. Poté pokračuj dalším opakováním.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Triceps / paže',knees:'Stabilní stoj'},
    breath:{inhale:'Při kontrolovaném návratu',exhale:'Při propnutí paží',tempo:'Pomalu bez švihu'},
    recommendations:{
      feel:'Zadní stranu paží při stabilním trupu, klidných ramenou a loktech držených u těla.',
      watch:['Lokty drž u těla a během pohybu neposouvej nadloktí.','Záda drž neutrální a střed těla aktivní.','Činky veď kontrolovaně bez švihu.'],
      mistakes:['Zvedání ramen k uším.','Prohýbání beder.','Houpání trupem.','Pohyb nadloktí dopředu a dozadu.']
    }
  },
  chest_fly:{
    start:'Pilates%20Assets/02_Exercise_Cards/Chest%20Fly/chest_fly_start.png?v=59206sourcebatch',
    hero:'Pilates%20Assets/02_Exercise_Cards/Chest%20Fly/chest_fly_hero.png?v=59206sourcebatch',
    end:'Pilates%20Assets/02_Exercise_Cards/Chest%20Fly/chest_fly_start.png?v=59206sourcebatch',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Chest%20Fly/chest_fly_guide_card_v01.png?v=59206sourcebatch',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Chest%20Fly/chest_fly_step_by_step_v01.png?v=59206sourcebatch',
    subtitle:'Hrudník • ramena',
    miniSteps:[
      {n:1,title:'START',caption:'Činky nad hrudníkem',photo:'start'},
      {n:2,title:'OTEVŘENÍ',caption:'Paže kontrolovaně do stran',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Stejným obloukem vzhůru',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, pokrč kolena a chodidla polož na podložku. Činky drž nad hrudníkem a lokty nech po celou dobu lehce pokrčené.',photo:'start'},
      {title:'OTEVŘENÍ PAŽÍ',text:'S nádechem otevírej paže kontrolovaně do stran po oblouku. Lokty nech mírně pokrčené a ramena drž daleko od uší.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S výdechem vrať činky stejným obloukem zpět nad hrudník. Zápěstí drž rovně a pohyb veď plynule bez švihu.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hrudník / ramena',knees:'Bez zátěže kolen'},
    breath:{inhale:'Při otevírání paží',exhale:'Při návratu nad hrudník',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci prsních svalů a lehké protažení hrudníku při kontrolovaném rozevření paží.',
      watch:['Lokty nech mírně pokrčené.','Ramena drž daleko od uší.','Bedra a pánev drž stabilní.'],
      mistakes:['Propnutí loktů.','Příliš hluboké spuštění paží.','Zalomení zápěstí.','Švih nebo zvedání ramen k uším.']
    }
  },
  tabletop_crunch:{
    start:'Pilates%20Assets/02_Exercise_Cards/Tabletop%20Crunch/tabletop_crunch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Tabletop%20Crunch/tabletop_crunch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Tabletop%20Crunch/tabletop_crunch_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Tabletop%20Crunch/tabletop_crunch_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Tabletop%20Crunch/tabletop_crunch_step_by_step_v01.png',
    subtitle:'Přímé břišní svaly • stabilita středu těla',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy v tabletop',photo:'start'},
      {n:2,title:'ZKRÁCENÍ',caption:'Lopatky nad podložkou',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, zvedni nohy do tabletop a ruce lehce polož za hlavu. Lokty nech otevřené.',photo:'start'},
      {title:'KONTROLOVANÉ ZKRÁCENÍ',text:'S výdechem zvedni hlavu, ramena a lopatky. Nohy i pánev drž bez pohybu.',photo:'hero'},
      {title:'POMALÝ NÁVRAT',text:'S nádechem spusť trup zpět bez švihu a tahání za hlavu. Vrať se do START.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Přímé břišní svaly',knees:'Nohy v tabletop'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí trupu',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci přímého břišního svalu při stabilních nohách a pánvi.',
      watch:['Nohy i pánev drž stabilní.','Lokty nech otevřené.','Pohyb veď břichem bez švihu.'],
      mistakes:['Tahání hlavy rukama.','Zavírání loktů.','Rozhoupání trupu.','Pohyb nohou nebo pánve.']
    }
  },
  double_crunch:{
    start:'Pilates%20Assets/02_Exercise_Cards/Double%20Crunch/double_crunch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Double%20Crunch/double_crunch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Double%20Crunch/double_crunch_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Double%20Crunch/double_crunch_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Double%20Crunch/double_crunch_step_by_step_v01.png',
    subtitle:'Přímé břišní svaly • kontrola pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy v tabletop',photo:'start'},
      {n:2,title:'ZKRÁCENÍ',caption:'Trup a pánev současně',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, zvedni nohy do tabletop a ruce lehce polož za hlavu.',photo:'start'},
      {title:'DVOJITÉ ZKRÁCENÍ',text:'S výdechem současně zvedni lopatky, přitáhni kolena k hrudníku a pánev mírně nadzvedni.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem se vrať do výchozí polohy bez švihu a tahání za hlavu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Přímé břišní svaly',knees:'Nohy v tabletop'},
    breath:{inhale:'Při návratu',exhale:'Při zkrácení',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci břicha při současném kontrolovaném pohybu trupu a pánve.',
      watch:['Pohyb veď břichem.','Pánev zvedej jen mírně.','Krk nech dlouhý.'],
      mistakes:['Tahání hlavy rukama.','Rozhoupání nohou.','Příliš velký zdvih pánve.']
    }
  },
  single_leg_stretch:{
    start:'Pilates%20Assets/02_Exercise_Cards/Single%20Leg%20Stretch/single_leg_stretch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Single%20Leg%20Stretch/single_leg_stretch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Single%20Leg%20Stretch/single_leg_stretch_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Single%20Leg%20Stretch/single_leg_stretch_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Single%20Leg%20Stretch/single_leg_stretch_step_by_step_v01.png',
    subtitle:'Břicho • stabilita pánve • koordinace',
    miniSteps:[
      {n:1,title:'START',caption:'Jedno koleno u hrudníku',photo:'start'},
      {n:2,title:'VÝMĚNA',caption:'Plynulé střídání nohou',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Zpět do START',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, zvedni hlavu a lopatky. Jedno koleno přitáhni k hrudníku a druhou nohu natáhni šikmo nad podložku.',photo:'start'},
      {title:'PLYNULÁ VÝMĚNA',text:'Vystřídej nohy a současně přesuň ruce na holeň pokrčené nohy. Trup drž ve stejné výšce.',photo:'hero'},
      {title:'STABILNÍ STŘED',text:'Pokračuj plynule bez pohybu pánve a bez spouštění natažené nohy příliš nízko.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Břicho a stabilita pánve',knees:'Bez tlaku na kolena'},
    breath:{inhale:'Plynule mezi výměnami',exhale:'Při přitažení kolena',tempo:'Plynule a kontrolovaně'},
    recommendations:{
      feel:'Stálou práci břicha při stabilní pánvi a střídání nohou.',
      watch:['Pánev drž bez pohybu.','Trup zůstává ve stejné výšce.','Ramena drž daleko od uší.'],
      mistakes:['Houpání pánve.','Spuštění nohy příliš nízko.','Tahání za pokrčenou nohu.']
    }
  },
  straight_leg_raise:{
    start:'Pilates%20Assets/02_Exercise_Cards/Straight%20Leg%20Raise/straight_leg_raise_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Straight%20Leg%20Raise/straight_leg_raise_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Straight%20Leg%20Raise/straight_leg_raise_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Straight%20Leg%20Raise/straight_leg_raise_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Straight%20Leg%20Raise/straight_leg_raise_step_by_step_v01.png',
    subtitle:'Kvadriceps • ohybače kyčle • stabilita středu těla',
    miniSteps:[
      {n:1,title:'START',caption:'Jedna noha natažená',photo:'start'},
      {n:2,title:'ZVEDNUTÍ',caption:'Pohyb vychází z kyčle',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda. Jednu nohu pokrč a chodidlo opři o podložku, druhou nohu natáhni.',photo:'start'},
      {title:'KONTROLOVANÉ ZVEDNUTÍ',text:'S výdechem zvedni nataženou nohu z kyčle. Pánev drž rovně a bedra stabilní.',photo:'hero'},
      {title:'POMALÝ NÁVRAT',text:'S nádechem spusť nohu kontrolovaně zpět. Po dokončení dávky vystřídej strany.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Kvadriceps / ohybače kyčle',knees:'Bez tlaku na kolena'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci přední strany stehna a ohybačů kyčle při stabilní pánvi.',
      watch:['Pánev drž rovně.','Pracovní koleno nech natažené.','Bedra neprohýbej.'],
      mistakes:['Švih nohou.','Zvedání pánve.','Pokrčení pracovního kolena.']
    }
  },
  double_leg_stretch:{
    start:'Pilates%20Assets/02_Exercise_Cards/Double%20Leg%20Stretch/double_leg_stretch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Double%20Leg%20Stretch/double_leg_stretch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Double%20Leg%20Stretch/double_leg_stretch_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Double%20Leg%20Stretch/double_leg_stretch_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Double%20Leg%20Stretch/double_leg_stretch_step_by_step_v01.png',
    subtitle:'Střed těla • kontrola pánve • dlouhé páky',
    miniSteps:[
      {n:1,title:'START',caption:'Výchozí poloha',photo:'start'},
      {n:2,title:'PROTAŽENÍ',caption:'Paže a nohy od sebe',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně zpět',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda a zpevni střed těla. Paže a nohy drž připravené k pohybu.',photo:'start'},
      {title:'PROTAŽENÍ',text:'S výdechem natáhni paže a nohy v bezpečném rozsahu bez prohnutí beder.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať paže a nohy plynule do výchozí polohy.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla',knees:'Bez tlaku na kolena'},
    breath:{inhale:'Při návratu',exhale:'Při protažení',tempo:'Pomalu a plynule'},
    recommendations:{feel:'Stabilní střed těla a kontrolovaný rozsah pohybu.',watch:['Bedra drž stabilní.','Pohyb neuspěchej.'],mistakes:['Prohnutí v bedrech.','Švihání pažemi nebo nohama.']}
  },
  supine_leg_open_close:{
    start:'Pilates%20Assets/02_Exercise_Cards/Supine%20Leg%20Open%20Close/supine_leg_open_close_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Supine%20Leg%20Open%20Close/supine_leg_open_close_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Supine%20Leg%20Open%20Close/supine_leg_open_close_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Supine%20Leg%20Open%20Close/supine_leg_open_close_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Supine%20Leg%20Open%20Close/supine_leg_open_close_step_by_step_v01.png',
    subtitle:'Vnitřní stehna • stabilita středu těla',
    miniSteps:[
      {n:1,title:'START',caption:'Nohy snožené vzhůru',photo:'start'},
      {n:2,title:'ROZNOŽENÍ',caption:'Nohy kontrolovaně do stran',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Plynule zpět k sobě',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na záda, hlavu a ramena nech položené a paže dej podél těla. Obě natažené nohy zvedni a snož.',photo:'start'},
      {title:'KONTROLOVANÉ ROZNOŽENÍ',text:'S nádechem veď obě natažené nohy pomalu do stran. Pánev drž klidnou a bedra stabilní na podložce.',photo:'hero'},
      {title:'PLYNULÉ SNOŽENÍ',text:'S výdechem zapoj vnitřní stehna a vrať nohy kontrolovaně zpět k sobě bez švihu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Vnitřní stehna / střed těla',knees:'Nohy natažené'},
    breath:{inhale:'Při roznožení',exhale:'Při snožení',tempo:'Pomalu a plynule'},
    recommendations:{
      feel:'Vnitřní stehna a stabilní střed těla při klidné pánvi.',
      watch:['Pánev drž klidnou.','Bedra nech stabilní na podložce.','Rozsah přizpůsob čisté kontrole pohybu.'],
      mistakes:['Odlepování beder.','Naklánění pánve.','Příliš velké roznožení.','Švihání nohama.']
    }
  },
  reverse_plank:{
    start:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Plank/reverse_plank_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Plank/reverse_plank_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Plank/reverse_plank_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Plank/reverse_plank_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Reverse%20Plank/reverse_plank_step_by_step_v01.png',
    subtitle:'Střed těla • ramena • hýždě',
    miniSteps:[
      {n:1,title:'START',caption:'Sed s dlaněmi za boky',photo:'start'},
      {n:2,title:'OBRÁCENÉ PRKNO',caption:'Pánev vzhůru',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'end'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Sedni si s nataženýma nohama a dlaně opři o podložku za boky.',photo:'start'},
      {title:'ZVEDNUTÍ PÁNVE',text:'Zatlač do dlaní a pat, zpevni břicho a hýždě a zvedni pánev.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'Ramena drž stabilní a pánev spusť pomalu zpět na podložku.',photo:'end'}
    ],
    info:{difficulty:'Střední',focus:'Střed těla / ramena',knees:'Nohy natažené'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí pánve',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Střed těla, hýždě, ramena a zadní stranu paží.',
      watch:['Ramena drž stabilní.','Tělo vytáhni do dlouhé linie.','Krk nech přirozeně prodloužený.'],
      mistakes:['Propadání mezi rameny.','Přehnaný záklon hlavy.','Nekontrolované spuštění pánve.']
    }
  },
  prone_bent_knee_hip_extension:{
    start:'Pilates%20Assets/02_Exercise_Cards/Prone%20Bent-Knee%20Hip%20Extension/prone_bent_knee_hip_extension_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Prone%20Bent-Knee%20Hip%20Extension/prone_bent_knee_hip_extension_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Prone%20Bent-Knee%20Hip%20Extension/prone_bent_knee_hip_extension_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Prone%20Bent-Knee%20Hip%20Extension/prone_bent_knee_hip_extension_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Prone%20Bent-Knee%20Hip%20Extension/prone_bent_knee_hip_extension_step_by_step_v01.png',
    subtitle:'Hýždě • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Koleno pokrčené',photo:'start'},
      {n:2,title:'ZANOŽENÍ',caption:'Stehno mírně vzhůru',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Lehni si na břicho, hlavu polož na předloktí. Jednu nohu natáhni a druhou pokrč přibližně do 90°.',photo:'start'},
      {title:'MÍRNÉ ZANOŽENÍ',text:'S výdechem zvedni pokrčenou nohu malým kontrolovaným pohybem z kyčle. Pánev drž stabilní a bedra neutrální.',photo:'hero'},
      {title:'KONTROLOVANÝ NÁVRAT',text:'S nádechem vrať stehno pomalu na podložku. Dokonči opakování a potom vystřídej strany.',photo:'start'}
    ],
    info:{difficulty:'Lehké',focus:'Hýždě / stabilita pánve',knees:'Leh na břiše'},
    breath:{inhale:'Při návratu',exhale:'Při zvednutí nohy',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci hýždě zvedané nohy při klidné pánvi a uvolněném trupu.',
      watch:['Pánev drž stabilní a opřenou o podložku.','Koleno nech pokrčené přibližně do 90°.','Pohyb veď z kyčle malým kontrolovaným rozsahem.'],
      mistakes:['Prohýbání beder.','Vytáčení pánve.','Změna úhlu v koleni.','Švihání nohou nebo příliš vysoký zdvih.']
    }
  },
  standing_hamstring_curl_band:{
    pending:true
  },
  calf_raise:{
    pending:true
  },
  straight_leg_ball_squeeze:{
    pending:true
  },
  bridge_band:{
    pending:true
  },
  band_pull_apart:{
    pending:true
  },
  bear_hover:{
    start:'Pilates%20Assets/02_Exercise_Cards/Bear%20Hover/bear_hover_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Bear%20Hover/bear_hover_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Bear%20Hover/bear_hover_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Bear%20Hover/bear_hover_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Bear%20Hover/bear_hover_step_by_step_v01.png',
    subtitle:'Břicho • stabilita trupu',
    miniSteps:[
      {n:1,title:'START',caption:'Pozice na čtyřech',photo:'start'},
      {n:2,title:'NÍZKÝ MEDVĚDÍ VZPOR',caption:'Kolena pár cm nad podložkou',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně dolů',photo:'start'}
    ],
    steps:[
      {title:'POZICE NA ČTYŘECH',text:'Začni na všech čtyřech. Dlaně polož pod ramena, kolena pod kyčle a páteř drž neutrální.',photo:'start'},
      {title:'NÍZKÝ MEDVĚDÍ VZPOR',text:'Opři špičky, zpevni břicho a zvedni obě kolena jen několik centimetrů nad podložku.',photo:'hero'},
      {title:'STABILNÍ VÝDRŽ A NÁVRAT',text:'Pánev drž nízko, záda neutrální a plynule dýchej. Potom obě kolena kontrolovaně vrať na podložku.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Břicho / stabilita',knees:'Nízký hover'},
    breath:{inhale:'Plynule během výdrže',exhale:'Při zvednutí kolen',tempo:'Klidně bez švihu'},
    recommendations:{
      feel:'Aktivní břicho a stabilní trup při rovnoměrné opoře o obě dlaně a obě špičky.',
      watch:['Kolena drž jen několik centimetrů nad podložkou.','Pánev nech nízko a záda neutrální.','Váhu rozlož mezi dlaně a špičky a plynule dýchej.'],
      mistakes:['Zvedání pánve do stříšky.','Prohýbání beder.','Přenesení celé váhy do ramen.','Zadržování dechu.']
    }
  },
  seated_knee_circles:{
    start:'Pilates%20Assets/02_Exercise_Cards/Seated%20Knee%20Circles/seated_knee_circles_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Seated%20Knee%20Circles/seated_knee_circles_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Seated%20Knee%20Circles/seated_knee_circles_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Seated%20Knee%20Circles/seated_knee_circles_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Seated%20Knee%20Circles/seated_knee_circles_step_by_step_v01.png',
    subtitle:'Břicho • střed těla',
    miniSteps:[
      {n:1,title:'START',caption:'Stabilní sed',photo:'start'},
      {n:2,title:'KROUŽENÍ',caption:'Nohy vedou kruh',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kolena zpět k tělu',photo:'start'}
    ],
    steps:[
      {title:'VÝCHOZÍ POLOHA',text:'Sedni si, opři ruce za tělem a lehce se zakloň. Zpevni střed těla a drž trup stabilní.',photo:'start'},
      {title:'ZVEDNUTÍ NOHOU',text:'Zvedni obě chodidla nad podložku a drž kolena u sebe. Obě nohy pracují společně.',photo:'start'},
      {title:'KRUH NOHAMA',text:'Veď obě nohy kontrolovaně dopředu a dolů a pokračuj plynulou kruhovou dráhou.',photo:'hero'},
      {title:'NÁVRAT',text:'Dokonči kruh a vrať kolena zpět k tělu bez rozhoupání trupu.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Břicho / stabilita trupu',knees:'Obě nohy společně'},
    breath:{inhale:'Při návratu kolen k tělu',exhale:'Při vedení nohou vpřed',tempo:'Plynulé kontrolované kruhy'},
    recommendations:{
      feel:'Práci přední části středu těla při stabilním trupu a společném kruhovém pohybu obou nohou.',
      watch:['Trup drž co nejstabilnější.','Obě nohy veď po kruhu společně.','Nepoužívej švih ani rozhoupání těla.'],
      mistakes:['Rozhoupání trupu.','Střídavé vedení nohou.','Propadnutí v bedrech.','Příliš velký kruh bez kontroly.']
    }
  },
  half_kneeling_oblique_crunch:{
    start:'Pilates%20Assets/02_Exercise_Cards/Half-Kneeling%20Oblique%20Crunch/half_kneeling_oblique_crunch_start.png',
    hero:'Pilates%20Assets/02_Exercise_Cards/Half-Kneeling%20Oblique%20Crunch/half_kneeling_oblique_crunch_hero.png',
    end:'Pilates%20Assets/02_Exercise_Cards/Half-Kneeling%20Oblique%20Crunch/half_kneeling_oblique_crunch_start.png',
    guideCard:'Pilates%20Assets/02_Exercise_Cards/Half-Kneeling%20Oblique%20Crunch/half_kneeling_oblique_crunch_guide_card_v01.png',
    stepByStep:'Pilates%20Assets/02_Exercise_Cards/Half-Kneeling%20Oblique%20Crunch/half_kneeling_oblique_crunch_step_by_step_v01.png',
    subtitle:'Šikmé břicho • stabilita pánve',
    miniSteps:[
      {n:1,title:'START',caption:'Stabilní poloklek',photo:'start'},
      {n:2,title:'ÚKLON',caption:'Trup do strany',photo:'hero'},
      {n:3,title:'NÁVRAT',caption:'Kontrolovaně vzhůru',photo:'start'}
    ],
    steps:[
      {title:'STABILNÍ POLOKLEK',text:'Klekni si na jedno koleno, druhé chodidlo postav vpředu. Pánev drž rovně, trup vzpřímený a střed těla aktivní.',photo:'start'},
      {title:'KONTROLOVANÝ ÚKLON',text:'Jednu ruku dej za hlavu, druhou v bok. S výdechem ukloň trup do strany bez pohybu pánve.',photo:'hero'},
      {title:'NÁVRAT DO STŘEDU',text:'S nádechem se vrať do vzpřímené polohy. Přední koleno, pánev a ramena drž pod kontrolou.',photo:'start'}
    ],
    info:{difficulty:'Střední',focus:'Šikmé břicho',knees:'Stabilní poloklek'},
    breath:{inhale:'Při návratu',exhale:'Při úklonu',tempo:'Pomalu a kontrolovaně'},
    recommendations:{
      feel:'Práci šikmých břišních svalů při stabilní pánvi a kontrolovaném úklonu.',
      watch:['Pánev drž rovně a bez posunu.','Trup ukláněj čistě do strany.','Hlavu rukou nepřitahuj.'],
      mistakes:['Vytáčení nebo posouvání pánve.','Předklon či záklon trupu.','Švih a přitahování hlavy rukou.']
    }
  }
};
const exerciseMuscleCardAssignments=Object.freeze({
  abduction:'glutesThighs',
  bicycle:'coreObliques',
  bird:'coreBack',
  bear_hover:'coreShoulders',
  catcow:'back',
  chest_fly:'chestShouldersArms',
  chest_opener:'chestShouldersArms',
  chest_press:'chestShouldersArms',
  childs_pose:'back',
  clam:'glutes',
  deadbug:'core',
  double_crunch:'tabletopCore',
  double_leg_stretch:'core',
  donkey:'glutes',
  dumbbell_pullover:'chestBack',
  figure_four:'glutesThighs',
  frog:'glutesThighs',
  glute_bridge_march:'glutesCore',
  hammer_curl:'shouldersArms',
  hamstring_supine:'thighs',
  hamstring_walkouts:'glutesThighs',
  heeltaps:'coreObliques',
  half_kneeling_oblique_crunch:'coreObliques',
  hip:'glutes',
  hip_march:'glutesCore',
  hollow:'core',
  hundred:'core',
  hydrant:'glutes',
  inner_thigh:'thighs',
  knee_pushup:'chestShouldersArms',
  kneeling_hip_extension:'glutes',
  kneeling_side_plank_leg_lift:'coreShoulders',
  legraises:'core',
  mermaid:'coreObliques',
  plank:'coreShoulders',
  plie:'glutesThighs',
  press:'shouldersArms',
  prone_bent_knee_hip_extension:'glutes',
  rainbow:'glutes',
  raise:'shouldersArms',
  rdl:'glutesThighs',
  reverse_plank:'coreShoulders',
  revcrunch:'core',
  rollup:'core',
  row:'backArms',
  russian:'coreObliques',
  scissors:'core',
  seated_knee_circles:'core',
  single_leg_stretch:'core',
  sidekick:'glutesThighs',
  sideleg:'glutes',
  side_plank_knee_drive:'coreObliques',
  sideplank:'coreShoulders',
  sideplank_reach:'coreShoulders',
  sphinx:'back',
  spine:'back',
  standing_oblique:'coreObliques',
  standing_side_bend:'coreObliques',
  straight_leg_raise:'straightLegRaise',
  supine_twist:'coreObliques',
  swimming:'backArms',
  supine_leg_open_close:'thighs',
  tabletop_crunch:'tabletopCore',
  tap:'glutesThighs',
  thread:'back',
  toetap:'core',
  triceps_kickback:'shouldersArms',
});
Object.entries(exerciseMuscleCardAssignments).forEach(([exerciseId,cardKey])=>{
  const detail=referenceExerciseAssets[exerciseId];
  const card=sharedMuscleCards[cardKey];
  if(detail&&card)detail.anatomy=card;
});
Object.values(referenceExerciseAssets).forEach(detail=>{
  ['start','hero','mid','opposite','end'].forEach(field=>{
    if(detail?.[field])detail[field]=deploymentImageUrl(detail[field]);
  });
});
function detailMasterCard(k){
  const src=masterCards[k];
  if(!src) return '';
  const ex=data.exercises[k]||{};
  const alt=ex.name||'cvik';
  return `<section class="v20Card masterCardSection"><button class="masterCardOpen" type="button" data-action="open-master-card" data-src="${esc(src)}" data-alt="${esc(alt)}"><img loading="lazy" class="masterCardImg" src="${esc(src)}" alt="${esc(alt)}"></button></section>`;
}
function openMasterCard(src,alt){
  if(!src)return;
  document.querySelector('.masterLightbox')?.remove();
  app.insertAdjacentHTML('beforeend',`<div class="masterLightbox" data-action="close-master-card" role="dialog" aria-modal="true" aria-label="${esc(alt||'Kompletní karta cviku')}"><button class="masterLightboxClose" type="button" data-action="close-master-card" aria-label="Zavřít">×</button><img src="${esc(src)}" alt="${esc(alt||'Kompletní karta cviku')}"></div>`);
}
function v22ImageSrc(k){return referenceExerciseAssets[k]?.hero || deploymentImageUrl(data.exercises[k]?.image) || '';}
function noImageCue(text){
  return String(text||'')
    .replace(/\s+/g,' ')
    .replace(/^[•\-\s]+/,'')
    .split(/[.;]/)[0]
    .trim()
    .slice(0,64);
}
function noImageCues(ex){
  const raw=[
    ...(Array.isArray(ex?.shortDescription)?ex.shortDescription:[ex?.shortDescription]),
    ...(Array.isArray(ex?.instructions)?ex.instructions:[ex?.instructions]),
    ...(Array.isArray(ex?.steps)?ex.steps:[ex?.steps]),
    ...(Array.isArray(ex?.cues)?ex.cues:[ex?.cues]),
    ...(Array.isArray(ex?.how)?ex.how:[]),
    ex?.watch,
    ex?.focus,
    ...(Array.isArray(ex?.notes)?ex.notes:[ex?.notes])
  ].filter(Boolean);
  const seen=new Set();
  const cues=[];
  raw.forEach(item=>{
    const cue=noImageCue(item);
    const key=cue.toLowerCase();
    if(cue&&cue.length>4&&!seen.has(key)){
      seen.add(key);
      cues.push(cue);
    }
  });
  return cues.slice(0,4);
}
function noImage(k,c='thumb',extra=''){
  const ex=data.exercises[k]||{};
  const name=ex.name||'Cvik';
  const cues=noImageCues(ex);
  const list=cues.length?`<ul>${cues.map(cue=>`<li>${esc(cue)}</li>`).join('')}</ul>`:'';
  return `<div class="${c} noImageState" ${extra} role="img" aria-label="${esc(name)} - obrázek připravujeme"><div class="noImageInner"><div class="noImageIcon" aria-hidden="true">📷</div><strong>Obrázek připravujeme</strong><b>${esc(name)}</b>${list}<small>Obrázek bude doplněn v další aktualizaci.</small></div></div>`;
}
function img(k,c='thumb',extra=''){
  const ex=data.exercises[k];
  const src=v22ImageSrc(k);
  if(!src)return noImage(k,c,extra);
  return `<img loading="lazy" class="${c}" ${extra} src="${src}" alt="${ex.name}">`;
}

const workoutExerciseVideoSources=Object.freeze({
  bird:'Pilates%20Assets/02_Exercise_Cards/Bird%20Dog/bird_dog_loop_match_cut_v4.mp4',
  row:'Pilates%20Assets/02_Exercise_Cards/Bent%20Over%20Row/row_loop_smoother_seam_test_h264.mp4',
  rdl:'Pilates%20Assets/02_Exercise_Cards/Romanian%20Deadlift/moovka_rdl_loop_hardcut.mp4',
  rainbow:'Pilates%20Assets/02_Exercise_Cards/Rainbow%20Leg%20Raise/Moovka_Rainbow_START_HERO_END_START_preview.mp4',
  press:'Pilates%20Assets/02_Exercise_Cards/Shoulder%20Press/Moovka_Shoulder_Press_smycka_oprava.mp4',
  hydrant:'Pilates%20Assets/02_Exercise_Cards/Fire%20Hydrant/Moovka_Fire_Hydrant_loop_candidate.mp4',
  hip:'Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge/Moovka_Glute_Bridge_loop_candidate.mp4',
  donkey:'Pilates%20Assets/02_Exercise_Cards/Donkey%20Kick/Moovka_Donkey_Kick_loop_full_return_v4.mp4',
  sideleg:'Pilates%20Assets/02_Exercise_Cards/Side%20Leg%20Lift/Moovka_Side_Leg_loop_seam_v2.mp4',
  deadbug:'Pilates%20Assets/02_Exercise_Cards/Dead%20Bug/Moovka_Dead_Bug_full_return_v2.mp4',
  dumbbell_pullover:'Pilates%20Assets/02_Exercise_Cards/Dumbbell%20Pullover/Moovka_Pullover_START_HERO_START_preview.mp4',
  chest_fly:'Pilates%20Assets/02_Exercise_Cards/Chest%20Fly/Moovka_Chest_Fly_START_HERO_START_preview.mp4',
  chest_press:'Pilates%20Assets/02_Exercise_Cards/Chest%20Press/Moovka_Chest_Press_START_HERO_START_preview.mp4',
  clam:'Pilates%20Assets/02_Exercise_Cards/Clamshell/Moovka_Clamshell_speed_125_preview.mp4',
  frog:'Pilates%20Assets/02_Exercise_Cards/Frog%20Pumps/Moovka_Frog_Pumps_START_HERO_START_preview.mp4',
  heeltaps:'Pilates%20Assets/02_Exercise_Cards/Heel%20Taps/Moovka_Heel_Taps_loop_smooth.mp4',
  plie:'Pilates%20Assets/02_Exercise_Cards/Plie%20Squat/Moovka_Plie_Squat_loop_smooth.mp4',
  inner_thigh:'Pilates%20Assets/02_Exercise_Cards/Inner%20Thigh%20Lift/Moovka_Inner_Thigh_Lift_stable_soft.mp4',
  tabletop_crunch:'Pilates%20Assets/02_Exercise_Cards/Tabletop%20Crunch/Moovka_Tabletop_Crunch_soft_range.mp4',
  single_leg_stretch:'Pilates%20Assets/02_Exercise_Cards/Single%20Leg%20Stretch/Moovka_Single_Leg_Stretch_loop_smooth.mp4',
  standing_side_bend:'Pilates%20Assets/02_Exercise_Cards/Standing%20Side%20Bend/Moovka_Standing_Side_Bend_loop_alternate_cut_v3.mp4'
});
function releaseWorkoutExerciseVideo(){
  const video=activeWorkoutExerciseVideo;
  activeWorkoutExerciseVideo=null;
  if(!video)return;
  video.pause();
  video.removeAttribute('src');
  video.load();
}
function fallbackWorkoutExerciseVideo(video){
  if(!video||video.dataset.fallbackActive==='1')return;
  video.dataset.fallbackActive='1';
  const fallbackSrc=video.dataset.fallbackSrc;
  const exerciseId=video.dataset.ex;
  const exercise=data.exercises[exerciseId];
  if(activeWorkoutExerciseVideo===video)activeWorkoutExerciseVideo=null;
  video.pause();
  video.removeAttribute('src');
  video.load();
  if(!fallbackSrc){
    video.replaceWith(document.createRange().createContextualFragment(noImage(exerciseId,'bigimg','data-action="info" data-ex="'+exerciseId+'"')));
    return;
  }
  const fallback=document.createElement('img');
  fallback.className='bigimg';
  fallback.src=fallbackSrc;
  fallback.alt=exercise?.name||'Cvik';
  fallback.dataset.action='info';
  fallback.dataset.ex=exerciseId;
  video.replaceWith(fallback);
}
function activateWorkoutExerciseVideo(){
  const video=app.querySelector('.workoutExerciseVideo');
  if(!video)return;
  activeWorkoutExerciseVideo=video;
  video.muted=true;
  video.defaultMuted=true;
  video.addEventListener('error',()=>fallbackWorkoutExerciseVideo(video),{once:true});
  const playPromise=video.play();
  if(playPromise&&typeof playPromise.catch==='function')playPromise.catch(()=>fallbackWorkoutExerciseVideo(video));
}
function workoutExerciseMedia(k){
  const source=workoutExerciseVideoSources[k];
  const fallbackSrc=v22ImageSrc(k);
  if(!source||!fallbackSrc)return img(k,'bigimg','data-action="info" data-ex="'+k+'"');
  const name=data.exercises[k]?.name||'Cvik';
  return `<video class="bigimg workoutExerciseVideo" src="${esc(deploymentImageUrl(source))}" poster="${esc(fallbackSrc)}" data-fallback-src="${esc(fallbackSrc)}" data-action="info" data-ex="${esc(k)}" autoplay muted loop playsinline preload="auto" aria-label="${esc(name)} – animovaná ukázka"></video>`;
}

function detailHeroImage(k){
  const src = v22ImageSrc(k);
  if(!src)return noImage(k,'v20HeroPhoto v22HeroPhoto');
  return `<img loading="lazy" class="v20HeroPhoto v22HeroPhoto" src="${src}" alt="${data.exercises[k]?.name||'cvik'}">`;
}
function referencePhoto(ref,photo){
  if(!ref)return '';
  if(!photo)return ref.hero||'';
  return ref.photos?.[photo] || ref[photo] || photo || ref.hero || '';
}
function referenceMiniSteps(ref){
  return (ref.miniSteps||[
    {n:1,title:'START',caption:'Lehni si',photo:'start'},
    {n:2,title:'HERO',caption:'Zvedni pánev',photo:'hero'},
    {n:3,title:'START',caption:'Polož pánev',photo:'start'}
  ]).map(s=>({...s,photo:referencePhoto(ref,s.photo)}));
}
function referenceSubtitle(k,meta,ex){
  const ref=referenceExerciseAssets[k];
  return ref?.subtitle || (k==='hip' ? 'Hýždě • zadní stehna' : `${meta.area.replace(' / ',' • ')}${ex.focus?` • ${ex.focus}`:''}`);
}
function referenceHeroBlock(k){
  const ref=referenceExerciseAssets[k];
  if(!ref)return '';
  const ex=data.exercises[k]||{};
  return `<div class="referenceTopHero ${ref.preserveHeroRatio?'referenceTopHero--contain':''}"><img loading="eager" fetchpriority="high" src="${ref.hero}" alt="${esc(ex.name||'Cvik')} - hlavní poloha"></div>`;
}
function referenceAnatomyMarkup(anatomy,embedded=false){
  if(!anatomy)return '';
  const items=(Array.isArray(anatomy)?anatomy:anatomy.images||[anatomy])
    .map(item=>typeof item==='string'?{src:item}:item)
    .filter(item=>item&&item.src);
  if(!items.length)return '';
  const label=!Array.isArray(anatomy)&&anatomy.label ? `<p class="referenceAnatomyLabel">${esc(anatomy.label)}</p>` : '';
  return `<section class="referenceAnatomy${embedded?' referenceAnatomy--embedded':''}" aria-label="Zapojené svaly">
    <h3>Zapojené svaly</h3>
    <div class="referenceAnatomyFigures referenceAnatomyFigures--${items.length>1?'dual':'single'}">
      ${items.map(item=>`<img loading="lazy" src="${esc(item.src)}" alt="${esc(item.alt||'Zapojené svaly')}">`).join('')}
    </div>
    ${label}
  </section>`;
}
function referenceGuideCard(k){
  const ref=referenceExerciseAssets[k];
  if(!ref)return '';
  const ex=data.exercises[k]||{};
  const stepData=referenceMiniSteps(ref);
  const activeIndex=Math.max(0,stepData.findIndex(s=>s.photo===ref.hero));
  const steps=stepData.map((s,i)=>`<button type="button" class="referenceFlowStep${i===activeIndex?' active':''}" data-action="reference-phase" data-src="${esc(s.photo)}" data-alt="${esc(ex.name||'Cvik')} ${esc(s.title)}" aria-label="Fáze ${s.n}: ${esc(s.title)}" aria-pressed="${i===activeIndex?'true':'false'}"><div class="referenceStepPhoto"><img loading="lazy" src="${s.photo}" alt="${esc(ex.name||'Cvik')} ${esc(s.title)}"></div><b>${s.n}</b></button>`).join('');
  return `<section class="referenceGuideCard" aria-label="${esc(ex.name||'Cvik')} mini Guide Card">
    <div class="referenceFlow referenceFlow--${stepData.length}">${steps}</div>
  </section>`;
}
function selectReferencePhase(step){
  const hero=app.querySelector('.referenceTopHero img');
  if(!hero||!step?.dataset.src)return;
  hero.src=step.dataset.src;
  hero.alt=step.dataset.alt||hero.alt;
  step.closest('.referenceFlow')?.querySelectorAll('[data-action="reference-phase"]').forEach(item=>{
    const active=item===step;
    item.classList.toggle('active',active);
    item.setAttribute('aria-pressed',String(active));
  });
}
function referenceStepByStep(k){
  const ref=referenceExerciseAssets[k];
  if(!ref)return '';
  const ex=data.exercises[k]||{};
  return `<details class="referenceStepByStep" aria-label="${esc(ex.name||'Cvik')} krok za krokem">
    <summary><span>Krok za krokem</span><b aria-hidden="true">⌄</b></summary>
    <div class="referenceStepByStepContent">
    ${ref.steps.map((s,i)=>{
      const src=referencePhoto(ref,s.photo)||ref.hero;
      return `<article><div class="referenceSbsPhoto"><img loading="lazy" src="${src}" alt="${esc(ex.name||'Cvik')} ${esc(s.title)}"><b>${i+1}</b></div><strong>${esc(s.title)}</strong><span>${esc(s.text)}</span></article>${i<ref.steps.length-1?'<div class="referenceDownArrow" aria-hidden="true">↓</div>':''}`;
    }).join('')}
    </div>
  </details>`;
}
function referenceEquipmentLabel(item){
  const labels={dumbbells:'Činky',mat:'Podložka',chair:'Židle',wall:'Zeď'};
  return labels[item] || String(item||'').trim();
}
function normalizeBreathInstruction(label,text){
  const instruction=String(text||'').trim();
  if(!instruction)return '';
  const leadingCue=label==='Nádech'
    ? /^(?:nádech|nadechni|s nádechem)\s*/i
    : /^(?:výdech|vydechni|s výdechem)\s*/i;
  const normalized=instruction.replace(leadingCue,'').trim().replace(/\.\s*$/,'');
  return normalized ? normalized.charAt(0).toLocaleLowerCase('cs-CZ')+normalized.slice(1) : '';
}
function referencePracticalInfo(k,meta,ex){
  const ref=referenceExerciseAssets[k]||{};
  const equipment=[...(ref.equipment||[]),...(ex.equipment||[])]
    .map(referenceEquipmentLabel)
    .filter(Boolean);
  const uniqueEquipment=[...new Set(equipment)];
  const exhale=normalizeBreathInstruction('Výdech',ref.breath?.exhale||meta.breath);
  const breath=exhale ? `Výdech ${exhale}` : '';
  return [...uniqueEquipment,breath].filter(Boolean).join(' • ');
}
function referenceCompactInfoPanel(k,meta){
  const line=referencePracticalInfo(k,meta,data.exercises[k]||{});
  if(!line)return '';
  return `<p class="referencePracticalLine">${esc(line)}</p>`;
}
function referenceAnatomyBlock(k){
  const ref=referenceExerciseAssets[k]||{};
  return referenceAnatomyMarkup(ref.anatomy);
}
function referenceSafetyPoints(k,meta,ex){
  if(k==='rdl')return ['Drž záda rovná.','Pohyb veď z kyčlí, ne ze zad.','Kolena nech jen lehce pokrčená.'];
  const rec=referenceExerciseAssets[k]?.recommendations||{};
  if(Array.isArray(rec.watch)&&rec.watch.length)return rec.watch.slice(0,3);
  const watch=String(ex.watch||'').split(/[.!?]/).map(x=>x.trim()).filter(Boolean).map(x=>`${x}.`);
  if(watch.length)return watch.slice(0,3);
  return (meta.mistakes||[]).slice(0,3);
}
function referenceRecommendations(k,meta,ex){
  const watch=referenceSafetyPoints(k,meta,ex);
  if(!watch.length)return '';
  return `<section class="referenceRecommendations referenceSafety" aria-label="Na co si dát pozor">
    <h3>Na co si dát pozor</h3>
    <ul class="checkList">${watch.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
  </section>`;
}
function referenceSupportGrid(k,meta,ex){
  const anatomy=referenceAnatomyBlock(k);
  const safety=referenceRecommendations(k,meta,ex);
  if(!anatomy&&!safety)return '';
  return `<div class="referenceSupportGrid${anatomy&&safety?'':' referenceSupportGrid--single'}">${anatomy}${safety}</div>`;
}
const day1StepFiles={
  hip:['assets/exercises/glute_bridge_step1.jpg','assets/exercises/glute_bridge_step2.jpg','assets/exercises/glute_bridge_step3.jpg'],
  rdl:['assets/exercises/rdl_step1.jpg','assets/exercises/rdl_step2.jpg','assets/exercises/rdl_step3.jpg'],
  hydrant:['assets/exercises/hydrant_step1.jpg','assets/exercises/hydrant_step2.jpg','assets/exercises/hydrant_step3.jpg'],
  clam:['assets/exercises/clam_step1.jpg','assets/exercises/clam_step2.jpg','assets/exercises/clam_step3.jpg'],
  sideleg:['assets/exercises/sideleg_step1.jpg','assets/exercises/sideleg_step2.jpg','assets/exercises/sideleg_step3.jpg'],
  deadbug:['assets/exercises/deadbug_step1.jpg','assets/exercises/deadbug_step2.jpg','assets/exercises/deadbug_step3.jpg']
};
const verifiedMuscleImages={
};
function detailStepImage(k,n){
  const src = (day1StepFiles[k]||[])[n-1] || v22ImageSrc(k);
  return `<img loading="lazy" class="v20StepPhoto v22StepPhoto" src="${src}" alt="${data.exercises[k]?.name||'cvik'} krok ${n}">`;
}
function detailMuscleImage(k){
  const src=verifiedMuscleImages[k];
  if(src) return `<img loading="lazy" class="v20MuscleImg" src="${src}" alt="Zapojené svaly">`;
  return '';
}


// v34: hlavní fotky jsou samostatné snímky, krokové fotky se nezalamují ani neořezávají.
// U cviků, kde nemáme 3 ověřené odlišné fotky, už nezobrazujeme stejné obrázky 3×.
// Místo toho zobrazujeme přesné kroky pohybu textově. Jakmile budou k dispozici
// 3 skutečné fotky pro konkrétní cvik, stačí přidat soubory a povolit je zde.
const verifiedStepPhotos={hip:true,rdl:true,hydrant:true,clam:true,sideleg:true,deadbug:true};
const day1RealPhotoFallback={};
const day1StepMap={
  hip:[
    {title:'Výchozí pozice',text:'Lehni si na záda na podložku, chodidla dej pod kolena a ruce podél těla.'},
    {title:'Zvednutí pánve',text:'Zatlač přes paty a zvedni pánev nahoru, aby tělo tvořilo přímku od ramen ke kolenům.'},
    {title:'Návrat dolů',text:'Pomalu spusť pánev zpět dolů těsně nad podložku a udrž napětí v hýždích.'}
  ],
  rdl:[
    {title:'Výchozí stoj',text:'Postav se na šířku boků, kolena jen lehce pokrčená, ruce nebo činky u stehen.'},
    {title:'Boky dozadu',text:'Posuň boky dozadu, záda drž dlouhá a ruce nech klouzat po stehnech směrem ke kolenům.'},
    {title:'Návrat nahoru',text:'Zatlač přes paty, stáhni hýždě a vrať se do vzpřímeného stoje bez záklonu.'}
  ],
  hydrant:[
    {title:'Na všech čtyřech',text:'Dlaně pod rameny, kolena pod kyčlemi, břicho lehce aktivní.'},
    {title:'Koleno do strany',text:'Zvedni pokrčené koleno do strany jen tak vysoko, aby se nepřeklápěla pánev.'},
    {title:'Kontrolovaný návrat',text:'Vrať koleno zpět pod kyčel pomalu, bez švihu a bez zhoupnutí v bedrech.'}
  ],
  clam:[
    {title:'Výchozí pozice',text:'Lehni na bok, paty u sebe, kolena pokrčená. Neotáčej pánev.'},
    {title:'Zvednutí kolena',text:'Pomalu zvedni horní koleno vzhůru. Paty zůstávají u sebe.'},
    {title:'Návrat',text:'Pomalu vrať horní koleno zpět. Pohyb prováděj bez otáčení pánve.'}
  ],
  sideleg:[
    {title:'Lehni na bok',text:'Spodní noha může být pokrčená, horní noha je dlouhá a pánev stabilní.'},
    {title:'Zvednutí nohy',text:'Zvedni horní nohu bez švihu. Špičku lehce přitáhni k sobě.'},
    {title:'Spuštění dolů',text:'Spouštěj nohu kontrolovaně zpět, nepovol břicho ani pánev.'}
  ],
  deadbug:[
    {title:'Výchozí pozice',text:'Leh na zádech, kolena nad kyčlemi v 90° a obě ruce směřují ke stropu.'},
    {title:'Pravá ruka + levá noha',text:'Natáhni pravou ruku dozadu za hlavu a levou nohu dopředu. Druhá ruka i noha zůstávají nahoře.'},
    {title:'Návrat',text:'Vrať ruku a nohu zpět do výchozí pozice, pak opakuj na druhou stranu.'}
  ]
};
function detailSteps(k,ex){
  if(day1StepMap[k]) return day1StepMap[k];
  const arr=(ex.how&&ex.how.length?ex.how:[]).slice(0,3).map((text,i)=>({title:i===0?'Výchozí pozice':i===1?'Hlavní pohyb':'Návrat',text}));
  while(arr.length<3)arr.push({title:arr.length===1?'Hlavní pohyb':'Návrat',text:'Drž plynulý, kontrolovaný pohyb bez bolesti.'});
  return arr;
}
function detailStepMedia(k,n){
  if(verifiedStepPhotos[k]) return detailStepImage(k,n);
  const ex=data.exercises[k];
  if(n===1){
    if(!ex.image)return `<figure class="v50StepFallback">${noImage(k,'v20StepPhoto v22StepPhoto')}<figcaption>Ukázka cviku</figcaption></figure>`;
    return `<figure class="v50StepFallback"><img src="${deploymentImageUrl(ex.image)}" alt="${ex.name} - ukázka cviku" loading="lazy"><figcaption>Ukázka cviku</figcaption></figure>`;
  }
  return `<div class="v50StepIcon" aria-hidden="true">${n}</div>`;
}

function exMeta(k){
  const ex=data.exercises[k], f=(ex.focus||'').toLowerCase(), icon=ex.icon||'';
  let area='Technika', diff='Lehké', knee='Šetrné ke kolenům';
  if(icon==='🍑')area='Hýždě / nohy';
  if(icon==='🔥')area='Core';
  if(icon==='💪')area='Záda / ramena';
  if(icon==='🧘')area='Mobilita';
  if(['plank','sideplank','hollow','tap','plie'].includes(k))diff='Střední';
  if(['plie'].includes(k))knee='Pozor na kolena';
  const tempo = icon==='🧘' ? 'plynule s dechem' : (icon==='🔥' ? '2 s tam / 2 s zpět' : 'pomalu bez švihu');
  const breath = icon==='🔥' ? 'Vydechni při záběru břicha.' : (icon==='🍑' ? 'Vydechni při zvednutí / zatlačení.' : 'Dýchej klidně do žeber.');
  const mistakes = [];
  if(ex.watch) mistakes.push(ex.watch);
  if(icon==='🔥') mistakes.push('Zadržování dechu a odlepování beder.');
  else if(icon==='🍑') mistakes.push('Švih místo pomalé kontroly pohybu.');
  else if(icon==='💪') mistakes.push('Ramena vytažená k uším.');
  else mistakes.push('Tlačení do bolesti místo jemného rozsahu.');
  return {area,diff,knee,tempo,breath,mistakes};
}
const ESTIMATED_REP_SECONDS=3.2;
const ESTIMATED_TRANSITION_SECONDS=6;
function estimatedDoseSeconds(k,dose){
  const info=sideInfo(dose);
  if(info.timed)return info.seconds*(info.side?2:1)+(info.side?WORKOUT_SWITCH_SECONDS:0);
  if(info.side){
    return (Number(info.left||0)+Number(info.right||0))*ESTIMATED_REP_SECONDS+WORKOUT_SWITCH_SECONDS;
  }
  const match=String(dose||'').match(/(\d+)\s*×/);
  return match?Number(match[1])*ESTIMATED_REP_SECONDS:0;
}
function estimatedWorkoutMinutes(di,difficulty=effectiveProgramDifficulty()){
  const items=resolvedDayItems(di,difficulty);
  const stretch=resolvedDayStretch(di,difficulty);
  if(activeProgramId===PROGRAM_56&&items.length){
    const plannedMinutes=data.days[di].estimatedMinutes?.[difficulty]||0;
    const runtimeMinutes=Math.ceil(estimatedWorkoutSeconds(items,difficulty,stretch)/60);
    return Math.max(plannedMinutes,runtimeMinutes);
  }
  return estimatedMinutesForItems(items,difficulty,stretch);
}
function estimatedMinutesForItems(items,difficulty=effectiveProgramDifficulty(),stretch=null){
  if(!items.length)return 0;
  return Math.max(5,Math.round(estimatedWorkoutSeconds(items,difficulty,stretch)/300)*5);
}
function estimatedWorkoutSeconds(items,difficulty,stretch){
  const sets=difficultySets(difficulty);
  const perSetSeconds=items.reduce((total,[k,dose,hold])=>{
    const holdSeconds=hold
      ? (String(dose).match(/\d+/g)||[]).reduce((sum,reps)=>sum+Number(reps),0)*hold.seconds
      : 0;
    return total+WORKOUT_PREP_SECONDS+estimatedDoseSeconds(k,dose)+holdSeconds;
  },0)
    + Math.max(0,items.length-1)*ESTIMATED_TRANSITION_SECONDS;
  let totalSeconds=perSetSeconds*sets+Math.max(0,sets-1)*WORKOUT_SERIES_REST_SECONDS;
  if(stretch){
    totalSeconds+=ESTIMATED_TRANSITION_SECONDS+WORKOUT_PREP_SECONDS+estimatedDoseSeconds(stretch[0],stretch[1]);
  }
  return totalSeconds;
}
function cardMainFocus(ex){
  const focus=String(ex?.focus||'').replace(/\.$/,'').trim();
  if(!focus)return '';
  const compact=focus.split(/[,.]/)[0].trim();
  return compact.length<=34 ? compact : '';
}

function exCard(k,dose,d,i,opts={}){
  const ex=data.exercises[k],ok=d!==undefined&&done(d,i),meta=exMeta(k);
  const rep=dose||ex.dose||'';
  const num=(i!==undefined?i+1:'');
  const isReal=false;
  const mainFocus=cardMainFocus(ex);
  const specialAttrs=opts.specialCategory?` data-special-category="${opts.specialCategory}" data-special-variant="${opts.specialVariant}" data-special-dose="${esc(rep)}"`:'';
  return `<article class="exercise v18exercise v22exercise ${isReal?'v22RealCard':''} ${ok?'done':''}" data-action="info" data-ex="${k}" data-day="${d??''}" data-index="${i??''}"${specialAttrs}>
    <div class="v22CardHead"><span class="v22CardNum">${num||'•'}</span><h3>${ex.name}</h3><span class="repBadge">${rep}</span></div>
    ${holdHtml(opts.hold)}
    <div class="thumbWrap v22PhotoWrap">${img(k,'thumb')}</div>
    <div class="v22CardFoot">${mainFocus?`<span class="mainLabel">${esc(mainFocus)}</span>`:'<span></span>'}<b aria-hidden="true">Detail ›</b></div>
  </article>`;
}
function holdHtml(hold){
  return hold?`<p class="muted exerciseHold"><strong>Výdrž ${hold.seconds} s při každém opakování</strong> · ${esc(hold.cue)}</p>`:'';
}

const introKey='pb40-intro-seen-v11';

function exportProgress(){
  const payload={version:'Moovka-v60-difficulty1',exportedAt:new Date().toISOString(),items:{}};
  for(let i=0;i<localStorage.length;i++){
    const k=localStorage.key(i);
    if(k&&(k.startsWith('pb40-')||k===ONBOARDING_COMPLETED_KEY)) payload.items[k]=localStorage.getItem(k);
  }
  const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);
  a.download='moovka-zaloha-pokroku.json';
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),500);
}
function exportExerciseTimes(){
  const records=[];
  for(let i=0;i<localStorage.length;i++){
    const key=localStorage.key(i);
    if(!key?.startsWith(EXERCISE_TIME_PREFIX))continue;
    try{
      const record=JSON.parse(localStorage.getItem(key));
      if(record&&typeof record==='object'){
        records.push({...record,programId:record.programId||(record.day==null?'special':PROGRAM_30)});
      }
    }
    catch(e){continue;}
  }
  const blob=new Blob([JSON.stringify({version:1,records},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download='moovka-casy-cviku.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30_000);
}
function allowedBackupKey(k){
  return /^pb40-d\d+-e\d+$/.test(k) ||
    /^pb40-rest-d\d+$/.test(k) ||
    /^pb40-log-\d{4}-\d{2}-\d{2}$/.test(k) ||
    /^pb40-log-(auto|manual)-\d{4}-\d{2}-\d{2}$/.test(k) ||
    /^pb40-fav-[a-z0-9_-]+$/i.test(k) ||
    k===WORKOUT_RESUME_KEY ||
    k===measureKey || k===noteKey || k===introKey || k===ONBOARDING_COMPLETED_KEY ||
    k===PROGRAM_DIFFICULTY_KEY || k===DIFFICULTY_MIGRATION_NOTICE_KEY || k===PROGRAM_LAYOUT_KEY;
}
function managedBackupKey(k){
  return allowedBackupKey(k);
}
function cleanBackupValue(k,v){
  if(k===measureKey){
    try{return JSON.stringify(normalizeMeasurements(typeof v==='string'?JSON.parse(v):v));}
    catch(e){return JSON.stringify([]);}
  }
  if(k===noteKey){
    try{return JSON.stringify(normalizeWorkoutNotes(typeof v==='string'?JSON.parse(v):v));}
    catch(e){return JSON.stringify([]);}
  }
  if(k===PROGRAM_DIFFICULTY_KEY)return validDifficulty(String(v))||'medium';
  if(k===PROGRAM_LAYOUT_KEY)return String(v)===PROGRAM_LAYOUT_VERSION?PROGRAM_LAYOUT_VERSION:null;
  if(k===WORKOUT_RESUME_KEY){
    try{
      const state=normalizeWorkoutResumeState(typeof v==='string'?JSON.parse(v):v,baseData);
      return state?JSON.stringify(state):null;
    }catch(e){return null;}
  }
  if(/^pb40-log-(auto|manual)-\d{4}-\d{2}-\d{2}$/.test(k)){
    try{
      const meta=typeof v==='string'?JSON.parse(v):v;
      if(!meta||typeof meta!=='object')return null;
      const cleanMeta={source:cleanText(meta.source,20),day:Number(meta.day)||0,markedAt:cleanText(meta.markedAt,40)};
      const elapsedMinutes=Number(meta.elapsedMinutes);
      if(Number.isFinite(elapsedMinutes)&&elapsedMinutes>0)cleanMeta.elapsedMinutes=Math.round(elapsedMinutes);
      return JSON.stringify(cleanMeta);
    }catch(e){return null;}
  }
  if(/^pb40-d\d+-e\d+$/.test(k) || /^pb40-rest-d\d+$/.test(k) || /^pb40-log-\d{4}-\d{2}-\d{2}$/.test(k) || /^pb40-fav-/.test(k) || k===introKey || k===ONBOARDING_COMPLETED_KEY){
    return String(v)==='1'?'1':'0';
  }
  if(k===DIFFICULTY_MIGRATION_NOTICE_KEY)return String(v)==='1'?'1':'0';
  return null;
}
function importProgressFile(file){
  if(!file)return;
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const payload=JSON.parse(reader.result);
      if(!payload || typeof payload!=='object' || !payload.items || typeof payload.items!=='object' || Array.isArray(payload.items)){
        throw new Error('bad backup');
      }
      let imported=0;
      const cleanedItems=[];
      const importedLayoutVersion=String(payload.items[PROGRAM_LAYOUT_KEY]??'');
      Object.keys(payload.items).forEach(k=>{
        if(!allowedBackupKey(k))return;
        const clean=cleanBackupValue(k,payload.items[k]);
        if(clean!==null){cleanedItems.push([importedProgressKey(k,importedLayoutVersion),clean]);imported++;}
      });
      if(!imported)throw new Error('empty backup');
      const keysToClear=[];
      for(let i=0;i<localStorage.length;i++){
        const storageKey=localStorage.key(i);
        if(storageKey&&managedBackupKey(storageKey))keysToClear.push(storageKey);
      }
      keysToClear.forEach(k=>localStorage.removeItem(k));
      cleanedItems.forEach(([k,clean])=>localStorage.setItem(k,clean));
      migrateLegacyDifficulty();
      alert('Pokrok je načtený.');
      home();
    }catch(e){alert('Soubor se nepodařilo načíst nebo nemá správný formát zálohy.');}
  };
  reader.readAsText(file);
}
function backupPanel(){
  return `<section class="card"><h2>Záloha pokroku</h2><p class="muted">Záloha ti umožní přenést nebo obnovit svůj pokrok na tomto zařízení.</p><div class="moreGrid"><button data-action="export-progress">⬇ Stáhnout zálohu</button><label class="fileImport">⬆ Načíst zálohu<input id="backup-file" type="file" accept="application/json"></label></div></section>`;
}

function markIntroSeen(){localStorage.setItem(introKey,'1');}
function loadProgram56(){
  if(!program56Request){
    program56Request=fetch('Pilates%20Assets/Moovka_56denni_program_V3_data.json')
      .then(response=>{
        if(!response.ok)throw new Error('Program se nepodařilo načíst.');
        return response.json();
      })
      .then(program=>{
        if(program.id!==PROGRAM_56||!Array.isArray(program.days)||program.days.length!==56
          ||program.days.some((day,index)=>day?.day!==index+1||!Array.isArray(day.items))
          ||program.program?.difficulties?.medium?.sets!==3||program.program?.difficulties?.hard?.sets!==3){
          throw new Error('Neplatný program.');
        }
        return program;
      })
      .catch(error=>{program56Request=null;throw error;});
  }
  return program56Request;
}
async function activateProgram(id){
  const program=id===PROGRAM_56?await loadProgram56():baseData;
  if(workoutRunning)return false;
  activeProgramId=id;
  data=id===PROGRAM_56?{...baseData,program:program.program,days:program.days}:baseData;
  if(id===PROGRAM_56&&!getProgramDifficulty())setProgramDifficulty(data.program.defaultDifficulty);
  return true;
}
async function selectProgram(id,view){
  if(workoutRunning||(!programLoadFailed&&id===activeProgramId)||![PROGRAM_30,PROGRAM_56].includes(id))return;
  try{
    if(!await activateProgram(id))return;
    localStorage.setItem(ACTIVE_PROGRAM_KEY,id);
    currentDay=0;
    currentExercise=0;
    workoutContext=null;
    programLoadFailed=false;
  }catch(e){
    programLoadFailed=true;
  }
  if(workoutRunning)return;
  if(view==='plan')return days();
  if(view==='onboarding'&&onboardingSession){
    onboardingSession.selected=effectiveProgramDifficulty();
    return renderOnboarding(1);
  }
  home();
}
function programControl(view){
  return `<details class="difficultyControl"${programLoadFailed?' open':''}><summary>Program: <b>${programLabel()}</b><span aria-hidden="true">▾</span></summary><div class="difficultyMenu" aria-label="Vybrat program">${[[PROGRAM_30,30],[PROGRAM_56,56]].map(([id,length])=>`<button type="button" class="${id===activeProgramId?'selected':''}" aria-pressed="${id===activeProgramId}" data-action="select-program" data-program="${id}" data-view="${view}"><b>${length}denní program</b></button>`).join('')}${programLoadFailed?'<p role="status">56denní program se nepodařilo načíst. Zkus to znovu.</p>':''}</div></details>`;
}
function programCardStatus(source,programId){
  if(isProgramComplete(source,programId))return 'Dokončeno';
  const {complete,total}=statsData(source,programId);
  if(complete){
    const percent=Math.round(1000*complete/total)/10;
    return `${percent.toLocaleString('cs-CZ')} % hotovo`;
  }
  if(localStorage.getItem(programKey(WORKOUT_RESUME_KEY,programId))
    ||source.days.some((day,di)=>!day.items.length&&restDone(di,programId)))return 'Rozpracováno';
  return 'Připraveno k zahájení';
}
function programSelector(view){
  const programs=[
    [PROGRAM_30,30,'Základní program',baseData],
    [PROGRAM_56,56,'Navazující program',activeProgramId===PROGRAM_56?data:null]
  ];
  return `<section class="programSelector" aria-labelledby="programSelectorTitle">
    <h2 id="programSelectorTitle">Tréninkové programy</h2>
    <div class="programSelectorGrid">${programs.map(([id,length,label,source])=>`
      <button class="programSelectorCard" type="button" aria-pressed="${id===activeProgramId}" data-action="select-program" data-program="${id}" data-view="${view}">
        <strong>${length} dní</strong><span>${label}</span>
        <small class="programSelectorStatus">${source?programCardStatus(source,id):'…'}</small>
      </button>`).join('')}</div>
    ${programLoadFailed?'<p class="muted" role="status">56denní program se nepodařilo načíst.</p>':''}
  </section>`;
}
function showOtherProgramProgress(){
  if(activeProgramId===PROGRAM_56)return;
  const status=app.querySelector(`.programSelectorCard[data-program="${PROGRAM_56}"] .programSelectorStatus`);
  if(!status)return;
  loadProgram56().then(program=>{
    if(status.isConnected)status.textContent=programCardStatus(program,PROGRAM_56);
  }).catch(()=>{
    if(status.isConnected)status.textContent='Pokrok nedostupný';
  });
}
function intro(){
  setAppView('intro');
  lastMode='intro';setNav('library');
  app.innerHTML=`<section class="introHero">
    <div class="introBadge">30 dní</div>
    <h2>Vítej v Moovce</h2>
    <p>Jemný, ale poctivý plán pro zpevnění břicha, hýždí, stehen a lepší držení těla. Cvičíš doma, většinou 20–30 minut denně.</p>
    <button class="primary cta" data-action="intro-start">Začít program</button>
    <button data-action="home">Přeskočit na domů</button>
  </section>
  <section class="card programCard"><h2>Jak funguje 30denní plán</h2>
    <div class="programSteps">
      <div><b>1</b><h3>6 dní + volno</h3><p class="muted">Každý týden máš 6 tréninků a jeden odpočinkový den.</p></div>
      <div><b>2</b><h3>Krátce a pravidelně</h3><p class="muted">Nejde o dokonalost. Důležitá je technika, dech a návrat k plánu.</p></div>
      <div><b>3</b><h3>Sleduj pokrok</h3><p class="muted">Můžeš si ukládat měření pasu, váhy a poznámku po cvičení.</p></div>
    </div>
  </section>
  <section class="card"><h2>Co budeš potřebovat</h2>
    <div class="needGrid"><span>🧘 Podložku</span><span>💧 Vodu</span><span>⭕ Odporová guma volitelně</span><span>🏋️ Lehké činky volitelně</span></div>
    <p class="inlineTip"><b>Pravidlo:</b> necvič přes ostrou bolest. U kolen drž menší rozsah a u hýždí tlač hlavně přes paty.</p>
  </section>`;
}
function programInfo(){
  setAppView('program');
  lastMode='library';setNav('library');
  const programComplete=isProgramComplete();
  app.innerHTML=`<div class="programAboutPage">
  <section class="aboutHero">
    <div class="aboutHeroMedia"><img src="Pilates%20Assets/02_Exercise_Cards/Mermaid%20Stretch/mermaid_stretch_start.png?v=59198sourcebatch9" alt="Cvičení na podložce"></div>
    <div class="aboutHeroContent">
      <h2>O programu</h2>
      <h3>${data.days.length} dní pro silnější a pevnější tělo</h3>
      <p>Domácí tréninky zaměřené na zpevnění, sílu a pohyblivost.</p>
      <div class="aboutProgramFacts">
        <div>${lineIcon('clock')}<span><strong>${activeProgramId===PROGRAM_56?'Podle sestavy':'20–30 min'}</strong><small>na trénink</small></span></div>
        <div>${lineIcon('levels')}<span><strong>${programDifficulties().length} úrovně</strong><small>obtížnosti</small></span></div>
        <div>${lineIcon('equipment')}<span><strong>Činky + podložka</strong><small>činky lze nahradit PET lahvemi</small></span></div>
      </div>
      <div class="aboutHeroActions">
        <button class="primary aboutPrimaryCta" data-action="${programComplete?'days':'start-auto'}"${programComplete?'':` data-day="${nextDayIndex()}"`}>${programComplete?'Zobrazit dokončený plán':'Pokračovat v tréninku'}</button>
      </div>
    </div>
  </section>
  <section class="aboutProgramSection"><h2>Co tě čeká</h2>
    <div class="aboutFocusList">
      <article><img src="Pilates%20Assets/02_Exercise_Cards/Glute%20Bridge/glute_bridge_hero.png" alt="Glute Bridge"><div><span class="aboutFocusAccent">${lineIcon('glutes')}</span><h3>Hýždě + zadní stehna</h3><p>Síla a zpevnění spodní části těla.</p></div></article>
      <article><img src="Pilates%20Assets/02_Exercise_Cards/Russian%20Twist/russian_twist_hero.png?v=59203sourcebundle" alt="Russian Twist"><div><span class="aboutFocusAccent">${lineIcon('core')}</span><h3>Břicho + pas</h3><p>Stabilní střed těla.</p></div></article>
      <article><img src="Pilates%20Assets/02_Exercise_Cards/Mermaid%20Stretch/mermaid_stretch_hero.png?v=59198sourcebatch9" alt="Mermaid"><div><span class="aboutFocusAccent">${lineIcon('mobility')}</span><h3>Mobilita + celé tělo</h3><p>Záda, ramena a pohyblivost.</p></div></article>
    </div>
  </section>
  <section class="trainingPrinciplesSection"><h2>Jak cvičit správně</h2>
    <div class="trainingPrinciples">
      <div class="trainingPrinciple"><span>${lineIcon('quality')}</span><div><h3>Kvalita před rychlostí</h3><p>Cvič pomalu a kontrolovaně.</p></div></div>
      <div class="trainingPrinciple"><span>${lineIcon('breathe')}</span><div><h3>Dýchej</h3><p>Nezadržuj dech.</p></div></div>
      <div class="trainingPrinciple"><span>${lineIcon('listen')}</span><div><h3>Poslouchej tělo</h3><p>Ostrá nebo kloubní bolest není v pořádku.</p></div></div>
      <div class="trainingPrinciple"><span>${lineIcon('adjust')}</span><div><h3>Přizpůsob si cvik</h3><p>Zmenši rozsah pohybu nebo si dej krátkou pauzu.</p></div></div>
    </div>
    <aside class="trainingSafety">${lineIcon('shield')}<div><strong>Cvič bezpečně</strong><p>Při ostré nebo neobvyklé bolesti cvik přeruš. Při zdravotních potížích se poraď s lékařem nebo fyzioterapeutem.</p></div></aside>
  </section>
  </div>`;
  scrollTop();
}
const homeFocusCards=Object.freeze([
  Object.freeze({id:'core',label:'Břicho + pas',image:'Pilates%20Assets/04_Home/Body_Focus/abdomen_waist.png'}),
  Object.freeze({id:'lower',label:'Nohy + hýždě',image:'Pilates%20Assets/04_Home/Body_Focus/legs.png'}),
  Object.freeze({id:'upper',label:'Horní část těla',image:'Pilates%20Assets/04_Home/Body_Focus/upper_body_arms.png'})
]);
function showSpecialCategory(categoryId,opts={}){
  const category=data.specialWorkouts?.[categoryId];
  if(!category)return home();
  const resume=loadSpecialWorkoutResumeState();
  const variantId=resume?.category===categoryId?resume.variant:nextSpecialVariant(categoryId);
  if(!opts.skipRoute)setAppView('special-category',{category:categoryId},{replace:Boolean(opts.replaceRoute)});
  return day(0,{specialCategory:categoryId,specialVariant:variantId,skipRoute:true});
}
function home(){
  if(maybeStartRequiredOnboarding())return;
  setAppView('home');
  lastMode='home';setNav('home');
  const resumeState=activeWorkoutResumeState();
  const programComplete=!resumeState&&isProgramComplete();
  const n=resumeState?resumeState.dayIndex:nextDayIndex(),day=data.days[n],totalN=day.items.length,ln=latestNote(),summary=statsData();
  const isRestDay=!totalN;
  const dayFocus=planDayTitle(day.title);
  const resumeExercise=resumeState?data.exercises[resumeState.workoutContext?.items?.[resumeState.currentExercise]?.[0]]?.name:'';
  const ctaAction=programComplete?'days':isRestDay?'complete-rest-day':'start-auto';
  const ctaLabel=resumeState?'Pokračovat →':programComplete?'Zobrazit dokončený plán →':isRestDay?'✓ Dokončit den volna':'Začít trénink →';
  const heroEyebrow=resumeState?'POKRAČUJ V TRÉNINKU':programComplete?programLabel().toUpperCase():`DEN ${n+1}`;
  const heroTitle=programComplete?'Program dokončen':isRestDay?'Den volna':dayFocus;
  const visibleHeroTitle=resumeState?(resumeExercise||'Aktuální cvik'):heroTitle;
  const heroDetail=resumeState?`<span class="resumeSeriesCount">${resumeState.workoutCurrentSet}/${resumeState.workoutTotalSets} série</span>`:programComplete?'Všechny dny máš hotové.':isRestDay?'Regenerace je součást programu. Dej si volno nebo lehkou procházku.':`${estimatedWorkoutMinutes(n)} min`;
  const actionHtml=resumeState
    ? `<button class="primary cta" data-action="resume-workout" data-day="${n}">${ctaLabel}</button><button class="homeHeroSecondary" data-action="restart-workout" data-day="${n}">Začít znovu</button>`
    : `<button class="primary cta" data-action="${ctaAction}"${programComplete?'':` data-day="${n}"`}>${ctaLabel}</button>`;
  const fallbackExerciseId=resolvedDayItems(n)?.[0]?.[0]||'';
  const heroExerciseId=resumeState?(resumeState.workoutContext?.items?.[resumeState.currentExercise]?.[0]||fallbackExerciseId):(!programComplete&&!isRestDay?fallbackExerciseId:'');
  const heroPhotoSrc=heroExerciseId?deploymentImageUrl(v22ImageSrc(heroExerciseId)):'';
  const heroPhoto=heroPhotoSrc?`<img class="homeHeroPhoto${resumeState?' homeHeroPhoto--resume':''}" loading="eager" fetchpriority="high" src="${esc(heroPhotoSrc)}" alt="${esc(data.exercises[heroExerciseId]?.name||visibleHeroTitle)}">`:'';
  const homeEquipmentItems=!resumeState&&!programComplete&&!isRestDay
    ? [...resolvedDayItems(n),...(resolvedDayStretch(n)?[resolvedDayStretch(n)]:[])]
    : [];
  const heroEquipment=!resumeState&&!programComplete&&!isRestDay
    ? `<p class="homeMainEquipment">${homeEquipmentSummary(homeEquipmentItems)}</p>`
    : '';
  const heroCopy=resumeState
    ? `<div class="homeResumeMeta"><p class="eyebrow">${heroEyebrow}</p><p class="homeMainDetail">${heroDetail}</p></div><h2>${esc(visibleHeroTitle)}</h2>`
    : `<p class="eyebrow">${heroEyebrow}</p><h2>${esc(visibleHeroTitle)}</h2><p class="homeMainDetail">${heroDetail}</p>${heroEquipment}`;
  const focusCards=homeFocusCards.map(({id,label,image})=>{
    const src=deploymentImageUrl(image);
    return `<button class="homeFocusCard" type="button" data-action="special-category" data-category="${id}" aria-label="${esc(label)} – vybrat trénink"><img loading="lazy" src="${esc(src)}" alt=""><span><strong>${esc(label)}</strong></span></button>`;
  }).join('');
  const completedTrainingLabel=czechCountLabel(summary.daysComplete,'dokončený trénink','dokončené tréninky','dokončených tréninků');
  app.innerHTML=`<div class="homeDashboard">
    ${programSelector('home')}
    <section class="homePhotoHero${heroPhoto?' hasPhoto':' homePhotoHero--brand'}${resumeState?' homePhotoHero--resume':''}${programComplete?' homePhotoHero--complete':''}">
      ${heroPhoto}
      <div class="homeHeroContent">
        ${heroCopy}
        <div class="homeMainActions${resumeState?' homeMainActions--resume':''}">${actionHtml}</div>
      </div>
    </section>
    <section class="homeFocusSection" aria-labelledby="homeFocusTitle"><div class="homeSectionHead"><p>Pro tebe</p><h2 id="homeFocusTitle">Vyber si trénink</h2></div><div class="homeFocusRail">${focusCards}</div></section>
    <section class="homeProgressSection" aria-labelledby="homeProgressTitle"><div class="homeSectionHead"><h2 id="homeProgressTitle">Tvůj pokrok</h2></div><button class="homeProgramProgress" type="button" data-action="stats"><span><strong>${summary.percent} % programu</strong><small>${summary.daysComplete} ${completedTrainingLabel}</small></span><b aria-hidden="true">→</b></button></section>
    ${ln?.text?`<section class="homeUserNote"><small>Poslední poznámka</small><p>${esc(ln.text)}</p></section>`:''}
  </div>`;
  showOtherProgramProgress();
  scrollTop();
}

function onboardingStepIndicator(step){
  return `<div class="onboardingProgress" aria-label="Krok ${step} ze 3"><span>${step} z 3</span><div aria-hidden="true">${[1,2,3].map(value=>`<i class="${value===step?'active':''}"></i>`).join('')}</div></div>`;
}
function onboardingDifficultyOptions(selected){
  const descriptions={
    easy:['Pozvolnější start · 2 série','Pro pozvolnější začátek nebo návrat ke cvičení.'],
    medium:['3 série','Plnohodnotný trénink s rozumnou výzvou.'],
    hard:['Větší výzva · 3 série','Pro zkušenější a pro větší výzvu.']
  };
  return programDifficulties().map(value=>{
    const [meta,copy]=descriptions[value];
    const isSelected=value===selected;
    return `<button class="onboardingDifficulty ${isSelected?'selected':''}" data-action="onboarding-select" data-difficulty="${value}" role="radio" aria-checked="${isSelected}"><span class="onboardingDifficultyTitle"><b>${difficultyLabel(value)}</b>${value==='medium'?'<em>Doporučená</em>':''}</span><strong>${meta}</strong><small>${copy}</small></button>`;
  }).join('');
}
function renderOnboarding(step=1,opts={}){
  const safeStep=Math.max(1,Math.min(3,Number(step)||1));
  if(!onboardingSession){
    const hasProgress=hasLegacyProgramData();
    onboardingSession={manual:Boolean(opts.manual),required:Boolean(opts.required),hasProgress,selected:getProgramDifficulty()||'medium'};
  }
  if(!programDifficulties().includes(onboardingSession.selected))onboardingSession.selected=effectiveProgramDifficulty();
  if(!opts.skipRoute){
    setAppView('onboarding',{
      step:safeStep,
      manual:onboardingSession.manual,
      required:onboardingSession.required,
      hasProgress:onboardingSession.hasProgress,
      selected:onboardingSession.selected
    },{replace:Boolean(opts.replaceRoute)});
  }
  lastMode='onboarding';setNav('days');
  const close=onboardingSession.manual?'<button class="onboardingClose" data-action="history-back" aria-label="Zavřít průvodce">Zavřít</button>':'';
  let content='';
  if(safeStep===1){
    content=`<div class="onboardingWelcome"><img src="Pilates%20Assets/01_Master_Reference/MooVka_logo_FINAL.svg" alt="Moovka"><h1>Vítej v Moovce</h1><p class="onboardingLead">${data.days.length} dní pohybu pro pevnější tělo, lepší kondici<br class="wideOnly"> a dobrý pocit ze cvičení.</p><p>Cvičíš svým tempem a obtížnost můžeš kdykoliv změnit.</p>${programControl('onboarding')}<button class="primary onboardingPrimary" data-action="onboarding-next" data-step="2">Začít</button></div>`;
  }else if(safeStep===2){
    content=`<div class="onboardingChoice"><p class="eyebrow">${programLabel()}</p><h1>Jak chceš začít?</h1><p class="onboardingChoiceHelp">Vyber si obtížnost, která ti bude nejvíc vyhovovat.</p><div class="onboardingDifficultyList" role="radiogroup" aria-label="Obtížnost programu">${onboardingDifficultyOptions(onboardingSession.selected)}</div><p class="onboardingHint">Nevíš? Začni Střední. Kdykoliv můžeš přepnout.</p><button class="primary onboardingPrimary" data-action="onboarding-next" data-step="3">Pokračovat</button></div>`;
  }else{
    const existing=onboardingSession.manual||onboardingSession.hasProgress;
    content=`<div class="onboardingDone"><p class="eyebrow">Hotovo</p><h1>Máš všechno nastavené</h1><div class="onboardingSelectedDifficulty"><span>Tvoje obtížnost</span><strong>${difficultyLabel(onboardingSession.selected)}</strong><small>${difficultySets(onboardingSession.selected)} série</small></div><p class="onboardingDoneHint">Obtížnost můžeš kdykoliv změnit v Plánu.</p><div class="onboardingActions"><button class="primary onboardingPrimary" data-action="onboarding-complete-primary">${existing?'Pokračovat v programu':'Začít program'}</button><button class="onboardingSecondary" data-action="onboarding-complete-plan">Prohlédnout plán</button></div></div>`;
  }
  app.innerHTML=`<section class="onboardingScreen" aria-labelledby="onboardingTitle"><div class="onboardingTop">${onboardingStepIndicator(safeStep)}${close}</div>${content}</section>`;
  const heading=app.querySelector('.onboardingScreen h1');
  if(heading)heading.id='onboardingTitle';
  scrollTop();
}
function startOnboarding(manual=false){
  const hasProgress=hasLegacyProgramData();
  onboardingSession={manual:Boolean(manual),required:!manual&&!hasProgress,hasProgress,selected:getProgramDifficulty()||'medium'};
  renderOnboarding(1);
}
function maybeStartRequiredOnboarding(){
  if(!shouldStartRequiredOnboarding())return false;
  startOnboarding(false);
  return true;
}
function completeOnboarding(destination){
  if(!onboardingSession)return;
  const session={...onboardingSession};
  if(!setProgramDifficulty(session.selected))return;
  localStorage.setItem(ONBOARDING_COMPLETED_KEY,'1');
  onboardingSession=null;
  if(destination==='plan')return days();
  if(session.hasProgress)return day(nextDayIndex());
  return startTraining(0,true);
}
function difficultyOptionButtons(next,dayIndex){
  return programDifficulties().map(value=>{
    const cfg=difficultyConfig(value);
    const description=value==='easy'?'Pozvolnější start · 2 série':value==='medium'?'Doporučená · 3 série':'Větší výzva · 3 série';
    return `<button class="difficultyOption ${value==='medium'?'recommended':''}" data-action="choose-difficulty" data-difficulty="${value}" data-next="${next}" data-day="${dayIndex}"><span><b>${cfg.label}</b><small>${description}</small></span>${value==='medium'?'<em>Doporučujeme</em>':''}</button>`;
  }).join('');
}
function difficultyChooser(next='plan',dayIndex=0,opts={}){
  if(!opts.skipRoute)setAppView('difficulty',{next,day:dayIndex});
  lastMode='difficulty';setNav('days');
  app.innerHTML=`<section class="difficultyOnboarding" aria-labelledby="difficultyTitle">
    <p class="eyebrow">${programLabel()}</p>
    <h2 id="difficultyTitle">Jak chceš začít?</h2>
    <div class="difficultyOptions">${difficultyOptionButtons(next,dayIndex)}</div>
    <p class="difficultyHint">Obtížnost můžeš kdykoliv změnit.</p>
  </section>`;
  scrollTop();
}
function difficultyControl(view,dayIndex=0){
  const current=effectiveProgramDifficulty();
  const dayInfo=view==='day';
  const summary=dayInfo
    ? `<summary><small>OBTÍŽNOST</small><b>${difficultyLabel(current)}</b><span aria-hidden="true">▾</span></summary>`
    : view==='profile'
      ? '<summary>Změnit úroveň<span aria-hidden="true">▾</span></summary>'
      : `<summary>Obtížnost: <b>${difficultyLabel(current)}</b><span aria-hidden="true">▾</span></summary>`;
  return `<details class="difficultyControl${dayInfo?' dayInfoMetric dayInfoDifficulty':''}">${summary}<div class="difficultyMenu" role="group" aria-label="Změnit obtížnost">${programDifficulties().map(value=>`<button class="${value===current?'selected':''}" data-action="set-difficulty" data-difficulty="${value}" data-view="${view}" data-day="${dayIndex}"><b>${difficultyLabel(value)}</b><small>${value==='easy'?'2 série':value==='medium'?'3 série · doporučená':'3 série'}</small></button>`).join('')}</div></details>`;
}
function difficultyMigrationNotice(){
  if(activeProgramId!==PROGRAM_30)return '';
  if(localStorage.getItem(DIFFICULTY_MIGRATION_NOTICE_KEY)!=='1')return '';
  localStorage.removeItem(DIFFICULTY_MIGRATION_NOTICE_KEY);
  return `<div class="difficultyMigrationNote"><b>Pokračuješ na Střední obtížnost.</b><span>Tvůj dosavadní pokrok zůstal zachovaný. Úroveň můžeš kdykoliv změnit.</span></div>`;
}

function days(){
  if(maybeStartRequiredOnboarding())return;
  if(!getProgramDifficulty())return difficultyChooser('plan');
  setAppView('plan');
  lastMode='days';setNav('days');
  const programComplete=isProgramComplete();
  const nextIndex=nextDayIndex();
  const nextDay=data.days[nextIndex];
  const nextAction=programComplete?'new-program-cycle':nextDay.items.length?'start-auto':'day';
  const nextLabel=programComplete?`Začít nový ${data.days.length}denní cyklus`:nextDay.items.length?'▶ Pokračovat v tréninku':'Zobrazit den volna';
  const stages=activeProgramId===PROGRAM_56
    ? Array.from({length:8},(_,index)=>({title:`${index+1}. týden`,from:index*7,to:(index+1)*7}))
    : [
    {title:'1. etapa · Začínáme',from:0,to:7},
    {title:'2. etapa · Síla',from:7,to:14},
    {title:'3. etapa · Formování',from:14,to:21},
    {title:'4. etapa · Finále',from:21,to:30}
  ];
  const groups=stages.map(group=>({...group,days:data.days.slice(group.from,group.to).map((d,index)=>({d,di:group.from+index}))}));
  app.innerHTML=`${difficultyMigrationNotice()}${programSelector('plan')}<section class="card planIntro"><div class="planDifficultyHead"><h2>Plán na ${data.days.length} dní</h2>${difficultyControl('plan')}</div><p class="muted">${programComplete?'Program je dokončený. Výsledky v historii, kalendáři a měřeních zůstávají uložené.':'Vyber den nebo pokračuj tam, kde máš rozcvičeno. Hotové dny se propisují do pokroku i kalendáře.'}</p><button class="primary cta" data-action="${nextAction}"${programComplete?'':` data-day="${nextIndex}"`}>${nextLabel}</button></section>
  ${groups.map(group=>{const active=group.days.filter(({d})=>d.items.length);return `<section class="card weekBlock"><div class="topLine stageHead"><h2>${group.title}</h2><span class="pill">${active.filter(({di})=>pct(di)===100).length}/${active.length} hotovo</span></div><div class="dayGrid">${group.days.map(({d,di})=>{const total=d.items.length,display=planDisplayProgress(di),pc=pct(di),rest=!total,status=rest?'Regenerace':pc===100?`Splněno ${display.total} z ${display.total}`:display.done>0?`Splněno ${display.done} z ${display.total}`:'';return `<article class="dayCard ${pc===100&&total?'complete':''} ${rest?'restDay':''}" data-action="day" data-day="${di}"><div class="dayNum">${di+1}</div><div class="dayInfo"><h3>${planDayTitle(d.title)}</h3>${status?`<p>${status}</p>`:''}<div class="progress"><div class="bar" style="width:${rest?100:display.percent}%"></div></div></div><div class="dayState">${rest?'☁':pc===100?'✓':'›'}</div></article>`;}).join('')}</div></section>`;}).join('')}`;
  showOtherProgramProgress();
  scrollTop();
}

const baseDayEquipment=['Podložka'];
const equipmentLabels={
  dumbbells:'Činky',
  long_band:'Dlouhá odporová guma',
  mini_band:'Odporová guma',
  pilates_ball:'Malý pilates míč'
};
function dayEquipment(items){
  const gear=new Set(baseDayEquipment);
  items.forEach(([k])=>{
    const exercise=data.exercises[k];
    (exercise?.equipment||[]).forEach(item=>gear.add(equipmentLabels[item]||item));
  });
  return [...gear];
}
function homeEquipmentSummary(items){
  const gear=dayEquipment(items);
  if(!gear.length)return 'Bez pomůcek';
  return `Pomůcky: ${gear.map(item=>esc(item.charAt(0).toLocaleLowerCase('cs-CZ')+item.slice(1))).join(' · ')}`;
}
function dayEquipmentSection(items){
  const gear=dayEquipment(items);
  return `<section class="card dayEquipmentCard"><h2>PŘIPRAV SI</h2><div class="dayEquipmentList">${gear.map(item=>`<span>${item}</span>`).join('')}</div></section>`;
}
function dayEquipmentInline(items){
  const gear=dayEquipment(items);
  return `<div class="dayEquipmentInline"><span class="dayEquipmentLabel">Připrav si:</span><div class="dayEquipmentList">${gear.map(item=>`<span>${esc(item)}</span>`).join('')}</div></div>`;
}
function dayCompactInfo(di,items,opts={}){
  const gear=dayEquipment(items).map(item=>esc(item)).join(' · ');
  return `<div class="dayCompactInfo" aria-label="Informace o tréninku">
    <div class="dayInfoBlock">
      <span class="dayInfoIcon">${lineIcon('clock')}</span>
      <span class="dayInfoCopy"><small>TRVÁNÍ</small><strong>${opts.duration??estimatedWorkoutMinutes(di)} min</strong></span>
    </div>
    <div class="dayInfoBlock">
      <span class="dayInfoIcon">${lineIcon('equipment')}</span>
      <span class="dayInfoCopy"><small>VYBAVENÍ</small><strong>${gear}</strong></span>
    </div>
  </div>`;
}
function day(di,opts={}){
  if(!data.days[di])return days();
  if(maybeStartRequiredOnboarding())return;
  if(!getProgramDifficulty())return difficultyChooser('day',di);
  const special=opts.specialCategory?specialWorkout(opts.specialCategory,opts.specialVariant):null;
  const specialResumeRaw=special?loadSpecialWorkoutResumeState():null;
  const specialResume=special&&specialResumeRaw?.category===opts.specialCategory&&specialResumeRaw.variant===opts.specialVariant?specialResumeRaw:null;
  const specialDifficulty=specialResume?.workoutContext?.difficulty||specialDifficultyPreference();
  const specialItems=special?resolvedSpecialItems(opts.specialCategory,opts.specialVariant,specialDifficulty):[];
  const specialStretch=special?resolvedSpecialStretch(opts.specialCategory,opts.specialVariant,specialDifficulty):null;
  const unavailableSpecialIds=special?unavailableSpecialExerciseIds(specialItems):[];
  if(special&&!specialItems.length)return showSpecialCategory(opts.specialCategory,{replaceRoute:true});
  if(special)setAppView('special-category',{category:opts.specialCategory},{replace:Boolean(opts.replaceRoute)});
  else setAppView('day',{day:di},{replace:Boolean(opts.replaceRoute)});
  lastMode=special?'special':'day';setNav(special?'days':'days');currentDay=di;
  const day=special?{title:special.category.title,note:`${specialItems.length} cviků · ${difficultySets(specialDifficulty)} série`,items:specialItems}:data.days[di];
  const selectedItems=special?specialItems:resolvedDayItems(di);
  const stretch=special?specialStretch:resolvedDayStretch(di);
  const equipmentItems=stretch?[...selectedItems,stretch]:selectedItems;
  const isRestDay=!day.items.length;
  const hasResume=special?Boolean(specialResume?.category===opts.specialCategory&&specialResume.variant===opts.specialVariant):Boolean(resumeForDay(di));
  const trainingActions=special
    ? unavailableSpecialIds.length
      ? `<button class="primary cta" type="button" disabled aria-disabled="true">Trénink se připravuje</button>`
      : `<button class="primary cta" data-action="start-special" data-category="${opts.specialCategory}" data-variant="${opts.specialVariant}">▶ Cvič se mnou</button>`
    : hasResume
    ? resumePrompt(di)
    : `<button class="primary cta" data-action="start-auto" data-day="${di}">▶ Cvič se mnou</button>`;
  const specialCompletedItems=specialResume?Math.max(0,(Math.max(1,Number(specialResume.workoutCurrentSet)||1)-1)*selectedItems.length+Math.max(0,Number(specialResume.currentExercise)||0)):0;
  const specialProgress=special?Math.min(100,Math.round((specialCompletedItems/(selectedItems.length*Math.max(1,difficultySets(specialDifficulty))))*100)):pct(di);
  const specialDuration=special?estimatedMinutesForItems(selectedItems,specialDifficulty,stretch):null;
  const specialBack=special?`<button class="dayHeroNavBadge" type="button" data-action="history-back">${lineIcon('backArrow')}<span>Zpět</span></button>`:`<button class="dayHeroNavBadge" type="button" data-action="home">${lineIcon('backArrow')}<span>Domů</span></button>`;
  const specialOptions={specialCategory:opts.specialCategory,specialVariant:opts.specialVariant};
  app.innerHTML=`${difficultyMigrationNotice()}<section class="dashboardHero dayHero${special?' specialDayHero':''}">
    <div class="topLine dayHeroNavRow">${specialBack}${special?'':`<span class="pill dayHeroStatusBadge">${countDone(di)}/${day.items.length||0} hotovo</span>`}</div>
    <h2>${esc(day.title)}</h2>${day.note?`<p class="muted">${esc(day.note)}</p>`:''}
    ${dayCompactInfo(di,equipmentItems,special?{duration:specialDuration}:{} )}
    <div class="progress"><div class="bar" style="width:${special?specialProgress:pct(di)}%"></div></div>
    ${day.items.length?trainingActions:`<p class="muted">Dnes volno.</p><button class="primary cta" data-action="complete-rest-day" data-day="${di}">${restDone(di)?'Den volna dokončen':'✓ Dokončit den volna'}</button>`}
  </section>
  ${isRestDay?'':`<section class="card"><h2>${special?'Cviky tréninku':'Cviky dne'}</h2><div class="libraryGrid v22ExerciseGrid">${selectedItems.map(([k,dose,hold],i)=>exCard(k,dose,special?undefined:di,i,special?specialOptions:{hold})).join('')}</div></section>`}
  ${stretch?`<section class="card finalStretchCard"><div class="finalStretchHead"><span>ZÁVĚREČNÉ PROTAŽENÍ</span><small>po ${difficultySets(special?specialDifficulty:effectiveProgramDifficulty())}. sérii, jednou</small></div><div class="libraryGrid v22ExerciseGrid finalStretchGrid">${exCard(stretch[0],stretch[1],di,day.items.length)}</div></section>`:''}`;
  if(opts.restoreScroll){
    requestAnimationFrame(()=>{
      const card=document.querySelector(`.exercise[data-day="${di}"][data-index="${detailReturnExercise}"]`);
      if(card){
        if(detailReturnScroll)window.scrollTo({top:detailReturnScroll,behavior:'auto'});
        else card.scrollIntoView({block:'center'});
        card.classList.add('returnFocus');
        setTimeout(()=>card.classList.remove('returnFocus'),1100);
      }
      else window.scrollTo({top:detailReturnScroll||0,behavior:'auto'});
    });
  }else scrollTop();
}

function sideInfo(dose){
  const txt=String(dose||'').toLowerCase();
  if(txt.includes('/strana')) return {side:true,timed:true,seconds:workSeconds(txt),label:'na každou stranu'};
  const m=txt.match(/(\d+)\s*\/\s*(\d+)/);
  if(m) return {side:true,timed:false,left:m[1],right:m[2],label:'na každou stranu'};
  return {side:false,timed:isTimedDose(txt),seconds:workSeconds(txt),label:''};
}
const alternatingExerciseIds=new Set(['bird','bird_hold','deadbug','deadbug_hold','toetap','toetap_slow','tap','bicycle','scissors']);
function isAlternatingExercise(k,dose=''){
  return alternatingExerciseIds.has(k) || /střídavě/i.test(String(dose||''));
}
function alternatingLabel(k,dose=''){
  return isAlternatingExercise(k,dose) ? 'Střídej pravou a levou stranu' : '';
}
function isSideDose(dose){return sideInfo(dose).side;}
function currentSideLabel(info){
  if(!info?.side)return '';
  if(workoutPhase==='left')return 'Pravá strana';
  if(workoutPhase==='right'||workoutPhase==='switch')return 'Levá strana';
  return '';
}
function workoutMovementLabel(k,dose,info){
  return alternatingLabel(k,dose) || currentSideLabel(info);
}
function oppositeSideLabel(label){
  return label.includes('Levá') ? 'Pravá strana' : 'Levá strana';
}
function sideContinueText(label){
  return label.includes('Pravá') ? 'pravou stranou' : 'levou stranou';
}
function dayStretch(di=currentDay){
  const stretch=data.days?.[di]?.stretch;
  return Array.isArray(stretch) && stretch[0] && data.exercises[stretch[0]] ? stretch : null;
}
function normalizeWorkoutResumeState(state,source=data){
  if(!state||typeof state!=='object')return null;
  const dayIndex=Number(state.dayIndex);
  if(!Number.isInteger(dayIndex)||dayIndex<0||dayIndex>=source.days.length)return null;
  const defaultDifficulty=source===baseData?specialDifficultyPreference():effectiveProgramDifficulty();
  const context=state.workoutContext&&typeof state.workoutContext==='object'?state.workoutContext:createWorkoutContext(dayIndex,source,defaultDifficulty);
  const difficulty=source.program.difficulties[context.difficulty]?context.difficulty:defaultDifficulty;
  const items=context.items||resolvedDayItems(dayIndex,difficulty,source);
  const itemCount=items.length;
  if(!itemCount)return null;
  const exerciseIndex=Math.max(0,Math.min(itemCount-1,Number(state.currentExercise)||0));
  const totalSets=source===baseData
    ? Math.max(1,Number(state.workoutTotalSets)||Number(context.totalSets)||difficultySets(difficulty))
    : source.program.difficulties[difficulty].sets;
  const currentSet=Math.max(1,Math.min(totalSets,Number(state.workoutCurrentSet)||1));
  const phase=cleanText(state.workoutPhase||'prep',24)||'prep';
  const activeElapsedMs=Math.max(0,Number(context.activeElapsedMs)||0);
  return {
    version:1,
    dayIndex,
    currentExercise:exerciseIndex,
    workoutCurrentSet:currentSet,
    workoutTotalSets:totalSets,
    workoutPhase:phase,
    workoutLeft:Math.max(0,Number(state.workoutLeft)||0),
    workoutFinalStretch:Boolean(state.workoutFinalStretch),
    workoutAuto:state.workoutAuto!==false,
    workoutPaused:Boolean(state.workoutPaused),
    programWasCompleteAtWorkoutStart:Boolean(state.programWasCompleteAtWorkoutStart),
    sideNoticeDone:cleanText(state.sideNoticeDone,40),
    sideNoticeNext:cleanText(state.sideNoticeNext,40),
    workoutContext:{
      ...context,
      dayIndex,
      difficulty,
      startedAt:Number(context.startedAt)||Date.now(),
      activeElapsedMs,
      activeSince:null,
      exerciseTiming:normalizeExerciseTiming(context.exerciseTiming),
      totalSets,
      items,
      stretch:context.stretch||resolvedDayStretch(dayIndex,difficulty,source)
    },
    savedAt:cleanText(state.savedAt,40)||new Date().toISOString()
  };
}
function loadWorkoutResumeState(){
  try{return normalizeWorkoutResumeState(JSON.parse(localStorage.getItem(programKey(WORKOUT_RESUME_KEY))||'null'))}
  catch(e){return null}
}
function activeWorkoutResumeState(){
  return loadWorkoutResumeState();
}
function repairWorkoutResumeProgressConflict(state){
  const saved=normalizeWorkoutResumeState(state);
  if(saved)clearWorkoutDayProgress(saved.dayIndex);
  return saved;
}
function saveWorkoutResumeState(){
  if(isSpecialWorkout())return saveSpecialWorkoutResumeState();
  if(!workoutRunning||!workoutContext||!data.days[currentDay]?.items?.length)return;
  clearWorkoutDayProgress(currentDay);
  const resumeContext={
    ...workoutContext,
    activeElapsedMs:activeWorkoutElapsedMs(),
    activeSince:null,
    exerciseTiming:exerciseTimingSnapshot()
  };
  const state=normalizeWorkoutResumeState({
    dayIndex:currentDay,
    currentExercise,
    workoutCurrentSet,
    workoutTotalSets,
    workoutPhase,
    workoutLeft,
    workoutFinalStretch,
    workoutAuto,
    workoutPaused,
    programWasCompleteAtWorkoutStart,
    sideNoticeDone,
    sideNoticeNext,
    workoutContext:resumeContext,
    savedAt:new Date().toISOString()
  });
  if(state)localStorage.setItem(programKey(WORKOUT_RESUME_KEY),JSON.stringify(state));
}
function clearWorkoutResumeState(){localStorage.removeItem(programKey(WORKOUT_RESUME_KEY));}
function resumeForDay(di){
  const state=activeWorkoutResumeState();
  return state&&Number(state.dayIndex)===di?state:null;
}
function resumePrompt(di){
  const state=resumeForDay(di);
  if(!state)return '';
  const ex=data.exercises[state.workoutContext?.items?.[state.currentExercise]?.[0]]?.name||'rozdělaný cvik';
  return `<section class="card resumeWorkoutCard"><h2>Pokračuj v tréninku</h2><p class="muted resumeWorkoutSummary">${esc(ex)} <span class="resumeSeriesCount">· ${state.workoutCurrentSet}/${state.workoutTotalSets} série</span></p><div class="row"><button class="primary" data-action="resume-workout" data-day="${di}">Pokračovat</button><button data-action="restart-workout" data-day="${di}">Začít znovu</button></div></section>`;
}
function showWorkoutResumeChoice(di,opts={}){
  const state=resumeForDay(di);
  if(!state)return day(di);
  if(!opts.skipRoute)setAppView('workout-resume',{day:di});
  lastMode='day';
  setNav('days');
  app.innerHTML=`<section class="card resumeWorkoutChoice"><h2>Pokračovat v tréninku?</h2><p class="muted">Máš uložený rozdělaný trénink pro Den ${di+1}. Můžeš pokračovat přesně tam, kde jsi skončila, nebo začít tento trénink znovu.</p><div class="row"><button class="primary" data-action="resume-workout" data-day="${di}">Pokračovat</button><button data-action="restart-workout" data-day="${di}">Začít znovu</button></div></section>`;
  scrollTop();
}
function restoreWorkoutState(state){
  const saved=repairWorkoutResumeProgressConflict(state);
  if(!saved)return startTraining(nextDayIndex(),true,{forceRestart:true});
  void unlockAudio();
  clearInterval(timer);
  currentDay=saved.dayIndex;
  currentExercise=saved.currentExercise;
  workoutCurrentSet=saved.workoutCurrentSet;
  workoutTotalSets=saved.workoutTotalSets;
  workoutPhase=saved.workoutPhase;
  workoutLeft=saved.workoutLeft;
  workoutFinalStretch=saved.workoutFinalStretch;
  workoutAuto=saved.workoutAuto;
  workoutPaused=saved.workoutPaused;
  workoutContext=saved.workoutContext;
  workoutPaused=workoutPaused&&shouldRunWorkoutTimer();
  workoutPausedByDetail=false;
  sideNoticeDone=saved.sideNoticeDone;
  sideNoticeNext=saved.sideNoticeNext;
  sideNoticeUntil=0;
  workoutRunning=true;
  programWasCompleteAtWorkoutStart=saved.programWasCompleteAtWorkoutStart;
  programCompletedByCurrentWorkout=false;
  setAppView('workout',{day:currentDay});
  lastMode='train';
  setNav('train');
  showAutoTrain({resetScroll:true});
  resumeActiveWorkoutTime();
  void requestWorkoutWakeLock();
  resumeWorkoutTimer();
}
function restoreSpecialWorkoutState(state){
  const saved=normalizeSpecialResumeState(state);
  if(!saved)return showSpecialCategory(state?.category||'core');
  void unlockAudio();
  clearInterval(timer);
  currentExercise=saved.currentExercise;
  workoutCurrentSet=saved.workoutCurrentSet;
  workoutTotalSets=saved.workoutTotalSets;
  workoutPhase=saved.workoutPhase;
  workoutLeft=saved.workoutLeft;
  workoutFinalStretch=saved.workoutFinalStretch;
  workoutAuto=saved.workoutAuto;
  workoutPaused=saved.workoutPaused;
  workoutContext=saved.workoutContext;
  workoutPaused=workoutPaused&&shouldRunWorkoutTimer();
  workoutPausedByDetail=false;
  sideNoticeDone=saved.sideNoticeDone;
  sideNoticeNext=saved.sideNoticeNext;
  sideNoticeUntil=0;
  workoutRunning=true;
  currentDay=0;
  programWasCompleteAtWorkoutStart=false;
  programCompletedByCurrentWorkout=false;
  setAppView('special-workout',{category:saved.category,variant:saved.variant});
  lastMode='train';
  setNav('train');
  showAutoTrain({resetScroll:true});
  resumeActiveWorkoutTime();
  void requestWorkoutWakeLock();
  resumeWorkoutTimer();
}
function currentWorkoutEntry(){
  if(workoutFinalStretch){
    return currentWorkoutStretch() || [];
  }
  return workoutContext?.items?.[currentExercise] || resolvedDayItems(currentDay,workoutContext?.difficulty)[currentExercise] || [];
}
function finishWorkoutDay(){
  currentExercise=Math.max(0,currentWorkoutItems().length-1);
  clearInterval(timer);
  pauseActiveWorkoutTime();
  workoutRunning=false;
  setWorkoutNavigationLocked(false);
  workoutPaused=false;
  clearWorkoutHistoryGuard();
  workoutCurrentSet=1;
  workoutFinalStretch=false;
  void releaseWorkoutWakeLock();
  cue('complete');
  doneNext(false);
  workoutContext=null;
}
function beginFinalStretch(){
  if(!currentWorkoutStretch()){
    finishWorkoutDay();
    return;
  }
  workoutFinalStretch=true;
  currentExercise=0;
  beginCurrentExercise();
}
function phaseSideText(){
  const [k,dose]=currentWorkoutEntry();
  const label=workoutMovementLabel(k,dose,sideInfo(dose));
  if(label)return label;
  if(workoutPhase==='switch')return 'Změň stranu';
  return '';
}
function beginCurrentExercise(){
  // Při vstupu do dalšího cviku vždy zastavit starý odpočet.
  clearInterval(timer);
  workoutRunning=true;
  workoutPaused=false;
  workoutPausedByDetail=false;
  workoutPhase='prep';
  workoutLeft=WORKOUT_PREP_SECONDS;
  resumeActiveWorkoutTime();
  startWorkoutTimer(true);
}
function shouldRunWorkoutTimer(){
  const dose=currentWorkoutEntry()?.[1]||'';
  const info=sideInfo(dose);
  return ['prep','switch','roundRest'].includes(workoutPhase) || (info.timed && ['left','right','work'].includes(workoutPhase));
}
function openCurrentTraining(){
  void unlockAudio();
  if(workoutRunning){
    const resumeTimer=workoutPausedByDetail;
    workoutPausedByDetail=false;
    if(resumeTimer)workoutPaused=false;
    resumeActiveWorkoutTime();
    showAutoTrain();
    void requestWorkoutWakeLock();
    if(resumeTimer&&shouldRunWorkoutTimer()){
      clearInterval(timer);
      timer=setInterval(tickAuto,1000);
    }
    return;
  }
  if(isProgramComplete())return days();
  return startTraining(nextDayIndex(),true);
}
function startTraining(di,auto=true,opts={}){
  if(maybeStartRequiredOnboarding())return;
  if(!getProgramDifficulty())return difficultyChooser('workout',di);
  if(!data.days[di]?.items?.length)return day(di);
  const resume=resumeForDay(di);
  if(resume&&auto!==false&&opts.forceRestart!==true){
    return showWorkoutResumeChoice(di);
  }
  if(opts.forceRestart===true){
    clearWorkoutResumeState();
    clearWorkoutDayProgress(di);
  }
  void unlockAudio();
  // v54/texty8: sjednocený automatický trénink.
  clearInterval(timer);
  clearWorkoutHistoryGuard();
  setAppView('workout',{day:di});
  workoutAuto=true;
  workoutRunning=true;
  workoutPaused=false;
  programWasCompleteAtWorkoutStart=isProgramComplete();
  programCompletedByCurrentWorkout=false;
  workoutCurrentSet=1;
  workoutContext=createWorkoutContext(di);
  workoutTotalSets=workoutContext.totalSets;
  workoutFinalStretch=false;
  lastMode='train';
  setNav('train');
  currentDay=di;
  currentExercise=0;
  beginCurrentExercise();
  void requestWorkoutWakeLock();
}
function startSpecialTraining(categoryId,variantId){
  if(maybeStartRequiredOnboarding())return;
  const existingResume=loadSpecialWorkoutResumeState();
  if(existingResume?.category===categoryId&&existingResume.variant===variantId)return restoreSpecialWorkoutState(existingResume);
  const selected=specialWorkout(categoryId,variantId);
  if(!selected)return showSpecialCategory(categoryId);
  const difficulty=specialDifficultyPreference();
  const items=resolvedSpecialItems(categoryId,variantId,difficulty);
  const stretch=resolvedSpecialStretch(categoryId,variantId,difficulty);
  if(!items.length||unavailableSpecialExerciseIds(items).length)return showSpecialCategory(categoryId);
  void unlockAudio();
  clearInterval(timer);
  clearWorkoutHistoryGuard();
  setAppView('special-workout',{category:categoryId,variant:variantId});
  workoutAuto=true;
  workoutRunning=true;
  workoutPaused=false;
  programWasCompleteAtWorkoutStart=isProgramComplete();
  programCompletedByCurrentWorkout=false;
  workoutCurrentSet=1;
  workoutContext={
    kind:'special',specialCategory:categoryId,specialVariant:variantId,
    title:selected.category.title,difficulty,startedAt:Date.now(),activeElapsedMs:0,activeSince:null,
    totalSets:difficultySets(difficulty),items,stretch
  };
  workoutTotalSets=workoutContext.totalSets;
  workoutFinalStretch=false;
  lastMode='train';setNav('train');
  currentDay=0;
  currentExercise=0;
  beginCurrentExercise();
  void requestWorkoutWakeLock();
}

function timerCircleStyle(){
  const [k,dose]=currentWorkoutEntry();
  const info=sideInfo(dose);
  let total=workoutPhase==='prep'?WORKOUT_PREP_SECONDS:workoutPhase==='switch'?WORKOUT_SWITCH_SECONDS:(workoutPhase==='roundRest'||workoutPhase==='rest')?WORKOUT_SERIES_REST_SECONDS:(info.timed?info.seconds:workSeconds(dose));
  if(total<=0)return 'var(--p2)';
  const deg=360-(Math.max(0,workoutLeft)/Math.max(1,total))*360;
  return `conic-gradient(var(--p) ${deg}deg, var(--p2) ${deg}deg)`;
}
function formatCountdown(seconds){
  const s=Math.max(0,Number(seconds)||0);
  return `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
}
function phaseLabel(){
  const [k,dose]=currentWorkoutEntry();
  const info=sideInfo(dose);
  if(workoutFinalStretch) return 'Z\u00c1V\u011aRE\u010cN\u00c9 PROTA\u017dEN\u00cd';
  if(workoutPhase==='prep') return 'Připrav se';
  if(isAlternatingExercise(k,dose) && ['work','left','right','switch'].includes(workoutPhase)) return 'Střídavě';
  if(workoutPhase==='switch') return 'Změň stranu';
  if(workoutPhase==='roundRest') return 'Odpočinek';
  if(workoutPhase==='confirm') return 'Dokonči cvik';
  if(workoutPhase==='left'||workoutPhase==='right') return currentSideLabel(info);
  if(workoutPhase==='work' && !info.timed) return 'Cvič';
  return 'Cvič';
}
function prettyDose(dose){
  const info=sideInfo(dose);
  if(info.side && info.timed)return `${info.seconds} sekund / strana`;
  if(info.side && !info.timed)return `${info.left}/${info.right} opakování`;
  if(info.timed)return `${info.seconds} sekund`;
  return String(dose||'');
}
function workoutDoseLabel(dose){
  const info=sideInfo(dose);
  if(info.side&&info.timed)return `${info.seconds} s / strana`;
  if(info.side&&!info.timed)return `${info.left}/${info.right}`;
  if(info.timed)return `${info.seconds} s`;
  return String(dose||'').replace(/\s+střídavě$/i,'');
}
function currentInstruction(ex,dose){
  if(workoutFinalStretch && workoutPhase==='prep')return 'P\u0159iprav z\u00e1v\u011bre\u010dn\u00e9 prota\u017een\u00ed.';
  if(workoutFinalStretch && ['work','left','right'].includes(workoutPhase))return 'Uvolni se a d\u00fdchej.';
  if(workoutPhase==='prep')return 'Připrav pozici.';
  if(workoutPhase==='switch')return isAlternatingExercise(Object.keys(data.exercises).find(id=>data.exercises[id]===ex),dose) ? 'Střídej pravou a levou stranu.' : 'Změň stranu.';
  if(workoutPhase==='roundRest'||workoutPhase==='rest')return 'Další kolo za chvíli.';
  if(workoutPhase==='confirm')return 'Dokonči cvik a pokračuj.';
  const info=sideInfo(dose);
  const k=Object.keys(data.exercises).find(id=>data.exercises[id]===ex);
  if(isAlternatingExercise(k,dose))return 'Střídej pravou a levou stranu.';
  if(info.side && (workoutPhase==='left'||workoutPhase==='right'))return `${currentSideLabel(info)}.`;
  return '';
}
function setProgressText(){return `Série ${workoutCurrentSet} ze ${workoutTotalSets} • Cvik ${currentExercise+1}/${currentWorkoutItems().length}`;}
function showSeriesRest(){
  const dayObj=currentWorkoutDay();
  const completedSet=Math.max(1,workoutCurrentSet-1);
  const progress=Math.min(100, Math.round((completedSet*dayObj.items.length/Math.max(1,dayObj.items.length*workoutTotalSets))*100));
  const restProgress=Math.max(0,Math.min(100,(workoutLeft/WORKOUT_SERIES_REST_SECONDS)*100));
  renderTrainingScreen(`<section class="card fullTrain autoTrain v50Train v53CleanTrain seriesRestScreen workoutTransitionScreen" data-current-day="${currentDay}" data-current-index="${currentExercise}">
    <div class="trainTop2 trainTop2--compact"><span class="dose">${isSpecialWorkout()?'Spešl trénink':`Den ${currentDay+1}`} \u2022 Pauza mezi s\u00e9riemi</span></div>
    <div class="progress"><div class="bar" style="width:${progress}%"></div></div>
    <div class="workoutTransitionState" role="status" aria-live="polite">
      <div class="workoutBrandMark" aria-hidden="true"><img src="00_CHATGPT_START/MASTER/02_REFERENCES/BRAND/MooVka_M_FINAL.svg" alt=""></div>
      <p class="workoutTransitionEyebrow">S\u00e9rie ${completedSet} dokon\u010dena</p>
      <h2>Kr\u00e1tk\u00fd odpo\u010dinek</h2>
      <strong class="workoutTransitionCountdown" id="autoTimer">${formatCountdown(workoutLeft)}</strong>
      <div class="workoutTransitionProgress" aria-hidden="true"><i id="workoutTransitionProgress" style="width:${restProgress}%"></i></div>
      <small>N\u00e1sleduje: S\u00e9rie ${workoutCurrentSet} ze ${workoutTotalSets}</small>
    </div>
    <div class="row trainControls"><button class="primary" data-action="toggle-auto">${lineIcon(workoutPaused?'play':'pause')}${workoutPaused?'Pokra\u010dovat':'Pozastavit'}</button><button data-action="skip-auto">${lineIcon('skip')}P\u0159esko\u010dit</button><button class="trainStopBtn" data-action="stop-auto">${lineIcon('stop')}Ukon\u010dit</button></div>
  </section>`);
  scrollTop();
}
function showAutoTrain(opts={}){
  const dayObj=currentWorkoutDay();
  if(!dayObj?.items?.length){
    if(isSpecialWorkout())return showSpecialCategory(workoutContext.specialCategory);
    day(currentDay);return;
  }
  if(workoutPhase==='roundRest'){
    syncExerciseTiming();
    showSeriesRest();
    saveWorkoutResumeState();
    return;
  }
  const [k,dose,hold]=currentWorkoutEntry(),ex=data.exercises[k],info=sideInfo(dose);
  if(!ex){day(currentDay);return;}
  const totalItems=dayObj.items.length*workoutTotalSets;
  const doneItems=workoutFinalStretch ? totalItems : (workoutCurrentSet-1)*dayObj.items.length + currentExercise;
  const progress=Math.min(100, Math.round((doneItems/Math.max(1,totalItems))*100));
  const isSideSwitch = info.side && !isAlternatingExercise(k,dose) && workoutPhase==='switch';
  const isTimedActive = ['prep','switch','roundRest'].includes(workoutPhase) || (info.timed && ['left','right','work'].includes(workoutPhase));
  const isConfirm = workoutPhase==='confirm';
  const isRepWork = !info.timed && ['work','left','right'].includes(workoutPhase);
  const sideLabel=workoutFinalStretch ? '' : workoutMovementLabel(k,dose,info);
  const statusShowsCurrentSide=!workoutFinalStretch && !isAlternatingExercise(k,dose) && ['left','right'].includes(workoutPhase);
  const sideSlotText=(!workoutFinalStretch && !isAlternatingExercise(k,dose) && workoutPhase==='switch' && Date.now()<sideNoticeUntil)
    ? `✓ ${sideNoticeDone||'Strana'} hotová · Pokračujeme ${sideContinueText(sideNoticeNext)}.`
    : (!statusShowsCurrentSide && sideLabel&&(['left','right'].includes(workoutPhase)||isAlternatingExercise(k,dose)) ? sideLabel : '');
  const doseLabel=workoutDoseLabel(dose||ex.dose);
  const doseClass=`${doseLabel.length>7?' compactWorkoutDose--long':''}${info.side&&info.timed?' compactWorkoutDose--timedSide':''}`;
  const phaseText=phaseLabel();
  const hasTimerLayout=isTimedActive || workoutPhase==='roundRest';
  const statusLabel=workoutPaused ? 'Pauza' : (workoutFinalStretch ? 'Z\u00c1V\u011aRE\u010cN\u00c9 PROTA\u017dEN\u00cd' : (workoutPhase==='switch'&&sideSlotText ? sideSlotText : (statusShowsCurrentSide ? sideLabel : (sideSlotText || (workoutPhase==='work'&&!info.timed ? '' : phaseText)))));
  const timerContent=`<div class="restBlock compactTimer"><div class="timerCircle restOnly" style="background:${timerCircleStyle()}"><span id="autoTimer">${workoutLeft}</span></div></div>`;
  const workoutHeaderClass=`workoutHeaderPanel ${hasTimerLayout?'workoutHeaderPanel--timed':'workoutHeaderPanel--center'}`;
  const statusHtml=(workoutPhase==='prep'&&!workoutPaused)||!statusLabel ? '' : `<div class="workoutPhaseText">${statusLabel}</div>`;
  const workoutHeaderHtml=isSideSwitch
    ? `<div class="workoutHeaderText"><h2 class="trainName">${ex.name}</h2></div>`
    : hasTimerLayout
    ? `<div class="workoutHeaderText"><h2 class="trainName">${ex.name}</h2><div class="trainDose compactWorkoutDose${doseClass}">${doseLabel}</div>${holdHtml(hold)}${statusHtml}</div><div class="workoutTimerSlot">${timerContent}</div>`
    : `<div class="workoutHeaderText"><h2 class="trainName">${ex.name}</h2><div class="trainDose compactWorkoutDose${doseClass}">${doseLabel}</div>${holdHtml(hold)}${statusHtml}</div>`;
  const showSkip=(workoutPhase==='roundRest'||workoutPhase==='switch'||workoutPhase==='prep'||(workoutFinalStretch&&isTimedActive&&!isConfirm));
  const controlsHtml=`${(isRepWork)||isConfirm?`<button class="primary doneRoundBtn" data-action="set-complete-auto">${lineIcon('quality')}Hotovo</button>`:`<button class="primary" data-action="toggle-auto">${lineIcon(workoutPaused?'play':'pause')}${workoutPaused?'Pokra\u010dovat':'Pozastavit'}</button>${showSkip?`<button data-action="skip-auto">${lineIcon('skip')}P\u0159esko\u010dit</button>`:''}`}<button class="trainStopBtn" data-action="stop-auto">${lineIcon('stop')}Ukon\u010dit</button>`;
  const workoutPosition=Math.min(dayObj.items.length,currentExercise+1);
  const workoutScopeLabel=isSpecialWorkout()?'Spešl trénink':`Den ${currentDay+1}`;
  const topLabel=workoutFinalStretch
    ? `<strong class="workoutStatusPrimary workoutStatusPrimary--stretch">ZÁVĚREČNÉ PROTAŽENÍ</strong><small class="workoutStatusSecondary">${workoutScopeLabel} • ${workoutTotalSets} s\u00e9rie dokon\u010den\u00e9</small>`
    : `<strong class="workoutStatusPrimary">${workoutScopeLabel} • S\u00e9rie ${workoutCurrentSet} ze ${workoutTotalSets}</strong><small class="workoutStatusSecondary">Cvik ${workoutPosition} z ${dayObj.items.length}</small>`;
  const existing=document.querySelector('.autoTrain');
  const canPatchExisting=existing && !opts.resetScroll && existing.dataset.currentExercise===k && Number(existing.dataset.currentDay)===currentDay && Number(existing.dataset.currentIndex)===currentExercise && existing.dataset.finalStretch===(workoutFinalStretch?'1':'0') && (existing.dataset.workoutPhase==='switch')===(workoutPhase==='switch');
  if(canPatchExisting){
    existing.dataset.workoutPhase=workoutPhase;
    const progressLabel=existing.querySelector('.trainProgressLabel'); if(progressLabel)progressLabel.innerHTML=topLabel;
    const bar=existing.querySelector('.progress .bar'); if(bar)bar.style.width=`${progress}%`;
    const headerPanel=existing.querySelector('.workoutHeaderPanel');
    if(headerPanel){
      headerPanel.className=workoutHeaderClass;
      headerPanel.innerHTML=workoutHeaderHtml;
    }
    const controls=existing.querySelector('.trainControls'); if(controls)controls.innerHTML=controlsHtml;
    syncExerciseTiming();
    saveWorkoutResumeState();
    return;
  }
  const switchDetail=sideNoticeNext ? `${ex.name} \u2022 ${sideNoticeNext.toLowerCase()}` : ex.name;
  const workoutVisualHtml=isSideSwitch
    ? `<div class="workoutTransitionState sideSwitchState" role="status" aria-live="polite">
        <div class="workoutBrandMark" aria-hidden="true"><img src="00_CHATGPT_START/MASTER/02_REFERENCES/BRAND/MooVka_M_FINAL.svg" alt=""></div>
        <p class="workoutTransitionEyebrow">Druh\u00e1 strana</p>
        <h2>P\u0159iprav se na druhou stranu</h2>
        <strong class="workoutTransitionCountdown" id="autoTimer">${workoutLeft}</strong>
        <div class="workoutTransitionProgress" aria-hidden="true"><i id="workoutTransitionProgress" style="width:${Math.max(0,Math.min(100,(workoutLeft/WORKOUT_SWITCH_SECONDS)*100))}%"></i></div>
        <small>${switchDetail}</small>
      </div>`
    : `<div class="trainImageSlot"><div class="workoutDetailLinkRow"><button type="button" data-action="info" data-ex="${k}">Detail cviku</button></div>${workoutExerciseMedia(k)}</div>`;
  renderTrainingScreen(`<section class="card fullTrain autoTrain v50Train v53CleanTrain" data-current-exercise="${esc(k)}" data-current-day="${currentDay}" data-current-index="${currentExercise}" data-workout-phase="${workoutPhase}" data-final-stretch="${workoutFinalStretch?'1':'0'}">
    <div class="trainTop2 trainTop2--compact"><span class="dose trainProgressLabel">${topLabel}</span></div>
    <div class="progress"><div class="bar" style="width:${progress}%"></div></div>
    <div class="${workoutHeaderClass}" aria-label="Stav cviku">${workoutHeaderHtml}</div>
    ${workoutVisualHtml}
    <div class="row trainControls">${controlsHtml}</div>
  </section>`);
  activateWorkoutExerciseVideo();
  syncExerciseTiming();
  saveWorkoutResumeState();
  if(!existing||opts.resetScroll)scrollTop();
}
function tickAuto(){
  if(workoutPaused)return;
  workoutLeft--;
  saveWorkoutResumeState();
  if(workoutLeft<=3&&workoutLeft>0)beep(760,130);
  if(workoutLeft<=0){
    if(workoutPhase==='roundRest')cue('go');
    else if(!workoutFinalStretch&&(workoutPhase==='work'||workoutPhase==='right'))cue('done');
    advanceAutoPhase();
    return;
  }
  const el=document.getElementById('autoTimer'); if(el)el.textContent=workoutPhase==='roundRest'?formatCountdown(workoutLeft):workoutLeft;
  const circle=document.querySelector('.timerCircle'); if(circle)circle.style.background=timerCircleStyle();
  const transitionLine=document.getElementById('workoutTransitionProgress');
  if(transitionLine){
    const total=workoutPhase==='switch' ? WORKOUT_SWITCH_SECONDS : workoutPhase==='roundRest' ? WORKOUT_SERIES_REST_SECONDS : 1;
    transitionLine.style.width=`${Math.max(0,Math.min(100,(workoutLeft/total)*100))}%`;
  }
}
function startWorkoutTimer(resetScroll=false){
  clearInterval(timer);
  if(['left','right','work'].includes(workoutPhase))cue('go');
  if(workoutPhase==='switch')cue('switch');
  timer=setInterval(tickAuto,1000);
  showAutoTrain({resetScroll});
}
function startNextExerciseOrRound(){
  if(workoutTransitionLock)return;
  workoutTransitionLock=true;
  setTimeout(()=>{workoutTransitionLock=false;},300);
  recordExerciseTiming();
  if(workoutFinalStretch){
    finishWorkoutDay();
    return;
  }
  const max=(workoutContext?.items?.length||data.days[currentDay].items.length)-1;
  // Serie/kolo: nejdriv vsechny hlavni cviky, potom dalsi kolo.
  if(currentExercise<max){
    currentExercise++;
    beginCurrentExercise();
    return;
  }
  if(workoutCurrentSet<workoutTotalSets){
    workoutCurrentSet++;
    currentExercise=0;
    workoutPhase='roundRest';
    workoutLeft=WORKOUT_SERIES_REST_SECONDS;
    startWorkoutTimer();
    return;
  }
  if(currentWorkoutStretch()){
    beginFinalStretch();
    return;
  }
  finishWorkoutDay();
}
function nextExerciseOrFinish(){startNextExerciseOrRound();}
function completeOneSet(){startNextExerciseOrRound();}
function advanceAutoPhase(){
  const [k,dose]=currentWorkoutEntry();
  const info=sideInfo(dose);
  if(workoutPhase==='prep'){
    workoutPhase=info.side?'left':'work';
    workoutLeft=info.seconds||workSeconds(dose);
    if(info.timed){
      startWorkoutTimer();
    }else{
      clearInterval(timer);
      showAutoTrain();
    }
    return;
  }
  if(workoutPhase==='left'){
    recordExerciseTiming();
    sideNoticeDone=currentSideLabel(info);
    sideNoticeNext=oppositeSideLabel(sideNoticeDone);
    sideNoticeUntil=Date.now()+1100;
    workoutPhase='switch'; workoutLeft=WORKOUT_SWITCH_SECONDS; startWorkoutTimer();
    setTimeout(()=>{if(workoutRunning&&workoutPhase==='switch'&&document.querySelector('.autoTrain'))showAutoTrain();},1100);
    return;
  }
  if(workoutPhase==='switch'){
    workoutPhase='right';
    workoutLeft=info.timed ? (info.seconds||workSeconds(dose)) : 0;
    if(info.timed){
      startWorkoutTimer();
    }else{
      clearInterval(timer);
      showAutoTrain();
    }
    return;
  }
  if(workoutPhase==='right' || workoutPhase==='work'){
    if(info.timed){
      if(workoutFinalStretch){
        recordExerciseTiming();
        finishWorkoutDay();
        return;
      }
      clearInterval(timer);
      completeOneSet();
      return;
    }
    completeOneSet();
    return;
  }
  if(workoutPhase==='confirm'){
    completeOneSet();
    return;
  }
  if(workoutPhase==='roundRest'){
    beginCurrentExercise();
    return;
  }
}
function skipAuto(){
  if(workoutPhase==='prep'){
    const dose=currentWorkoutEntry()[1],info=sideInfo(dose);
    workoutPhase=info.side?'left':'work'; workoutLeft=info.seconds||workSeconds(dose);
    if(info.timed){
      startWorkoutTimer();
    }else{
      clearInterval(timer);
      showAutoTrain();
    }
    return;
  }
  if(workoutPhase==='switch'){
    const dose=currentWorkoutEntry()[1],info=sideInfo(dose);
    workoutPhase='right';
    workoutLeft=info.timed ? (info.seconds||workSeconds(dose)) : 0;
    if(info.timed){
      startWorkoutTimer();
    }else{
      clearInterval(timer);
      showAutoTrain();
    }
    return;
  }
  if(workoutPhase==='roundRest'){
    beginCurrentExercise();
    return;
  }
  if(workoutFinalStretch && ['work','left','right','confirm'].includes(workoutPhase)){
    finishWorkoutDay();
    return;
  }
  // B?hem samotn?ho cvi?en? u? tla??tko nep?eskakuje cvik.
  return;
}




function doneNext(mark=true){
  releaseWorkoutExerciseVideo();
  setWorkoutHeaderPosition(false);
  const specialContext=isSpecialWorkout()?{...workoutContext}:null;
  const completedItems=workoutContext?.items||resolvedDayItems(currentDay);
  const completedStretch=currentWorkoutStretch();
  const dayTitle=specialContext?.title||data.days[currentDay].title.replace(/^Den\s+\d+\s*•\s*/i,'');
  const completedCount=completedItems.length;
  const activeElapsedMs=activeWorkoutElapsedMs();
  const elapsedMinutes=Math.max(1,Math.round(activeElapsedMs/60000));
  const exerciseSnapshot=[...completedItems,...(completedStretch?[completedStretch]:[])]
    .map(([id])=>({id,name:data.exercises[id]?.name||id}));
  if(specialContext){
    const record={
      id:`special-${Date.now()}`,date:todayKey(),completedAt:new Date().toISOString(),
      category:specialContext.specialCategory,variant:specialContext.specialVariant,
      title:dayTitle,difficulty:specialContext.difficulty,sets:workoutTotalSets,
      elapsedMinutes,exercises:exerciseSnapshot,mood:'',text:''
    };
    saveSpecialWorkoutHistory([...specialWorkoutHistory(),record]);
    clearSpecialWorkoutResumeState();
    pendingSpecialCompletion=record;
    programCompletedByCurrentWorkout=false;
  }else{
    completeWorkoutDayProgress(currentDay,{
      elapsedMinutes,
      programDayNumber:currentDay+1,
      programDayTitle:dayTitle,
      exercises:exerciseSnapshot
    });
    programCompletedByCurrentWorkout=!programWasCompleteAtWorkoutStart&&isProgramComplete();
  }
  app.innerHTML=`<section class="finishExperience">
    <div class="finishCompletionProgress" role="progressbar" aria-label="Dokončený den" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100"><i></i></div>
    <div class="finishHero">
      <img class="finishHeroImage" src="Pilates Assets/02_Exercise_Cards/Mermaid Stretch/mermaid_stretch_start.png?v=59198sourcebatch9" alt="Z\u00e1v\u011bre\u010dn\u00e9 prota\u017een\u00ed Mermaid Stretch">
      <div class="finishHeroCopy">
        <p>Skv\u011bl\u00e1 pr\u00e1ce!</p>
        <h2>M\u00e1\u0161<br>hotovo!</h2>
      </div>
    </div>
    <div class="finishContent">
      <p class="finishDayMeta">${specialContext?`Spešl trénink \u2022 ${esc(dayTitle)}`:`Den ${currentDay+1} \u2022 ${esc(dayTitle)}`}</p>
      <div class="finishSummary" aria-label="Souhrn tr\u00e9ninku">
        <div><b>${completedCount}</b><span>${czechCountLabel(completedCount,'cvik','cviky','cvik\u016f')}</span></div>
        <div><b>${workoutTotalSets}</b><span>${czechCountLabel(workoutTotalSets,'s\u00e9rie','s\u00e9rie','s\u00e9ri\u00ed')}</span></div>
        ${elapsedMinutes!==null?`<div><b>${elapsedMinutes}</b><span>${czechCountLabel(elapsedMinutes,'minuta','minuty','minut')}</span></div>`:''}
      </div>
      <div class="finishForm">
        <h3>Jak se ti dnes cvi\u010dilo?</h3>
        <div class="moodRow">
          <button data-action="select-mood" data-mood="good">Dob\u0159e</button>
          <button data-action="select-mood" data-mood="tough">N\u00e1ro\u010dn\u011bj\u0161\u00ed</button>
          <button data-action="select-mood" data-mood="pain">P\u0159\u00edli\u0161 n\u00e1ro\u010dn\u00e9</button>
        </div>
        <button class="finishNoteToggle" data-action="toggle-finish-note" aria-expanded="false">${lineIcon('note')}<span>+ P\u0159idat pozn\u00e1mku</span></button>
        <div class="finishNoteField" hidden><textarea id="finish-note" placeholder="Co si chce\u0161 zapamatovat pro p\u0159\u00ed\u0161t\u011b?"></textarea></div>
      </div>
      <button class="primary finishSaveButton" data-action="save-workout-note">Ulo\u017eit a dom\u016f</button>
    </div>
  </section>`;
  workoutRunning=false;
  setWorkoutNavigationLocked(false);
  workoutContext=null;
  scrollTop();
}
function info(k,opts={}){
  releaseWorkoutExerciseVideo();
  setWorkoutHeaderPosition(false);
  if(!workoutRunning&&!opts.skipRoute)setAppView('exercise-detail',{exerciseId:k,day:currentDay,exercise:currentExercise},{replace:Boolean(opts.replaceRoute)});
  const ex=data.exercises[k], meta=exMeta(k);
  const steps=detailSteps(k,ex);
  const stretchPlanned=dayStretch(currentDay);
  const specialPlanned=opts.specialCategory&&opts.specialVariant
    ? (specialWorkout(opts.specialCategory,opts.specialVariant)?.variant.items||[]).find(x=>x[0]===k)
    : null;
  const planned=specialPlanned || (data.days[currentDay]?.items||[]).find(x=>x[0]===k) || (stretchPlanned&&stretchPlanned[0]===k?stretchPlanned:null);
  const dose=workoutRunning&&currentWorkoutEntry()[0]===k
    ? currentWorkoutEntry()[1]
    : resolveDose((opts.specialDose||planned?.[1])||ex.dose||'',effectiveProgramDifficulty());
  const hold=workoutRunning
    ? (currentWorkoutEntry()[0]===k?currentWorkoutEntry()[2]:null)
    : (!opts.specialCategory&&planned?resolvedDayHold(data.days[currentDay],k,effectiveProgramDifficulty()):null);
  const doseInfo=sideInfo(dose);
  const doseUnit=doseInfo.timed ? (doseInfo.side?'na stranu':'') : (!isAlternatingExercise(k,dose) && !doseInfo.side && String(dose).match(/\d/) && !/opakování/i.test(String(dose)) ? 'opakování' : '');
  const detailMoveLabel=workoutRunning ? workoutMovementLabel(k,dose,doseInfo) : '';
  const detailSideLabel=detailMoveLabel ? `<div class="sidePlainText detailSideText">${detailMoveLabel}</div>` : '';
  const muscleClass = meta.area.includes('Hýždě') ? 'glutes' : meta.area.includes('Core') ? 'core' : meta.area.includes('Záda') ? 'upper' : 'mobility';
  const back=workoutRunning ? `<button data-action="train-current">← Zpět ke cviku</button>` : `<button class="libraryBack appBackButton" type="button" data-action="history-back">${lineIcon('backArrow')}<span>Zpět</span></button>`;
  const muscleImg=detailMuscleImage(k);
  const hasReference=Boolean(referenceExerciseAssets[k]);
  const hasMasterCard=Boolean(masterCards[k])&&!hasReference;
  app.innerHTML=`<section class="exerciseDetailPage v20Detail ${workoutRunning?'workoutExerciseDetail':''} ${hasMasterCard?'v20MasterDetail':''} ${hasReference?'referenceExerciseDetail':''}">
    <div class="v20Shell">
      <aside class="v20SideNav" aria-label="Navigace">
        <h2>Moovka</h2>
        <button data-action="home"><span>⌂</span>Domů</button>
        <button data-action="days"><span>☑</span>Plán</button>
        <button class="active" data-action="train-current"><span>▶</span>Cvičit</button>
        <button data-action="calendar"><span>▦</span>Kalendář</button>
        <button data-action="program-info"><span>☰</span>Program</button>
      </aside>
      <div class="v20Content">
        <div class="v20TopBar">${back}<button class="favBtn" data-action="fav" data-ex="${k}">${isFav(k)?'♥ Uloženo':'♡ Uložit cvik'}</button></div>
        <section class="v20Grid">
          <main class="v20Main">
            ${hasReference ? referenceHeroBlock(k) : hasMasterCard ? '' : `<div class="v20Hero">${detailHeroImage(k)}</div>`}
            ${hasReference ? referenceGuideCard(k) : ''}
            <div class="v20TitleRow">
              <div>
                <p class="eyebrow">Detail cviku</p>
                <h2>${ex.name}</h2>
                ${detailSideLabel}
                ${hasReference?'':`<p class="v20Sub">${meta.area.replace(' / ',' • ')}${ex.focus?` • ${ex.focus}`:''}</p>`}
              </div>
              ${dose&&!hasReference?`<div class="v20Dose"><b>${prettyDose(dose)}</b><span>${doseUnit}</span></div>`:''}
              ${holdHtml(hold)}
            </div>
            ${hasReference ? referenceCompactInfoPanel(k,meta) : ''}
            ${hasReference ? referenceSupportGrid(k,meta,ex) : ''}
            ${hasReference ? '' : hasMasterCard ? detailMasterCard(k).replace('masterCardSection','masterCardSection masterCardHero') : `<section class="v20Card v20FlowCard"><div class="v20CardHead"><h3>Průběh cviku</h3><span>krok za krokem</span></div><div class="v20Flow">${steps.map((x,i)=>`<article class="${verifiedStepPhotos[k]?'':'v32TextStep'}"><div class="v20StepTitle"><b>${i+1}</b><strong>${x.title}</strong></div>${detailStepMedia(k,i+1)}<p>${x.text}</p></article>${i<2?'<div class="v20Arrow">→</div>':''}`).join('')}</div></section>`}
          </main>

          <aside class="v20Aside">
            ${hasReference ? '' : `<section class="v20Card v20InfoCard"><h3>Informace o cviku</h3><dl class="v20InfoList"><div><dt>Obtížnost</dt><dd>${meta.diff}</dd></div><div><dt>Zaměření</dt><dd>${meta.area}</dd></div><div><dt>Kolena</dt><dd>${meta.knee}</dd></div></dl></section>`}
            ${hasReference?'':muscleImg?`<section class="v20Card v20Muscle"><h3>Zapojené svaly</h3>${muscleImg}<ul class="dotList"><li>${meta.area}</li><li>${ex.feel||'střed těla a stabilita'}</li><li>${meta.knee}</li></ul></section>`:''}
            ${hasReference ? '' : `<section class="v20Card v20Breath"><h3>Dech & tempo</h3><div class="v20BreathRow"><span>↥</span><p><b>Nádech</b>ve výchozí pozici</p></div><div class="v20BreathRow"><span>↧</span><p><b>Výdech</b>${normalizeBreathInstruction('Výdech',meta.breath)}</p></div><div class="v20BreathRow"><span>◷</span><p><b>Tempo</b>${meta.tempo}</p></div></section>`}
            ${hasReference ? '' : `<section class="v20Card v20Feel"><h3>Co bys měla cítit</h3><p>Práci v hýždích, stabilní střed těla a klidný, kontrolovaný pohyb bez bolesti.</p></section>
            <section class="v20Card v20Watch"><h3>Na co si dát pozor</h3><ul class="checkList"><li>Zatlačuj přes paty, ne přes špičky.</li><li>Drž pánev v jedné linii a neprohýbej se v bedrech.</li><li>Ramena zůstávají na zemi, krk je uvolněný.</li><li>Aktivuj břišní svaly po celou dobu.</li></ul></section>
            <section class="v20Card v20Mistakes"><h3>Nejčastější chyby</h3><ul class="xList">${meta.mistakes.map(x=>`<li>${x}</li>`).join('')}<li>Zvedání příliš vysoko a ztráta kontroly.</li><li>Zatínání krku a ramen.</li></ul></section>`}
          </aside>
        </section>
        ${hasReference ? referenceStepByStep(k) : ''}
        ${hasReference ? '' : `<div class="v20Footer"><button data-action="prev">← Předchozí cvik</button><strong>${currentExercise+1 || 1} / ${data.days[currentDay]?.items?.length || 6} cviků</strong><button class="primary" data-action="train-current">▶ Zpět ke cviku</button></div>`}
      </div>
    </div>
    ${workoutRunning?'<button class="workoutDetailReturn" data-action="train-current">← Zpět ke cvičení</button>':''}
  </section>`;
  scrollTop();
}
const exerciseLibraryCategories={
  core:{title:'Břicho + pas',support:'Stabilita středu těla, břicho a pas.',icon:'core',ids:['tabletop_crunch','double_crunch','single_leg_stretch','sideplank','kneeling_side_plank_leg_lift','side_plank_knee_drive','seated_knee_circles','deadbug','toetap','revcrunch','hollow','rollup','standing_side_bend','tap','glute_bridge_march','hip_march','standing_oblique','sideplank_reach','heeltaps','bicycle','hundred','scissors','russian','legraises','bird','bear_hover']},
  glutes:{title:'Hýždě',support:'Síla, stabilita a kontrola hýždí.',icon:'glutes',ids:['rdl','hydrant','clam','sideleg','sidekick','hip','plie','donkey','kneeling_hip_extension','prone_bent_knee_hip_extension','rainbow','abduction','hamstring_walkouts','frog','glute_bridge_march','bird','swimming']},
  legs:{title:'Nohy',support:'Stehna, kyčle a pevná opora.',icon:'legs',ids:['straight_leg_raise','rdl','inner_thigh','supine_leg_open_close','sideleg','plie','hip_march','scissors','hip','abduction','hamstring_walkouts']},
  upper:{title:'Horní část + prsa',support:'Paže, ramena, hrudník a opora trupu.',icon:'upper',ids:['row','press','raise','hammer_curl','triceps_kickback','chest_press','chest_fly','knee_pushup','dumbbell_pullover','plank','tap','sideplank','sideplank_reach']},
  back:{title:'Záda + držení těla',support:'Silnější záda a jistější držení těla.',icon:'back',ids:['row','bird','swimming','swan','dumbbell_pullover','spine','rdl','plank','sideplank','sideplank_reach','thread','chest_opener']},
  mobility:{title:'Mobilita + protažení',support:'Uvolnění, rozsah pohybu a klidný dech.',icon:'mobility',ids:['swan','standing_side_bend','spine','sphinx','mermaid','supine_twist','catcow','thread','childs_pose','chest_opener','figure_four','hamstring_supine']}
};
const exerciseLibraryOrder=['core','glutes','legs','upper','back','mobility'];
let exerciseLibraryReturnScroll=0;
function lineIcon(name){
  const paths={
    stats:'<path d="M5 19V10M12 19V5M19 19v-7"/><path d="M3 19h18"/>',
    measure:'<path d="M4 7h16v10H4z"/><path d="M8 7v4m4-4v2m4-2v4"/>',
    library:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M20 5.5A2.5 2.5 0 0 0 17.5 3H13v16h4.5a2.5 2.5 0 0 1 2.5 2.5z"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
    backup:'<path d="M12 3v11m0 0 4-4m-4 4-4-4"/><path d="M5 19h14"/>',
    moon:'<path d="M20 15.5A8.5 8.5 0 0 1 8.5 4 8.5 8.5 0 1 0 20 15.5z"/>',
    core:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 3v3m0 12v3M3 12h3m12 0h3"/>',
    glutes:'<path d="M5 15c2.1-4 4.4-6 7-6s4.9 2 7 6"/><path d="M7 18c1.4-2.2 3-3.3 5-3.3s3.6 1.1 5 3.3"/>',
    legs:'<path d="M8 4v7l-2 5m10-12v7l2 5"/><path d="M5 20h5m4 0h5"/>',
    upper:'<path d="M5 13h14"/><path d="M8 10v6m8-6v6"/><path d="M9 7c1.9-1.3 4.1-1.3 6 0"/>',
    back:'<path d="M12 4v16"/><path d="M8 7c1.2-1 2.5-1.5 4-1.5S14.8 6 16 7"/><path d="M7 13c1.5 1 3.2 1.5 5 1.5s3.5-.5 5-1.5"/>',
    mobility:'<path d="M7 8a7 7 0 0 1 10 0l1 1"/><path d="M18 5v4h-4"/><path d="M17 16a7 7 0 0 1-10 0l-1-1"/><path d="M6 19v-4h4"/>',
    heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>',
    all:'<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    quality:'<path d="m5 13 4 4L19 7"/><path d="M4 4h16v16H4z"/>',
    breathe:'<path d="M11 5v14"/><path d="M11 10c-1-2-2-4-3.5-4C5 6 4 9 4 12.5S5.5 19 9 19c1.2 0 2-.8 2-2.2z"/><path d="M13 10c1-2 2-4 3.5-4C19 6 20 9 20 12.5S18.5 19 15 19c-1.2 0-2-.8-2-2.2z"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    levels:'<path d="M5 19V13h4v6M10 19V9h4v10M15 19V5h4v14"/><path d="M3 19h18"/>',
    equipment:'<path d="M7 8v8M4 10v4m13-6v8m3-6v4M7 12h10"/>',
    play:'<path d="m9 6 9 6-9 6z"/>',
    pause:'<path d="M9 6v12M15 6v12"/>',
    skip:'<path d="m6 7 6 5-6 5zM12 7l6 5-6 5z"/>',
    stop:'<rect x="7" y="7" width="10" height="10" rx="1"/>',
    note:'<path d="M5 19h4l10-10-4-4L5 15z"/><path d="m13 7 4 4"/>',
    listen:'<path d="M12 21s7-4.4 7-11a4 4 0 0 0-7-2.6A4 4 0 0 0 5 10c0 6.6 7 11 7 11z"/><path d="M9 12h2l1-3 1.5 6 1-3H17"/>',
    adjust:'<path d="M4 7h10m4 0h2M4 17h2m4 0h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    shield:'<path d="M12 3 5 6v5c0 4.7 2.8 8 7 10 4.2-2 7-5.3 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
    backArrow:'<path d="m15 18-6-6 6-6"/>',
    chevron:'<path d="m9 18 6-6-6-6"/>'
  };
  return `<svg class="lineIcon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]||paths.library}</svg>`;
}
function libraryImageFallback(){
  return `<div class="libraryImageFallback"><img src="Pilates%20Assets/01_Master_Reference/MooVka_logo_FINAL.svg" alt=""><span>Správná technika</span></div>`;
}
function libraryExerciseMedia(k){
  const src=activeExerciseIdSet.has(k)?deploymentImageUrl(`Pilates%20Assets/02_Exercise_Cards/_Library_Thumbnails/${encodeURIComponent(k)}.webp`):'',name=data.exercises[k]?.name||'Cvik';
  if(!src)return libraryImageFallback();
  return `<img class="libraryExercisePhoto" loading="lazy" src="${esc(src)}" alt="${esc(name)}"><div class="libraryImageFallback" hidden><img src="Pilates%20Assets/01_Master_Reference/MooVka_logo_FINAL.svg" alt=""><span>Správná technika</span></div>`;
}
function libraryExerciseCard(k,categoryId){
  const ex=data.exercises[k],meta=exMeta(k);
  if(!ex)return '';
  const category=exerciseLibraryCategories[categoryId];
  const tags=(category?[category.title,meta.area]:[meta.area]).filter((tag,index,list)=>tag&&list.indexOf(tag)===index).slice(0,2);
  return `<button class="libraryExerciseCard" type="button" data-action="info" data-ex="${esc(k)}" aria-label="Otevřít detail cviku ${esc(ex.name)}"><span class="libraryExerciseMedia">${libraryExerciseMedia(k)}</span><span class="libraryExerciseText"><strong>${esc(ex.name)}</strong><span class="libraryExerciseTags">${tags.map(tag=>`<span>${esc(tag)}</span>`).join('')}</span></span><span class="libraryExerciseChevron">${lineIcon('chevron')}</span></button>`;
}
function library(){
  setAppView('library');
  lastMode='library';setNav('library');
  const dark=document.body.classList.contains('dark');
  const s=statsData(),arr=measurements(),last=latestMeasurement();
  const favCount=activeExerciseIds.filter(k=>isFav(k)).length;
  const diff=effectiveProgramDifficulty();
  const lastMeasure=last?[last.weight&&`váha ${safeFmtNum(last.weight)} kg`,last.waist&&`pas ${safeFmtNum(last.waist)} cm`].filter(Boolean).join(' · '):'Přidat první měření';
  app.innerHTML=`<section class="programDashboard myMoovka"><div class="programDashboardIntro"><p>Moje Moovka</p><h2>Osobní centrum</h2><span>Pokrok, měření a tvoje uložené cviky na jednom místě.</span></div><div class="programFeatureGrid myMoovkaGrid"><button class="programFeature programFeatureWide" type="button" data-action="stats"><span class="programFeatureIcon">${lineIcon('stats')}</span><span><strong>Můj pokrok</strong><small>${s.percent}% programu · ${s.daysComplete} hotových dní · ${s.complete} cviků</small></span><span class="programFeatureArrow">${lineIcon('chevron')}</span></button><button class="programFeature" type="button" data-action="progress"><span class="programFeatureIcon">${lineIcon('measure')}</span><span><strong>Měření pokroku</strong><small>${lastMeasure||'Poslední měření je uložené'}${arr.length?` · ${arr.length} ${arr.length===1?'záznam':'záznamů'}`:''}</small></span><span class="programFeatureArrow">${lineIcon('chevron')}</span></button><button class="programFeature" type="button" data-action="library-list"><span class="programFeatureIcon">${lineIcon('library')}</span><span><strong>Knihovna cviků</strong><small>Technika a detail všech cviků</small></span><span class="programFeatureArrow">${lineIcon('chevron')}</span></button><button class="programFeature" type="button" data-action="library-category" data-category="favorites"><span class="programFeatureIcon coralAccent">${lineIcon('heart')}</span><span><strong>Uložené cviky</strong><small>${favCount?`${favCount} ${favCount===1?'uložený cvik':'uložených cviků'}`:'Zatím žádné uložené cviky'}</small></span><span class="programFeatureArrow">${lineIcon('chevron')}</span></button></div><section class="programSettings myMoovkaSettings"><h3>Nastavení cvičení</h3><div class="profileDifficulty"><span>${lineIcon('levels')}</span><div><strong>Úroveň programu</strong><small>${difficultyLabel(diff)} · ${diff==='easy'?'2 série':diff==='medium'?'3 série · doporučená':'3 série'}</small></div></div>${difficultyControl('profile')}</section><section class="programSettings myMoovkaInfo"><h3>Další nastavení</h3><button class="programSettingRow" type="button" data-action="program-info"><span>${lineIcon('info')}</span><strong>O Moovce</strong><i>${lineIcon('chevron')}</i></button><button class="programSettingRow" type="button" data-action="toggle-theme" role="switch" aria-checked="${dark}"><span>${lineIcon('moon')}</span><strong>Tmavý režim</strong><i class="programSwitch ${dark?'on':''}" aria-hidden="true"><b></b></i></button></section></section>`;
  scrollTop();
}
function exerciseLibrary(filter='all',restoreScroll=false){
  if(filter!=='all'&&filter!=='favorites'&&!exerciseLibraryCategories[filter])filter='all';
  setAppView('exercise-library',{filter});
  lastMode='library';setNav('library');
  const favoriteKeys=activeExerciseIds.filter(k=>isFav(k));
  const keys=filter==='all'?activeExerciseIds:filter==='favorites'?favoriteKeys:activeExerciseIds.filter(k=>exerciseLibraryCategories[filter].ids.includes(k));
  const filters=[['all','Vše'],...exerciseLibraryOrder.map(id=>[id,exerciseLibraryCategories[id].title])];
  const filterButtons=filters.map(([id,label])=>`<button class="libraryFilter${filter===id?' selected':''}" type="button" data-action="library-filter" data-filter="${id}" aria-pressed="${filter===id}">${esc(label)}</button>`).join('');
  const favoritesEntry=`<button class="libraryFilter libraryFavoritesEntry${filter==='favorites'?' selected':''}" type="button" data-action="library-filter" data-filter="favorites" aria-pressed="${filter==='favorites'}">${lineIcon('heart')}<span>Oblíbené cviky (${favoriteKeys.length})</span></button>`;
  const content=keys.length?`<div class="libraryCatalogGrid">${keys.map(k=>libraryExerciseCard(k,filter)).join('')}</div>`:`<div class="libraryEmptyState">${lineIcon('heart')}<h3>Zatím nemáš žádné oblíbené cviky.</h3><p>Ulož si je pomocí ♡ v detailu cviku.</p></div>`;
  app.innerHTML=`<section class="exerciseLibrary libraryCatalogScreen"><button class="libraryBack appBackButton" type="button" data-action="library">${lineIcon('backArrow')}<span>Zpět</span></button><div class="libraryIntro"><p>Knihovna cviků</p><h2>Všechny cviky</h2><span>Prohlédni si cviky a správnou techniku.</span></div>${favoritesEntry}<div class="libraryFilterBar" role="group" aria-label="Filtrovat cviky">${filterButtons}</div><p class="libraryResultCount">${keys.length} ${keys.length===1?'cvik':'cviků'}</p>${content}</section>`;
  if(restoreScroll)requestAnimationFrame(()=>window.scrollTo({top:exerciseLibraryReturnScroll,behavior:'auto'}));
  else scrollTop();
}
function exerciseLibraryCategory(categoryId){return exerciseLibrary(categoryId);}
function favs(){return exerciseLibrary('favorites');}
function calendarDetailDate(dayKey){
  const [year,month,day]=String(dayKey||'').split('-').map(Number);
  if(!year||!month||!day)return esc(dayKey);
  return new Date(year,month-1,day).toLocaleDateString('cs-CZ',{day:'numeric',month:'numeric',year:'numeric'});
}
function calendarExerciseStartSrc(exerciseId){
  return referenceExerciseAssets[String(exerciseId||'')]?.start||'';
}
function calendarWorkoutRecordHtml(record,index,total){
  const storedDayNumber=Number(record?.programDayNumber);
  const legacyDay=Number(record?.day);
  const dayNumber=Number.isInteger(storedDayNumber)&&storedDayNumber>0
    ? storedDayNumber
    : Number.isInteger(legacyDay)&&legacyDay>=0?legacyDay+1:null;
  const dayTitle=typeof record?.programDayTitle==='string'?record.programDayTitle.trim():'';
  const dayLabel=(record.programId===PROGRAM_56?'56denní program · ':'')+(dayNumber?`Den ${dayNumber}${dayTitle?` · ${esc(dayTitle)}`:''}`:(dayTitle?esc(dayTitle):''));
  const elapsedMinutes=Number(record?.elapsedMinutes);
  const timeHtml=Number.isFinite(elapsedMinutes)&&elapsedMinutes>0
    ? `<p class="calendarDetailTime">${Math.round(elapsedMinutes)} ${czechCountLabel(Math.round(elapsedMinutes),'minuta','minuty','minut')}</p>`
    : '';
  const hasSnapshot=Array.isArray(record?.exercises);
  const exercises=hasSnapshot
    ? record.exercises.filter(exercise=>exercise&&typeof exercise==='object'&&(exercise.name||exercise.id))
    : [];
  const exerciseHtml=hasSnapshot
    ? `<div class="calendarDetailExercises"><h4>Cviky</h4>${exercises.length
      ? `<div class="calendarExerciseList">${exercises.map(exercise=>{
        const src=calendarExerciseStartSrc(exercise.id);
        return `<div class="calendarExerciseRow${src?'':' calendarExerciseRow--textOnly'}">${src?`<img class="calendarExerciseThumb" loading="lazy" src="${esc(src)}" alt="" aria-hidden="true">`:''}<span>${esc(exercise.name||exercise.id)}</span></div>`;
      }).join('')}</div>`
      : '<p class="calendarDetailLegacy">U tohoto záznamu nebyly uloženy žádné cviky.</p>'}</div>`
    : '<p class="calendarDetailLegacy">Detail cviků není u tohoto staršího záznamu uložen.</p>';
  return `<section class="calendarWorkoutRecord">${total>1?`<p class="calendarWorkoutIndex">Trénink ${index+1}</p>`:''}${dayLabel?`<h3>${dayLabel}</h3>`:''}${timeHtml}${exerciseHtml}</section>`;
}
function showCalendarDayDetail(dayKey){
  if(!hasLog(dayKey))return;
  document.querySelector('.calendarDetailOverlay')?.remove();
  const records=calendarWorkoutRecords(dayKey);
  const recordsHtml=records.length
    ? records.map((record,index)=>calendarWorkoutRecordHtml(record,index,records.length)).join('')
    : '<section class="calendarWorkoutRecord"><p class="calendarDetailLegacy">Detail cviků není u tohoto staršího záznamu uložen.</p></section>';
  app.insertAdjacentHTML('beforeend',`<div class="calendarDetailOverlay" role="dialog" aria-modal="true" aria-labelledby="calendarDetailTitle">
    <div class="calendarDetailSheet">
      <div class="calendarDetailHeader"><div><span>Odcvičený den</span><h2 id="calendarDetailTitle">${calendarDetailDate(dayKey)}</h2></div><button type="button" data-action="close-calendar-detail" aria-label="Zavřít detail">×</button></div>
      <div class="calendarDetailRecords">${recordsHtml}</div>
    </div>
  </div>`);
}
function calendar(year,month){
  setAppView('calendar');
  lastMode='calendar';setNav('calendar');
  const today=new Date();
  let y=Number.isInteger(year)?year:today.getFullYear();
  let m=Number.isInteger(month)?month:today.getMonth();
  if(isFutureMonth(y,m)){y=today.getFullYear();m=today.getMonth();}
  const now=new Date(y,m,1);
  const first=new Date(y,m,1), last=new Date(y,m+1,0);
  const start=(first.getDay()+6)%7;
  const isCurrentMonth=y===today.getFullYear()&&m===today.getMonth();
  const prev=monthOffsetDate(y,m,-1), next=monthOffsetDate(y,m,1);
  const cells=[];
  for(let i=0;i<start;i++)cells.push('<div class="calCell empty"></div>');
  for(let d=1;d<=last.getDate();d++){
    const dt=new Date(y,m,d), dk=dateKey(dt), isToday=isCurrentMonth&&dk===todayKey(), ok=hasLog(dk), future=dk>todayKey();
    const classes=`calCell ${ok?'trained':''} ${isToday?'today':''} ${future?'future':''}`;
    const content=`<span>${d}</span>${ok?'<b>✓</b>':''}`;
    cells.push(ok
      ? `<button class="${classes}" type="button" data-action="calendar-day-detail" data-date="${dk}" aria-label="Zobrazit dokončené tréninky ${calendarDetailDate(dk)}">${content}</button>`
      : `<div class="${classes}" aria-hidden="true">${content}</div>`);
  }
  const monthPrefix=`${y}-${String(m+1).padStart(2,'0')}-`;
  const monthDayKeys=loggedDates().filter(dayKey=>dayKey.startsWith(monthPrefix));
  const monthDayCount=monthDayKeys.length;
  const monthWorkoutRecords=monthDayKeys.flatMap(dayKey=>calendarWorkoutRecords(dayKey));
  const monthWorkoutCount=monthWorkoutRecords.length;
  const timedMonthEntries=monthWorkoutRecords
    .map(record=>Number(record.elapsedMinutes))
    .filter(minutes=>Number.isFinite(minutes)&&minutes>0);
  const monthElapsedMinutes=timedMonthEntries.reduce((total,minutes)=>total+minutes,0);
  const displayedMonthName=now.toLocaleDateString('cs-CZ',{month:'long'}).replace(/^./,char=>char.toLocaleUpperCase('cs-CZ'));
  const trainingCountLabel=czechCountLabel(monthWorkoutCount,'odcvičený trénink','odcvičené tréninky','odcvičených tréninků');
  const monthTimeSummary=timedMonthEntries.length?`Celkem ${monthElapsedMinutes} min`:'';
  app.innerHTML=`<section class="card calendarCard"><h2>Kalendář cvičení</h2>
    <div class="calendarMonthNav"><button data-action="calendar-prev" data-year="${prev.getFullYear()}" data-month="${prev.getMonth()}" aria-label="Předchozí měsíc">‹</button><strong>${monthName(now)}</strong><button data-action="calendar-next" data-year="${next.getFullYear()}" data-month="${next.getMonth()}" ${isCurrentMonth?'disabled aria-disabled="true"':''} aria-label="Následující měsíc">›</button></div>
    <div class="weekHead"><span>Po</span><span>Út</span><span>St</span><span>Čt</span><span>Pá</span><span>So</span><span>Ne</span></div>
    <div class="calendarGrid">${cells.join('')}</div>
  </section>
  <section class="calendarMotivationCard" aria-label="Souhrn měsíce">
    <div class="calendarMotivationNumber" aria-hidden="true">${monthWorkoutCount}</div>
    <div><h3>${esc(displayedMonthName)}</h3><p>${monthWorkoutCount} ${trainingCountLabel}</p>${monthTimeSummary?`<p class="calendarTimeSummary">${monthTimeSummary}</p>`:''}</div>
  </section>`;
  scrollTop();
}

function progressTracker(){
  setAppView('progress');
  lastMode='progress';setNav('library');
  const arr=measurements(), last=latestMeasurement();
  const today=todayKey();
  const rows=arr.slice().reverse().map((m,ri)=>`<tr><td>${esc(m.date)}</td><td>${safeFmtNum(m.weight)}</td><td>${safeFmtNum(m.waist)}</td><td>${safeFmtNum(m.hips)}</td><td>${safeFmtNum(m.thigh)}</td><td><button class="smallBtn" data-action="delete-measure" data-index="${arr.length-1-ri}">Smazat</button></td></tr>`).join('');
  const summary=last?`<section class="card measurementSummary"><h2>Poslední měření</h2><div class="measurementSummaryGrid"><div><b>${safeFmtNum(last.weight)}</b><span>váha kg</span></div><div><b>${safeFmtNum(last.waist)}</b><span>pas cm</span></div><div><b>${safeFmtNum(last.hips)}</b><span>boky cm</span></div><div><b>${safeFmtNum(last.thigh)}</b><span>stehno cm</span></div></div></section>`:'';
  const charts=arr.length>=2?`<section class="card measurementCharts"><h2>Vývoj</h2>
    ${sparkChart(arr,'weight','Váha','kg')}
    ${sparkChart(arr,'waist','Pas','cm')}
    ${sparkChart(arr,'hips','Boky','cm')}
    ${sparkChart(arr,'thigh','Stehno','cm')}
  </section>`:'';
  app.innerHTML=`<div class="measurementPage"><section class="card measurementIntro"><button class="libraryBack appBackButton" type="button" data-action="stats">${lineIcon('backArrow')}<span>Zpět</span></button><div class="myProgressHeader"><h2>Měření pokroku</h2></div>
    <p class="muted">Stačí jednou týdně. U těla sleduj trend, ne jedno číslo.</p>
  </section>
  ${summary}
  <section class="card measurementEntry"><h2>Nový záznam</h2>
    <div class="measureForm">
      <label>Datum<input id="m-date" type="date" value="${today}"></label>
      <label>Váha kg<input id="m-weight" type="number" step="0.1" inputmode="decimal" placeholder="např. 66.0"></label>
      <label>Pas cm<input id="m-waist" type="number" step="0.1" inputmode="decimal" placeholder="pas"></label>
      <label>Boky cm<input id="m-hips" type="number" step="0.1" inputmode="decimal" placeholder="boky"></label>
      <label>Stehno cm<input id="m-thigh" type="number" step="0.1" inputmode="decimal" placeholder="stehno"></label>
      <label>Poznámka<input id="m-note" type="text" placeholder="např. po ránu / po cvičení"></label>
    </div>
    <button class="primary bigbtn" data-action="save-measure">Uložit měření</button>
  </section>
  ${charts}
  <section class="card measurementHistory"><h2>Historie měření</h2>
    ${arr.length?`<div class="tableWrap"><table><thead><tr><th>Datum</th><th>kg</th><th>Pas</th><th>Boky</th><th>Stehno</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`:'<p class="muted compactEmpty">Zatím nemáš uložené žádné měření.</p>'}
    ${last&&last.note?`<div class="inlineTip"><b>Poslední poznámka:</b><br>${esc(last.note)}</div>`:''}
  </section></div>`;
  scrollTop();
}
function saveMeasureFromForm(){
  const val=id=>document.getElementById(id)?.value?.trim()||'';
  const rec={date:val('m-date')||todayKey(),weight:val('m-weight'),waist:val('m-waist'),hips:val('m-hips'),thigh:val('m-thigh'),note:val('m-note')};
  const arr=measurements().filter(x=>x.date!==rec.date);
  arr.push(rec);arr.sort((a,b)=>a.date.localeCompare(b.date));saveMeasurements(arr);progressTracker();
}

function showStats(){
  setAppView('stats');
  lastMode='stats';setNav('library');const s=statsData(),elapsedTime=formatElapsedMinutes(completedWorkoutElapsedMinutes());
  app.innerHTML=`<section class="card myProgress"><button class="libraryBack appBackButton" type="button" data-action="history-back">${lineIcon('backArrow')}<span>Zpět</span></button><div class="myProgressHeader"><h2>Můj pokrok</h2></div><div class="myProgressProgram"><strong><b>${s.percent}</b><span>%</span></strong><small>programu</small></div><div class="progress" aria-label="Dokončeno ${s.percent} % programu"><div class="bar" style="width:${s.percent}%"></div></div>
  <div class="myProgressStats" aria-label="Statistiky programu"><div><b>${s.daysComplete}</b><span>hotových dní</span></div><div><b>${s.complete}</b><span>cviků</span></div><div><b>${elapsedTime}</b><span>odcvičeno</span></div></div><div class="row myProgressActions"><button data-action="progress"><span>${lineIcon('measure')}Měření pokroku</span>${lineIcon('chevron')}</button><button type="button" data-action="export-exercise-times">Export časů cviků</button></div></section>${workoutNotesHistory()}`;
}
function renderAppState(state){
  if(!state?.pb40App)return home();
  appHistoryRendering=true;
  try{
    if((state.programId||PROGRAM_30)!==activeProgramId)return home();
    switch(state.appView){
      case 'intro': intro(); break;
      case 'home': home(); break;
      case 'difficulty': difficultyChooser(state.next||'plan',Number(state.day)||0,{skipRoute:true}); break;
      case 'onboarding':
        onboardingSession={manual:Boolean(state.manual),required:Boolean(state.required),hasProgress:Boolean(state.hasProgress),selected:validDifficulty(state.selected)||getProgramDifficulty()||'medium'};
        renderOnboarding(Number(state.step)||1,{skipRoute:true});
        break;
      case 'plan': days(); break;
      case 'day': day(Number(state.day)||0); break;
      case 'exercise-detail':
        currentDay=Number(state.day)||0;
        currentExercise=Number(state.exercise)||0;
        info(state.exerciseId,{skipRoute:true});
        break;
      case 'calendar': calendar(); break;
      case 'program': programInfo(); break;
      case 'library': library(); break;
      case 'exercise-library': exerciseLibrary(state.filter||'all',true); break;
      case 'exercise-library-category': exerciseLibrary(state.category||'all',true); break;
      case 'favourites': exerciseLibrary('favorites',true); break;
      case 'progress': progressTracker(); break;
      case 'stats': showStats(); break;
      case 'special-category': showSpecialCategory(state.category,{skipRoute:true}); break;
      case 'special-workout': {
        const specialResume=loadSpecialWorkoutResumeState();
        if(specialResume&&specialResume.category===state.category&&specialResume.variant===state.variant)restoreSpecialWorkoutState(specialResume);
        else showSpecialCategory(state.category,{skipRoute:true});
        break;
      }
      case 'workout': day(Number(state.day)||0); break;
      case 'workout-resume': showWorkoutResumeChoice(Number(state.day)||0,{skipRoute:true}); break;
      default: home();
    }
  }finally{
    appHistoryRendering=false;
  }
}
function initialiseAppHistory(){
  if(history.state?.pb40App){
    renderAppState(history.state);
    return;
  }
  const directDetail=detailStateFromHash();
  const rootUrl=location.pathname+location.search;
  const homeState={pb40App:true,appView:'home',pb40RouteKey:'home',programId:activeProgramId};
  history.replaceState({pb40Boundary:true},'',rootUrl);
  history.pushState(homeState,'',rootUrl);
  if(directDetail){
    const detailState={...directDetail,programId:activeProgramId};
    history.pushState(detailState,'',appRouteUrl('exercise-detail',detailState));
    renderAppState(detailState);
    return;
  }

  renderAppState(homeState);
}
app.addEventListener('error',e=>{
  const image=e.target;
  if(!(image instanceof HTMLImageElement)||!image.classList.contains('libraryExercisePhoto'))return;
  image.hidden=true;
  const fallback=image.nextElementSibling;
  if(fallback)fallback.hidden=false;
},true);
window.addEventListener('beforeunload',()=>{
  releaseWorkoutExerciseVideo();
  pauseActiveWorkoutTime();
  saveWorkoutResumeState();
});
document.addEventListener('visibilitychange',()=>{
  if(document.visibilityState==='hidden'){
    pauseActiveWorkoutTime();
    saveWorkoutResumeState();
  }else if(isWorkoutScreenActive()){
    resumeActiveWorkoutTime();
  }
});
app.addEventListener('click',e=>{
  void unlockAudio();
  const t=e.target.closest('[data-action],.exercise[data-day],.exercise[data-ex]');
  if(!t)return;
  const a=t.dataset.action;
  if(a==='open-master-card')return openMasterCard(t.dataset.src,t.dataset.alt);
  if(a==='close-master-card'){t.closest('.masterLightbox')?.remove();return;}
  if(a==='reference-phase'){
    selectReferencePhase(t);
    return;
  }
  if(a==='stay-in-app'){closeRootExitDialog();return;}
  if(a==='confirm-exit-app')return confirmRootExit();
  if(a==='new-program-cycle')return showProgramCycleDialog();
  if(a==='cancel-new-program-cycle'){closeProgramCycleDialog();return;}
  if(a==='confirm-new-program-cycle')return startNewProgramCycle();
  if(a==='dismiss-program-completion'){programCompletedByCurrentWorkout=false;return home();}
  if(a==='history-back'){history.back();return;}
  if(a==='home')return home();
  if(a==='special-category')return showSpecialCategory(t.dataset.category);
  if(a==='start-special')return startSpecialTraining(t.dataset.category,t.dataset.variant);
  if(a==='intro-start'){markIntroSeen();return startTraining(0,true);}
  if(a==='choose-difficulty'){
    if(!setProgramDifficulty(t.dataset.difficulty))return;
    const next=t.dataset.next||'plan',di=Number(t.dataset.day)||0;
    if(next==='workout')return startTraining(di,true);
    if(next==='day')return day(di);
    return days();
  }
  if(a==='set-difficulty'){
    if(!setProgramDifficulty(t.dataset.difficulty))return;
    if(t.dataset.view==='profile')return library();
    return t.dataset.view==='day'?day(Number(t.dataset.day)||0):days();
  }
  if(a==='program-info')return programInfo();
  if(a==='show-onboarding')return startOnboarding(true);
  if(a==='onboarding-next')return renderOnboarding(Number(t.dataset.step)||1,{replaceRoute:true});
  if(a==='onboarding-select'){onboardingSession.selected=validDifficulty(t.dataset.difficulty)||onboardingSession.selected;return renderOnboarding(2,{replaceRoute:true});}
  if(a==='onboarding-complete-primary')return completeOnboarding('primary');
  if(a==='onboarding-complete-plan')return completeOnboarding('plan');
  if(a==='days')return days();
  if(a==='select-program')return selectProgram(t.dataset.program,t.dataset.view);
  if(a==='stats')return showStats();
  if(a==='calendar')return calendar();
  if(a==='progress')return progressTracker();
  if(a==='save-measure')return saveMeasureFromForm();
  if(a==='export-progress')return exportProgress();
  if(a==='export-exercise-times')return exportExerciseTimes();
  if(a==='save-workout-note')return saveWorkoutNote();
  if(a==='toggle-finish-note'){
    const field=document.querySelector('.finishNoteField');
    if(!field)return;
    field.hidden=!field.hidden;
    t.setAttribute('aria-expanded',String(!field.hidden));
    if(!field.hidden)document.getElementById('finish-note')?.focus();
    return;
  }
  if(a==='select-mood'){document.querySelectorAll('.moodRow button').forEach(b=>b.classList.remove('selected'));t.classList.add('selected');return;}
  if(a==='library')return library();
  if(a==='library-list')return exerciseLibrary();
  if(a==='library-category')return exerciseLibraryCategory(t.dataset.category);
  if(a==='library-filter')return exerciseLibrary(t.dataset.filter);
  if(a==='toggle-theme'){
    const dark=document.body.classList.toggle('dark');
    localStorage.setItem('dark',dark?'1':'0');
    return library();
  }
  if(a==='delete-measure'){const arr=measurements();arr.splice(Number(t.dataset.index),1);saveMeasurements(arr);return progressTracker();}
  if(a==='calendar-prev'||a==='calendar-next')return calendar(Number(t.dataset.year),Number(t.dataset.month));
  if(a==='calendar-day-detail')return showCalendarDayDetail(t.dataset.date);
  if(a==='close-calendar-detail'){document.querySelector('.calendarDetailOverlay')?.remove();return;}
  if(a==='fav'){
    const selectedPhase=[...app.querySelectorAll('[data-action="reference-phase"]')]
      .findIndex(step=>step.getAttribute('aria-pressed')==='true');
    toggleFav(t.dataset.ex);
    info(t.dataset.ex,{replaceRoute:true});
    if(selectedPhase>=0){
      const phase=app.querySelectorAll('[data-action="reference-phase"]')[selectedPhase];
      if(phase)selectReferencePhase(phase);
    }
    return;
  }
  if(a==='info'||t.dataset.ex){
    if(t.closest('.libraryCatalogScreen'))exerciseLibraryReturnScroll=window.scrollY||0;
    if(t.dataset.day!==undefined && t.dataset.day!==''){
      detailReturnDay=Number(t.dataset.day);
      detailReturnExercise=t.dataset.index!==undefined && t.dataset.index!=='' ? Number(t.dataset.index) : null;
      detailReturnScroll=window.scrollY||0;
    }
// Když otevřeš detail během tréninku, časovač se zastaví a nic tě samo nevrátí zpět.
    if(workoutRunning){
      clearInterval(timer);
      workoutPausedByDetail=!workoutPaused;
      pauseActiveWorkoutTime();
      workoutPaused=true;
      saveWorkoutResumeState();
    }
    if(t.dataset.day!==undefined && t.dataset.day!=='') currentDay=Number(t.dataset.day);
    if(t.dataset.index!==undefined && t.dataset.index!=='') currentExercise=Number(t.dataset.index);
    if(t.dataset.specialCategory&&t.dataset.specialVariant)return info(t.dataset.ex,{specialCategory:t.dataset.specialCategory,specialVariant:t.dataset.specialVariant,specialDose:t.dataset.specialDose});
    return info(t.dataset.ex);
  }
  if(a==='day-return'){history.back();return;}
  if(a==='day'||(t.classList.contains('exercise')&&t.dataset.day!==''))return day(Number(t.dataset.day));
  if(a==='start-auto')return startTraining(Number(t.dataset.day),true);
  if(a==='resume-workout')return restoreWorkoutState(resumeForDay(Number(t.dataset.day)));
  if(a==='restart-workout')return startTraining(Number(t.dataset.day),true,{forceRestart:true});
  if(a==='complete-rest-day'){setRestDone(Number(t.dataset.day));return home();}
  if(a==='set-complete-auto')return advanceAutoPhase();
  if(a==='toggle-auto'){
    if(workoutPaused){
      workoutPaused=false;
      resumeActiveWorkoutTime();
      resumeWorkoutTimer();
    }else{
      pauseActiveWorkoutTime();
      workoutPaused=true;
      clearInterval(timer);
    }
    return showAutoTrain();
  }
  if(a==='skip-auto')return skipAuto();
  if(a==='stop-auto')return showWorkoutExitDialog();
  if(a==='continue-workout')return continueWorkoutFromDialog();
  if(a==='confirm-stop-auto')return exitWorkoutToDay();
  if(a==='reset-day'){resetDayProgress(Number(t.dataset.day));return day(Number(t.dataset.day));}
  if(a==='prev'){
    if(currentExercise>0){
      currentExercise--;
      if(workoutRunning){
        beginCurrentExercise();
        return void requestWorkoutWakeLock();
      }
    }
    return openCurrentTraining();
  }
  if(a==='train-current')return openCurrentTraining();
});
app.addEventListener('change',e=>{if(e.target&&e.target.id==='backup-file')importProgressFile(e.target.files[0]);});
$('nav-home').onclick=home;
$('nav-days').onclick=days;
$('nav-calendar').onclick=calendar;
$('nav-library').onclick=library;
$('nav-stats').onclick=showStats;
const progressNav=document.getElementById('nav-progress'); if(progressNav) progressNav.onclick=progressTracker;
const favNav=document.getElementById('nav-favs'); if(favNav) favNav.onclick=favs;
$('nav-dark').onclick=()=>{document.body.classList.toggle('dark');localStorage.setItem('dark',document.body.classList.contains('dark')?'1':'0')};
if(brandHome)brandHome.onclick=()=>workoutRunning?showWorkoutExitDialog():home();
/* v50: service worker registration removed to prevent stale PWA cache. */
window.addEventListener('popstate',event=>{
  if(workoutRunning){
    workoutHistoryArmed=false;
    armWorkoutHistoryGuard();
    if(!workoutExitDialogOpen)showWorkoutExitDialog();
    return;
  }
  if(pendingWorkoutExitDay!==null){
    pendingWorkoutExitDay=null;
    home();
    return;
  }
  if(onboardingSession?.required&&event.state?.appView!=='onboarding'){
    history.forward();
    return;
  }
  if(onboardingSession&&event.state?.appView!=='onboarding')onboardingSession=null;
  if(event.state?.pb40Boundary){
    if(rootExitAllowed){
      rootExitAllowed=false;
      history.back();
      return;
    }
    history.forward();
    showRootExitDialog();
    return;
  }
  if(rootExitDialogOpen&&event.state?.appView==='home')return;
  workoutHistoryArmed=false;
  workoutHistoryGuardId=null;
  if(event.state?.pb40App)renderAppState(event.state);
});
migrateProgramLayout();
migrateLegacyDifficulty();
migrateExistingProfileOnboarding();
if(localStorage.getItem(ACTIVE_PROGRAM_KEY)===PROGRAM_56){
  activateProgram(PROGRAM_56).catch(()=>{programLoadFailed=true;}).finally(initialiseAppHistory);
}else initialiseAppHistory();
})();
