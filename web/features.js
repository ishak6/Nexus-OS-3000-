/* Nexus LUMEN web apps — local-first, browser-safe functionality. */
(() => {
  const $ = (s, root=document) => root.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => localStorage.setItem(key, JSON.stringify(value));
  const now = () => new Date().toLocaleString();
  const style = document.createElement('style');
  style.textContent = `
    .feature-toolbar{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
    .feature-toolbar input,.feature-toolbar textarea,.feature-panel input,.feature-panel textarea,.feature-panel select{width:100%;background:#0b1526;color:var(--text);border:1px solid var(--line);border-radius:9px;padding:10px;font:inherit}
    .feature-panel textarea{min-height:110px;resize:vertical}
    .feature-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px}
    .feature-panel{background:#14223a;border:1px solid var(--line);border-radius:12px;padding:14px;margin:10px 0}
    .feature-panel h3{margin:0 0 10px;font-size:14px}.feature-muted{color:var(--muted);font-size:12px}
    .feature-list{display:grid;gap:8px}.feature-item{display:flex;align-items:center;gap:10px;padding:10px;border:1px solid var(--line);border-radius:10px}
    .feature-item span{flex:1;min-width:0;overflow-wrap:anywhere}.feature-item.done span{text-decoration:line-through;opacity:.6}
    .feature-output{background:#070d18;border:1px solid var(--line);border-radius:10px;padding:12px;min-height:130px;max-height:240px;overflow:auto;white-space:pre-wrap;font:12px/1.6 ui-monospace,monospace;color:#bde8ff}
    .feature-btn{padding:8px 11px}.feature-danger{border-color:#874c55;color:#ffb8bf}.feature-stat{font-size:24px;font-weight:700}
    .feature-panel button{margin:3px 2px}.feature-panel button:disabled{opacity:.45;cursor:not-allowed}
    .feature-file{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center}
    .feature-check{width:auto!important}
    @media(max-width:620px){.feature-file{grid-template-columns:1fr auto}.feature-file .feature-download{grid-column:1/-1}}
    .light .feature-panel{background:#e7eef9}
    .light .feature-output{background:#f7faff;color:#203a59}
    .light .feature-panel input,.light .feature-panel textarea,.light .feature-panel select{background:#fff;color:#17263d}
  `;
  document.head.append(style);

  const pages = {
    calculator: ['CALCULATOR', () => `
      <div class="feature-panel"><div id="calcDisplay" class="feature-output" style="min-height:58px;text-align:right;font-size:24px">0</div>
      <div class="feature-grid" id="calcKeys" style="grid-template-columns:repeat(4,1fr);margin-top:10px">
      ${['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','⌫','+','(',')','C','='].map(k=>'<button class="feature-btn" data-key="'+k+'">'+k+'</button>').join('')}
      </div><p class="feature-muted">Calculations run locally in this page. No data is sent.</p></div>`],
    tasks: ['TASK MANAGER', () => `
      <div class="feature-panel"><h3>New task</h3><div class="feature-toolbar"><input id="taskInput" placeholder="What needs to be done?"><button id="addTask">Add task</button></div><div class="feature-toolbar"><select id="taskFilter"><option value="all">All tasks</option><option value="open">Active</option><option value="done">Completed</option></select><button id="clearDone" class="feature-danger">Clear completed</button></div><div id="taskList" class="feature-list"></div><p id="taskCount" class="feature-muted"></p></div>`],
    terminal: ['NEXUS TERMINAL', () => `
      <div class="feature-panel"><div class="notice">Browser-safe command console. It does not execute operating-system shell commands or access your device files.</div><div id="termOut" class="feature-output">Nexus LUMEN Web Terminal 1.0\nType <b>help</b> to see available commands.</div><form id="termForm" class="feature-toolbar"><input id="termInput" autocomplete="off" placeholder="Enter command…" aria-label="Terminal command"><button>Run</button></form></div>`],
    files: ['WORKSPACE FILES', () => `
      <div class="feature-panel"><h3>Create a local text file</h3><input id="fileName" placeholder="filename.txt"><textarea id="fileText" placeholder="Write file content…"></textarea><div class="feature-toolbar"><button id="saveFile">Save to browser workspace</button><span id="fileMsg" class="feature-muted"></span></div></div>
      <div class="feature-panel"><h3>Saved files</h3><div id="fileList" class="feature-list"></div><p class="feature-muted">Files are stored in this browser only. Export downloads a copy to your device.</p></div>`],
    calendar: ['CALENDAR', () => `
      <div class="feature-panel"><div class="feature-toolbar"><button id="calPrev">←</button><strong id="calTitle" style="flex:1;text-align:center"></strong><button id="calNext">→</button></div><div id="calendarGrid" class="feature-grid" style="grid-template-columns:repeat(7,minmax(0,1fr));gap:5px"></div><p id="calSelected" class="feature-muted"></p></div>`],
    monitor: ['BROWSER MONITOR', () => `
      <div class="notice">These are browser-visible measurements, not host OS CPU/RAM telemetry.</div><div class="feature-grid">
      <div class="feature-panel"><small class="feature-muted">Viewport</small><div class="feature-stat" id="monViewport">—</div></div>
      <div class="feature-panel"><small class="feature-muted">Online status</small><div class="feature-stat" id="monOnline">—</div></div>
      <div class="feature-panel"><small class="feature-muted">Device memory hint</small><div class="feature-stat" id="monMemory">Unavailable</div></div>
      <div class="feature-panel"><small class="feature-muted">Logical CPU cores</small><div class="feature-stat" id="monCores">Unavailable</div></div>
      </div><p class="feature-muted">Updated while this panel is open. Browser APIs may be unavailable or intentionally imprecise.</p>`]
  };

  const originalOpen = window.openApp;
  window.openApp = function(key) {
    if (!pages[key]) return originalOpen(key);
    const p = pages[key];
    $('#winTitle').textContent = p[0];
    $('#winBody').innerHTML = p[1]();
    $('#window').classList.add('open');
    if (key === 'calculator') initCalc();
    if (key === 'tasks') initTasks();
    if (key === 'terminal') initTerminal();
    if (key === 'files') initFiles();
    if (key === 'calendar') initCalendar();
    if (key === 'monitor') initMonitor();
  };

  function initCalc() {
    let expr = '';
    const display = $('#calcDisplay');
    $('#calcKeys').addEventListener('click', e => {
      const key = e.target.closest('[data-key]')?.dataset.key; if (!key) return;
      if (key === 'C') expr = '';
      else if (key === '⌫') expr = expr.slice(0,-1);
      else if (key === '=') {
        try {
          const normalized = expr.replace(/÷/g,'/').replace(/×/g,'*').replace(/−/g,'-');
          if (!/^[0-9+*/().%\s-]+$/.test(normalized)) throw Error('Invalid expression');
          const result = Function('"use strict";return ('+normalized+')')();
          if (!Number.isFinite(result)) throw Error('Invalid result');
          expr = String(Number(result.toPrecision(12)));
        } catch { display.textContent = 'Invalid expression'; expr=''; return; }
      } else expr += key;
      display.textContent = expr || '0';
    });
  }
  function initTasks() {
    const render = () => {
      const all = read('nexus-tasks', []);
      const filter = $('#taskFilter').value;
      const visible = all.filter(t => filter==='all' || (filter==='done' ? t.done : !t.done));
      $('#taskList').innerHTML = visible.length ? visible.map(t => `<div class="feature-item ${t.done?'done':''}"><input class="feature-check" type="checkbox" data-toggle="${t.id}" ${t.done?'checked':''}><span>${esc(t.text)}</span><button class="feature-danger" data-delete="${t.id}">Delete</button></div>`).join('') : '<p class="feature-muted">No tasks here yet.</p>';
      $('#taskCount').textContent = all.filter(t=>!t.done).length+' active · '+all.filter(t=>t.done).length+' completed';
    };
    $('#addTask').onclick = () => { const input=$('#taskInput'), text=input.value.trim(); if(!text)return; const all=read('nexus-tasks',[]); all.unshift({id:crypto.randomUUID(),text,done:false,created:Date.now()}); write('nexus-tasks',all); input.value=''; render(); };
    $('#taskFilter').onchange=render;
    $('#clearDone').onclick=()=>{write('nexus-tasks',read('nexus-tasks',[]).filter(t=>!t.done));render();};
    $('#taskList').onclick=e=>{const del=e.target.dataset.delete;if(del){write('nexus-tasks',read('nexus-tasks',[]).filter(t=>t.id!==del));render();}};
    $('#taskList').onchange=e=>{const id=e.target.dataset.toggle;if(id){write('nexus-tasks',read('nexus-tasks',[]).map(t=>t.id===id?{...t,done:e.target.checked}:t));render();}};
    $('#taskInput').addEventListener('keydown',e=>{if(e.key==='Enter')$('#addTask').click();}); render();
  }
  function initTerminal() {
    const out=$('#termOut');
    const run = raw => {
      const [cmd,...args]=raw.trim().split(/\s+/);
      const commands = {
        help: 'Available: help, date, time, about, whoami, pwd, ls, clear, echo <text>, version',
        date: () => new Date().toDateString(), time: () => new Date().toLocaleTimeString(),
        about: 'Nexus OS 3000 · LUMEN browser workspace',
        whoami: 'web-user (local browser session)', pwd: '/workspace',
        ls: 'notes/\ntasks/\nexports/\n(no host filesystem access)',
        version: 'LUMEN Web Preview 1.0'
      };
      let result;
      if(cmd==='clear'){out.textContent='';return;}
      if(cmd==='echo') result=args.join(' ');
      else if(cmd==='help') result=commands.help;
      else if(commands[cmd]) result=typeof commands[cmd]==='function'?commands[cmd]():commands[cmd];
      else result='Command not found: '+(cmd||'')+'\nType help for supported commands.';
      out.textContent += '\n$ '+raw+'\n'+result;
      out.scrollTop=out.scrollHeight;
    };
    $('#termForm').onsubmit=e=>{e.preventDefault();const input=$('#termInput');run(input.value);input.value='';};
  }
  function initFiles() {
    const render=()=>{
      const files=read('nexus-files',[]);
      $('#fileList').innerHTML=files.length?files.map(f=>`<div class="feature-item feature-file"><span><b>${esc(f.name)}</b><br><small class="feature-muted">${f.content.length} chars · ${esc(f.updated)}</small></span><button class="feature-download" data-download="${f.id}">Export</button><button class="feature-danger" data-remove="${f.id}">Delete</button></div>`).join(''):'<p class="feature-muted">Workspace is empty.</p>';
    };
    $('#saveFile').onclick=()=>{const name=$('#fileName').value.trim(),content=$('#fileText').value;if(!name){$('#fileMsg').textContent='Enter a filename.';return;}const files=read('nexus-files',[]),id=crypto.randomUUID();files.unshift({id,name,content,updated:now()});write('nexus-files',files);$('#fileMsg').textContent='Saved locally.';$('#fileName').value='';$('#fileText').value='';render();};
    $('#fileList').onclick=e=>{const d=e.target.dataset.download,r=e.target.dataset.remove;let files=read('nexus-files',[]);if(r){write('nexus-files',files.filter(f=>f.id!==r));render();}if(d){const f=files.find(x=>x.id===d);if(!f)return;const url=URL.createObjectURL(new Blob([f.content],{type:'text/plain;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=f.name;a.click();URL.revokeObjectURL(url);}};
    render();
  }
  function initCalendar() {
    let cursor=new Date(),selected=null;
    const draw=()=>{
      const year=cursor.getFullYear(),month=cursor.getMonth(),first=new Date(year,month,1).getDay(),days=new Date(year,month+1,0).getDate();
      $('#calTitle').textContent=cursor.toLocaleDateString(undefined,{month:'long',year:'numeric'});
      const cells=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(x=>'<b class="feature-muted" style="text-align:center">'+x+'</b>');
      for(let i=0;i<first;i++)cells.push('<span></span>');
      for(let d=1;d<=days;d++){const key=year+'-'+String(month+1).padStart(2,'0')+'-'+String(d).padStart(2,'0');cells.push('<button data-day="'+key+'" style="'+(selected===key?'border-color:var(--accent);background:#25466a':'')+'">'+d+'</button>');}
      $('#calendarGrid').innerHTML=cells.join('');
      $('#calSelected').textContent=selected?'Selected date: '+selected:'Select a date.';
    };
    $('#calPrev').onclick=()=>{cursor.setMonth(cursor.getMonth()-1);draw();};
    $('#calNext').onclick=()=>{cursor.setMonth(cursor.getMonth()+1);draw();};
    $('#calendarGrid').onclick=e=>{const d=e.target.dataset.day;if(d){selected=d;draw();}};
    draw();
  }
  function initMonitor() {
    const update=()=>{if(!$('#monViewport'))return;$('#monViewport').textContent=innerWidth+'×'+innerHeight;$('#monOnline').textContent=navigator.onLine?'Online':'Offline';$('#monMemory').textContent=navigator.deviceMemory?navigator.deviceMemory+' GB':'Unavailable';$('#monCores').textContent=navigator.hardwareConcurrency||'Unavailable';};
    update();window.addEventListener('resize',update,{once:true});window.addEventListener('online',update,{once:true});window.addEventListener('offline',update,{once:true});
  }
  window.addEventListener('online',()=>{const c=$('#clock');if(c)c.title='Browser reports online';});
  window.addEventListener('offline',()=>{const c=$('#clock');if(c)c.title='Browser reports offline';});
})();
