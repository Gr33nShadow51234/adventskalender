/* Listenverwaltung und freie, unabhängige Auslosungen. */
(function(){
  const id=x=>document.getElementById(x);
  const key=x=>String(x||'').trim().toLocaleLowerCase('de-DE');
  const lines=x=>String(x||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const unique=x=>[...new Map(lines(x).map(n=>[key(n),n])).values()];
  const style=document.createElement('style');
  style.textContent=`
    .mode-tabs{display:flex;gap:6px;border-bottom:1px solid #c7dee7;margin:0 0 30px}
    .mode-tabs button{border:0;border-bottom:3px solid transparent;background:transparent;color:#557889;font-weight:800;padding:12px 16px;font-size:12px}
    .mode-tabs button[aria-selected="true"]{border-bottom-color:#91bf08;color:#005477}
    .free-panel{background:#fff;border:1px solid #d5e8ed;border-radius:18px;padding:28px;box-shadow:0 14px 40px #0052740c}
    .free-panel h1{font-size:clamp(28px,5vw,42px);letter-spacing:-.04em;margin:0 0 12px;color:#005477}
    .free-panel p{line-height:1.55;color:#557889}.free-panel .free-summary{max-width:680px}
    .free-options{border:0;padding:0;margin:24px 0 18px}.free-options legend{font-weight:800;color:#005477;margin-bottom:12px}
    .free-options label{display:block;margin:10px 0;color:#315d70}.free-options input{accent-color:#91bf08;margin-right:8px}
    .free-result{margin:22px 0;padding:18px;border:1px solid #c7dee7;border-radius:10px;background:#f2f9fa;overflow-wrap:anywhere}
    .free-result strong{display:block;font-size:19px;color:#005477}.free-result span{display:block;margin-top:6px;color:#557889}
    .free-history{border-top:1px solid #dce9ed;margin-top:28px;padding-top:18px}.free-history h2{font-size:17px;color:#005477}.free-history ol{padding:0;list-style:none;margin:0}
    .free-history li{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #e4eff1;padding:11px 0;overflow-wrap:anywhere}.free-history time{font-size:11px;color:#668697;white-space:nowrap}
    .people-search-area{border-top:1px solid #dce9ed;margin-top:18px;padding-top:4px}.people-search-area ul{list-style:none;margin:8px 0;padding:0;max-height:230px;overflow:auto}
    .people-search-area li{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid #e4eff1;padding:7px 0;overflow-wrap:anywhere}
    .people-remove{background:transparent;border:1px solid #b5d5df;border-radius:7px;color:#006b90;font-size:19px;line-height:1;min-width:36px;min-height:36px}
    .people-remove:hover{background:#e8f5f8}.people-search-area .small{margin:8px 0}
    body.dark-mode .mode-tabs{border-color:#416573}body.dark-mode .mode-tabs button{color:#b1ccd4}body.dark-mode .mode-tabs button[aria-selected="true"]{color:#d9f0f4}
    body.dark-mode .free-panel{background:#102c39;border-color:#416573}body.dark-mode .free-panel h1,body.dark-mode .free-options legend,body.dark-mode .free-history h2{color:#d9f0f4}
    body.dark-mode .free-panel p,body.dark-mode .free-options label,body.dark-mode .free-result span,body.dark-mode .free-history time{color:#b1ccd4}
    body.dark-mode .free-result{background:#143b48;border-color:#416573}body.dark-mode .free-result strong{color:#e1f3f5}
    body.dark-mode .people-search-area,body.dark-mode .people-search-area li,body.dark-mode .free-history,body.dark-mode .free-history li{border-color:#416573}
    body.dark-mode .people-remove{border-color:#527a87;color:#d9f0f4}body.dark-mode .people-remove:hover{background:#245366}
    @media(max-width:480px){.free-panel{padding:20px}.free-history li{flex-direction:column;gap:4px}.mode-tabs button{padding:12px 8px}}
  `;
  document.head.appendChild(style);

  const editor=id('participantsInput');
  const manage=document.createElement('section');manage.className='people-search-area';
  manage.innerHTML='<label class="field-label" for="managePeopleSearch">Person suchen und entfernen</label><input id="managePeopleSearch" class="text-input" type="search" placeholder="Name suchen" autocomplete="off"><p class="small">Ein × entfernt die Person aus der Teilnehmerliste. Frühere Ziehungen bleiben erhalten.</p><ul id="managePeopleResults" aria-live="polite"></ul>';
  id('participantEditor').after(manage);
  const search=id('managePeopleSearch'),results=id('managePeopleResults');
  function updatePeople(){
    const people=unique(editor.value),q=key(search.value),matches=people.filter(p=>key(p).includes(q));
    results.replaceChildren();
    if(!matches.length){const li=document.createElement('li');li.textContent=people.length?'Keine Person gefunden.':'Noch keine Personen eingetragen.';results.appendChild(li);return}
    matches.forEach(name=>{
      const li=document.createElement('li'),text=document.createElement('span'),remove=document.createElement('button');
      text.textContent=name;remove.type='button';remove.className='people-remove';remove.textContent='×';remove.setAttribute('aria-label',name+' aus der Teilnehmerliste entfernen');
      remove.addEventListener('click',async()=>{
        const before=editor.value;
        if(typeof window.raffleConfirm!=='function'){notify('Bestätigung ist noch nicht verfügbar. Bitte Seite neu laden.');return}
        if(!await window.raffleConfirm({title:'Person entfernen?',message:name+' wird aus der Teilnehmerliste entfernt. Frühere Ziehungen bleiben erhalten.',action:'Person entfernen'}))return;
        if(editor.value!==before){notify('Die Liste wurde inzwischen geändert. Bitte erneut versuchen.');return}
        editor.value=before.split(/\r?\n/).filter(line=>key(line)!==key(name)).join('\n');
        editor.dispatchEvent(new Event('input',{bubbles:true}));search.focus();notify('Person aus der Liste entfernt.');
      });
      li.append(text,remove);results.appendChild(li);
    });
  }
  editor.addEventListener('input',updatePeople);search.addEventListener('input',updatePeople);

  const shell=document.querySelector('.shell'),header=document.querySelector('.topbar');
  const tabs=document.createElement('div');tabs.className='mode-tabs';tabs.setAttribute('role','tablist');tabs.setAttribute('aria-label','Bereich auswählen');
  tabs.innerHTML='<button id="calendarTab" type="button" role="tab" aria-selected="true" aria-controls="calendarView">Adventskalender</button><button id="freeTab" type="button" role="tab" aria-selected="false" aria-controls="freeView" tabindex="-1">Freie Auslosung</button>';
  header.after(tabs);
  const calendarView=document.createElement('div');calendarView.id='calendarView';calendarView.setAttribute('role','tabpanel');calendarView.setAttribute('aria-labelledby','calendarTab');
  ['.intro','.workspace','.calendar-panel','.history','.settings','footer'].forEach(sel=>{const el=shell.querySelector(sel);if(el)calendarView.appendChild(el)});tabs.after(calendarView);
  const panel=document.createElement('section');panel.id='freeView';panel.className='free-panel';panel.hidden=true;panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby','freeTab');
  panel.innerHTML='<p class="eyebrow">Unabhängig vom Adventskalender</p><h1>Freie Auslosung</h1><p class="free-summary">Ziehe spontan aus der aktuellen Teilnehmerliste – auf Wunsch mit einem Geschenk aus der Geschenkeliste. Alle Einträge bleiben für den Adventskalender verfügbar.</p><p class="small">Bei jeder freien Ziehung sind alle Personen und Geschenke erneut im Lostopf. Wiederholungen sind möglich.</p><fieldset class="free-options"><legend>Was möchtest du auslosen?</legend><label><input type="radio" name="freeDrawMode" value="person" checked> Nur eine Person</label><label><input type="radio" name="freeDrawMode" value="gift"> Eine Person und ein Geschenk</label></fieldset><button type="button" id="freeDrawButton" class="button primary">✦ Jetzt auslosen</button><div id="freeResult" class="free-result" role="status" aria-live="polite"><span>Noch keine freie Auslosung gestartet.</span></div><section class="free-history"><h2>Freie Auslosungen</h2><p class="small">Die letzten 50 Ergebnisse. Sie werden zusammen mit deinen Kalenderdaten gesichert.</p><ol id="freeHistory"></ol></section>';
  calendarView.after(panel);
  const calendarTab=id('calendarTab'),freeTab=id('freeTab');
  function switchTab(free){
    calendarView.hidden=free;panel.hidden=!free;calendarTab.setAttribute('aria-selected',String(!free));freeTab.setAttribute('aria-selected',String(free));calendarTab.tabIndex=free?-1:0;freeTab.tabIndex=free?0:-1;
  }
  calendarTab.addEventListener('click',()=>switchTab(false));freeTab.addEventListener('click',()=>switchTab(true));
  [calendarTab,freeTab].forEach(tab=>tab.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const free=tab===calendarTab;switchTab(free);(free?freeTab:calendarTab).focus()}}));
  function history(){
    const list=id('freeHistory'),entries=Array.isArray(state.freeDraws)?state.freeDraws:[];list.replaceChildren();
    if(!entries.length){const li=document.createElement('li');li.textContent='Noch keine freien Auslosungen.';list.appendChild(li);return}
    entries.slice(-50).reverse().filter(entry=>entry&&typeof entry==='object').forEach(entry=>{const li=document.createElement('li'),text=document.createElement('span'),time=document.createElement('time');text.textContent=String(entry.name||'')+(entry.gift?' · Geschenk: '+String(entry.gift):'');if(entry.at){const date=new Date(entry.at);if(!isNaN(date)){time.dateTime=date.toISOString();time.textContent=date.toLocaleString('de-DE')}}li.append(text,time);list.appendChild(li)});
  }
  id('freeDrawButton').addEventListener('click',()=>{
    const people=unique(editor.value),gifts=unique(id('giftsInput').value),withGift=!!panel.querySelector('input[name="freeDrawMode"][value="gift"]:checked');
    if(!people.length){notify('Bitte zuerst Personen in die Teilnehmerliste eintragen.');return}
    if(withGift&&!gifts.length){notify('Bitte zuerst Geschenke in die Geschenkeliste eintragen.');return}
    const person=people[randomIndex(people.length)],gift=withGift?gifts[randomIndex(gifts.length)]:'';
    const entry={name:person,gift,at:new Date().toISOString()};if(!Array.isArray(state.freeDraws))state.freeDraws=[];state.freeDraws.push(entry);persist();
    const box=id('freeResult');box.replaceChildren();const strong=document.createElement('strong');strong.textContent=person;box.appendChild(strong);const detail=document.createElement('span');detail.textContent=gift?'Geschenk: '+gift:'Ohne Geschenk gezogen';box.appendChild(detail);history();
  });
  const previousRender=render;render=function(){previousRender();updatePeople();history()};
  updatePeople();history();
})();
