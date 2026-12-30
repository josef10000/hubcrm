import {it,expect} from 'vitest'
import {installClubs,kitKey} from './floorKit'
import {servicePosts} from './phaser/serviceTeam'
import {mediaStudios} from './mediaStudios'

it('adds one of each studio, preserving existing floors and leaving only the lift as a prop',()=>{
 const keys=Object.keys(mediaStudios)
 const first=installClubs([], 'org',keys)
 const next=installClubs(first,'org',keys)
 expect(next).toEqual(first)
 expect(next.map(f=>kitKey(f.areas))).toEqual(['playStudio','musicStudio'])
 for(const f of next)expect(f.props?.map(p=>p.kind)).toEqual(['elevator'])
 expect(keys.flatMap(key=>servicePosts(key,[]))).toHaveLength(7)
})
