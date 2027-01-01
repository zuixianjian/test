// Minimal Obsidian host surface; product implementations remain the actual classes.
export const auditShim = `
export class Notice {constructor(message){(window.__auditNotices||=[]).push(message);console.log(message)}}
export class TFile {constructor(path){this.path=path;this.name=path.split('/').at(-1);this.extension=this.name.split('.').at(-1);this.basename=this.name.slice(0,-this.extension.length-1);this.stat={};}} export class App {}
export const Platform={isDesktop:true,isMobile:false,isPhone:false,isIosApp:false,isAndroidApp:false};
export const getLanguage=()=>'zh';
export const setIcon=()=>{};
export class Component {
 constructor(){this.cleanup=[];}
 load(){this.onload?.();}
 register(fn){this.cleanup.push(fn);}
 registerEvent(off){if(typeof off==='function')this.register(off);}
 registerInterval(id){this.register(()=>clearInterval(id));return id;}
 registerDomEvent(target,type,listener,options){target.addEventListener(type,listener,options);this.register(()=>target.removeEventListener(type,listener,options));}
 unload(){this.onunload?.();for(const fn of this.cleanup.splice(0).reverse())fn();}
}
export class Plugin extends Component { registerExtensions(){} registerMarkdownCodeBlockProcessor(){} }
export class Modal {constructor(app){this.app=app;}}
export class FuzzySuggestModal extends Modal {}
export class MarkdownRenderChild extends Component {}
export class MarkdownRenderer {
 static async render(_app,text,target,path){target.textContent=text;target.dataset.renderedSource=path;}
}
export class TFolder {}
export class PluginSettingTab {constructor(app,plugin){this.app=app;this.plugin=plugin;this.containerEl=document.createElement('section');document.body.append(this.containerEl);}}
export class Setting {
 constructor(parent){this.settingEl=document.createElement('div');this.settingEl.className='setting-item';this.nameEl=document.createElement('label');this.descEl=document.createElement('p');this.controlEl=document.createElement('div');this.settingEl.append(this.nameEl,this.descEl,this.controlEl);parent.append(this.settingEl);}
 setName(name){this.nameEl.textContent=name;return this;} setDesc(desc){this.descEl.textContent=desc;return this;}
 component(tag,type){const element=document.createElement(tag);if(type)element.type=type;this.controlEl.append(element);const component={inputEl:element,buttonEl:element,setDisabled:v=>{element.disabled=!!v;return component;},setValue:value=>{if(type==='checkbox')element.checked=value;else element.value=value;return component;},setPlaceholder:value=>{element.placeholder=value;return component;},setButtonText:value=>{element.textContent=value;return component;},setCta:()=>component,onClick:fn=>{element.onclick=fn;return component;},onChange:fn=>{element.onchange=()=>fn(type==='checkbox'?element.checked:element.value);return component;},addOption:(value,label)=>{const option=document.createElement('option');option.value=value;option.textContent=label;element.append(option);return component;}};return component;}
 addText(fn){fn(this.component('input','text'));return this;} addButton(fn){fn(this.component('button'));return this;} addToggle(fn){fn(this.component('input','checkbox'));return this;} addDropdown(fn){fn(this.component('select'));return this;}
}
export async function requestUrl(req){const r=await fetch(req.url,{method:req.method||'GET',headers:req.headers,body:req.body});const text=await r.text();let json=null;try{json=JSON.parse(text);}catch{}return {status:r.status,text,json};}
export const normalizePath=p=>p.split(String.fromCharCode(92)).join('/').split('/').filter(Boolean).join('/');
export class ItemView {constructor(leaf){this.leaf=leaf;this.app=leaf.app;this.cleanups=[];this.containerEl=document.createElement('div');this.containerEl.className='workspace-leaf-content';this.containerEl.dataset.type='youth-holistic-growth-island-view';this.contentEl=document.createElement('div');this.contentEl.className='view-content';this.containerEl.append(this.contentEl);document.body.append(this.containerEl);}registerEvent(off){if(typeof off==='function')this.cleanups.push(off);}registerDomEvent(target,type,listener,options){target.addEventListener(type,listener,options);this.cleanups.push(()=>target.removeEventListener(type,listener,options));}releaseTestComponent(){for(const cleanup of this.cleanups.splice(0))cleanup();this.containerEl.remove();}}
export class FileView extends ItemView {
 addChild(child){child.load();this.cleanups.push(()=>child.unload());return child;}
 async onOpen(){}
 async onLoadFile(file){this.file=file;}
 async onUnloadFile(){this.file=null;}
 registerInterval(id){this.cleanups.push(()=>clearInterval(id));}
 addAction(_icon,title,action){const button=document.createElement('button');button.title=title;button.onclick=action;this.containerEl.prepend(button);return button;}
}
`;
