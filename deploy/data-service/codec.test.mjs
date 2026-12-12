import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encode} from './codec.mjs';
test('typed export preserves timestamp nanoseconds and literal metadata field names',()=>{
 class Timestamp{constructor(){this.seconds=99;this.nanoseconds=123456789}}
 const result=JSON.parse(JSON.stringify(encode({time:new Timestamp(),$hub:'literal',bytes:Buffer.from('hub'),n:NaN})));
 assert.deepEqual(result,{$hub:'map',fields:{time:{$hub:'timestamp',seconds:99,nanoseconds:123456789},$hub:'literal',bytes:{$hub:'bytes',value:'aHVi'},n:{$hub:'number',value:'NaN'}}});
});
