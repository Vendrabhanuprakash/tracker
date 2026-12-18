import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createLocalStore} from '../store';
import {blankProject,isWorkspace,mergeBackup} from '../src/studio';
test('persistent record, conflict prevention, and images',async()=>{
 const store=createLocalStore(':memory:');
 const a=await store.read();assert.equal(a.data.projects.length,0);assert.ok(isWorkspace(a.data));
 const data={...a.data,projects:[{...blankProject('test-game'),genre:'Puzzle'}]};
 assert.ok(isWorkspace(data));const rev=await store.write(data,a.revision);assert.ok(rev);
 assert.equal(await store.write(a.data,a.revision),null);
 const b=await store.read();assert.equal(b.data.projects.length,1);
 await store.savePhoto({key:'9cff906f-9741-481a-9baa-155a7ebc8262',type:'image/png',bytes:Buffer.from([1,2,3])});
 assert.deepEqual((await store.getPhoto('9cff906f-9741-481a-9baa-155a7ebc8262'))?.bytes,Buffer.from([1,2,3]));
 assert.equal(mergeBackup(b.data,data).projects.length,1);
 await store.close();
});
