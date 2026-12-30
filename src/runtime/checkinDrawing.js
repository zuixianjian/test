function openCheckinDrawing(context='execution',draftId='',trigger=document.activeElement){
  const owner=mediaOwner(context),session=context==='execution'?evidenceSession:null;
  const draft=draftId?document.getElementById(draftId):null;
  const key=context+':'+owner;
  if(mediaClosing||mediaJobs.has(key)||draftId&&!draft||!draft&&!owner)return false;
  if(context==='execution'&&(!session||session.saved||!requireExecutionDate({...session.task,date:session.date})))return false;
  if(context==='bounty'&&window.BOUNTY_STATE?.status!=='accepted')return false;
  const attach=media=>{
    if(mediaClosing)return false;
    if(draft){
      if(!draft.isConnected||draft.closest('[style*="display: none"]'))return false;
      (draft.recordBoards??=[]).push(media);
      renderDraftBoards(draft);
      return true;
    }
    if(mediaOwner(context)!==owner)return false;
    if(session&&(session!==evidenceSession||session.saved||!requireExecutionDate({...session.task,date:session.date})))return false;
    const bounty=context==='bounty'?window.BOUNTY_STATE:null;
    if(bounty&&bounty.status!=='accepted')return false;
    if(context==='journal')saveGrowthJournalDraft();
    storeRecordMedia(context,owner,media,session,bounty);
    return true;
  };
  if(typeof window.__openCheckinBoardEditor==='function'){
    mediaJobs.add(key);refreshMediaBusy(context,owner);
    return window.__openCheckinBoardEditor(attach,context==='execution'?'保存到打卡':'保存到记录',trigger)
      .then(()=>true).catch(error=>{showIslandToast(error.message);return false;})
      .finally(()=>{mediaJobs.delete(key);refreshMediaBusy(context,owner);});
  }
  // The browser design preview has no Obsidian workspace or FileView.
  const id='checkin-drawing-dialog';
  if(document.getElementById(id))return false;
  const modal=growthDialog(id,context==='execution'?'打卡画板':'记录画板',
    '<div class="checkin-drawing-tools" role="group" aria-label="画板工具">'+
    '<button type="button" data-tool="ballpoint" aria-pressed="true">圆珠笔</button><button type="button" data-tool="pen" aria-pressed="false">压感笔</button>'+
    '<button type="button" data-tool="highlighter" aria-pressed="false">荧光笔</button><button type="button" data-tool="eraser" aria-pressed="false">整笔橡皮</button>'+
    '<button type="button" data-tool="hand" aria-pressed="false">平移</button>'+
    '<label>颜色 <input type="color" value="#244939" aria-label="画笔颜色"></label>'+
    '<label>粗细 <input type="range" min="1" max="16" value="4" aria-label="画笔粗细"></label></div>'+
    '<canvas tabindex="0" aria-label="绘图区域"></canvas>'+
    '<div class="checkin-drawing-footer"><div class="checkin-drawing-tools">'+
    '<button type="button" data-action="undo">撤销</button><button type="button" data-action="redo">重做</button>'+
    '<button type="button" data-action="out" aria-label="缩小">−</button><output aria-label="缩放比例"></output>'+
    '<button type="button" data-action="in" aria-label="放大">＋</button><button type="button" data-action="fit">适合内容</button></div>'+
    '<button type="button" class="growth-button" data-action="save">'+(context==='execution'?'保存到打卡':'保存到记录')+'</button>'+
    '<p data-drawing-status role="status"></p></div>');
  const board=modal.querySelector('canvas'),brushColor=modal.querySelector('input[type=color]'),brushSize=modal.querySelector('input[type=range]');
  const action=name=>modal.querySelector('[data-action="'+name+'"]');
  const status=modal.querySelector('[data-drawing-status]'),close=modal.querySelector('header button');
  modal.classList.add('checkin-drawing-modal');
  close.textContent='放弃绘图';
  close.removeAttribute('onclick');
  const painter=board.getContext('2d'),paths=new WeakMap(),contacts=new Map();
  if(!painter){closeGrowthDialog(id);showIslandToast('当前设备无法打开画板。');return false;}
  const undo=[],redo=[];
  let strokes=[],remaining=null,active=null,tool='ballpoint',camera={x:0,y:0,zoom:1};
  let frame=0,saving=false,disposed=false,discardPrompt=false;

  function brushPath(stroke){
    if(paths.has(stroke))return paths.get(stroke);
    const path=new Path2D(),{points,width,pressureMode}=stroke;
    if(points.length===1){
      const point=points[0];
      path.arc(point.x,point.y,width*checkinInk.pressureScale(point.pressure,pressureMode)/2,0,Math.PI*2);
    }else{
      const outline=checkinInk.pressureOutline(points,width,pressureMode),fold=checkinInk.getFoldedCapsuleGeometry(outline);
      if(fold)checkinInk.appendFoldedCapsules(path,fold.samples,fold.radii,fold.samples.map((_,index)=>index));
      else{
        path.moveTo(outline[0].x,outline[0].y);
        for(const point of outline.slice(1))path.lineTo(point.x,point.y);
        path.closePath();
      }
    }
    if(stroke!==active)paths.set(stroke,path);
    return path;
  }
  function paintStroke(ctx,stroke){
    ctx.globalAlpha=stroke.opacity;
    ctx.fillStyle=stroke.color;
    ctx.fill(brushPath(stroke));
  }
  function queuePaint(){
    if(frame||disposed)return;
    frame=requestAnimationFrame(()=>{
      frame=0;
      if(!board.isConnected)return;
      const dpr=Math.min(2,window.devicePixelRatio||1),width=Math.round(board.clientWidth*dpr),height=Math.round(board.clientHeight*dpr);
      if(board.width!==width||board.height!==height){board.width=width;board.height=height;}
      painter.setTransform(1,0,0,1,0,0);
      painter.clearRect(0,0,width,height);
      painter.setTransform(camera.zoom*dpr,0,0,camera.zoom*dpr,camera.x*dpr,camera.y*dpr);
      for(const stroke of remaining||strokes)paintStroke(painter,stroke);
      if(active)paintStroke(painter,active);
      board.style.backgroundSize=24*camera.zoom+'px '+24*camera.zoom+'px';
      board.style.backgroundPosition=camera.x+'px '+camera.y+'px';
      modal.querySelector('output').textContent=Math.round(camera.zoom*100)+'%';
      action('undo').disabled=saving||!undo.length;
      action('redo').disabled=saving||!redo.length;
      action('save').disabled=saving||!strokes.length||contacts.size>0;
    });
  }
  function recordEdit(next){
    if(next===strokes)return;
    undo.push(strokes);
    if(undo.length>50)undo.shift();
    redo.length=0;
    strokes=next;
    discardPrompt=false;
    status.textContent='';
  }
  function screenPoint(event){
    const rectangle=board.getBoundingClientRect();
    return {x:event.clientX-rectangle.left,y:event.clientY-rectangle.top};
  }
  const toWorld=point=>({x:(point.x-camera.x)/camera.zoom,y:(point.y-camera.y)/camera.zoom});
  function eraseBetween(from,to){
    const distance=Math.hypot(to.x-from.x,to.y-from.y);
    const steps=Math.min(128,Math.max(1,Math.ceil(distance/6)));
    painter.save();
    painter.setTransform(1,0,0,1,0,0);
    for(let i=0;i<=steps;i++){
      const p=toWorld({x:from.x+(to.x-from.x)*i/steps,y:from.y+(to.y-from.y)*i/steps});
      remaining=remaining.filter(stroke=>!painter.isPointInPath(brushPath(stroke),p.x,p.y));
    }
    painter.restore();
  }
  function addSample(event){
    const p=toWorld(screenPoint(event)),last=active.points.at(-1);
    if(last&&Math.hypot(last.x-p.x,last.y-p.y)<0.35/camera.zoom)return;
    const pressure=event.pointerType==='pen'?(event.pressure||last?.pressure||0.5):0.5;
    active.points.push({...p,pressure,time:event.timeStamp});
  }
  board.addEventListener('pointerdown',event=>{
    if(saving||event.button!==0||contacts.size>=2)return;
    event.stopPropagation();
    board.setPointerCapture(event.pointerId);
    const p=screenPoint(event);
    contacts.set(event.pointerId,p);
    if(contacts.size===2){active=null;remaining=null;}
    else if(tool==='eraser'){remaining=strokes;eraseBetween(p,p);}
    else if(tool!=='hand'){
      active={points:[],color:brushColor.value,width:Number(brushSize.value)*(tool==='highlighter'?3:1),
        opacity:tool==='highlighter'?0.32:1,pressureMode:tool==='pen'?'strong':tool==='ballpoint'?'soft':'off'};
      addSample(event);
    }
    queuePaint();
  });
  board.addEventListener('pointermove',event=>{
    const previous=contacts.get(event.pointerId);
    if(!previous)return;
    const next=screenPoint(event);
    if(contacts.size===2){
      const other=[...contacts.entries()].find(([id])=>id!==event.pointerId)[1];
      const anchor={x:(previous.x+other.x)/2,y:(previous.y+other.y)/2};
      const ratio=Math.hypot(next.x-other.x,next.y-other.y)/Math.max(1,Math.hypot(previous.x-other.x,previous.y-other.y));
      camera=canvasZoomAt(camera,ratio,anchor);
      camera.x+=(next.x-previous.x)/2;
      camera.y+=(next.y-previous.y)/2;
    }else if(active){
      const events=event.getCoalescedEvents?.();
      for(const sample of events?.length?events:[event])addSample(sample);
    }else if(remaining)eraseBetween(previous,next);
    else if(tool==='hand'){camera.x+=next.x-previous.x;camera.y+=next.y-previous.y;}
    contacts.set(event.pointerId,next);
    queuePaint();
  });
  const finish=event=>{
    if(!contacts.delete(event.pointerId))return;
    if(event.type==='pointerup'){
      if(active){addSample(event);recordEdit([...strokes,active]);}
      if(remaining&&remaining.length!==strokes.length)recordEdit(remaining);
    }
    active=null;
    remaining=null;
    queuePaint();
  };
  for(const event of ['pointerup','pointercancel','lostpointercapture'])board.addEventListener(event,finish);
  board.addEventListener('wheel',event=>{
    event.preventDefault();
    camera=canvasZoomAt(camera,canvasWheelFactor(canvasWheelUnits(event.deltaY,event.deltaMode)),screenPoint(event));
    queuePaint();
  },{passive:false});
  const observer=new window.ResizeObserver(queuePaint);
  observer.observe(board);

  function drawingBounds(){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;
    for(const stroke of strokes){
      const padding=stroke.width+24;
      for(const point of stroke.points){
        left=Math.min(left,point.x-padding);
        top=Math.min(top,point.y-padding);
        right=Math.max(right,point.x+padding);
        bottom=Math.max(bottom,point.y+padding);
      }
    }
    return {x:left,y:top,width:right-left,height:bottom-top};
  }
  function dismiss(force=false){
    if(saving&&!force)return;
    if(strokes.length&&!force&&!discardPrompt){
      discardPrompt=true;
      status.textContent='再次选择「放弃绘图」即可关闭。';
      return;
    }
    disposed=true;
    cancelAnimationFrame(frame);
    observer.disconnect();
    closeGrowthDialog(id);
  }
  modal.closeCheckinDrawing=()=>dismiss(true);
  close.addEventListener('click',()=>dismiss());
  modal.addEventListener('keydown',event=>{
    if(event.key!=='Escape')return;
    event.preventDefault();
    event.stopImmediatePropagation();
    dismiss();
  },true);
  modal.querySelectorAll('[data-tool]').forEach(button=>button.addEventListener('click',()=>{
    tool=button.dataset.tool;
    for(const candidate of modal.querySelectorAll('[data-tool]'))candidate.setAttribute('aria-pressed',String(candidate===button));
    board.dataset.tool=tool;
  }));
  action('undo').onclick=()=>{if(undo.length&&!contacts.size){redo.push(strokes);strokes=undo.pop();queuePaint();}};
  action('redo').onclick=()=>{if(redo.length&&!contacts.size){undo.push(strokes);strokes=redo.pop();queuePaint();}};
  for(const [name,factor] of [['in',1.25],['out',0.8]])action(name).onclick=()=>{
    camera=canvasZoomAt(camera,factor,{x:board.clientWidth/2,y:board.clientHeight/2});queuePaint();
  };
  action('fit').onclick=()=>{camera=canvasFit(strokes.length?[drawingBounds()]:[],board.clientWidth,board.clientHeight,24);queuePaint();};

  action('save').onclick=async()=>{
    if(saving||contacts.size||!strokes.length)return;
    saving=true;close.disabled=true;status.textContent='正在保存绘图…';queuePaint();
    try{
      if(mediaClosing)throw Error('记录已关闭。');
      const boardData=checkinInk.emptyBoard();
      boardData.camera={...camera};
      boardData.elements=strokes.map(stroke=>{
        const {color,width,opacity,pressureMode,points}=stroke;
        const tool=pressureMode==='off'?'highlighter':pressureMode==='strong'?'pen':'ballpoint';
        return {id:checkinInk.makeId('stroke'),type:'stroke',tool,color,size:width,opacity,points,
          createdAt:boardData.updatedAt,updatedAt:boardData.updatedAt,
          brush:{kind:tool,color,size:width,opacity,pressure:pressureMode,inkEngine:'classic'}};
      });
      const mime='application/vnd.infinite-whiteboard+json',name='打卡绘图-'+domainDate()+'-'+Date.now()+'.board';
      const file=new File([checkinInk.serializeBoard(boardData)],name,{type:mime});
      const saved=await window.__saveIslandAttachment(file);
      if(!attach({id:domainId('board'),path:saved.path,name,type:'board',mime,source:'drawing',size:file.size,uploadedAt:new Date().toISOString()}))
        throw Error('记录已关闭或过期，画板仍保存在知识库中。');
      dismiss(true);
    }catch(error){status.textContent=error.message;}
    finally{saving=false;close.disabled=false;queuePaint();}
  };
  queuePaint();
  return true;
}

function recordDrawingControls(id){
  return '<div class="record-drawing-draft" id="'+escapeIslandText(id)+'"></div>'+
    growthAction('✏️ 画图','openCheckinDrawing("record",'+JSON.stringify(id)+',this)',true);
}
function recordDraftBoards(id){return document.getElementById(id)?.recordBoards||[];}
function renderDraftBoards(draft){
  draft.innerHTML=(draft.recordBoards||[]).map((media,index)=>
    growthAction(media.name,'previewDraftBoard('+JSON.stringify(draft.id)+','+index+')',true)+
    growthAction('移除绘图','removeDraftBoard('+JSON.stringify(draft.id)+','+index+')',true)).join('');
}
function previewDraftBoard(id,index){
  const board=recordDraftBoards(id)[index];
  if(board)return openCheckinBoardPreview(board);
}
function removeDraftBoard(id,index){
  const draft=document.getElementById(id);
  if(draft?.recordBoards?.[index]){draft.recordBoards.splice(index,1);renderDraftBoards(draft);}
}

async function openCheckinBoardPreview(media){
  const id='checkin-board-reader',modal=growthDialog(id,media.name,'<p role="status">正在读取画板…</p>');
  modal.classList.add('checkin-board-reader-modal');
  const body=modal.querySelector('.growth-sheet-body');
  try{
    let dispose;
    if(typeof window.__previewCheckinBoard==='function')dispose=await window.__previewCheckinBoard(body,media.path);
    else {
      const raw=new TextDecoder().decode(await window.__readIslandAttachment(media.path));
      if(!modal.isConnected)return false;
      dispose=checkinInk.mountBoardReader(body,raw);
    }
    if(!modal.isConnected){dispose();return false;}
    modal.disposeBoardReader=dispose;
    return true;
  }catch(error){
    if(modal.isConnected)body.textContent='画板暂时无法读取，请同步知识库后重试。';
    return false;
  }
}

function removeCheckinDrawing(id){
  const session=evidenceSession;
  if(!session||session.saved||mediaJobs.has('execution:'+session.taskId))return false;
  const index=session.media.findIndex(media=>media.id===id&&media.source==='drawing');
  if(index<0)return false;
  session.media.splice(index,1);
  renderDomainEvidence();
  saveExecutionDraft();
  return true;
}
