import {describe,expect,it} from 'vitest';
import {change,draftKey,initialForm,parseDraft,prepareBackup,type History} from './ideaRecovery';

describe('Estúdio de Ideias recovery',()=>{
  it('isolates local drafts by account, workspace, and record and checks the shape before reopening',()=>{
    const keys=[draftKey('one','a'),draftKey('one','b'),draftKey('two','a'),draftKey('one','a','new')];
    expect(new Set(keys).size).toBe(4);
    const form={...initialForm,title:'Sem conexão'};
    expect(parseDraft(JSON.stringify({base:initialForm,form})).form).toEqual(form);
    expect(()=>parseDraft('{"form":{}}')).toThrow();
  });
  it('restores all fields, limits undo history, and resets redo on new edits',()=>{
    let h:History={past:[],form:initialForm,future:[]};
    for(let i=0;i<60;i++) h=change(h,{...initialForm,title:String(i),tags:'Tema '+i});
    expect(h.past).toHaveLength(50);
    const undone=change(h,'undo');
    expect(undone.form).toMatchObject({title:'58',tags:'Tema 58'});
    expect(change(undone,'redo').form).toEqual(h.form);
    expect(change(undone,initialForm).future).toEqual([]);
  });
  const row={...initialForm,title:'Exemplo',body:'Texto',tags:[],revisitAt:'2026-12-20T00:00:00.000Z',id:'a',createdBy:'unknown',canvasIds:['external'],relations:[{id:'b',label:'Segue'},{id:'external',label:'Outro'}]};
  it('imports copies with fresh ids, local authorship and only internal relations',()=>{
    let counter=0;
    const result=prepareBackup(JSON.stringify([row,{...row,id:'b'}]),'user',()=>String(++counter));
    expect(result[0].data).toMatchObject({createdBy:'user',canvasIds:[],relations:[{id:'2',label:'Segue'}],revisitAt:new Date(row.revisitAt)});
    expect(result[1].data.relations).toEqual([]);
  });
  it('rejects unsafe links and ambiguous IDs before writing anything',()=>{
    expect(()=>prepareBackup(JSON.stringify([{...row,url:'javascript:alert(1)'}]),'user',()=> 'id')).toThrow();
    expect(()=>prepareBackup(JSON.stringify([row,row]),'user',()=> 'id')).toThrow();
  });
});
