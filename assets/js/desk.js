(() => {
  'use strict';
  const el = id => document.getElementById(id);
  const ui = id => el('ds-' + id);
  const panel = el('desk');
  const key = 'lifeplan-desk-v1';
  const today = (offset = 0) => new Date(Date.now() + 28800000 + offset * 86400000).toISOString().slice(0,10);
  const clock = () => new Date(Date.now() + 28800000).toISOString().slice(11,16);
  const read = () => {
    try { return JSON.parse(localStorage.getItem(key)) || {days:{}}; }
    catch { return {days:{}}; }
  };
  function save(data) {
    try { localStorage.setItem(key, JSON.stringify(data)); return true; }
    catch { ui('msg').textContent = '未能保存，请检查浏览器存储权限或剩余空间。'; return false; }
  }
  const times = ['09:00','10:00','11:00','13:30','14:30','15:30','16:30','17:30'];
  const types = [0,1,2,0,1,2,0,1,3];
  const names = ['头颈与肩背','面部放松','颈侧拉伸','远眺'];
  const durations = [120,30,60,20];
  const moves = [
    ['下巴回收','平视前方，头水平后移，保持 2 秒再放松。不要低头。'],
    ['肩胛骨后收','双肩轻轻向后、向下收，保持 5 秒。不要耸肩或挺腰。'],
    ['面部放松','放松眉心和眼周，双唇轻合，牙齿分开。自然呼吸。'],
    ['颈侧拉伸','耳朵轻靠同侧肩膀，另一侧肩膀放松。换侧时缓慢回正。'],
    ['远眺','看向约 6 米外，放松眼周，自然眨眼。']
  ];
  const length = i => durations[types[i]];
  let slot = 0, elapsed = 0, startTime = null, timer, lastDay = today();
  const running = () => startTime !== null;
  const seconds = () => Math.min(length(slot), elapsed + (running() ? (performance.now()-startTime)/1000 : 0));
  const label = i => i === 8 ? '远眺' : times[i] + ' ' + names[types[i]];
  function summary() {
    const data = read(), checks = data.days[today()] || [];
    let n = 0;
    for (let back = checks.length ? 0 : 1; data.days[today(-back)]?.length; back++) n++;
    ui('streak').textContent = '连续 ' + n + ' 天';
    ui('total').textContent = '完成 ' + checks.length + ' / 8 组';
    ui('list').innerHTML = times.map((time,i) =>
      '<button data-slot-index="'+i+'" aria-pressed="'+(slot===i)+'"><time>'+time+'</time>'+names[types[i]]+'<span>'+(checks.includes(i)?'已完成':length(i)+' 秒')+'</span></button>'
    ).join('');
    ui('eyes').setAttribute('aria-pressed',slot===8);
    ui('remind').setAttribute('aria-pressed',!!data.remind);
    ui('remind').textContent = data.remind ? '提醒已开 · 关闭' : '开启工作日提醒';
    ui('hint').textContent = '周一至周五按北京时间提醒 8 组训练，9–12 点和 13:30–18 点每 20 分钟提醒远眺。请保持页面打开，后台可能延迟。' +
      (data.remind ? (window.Notification?.permission==='granted'?' 已允许桌面通知。':' 当前仅页内提醒。'):'');
  }

  // Each figure follows the same clock as its hold and release cues.
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  function illustrate(move, t) {
    const cycle = t % 6;
    let v = still.matches ? 1 : Math.min(1,cycle*2,(6-cycle)*2);
    if (move===0 && !still.matches) v=Math.min(v,Math.max(0,(3-cycle)*2));
    const tilt = move===3 ? (Math.floor(t/15)%2 ? 1 : -1)*22*(still.matches?1:Math.min(1,t%15,15-t%15)) : 0;
    const shift = move===1 ? v*9 : 0;
    const brow = move===2 ? v*3 : 0;
    const line = 'stroke="var(--status)" stroke-width="3"';
    let art;
    if(move===0) {
      const x=still.matches?0:16*(1-v);
      art='<path d="M18 135Q18 107 55 102L'+(55+x)+' 83M122 135Q119 110 83 103L'+(83+x)+' 87"/>'+
        '<g transform="translate('+x+' 0)"><path d="M55 86C56 72 38 72 40 44C42 7 95 8 98 40L106 55L98 58Q99 86 83 86H72M67 52q-9-12-10 1t10 9M84 44h6"/>'+
        '<path '+line+' d="M34 48H4m10-9-10 9 10 9"/></g>';
    } else if(move===4) {
      art='<path d="M8 68Q44 25 80 68Q44 111 8 68Z"/><circle cx="'+(47+4*v)+'" cy="68" r="11"/><path '+line+' d="M89 68H131m-8-8 8 8-8 8M132 50l8-16m-20 16-3-12"/>';
    } else {
      art='<path d="M9 134Q10 '+(103+shift)+' 47 100L54 94V78M141 134Q140 '+(103+shift)+' 103 100L96 94V78"/>'+
        '<g transform="rotate('+tilt+' 75 94)"><path d="M43 50C38 3 112 3 107 50Q105 83 75 90Q45 83 43 50Z"/>'+
        (move===1?'':'<path d="M53 48q6 '+(-4+brow)+' 12 0m20 0q6 '+(-4+brow)+' 12 0M55 54h7m26 0h7M66 71q9 '+(3+brow)+' 18 0"/>'+
        '<path '+line+' d="M52 41l12 '+(3-brow)+'M98 41l-12 '+(3-brow)+'"/>')+'</g>'+
        (move===1?'<path d="M75 96v43"/><path '+line+' transform="translate('+shift+' 0)" d="M19 107l28 20m-12 0h12v-12"/><path '+line+' transform="translate(-'+shift+' 0)" d="M131 107l-28 20m12 0h-12v-12"/>':'');
    }
    ui('demo').innerHTML='<svg viewBox="0 0 150 150" stroke="currentColor" stroke-width="2.8" fill="none" stroke-linecap="round" stroke-linejoin="round">'+art+'</svg>';
  }
  function paint() {
    const total=length(slot), t=seconds(), left=Math.ceil(total-t);
    ui('quick').hidden=running() || t>0 || types[slot]===0;
    const move=types[slot]===0 ? Number(t>=60) : types[slot]+1;
    const count=Math.floor(t%60/6)+1;
    const cue=[
      '第 1/2 组 · '+count+'/10 · '+(t%6<3?'后移保持':'放松'),
      '第 2/2 组 · '+count+'/10 · '+(t%6<5?'后收保持':'放松'),
      '舒缓呼吸 · '+(Math.floor(t/6)+1)+'/5',
      (Math.floor(t/15)%2?'向右':'向左')+' · 第 '+(Math.floor(t/30)+1)+'/2 轮',
      '视线离开屏幕'
    ][move];
    ui('name').textContent=moves[move][0];
    ui('guide').textContent=moves[move][1];
    ui('time').textContent=[Math.floor(left/60),left%60].map(i=>String(i).padStart(2,'0')).join(':');
    ui('bar').max=total;
    ui('bar').value=t;
    ui('phase').textContent=left ? cue : slot===8?'远眺结束':'已到时间 · 练完请确认';
    ui('start').textContent=!left ? (slot===8?'再练一次':'确认打卡') : running()?'暂停':elapsed?'继续训练':(slot===8?'开始远眺':'开始 '+times[slot]+' · '+(total===120?'2 分钟':total+' 秒'));
    illustrate(move,t);
  }
  function pause() {
    elapsed=seconds();
    startTime=null;
    clearInterval(timer);
    paint();
  }
  function choose(i) {
    if (i!==slot && seconds()>0 && (slot!==8 || seconds()<length(slot)) && !confirm('切换训练会放弃本轮进度，继续吗？')) return false;
    pause();
    slot=i; elapsed=0;
    ui('msg').textContent='';
    summary(); paint();
    return true;
  }
  function start() {
    startTime=performance.now();
    timer=setInterval(()=>seconds()>=length(slot)?pause():paint(),125);
    paint();
  }
  ui('start').onclick=()=>{
    if (running()) return pause();
    if (elapsed<length(slot)) return start();
    if (slot===8) { choose(8); start(); return; }
    const data=read(), day=today(), done=data.days[day] ||= [];
    if (!done.includes(slot)) done.push(slot);
    if (!save(data)) return;
    const finished=label(slot);
    const next=times.findIndex((_,i)=>!done.includes(i));
    elapsed=0;
    choose(next<0?0:next);
    ui('msg').textContent=finished+' 已打卡。'+(next<0?'今天全部完成！':'');
  };
  ui('reset').onclick=()=>choose(slot);
  ui('quick').onclick=()=>{
    const done=read().days[today()]||[];
    const options=[0,3,6].filter(i=>!done.includes(i));
    const i=options.filter(i=>times[i]<=clock()).at(-1) ?? options[0] ?? 0;
    if(choose(i)) start();
  };
  ui('list').onclick=e=>{
    const btn=e.target.closest('button');
    if(btn && +btn.dataset.slotIndex!==slot) choose(+btn.dataset.slotIndex);
  };
  ui('eyes').onclick=()=>{ if(slot!==8) choose(8); };

  function history() {
    const {days}=read();
    showNotes();
    const dates=Array.from({length:90},(_,i)=>today(-i));
    ui('counts').innerHTML=[30,60,90].map(n=>'<div>近 '+n+' 天<strong>'+dates.slice(0,n).filter(d=>days[d]?.length).length+' 天</strong></div>').join('');
    ui('days').innerHTML=dates.slice(0,14).reverse().map(d=>{
      const count=days[d]?.length||0;
      return '<span class="'+(count?'done':'')+'" title="'+d+' 完成 '+count+' 组">'+d.slice(5)+'<br>'+count+'/8</span>';
    }).join('');
  }
  function showNotes() {
    const notes=read().notes || {};
    const period=Number(ui('period').value);
    const dates=Object.keys(notes).filter(d=>!period || d>=today(1-period)).sort().reverse();
    ui('notes').replaceChildren(...dates.map(date=>{
      const row=document.createElement('p');
      row.textContent=date+' · '+notes[date];
      return row;
    }));
    if(!dates.length) ui('notes').textContent='这段时间还没有记录。';
  }
  ui('period').onchange=showNotes;
  ui('save').onclick=()=>{
    const data=read(), day=today(), value=ui('note').value.trim();
    data.notes ||= {};
    if(value) data.notes[day]=value;
    else delete data.notes[day];
    if(save(data)) {
      showNotes();
      ui('msg').textContent=value?'今日记录已保存':'今日记录已清空';

      ui('save').textContent='已保存';
    }
  };
  ui('note').oninput=()=>ui('save').textContent='保存';
  ui('clear').onclick=()=>{
    if(!confirm('清空所有工位打卡和文字记录？照片会保留。')) return;
    if(save({...read(),days:{},notes:{}})) {ui('note').value='';summary(); history();}
  };

  // Store image blobs separately. Only load the two selected dates.
  let db, revision=0;
  async function photos(mode, action) {
    if(!db) db=await new Promise((resolve,reject)=>{
      const req=indexedDB.open('lifeplan-desk-photos',1);
      req.onupgradeneeded=()=>req.result.createObjectStore('photos');
      req.onsuccess=()=>resolve(req.result);
      req.onerror=()=>reject(req.error);
    });
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('photos',mode);
      const req=action(tx.objectStore('photos'));
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=()=>reject(tx.error);
    });
  }
  function release() {
    revision++;
    ui('pair').querySelectorAll('img').forEach(img=>URL.revokeObjectURL(img.src));
    ui('pair').replaceChildren();
  }
  function failed() { ui('photo-info').textContent='照片操作失败，请检查图片格式、浏览器权限和可用空间。'; }
  async function gallery() {
    release();
    const rev=revision, angle=ui('angle').value;
    const keys=(await photos('readonly',s=>s.getAllKeys())).filter(k=>k.startsWith(angle)).sort();
    if (rev!==revision) return;
    const latest=keys.at(-1)?.slice(2);
    ui('photo-info').textContent=!latest?'还没有'+angle+'照片。每周记录一次，保存两张后即可对比。':
      '最近记录 '+latest+(latest<=today(-7)?' · 可以拍本周照片了':' · 同一天同角度保留一张');
    const prior=keys.filter(k=>k.slice(2)<=today(-7)).at(-1);
    const defaults=keys.length>1?[prior && prior!==keys.at(-1)?prior:keys[0],keys.at(-1)]:keys;
    for(const initial of defaults) {
      const card=document.createElement('div');
      const picker=document.createElement('select');
      picker.setAttribute('aria-label','对比日期 '+(ui('pair').childElementCount+1));
      keys.forEach(k=>picker.add(new Option(k.slice(2),k)));
      picker.value=initial;
      const img=new Image(), del=document.createElement('button');
      del.textContent='删除这张';
      const show=async()=>{
        const id=picker.value;
        del.disabled=true;
        const blob=await photos('readonly',s=>s.get(id));
        if(rev!==revision || picker.value!==id) return;
        if(img.src) URL.revokeObjectURL(img.src);
        img.alt=id;
        img.src=URL.createObjectURL(blob);
        del.disabled=false;
      };
      picker.onchange=()=>show().catch(failed);
      del.onclick=async()=>{
        const id=picker.value;
        if(!confirm('永久删除 '+id+' 的照片？')) return;
        try {await photos('readwrite',s=>s.delete(id)); await gallery();} catch {failed();}
      };
      card.append(picker,img,del);
      ui('pair').append(card);
      await show();
      if(rev!==revision) return;
    }
  }
  ui('angle').onchange=()=>gallery().catch(failed);
  ui('add').onclick=()=>ui('file').click();
  ui('file').onchange=async()=>{
    const file=ui('file').files[0];
    ui('file').value='';
    if(!file) return;
    const id=ui('angle').value+today();
    try {
      if(!/^image\/(png|jpeg|webp)$/.test(file.type)) throw Error();
      if(await photos('readonly',s=>s.count(id)) && !confirm('替换今天已有的'+id.slice(0,2)+'照片？')) return;
      const bitmap=await createImageBitmap(file);
      const scale=Math.min(1,1400/Math.max(bitmap.width,bitmap.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);
      bitmap.close();
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.9));
      if(!blob) throw Error();
      await photos('readwrite',s=>s.put(blob,id));
      if(panel.open&&!ui('records').hidden) await gallery();
    } catch {failed();}
  };

  function tab(records) {
    ui('today').hidden=records;
    ui('records').hidden=!records;
    ui('train').setAttribute('aria-pressed',!records);
    ui('history').setAttribute('aria-pressed',records);
    if(records) {
      pause();
      ui('note').value=read().notes?.[today()] || '';
      ui('save').textContent='保存';
      history(); gallery().catch(failed);
    }
    else release();
  }
  function open(i) {
    el('desk-alert').hidden=true;
    tab(false);
    if(!elapsed && !running() && i===undefined) {
      const done=read().days[today()]||[];
      const pending=times.map((_,j)=>j).filter(j=>!done.includes(j));
      choose(pending.filter(j=>times[j]<=clock()).at(-1) ?? pending[0] ?? 0);
    } else if(i!==undefined && i!==slot) choose(i);
    if(!panel.open) panel.showModal();
    panel.scrollTop=0;
  }
  el('desk-open').onclick=()=>open();
  ui('train').onclick=()=>tab(false);
  ui('history').onclick=()=>tab(true);
  ui('close').onclick=()=>panel.close();
  panel.onclose=()=>{pause(); release();};
  ui('remind').onclick=async()=>{
    const data=read();
    data.remind=!data.remind;
    if(!save(data)) return;
    el('desk-alert').hidden=true;
    summary();
    if(data.remind && window.Notification?.permission==='default') {
      try {await Notification.requestPermission();} catch {}
      summary();
    }
  };
  el('desk-dismiss').onclick=()=>el('desk-alert').hidden=true;
  let lastMinute='', timeout;
  function remind() {
    const day=today(), time=clock();
    if(day!==lastDay) {
      lastDay=day;
      ui('note').value=read().notes?.[day] || '';
      summary(); history();
    }
    if(lastMinute===day+time) return;
    lastMinute=day+time;
    const data=read();
    if(!data.remind || [0,6].includes(new Date(day).getUTCDay()) || running()) return;
    const minutes=Number(time.slice(0,2))*60+Number(time.slice(3));
    let i=times.indexOf(time);
    if(i<0 && ((minutes>540 && minutes<=720 && (minutes-540)%20===0) ||
      (minutes>810 && minutes<=1080 && (minutes-810)%20===0))) i=8;
    if(i<0 || data.days[day]?.includes(i) || data.sent===lastMinute) return;
    if(!save({...data,sent:lastMinute})) return;
    const message=i===8?'休息一下，远眺 20 秒':label(i)+' · 开始训练';
    if(panel.open) ui('msg').textContent=message;
    else {
      el('desk-go').textContent=message;
      el('desk-go').onclick=()=>open(i);
      el('desk-alert').hidden=false;
      clearTimeout(timeout);
      timeout=setTimeout(()=>el('desk-alert').hidden=true,120000);
    }
    if(window.Notification?.permission==='granted') {
      try {
        const note=new Notification('工位休息',{body:message,tag:'lifeplan-desk'});
        note.onclick=()=>{window.focus();open(i);note.close();};
      } catch {}
    }
  }
  window.addEventListener('storage',e=>{if(e.key===key){summary();history();}});
  document.addEventListener('visibilitychange',remind);
  setInterval(remind,15000);
  remind();
})();
