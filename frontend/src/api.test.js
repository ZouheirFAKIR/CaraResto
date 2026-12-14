import {test,expect,vi} from 'vitest';import {api} from './api';
test('API returns JSON',async()=>{vi.stubGlobal('localStorage',{getItem:()=>null});vi.stubGlobal('sessionStorage',{getItem:()=>null});vi.stubGlobal('fetch',vi.fn(async()=>({ok:true,json:async()=>[{nom:'Cara Snack'}]})));expect(await api('/caravanes')).toEqual([{nom:'Cara Snack'}]);vi.unstubAllGlobals()});
