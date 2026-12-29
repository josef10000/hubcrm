import {afterEach, beforeEach, expect, it, vi} from 'vitest';
import {request} from './mediaSession';
const auth = vi.hoisted(()=>({authStateReady:vi.fn(),currentUser:{getIdToken:vi.fn()}}))
vi.mock('@/lib/authClient',()=>({auth}))
const send=vi.fn()
beforeEach(()=>{
 vi.stubGlobal('fetch',send)
 auth.currentUser.getIdToken.mockImplementation(async (force:boolean)=>force?'fresh':'old')
})
afterEach(()=>{vi.unstubAllGlobals();vi.resetAllMocks()})
it('renova a sessão compartilhada e entrega cota e músicas sem cookie do Play',async()=>{
 send.mockImplementation((url:string,o:RequestInit)=>Promise.resolve(
 (o.headers as Record<string,string>)['X-Hub-Token']==='fresh'
 ?Response.json(url.endsWith('music')?{tracks:[{}]}:{storage:{usage:10}})
 :Response.json({error:'Sessão expirada'},{status:401})))
 const [overview,music]=await Promise.all([request('manage?summary=1'),request('music',{action:'page150'})])
 expect(overview).toEqual({storage:{usage:10}})
 expect(music).toEqual({tracks:[{}]})
 expect(auth.currentUser.getIdToken).toHaveBeenCalledWith(true)
 expect(send.mock.calls.every(([,o])=>o.credentials==='omit')).toBe(true)
})
it('preserva a restrição de proprietário',async()=>{
 send.mockResolvedValueOnce(Response.json({error:'Acesso restrito'},{status:403}))
 await expect(request('manage')).rejects.toThrow('Acesso restrito')
 expect(send).toHaveBeenCalledTimes(1)
})
it('não repete uma sincronização se houve falha após o envio',async()=>{
 send.mockResolvedValueOnce(new Response('',{status:502}))
 await expect(request('sync',{})).rejects.toThrow()
 expect(send).toHaveBeenCalledTimes(1)
})
