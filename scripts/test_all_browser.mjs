import {execFile} from 'node:child_process';
import fs from 'node:fs';
const suites=[['business','test_closed_loop_scenarios.js'],['design','test_design_scenario.js','--design'],...['canvas','navigation','node_cards','execution_queue','node_creator','phase_media','closure_audit','background'].flatMap(group=>[[group,`test_${group}_scenarios.mjs`],[group+'-design',`test_${group}_scenarios.mjs`,'--design']]),['mobile','test_mobile_scenarios.mjs']];
suites.push(['growth','test_growth_scenarios.mjs'],['growth-design','test_growth_scenarios.mjs','--design']);
suites.push(['batch','test_batch_scenarios.mjs'],['batch-design','test_batch_scenarios.mjs','--design']);
suites.push(['modules','test_module_scenarios.mjs'],['modules-design','test_module_scenarios.mjs','--design']);
suites.push(['portfolio','test_portfolio_scenarios.mjs'],['portfolio-design','test_portfolio_scenarios.mjs','--design']);
suites.push(['polish','test_interaction_polish.mjs'],['polish-design','test_interaction_polish.mjs','--design']);
suites.push(['linkage','test_linkage_scenarios.mjs'],['linkage-design','test_linkage_scenarios.mjs','--design']);
suites.push(['principles','test_principle_scenarios.mjs'],['principles-design','test_principle_scenarios.mjs','--design']);
suites.push(['controls','test_planning_controls.mjs'],['controls-design','test_planning_controls.mjs','--design']);
suites.push(['projects','test_project_workspace.mjs'],['projects-design','test_project_workspace.mjs','--design']);
suites.push(['deadlines','test_execution_deadlines.mjs'],['deadlines-design','test_execution_deadlines.mjs','--design']);
suites.push(['indicators','test_indicators.mjs'],['indicators-design','test_indicators.mjs','--design']);
for(const item of suites)if(item[1]==='test_closure_audit_scenarios.mjs')item[1]='test_closure_audit.mjs';
const dir='scratch/browser-regression';fs.mkdirSync(dir,{recursive:true});let cursor=0,failed=false;
async function worker(){while(cursor<suites.length){const [name,file,mode]=suites[cursor++];await new Promise(resolve=>execFile(process.execPath,['scripts/audit_browser.mjs','scripts/'+file,...(mode?[mode]:[])],{windowsHide:true,timeout:180000,maxBuffer:4*1024*1024},(error,stdout,stderr)=>{fs.writeFileSync(`${dir}/${name}.log`,stdout+'\n'+stderr);if(error){failed=true;console.log('FAIL '+name+'\n'+(stderr||stdout).slice(-2200));}else console.log('PASS '+name+' '+(stdout.match(/Passed \d+ domain and integration checks/)?.[0]||''));resolve();}));}}
await Promise.all([worker(),worker()]);if(failed)process.exitCode=1;
