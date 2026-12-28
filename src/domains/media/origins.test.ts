import { expect,it } from 'vitest'
import { mediaOrigins } from '../../shared/mediaOrigins'
import { pilotOrigin } from './pilotConnection'
it('separa os endereços temporários e originais',()=>{
 const a=mediaOrigins('https://hubsymples-central.vercel.app')
 expect(a.api).toBe('/media-access')
 expect(pilotOrigin(a.play)).toBe(a.play)
 expect(pilotOrigin(a.play+'.example.org')).toBe('')
 expect(a.music).toBe('https://hubsymples-music.vercel.app')
 expect(mediaOrigins('https://hubcrm.hubsymples.com.br').api).toBe('https://filmes.hubsymples.com.br')
 expect(mediaOrigins('https://hubsymples-central.vercel.app.example.org').temporary).toBe(false)
})
